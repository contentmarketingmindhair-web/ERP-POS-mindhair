/**
 * Mind Hair ERP · ตัวเชื่อมระหว่างเว็บต้นแบบกับ Google Sheet ฐานข้อมูล
 * วิธีติดตั้ง: Deploy > New deployment > Web app · Execute as: Me · Who has access: Anyone
 * แล้วนำ Web app URL ไปใส่ในเว็บ (เมนู ตั้งค่า > เชื่อม Google Drive)
 */
const SHEET_ID = '1GUGA9QhMZJwRsFGMHeaDbQzJc4BVm2aW1W6NJxK1PIU';
const API_KEY = 'REPLACE_WITH_KEY'; // รหัสลับ ใส่ในเว็บครั้งเดียวต่อเครื่อง
const TABLES = {
  customers: { id: 'id', num: ['points', 'bills', 'spend'], bool: ['pdpa'] },
  bills: { id: 'no', num: ['paid', 'sub', 'disc', 'total', 'pts'], json: ['items', 'pay'] },
  appointments: { id: 'id', num: ['start', 'end'] },
  stock: { id: 'key', num: ['qty', 'min', 'max'] },
  leaves: { id: 'id' },
  expenses: { id: 'id', num: ['amt'] },
  payroll: { id: 'name', num: ['base', 'comm', 'late', 'net'] },
  clock: { id: 'id' },
  services: { id: 'id', num: ['price'] },
  branches: { id: 'code' },
  meta: { id: 'key' },
  staff: { id: 'name', num: ['rate'] },
  settings: { id: 'key' },
};

function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(name) { return SpreadsheetApp.openById(SHEET_ID).getSheetByName(name); }

function read_(name) {
  const t = TABLES[name], sh = sheet_(name);
  const v = sh.getDataRange().getDisplayValues();
  const head = v.shift() || [];
  return v.filter(r => r.join('') !== '').map(r => {
    const o = {};
    head.forEach((h, i) => {
      let x = r[i];
      if (t.num && t.num.indexOf(h) >= 0) x = x === '' ? 0 : Number(String(x).replace(/,/g, ''));
      else if (t.bool && t.bool.indexOf(h) >= 0) x = String(x).toUpperCase() === 'TRUE';
      else if (t.json && t.json.indexOf(h) >= 0) { try { x = JSON.parse(x || '[]'); } catch (e) { x = []; } }
      else if (x === '') x = null;
      o[h] = x;
    });
    return o;
  });
}

function upsert_(name, rows) {
  const t = TABLES[name]; if (!t) throw new Error('unknown table ' + name);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_(name), rng = sh.getDataRange(), v = rng.getValues(), head = v[0];
    const idc = head.indexOf(t.id), index = {};
    for (let i = 1; i < v.length; i++) index[String(v[i][idc])] = i + 1;
    const toCell = (h, x) => (t.json && t.json.indexOf(h) >= 0) ? JSON.stringify(x || []) : (x === null || x === undefined ? '' : x);
    const append = [];
    rows.forEach(r => {
      const line = head.map(h => toCell(h, r[h]));
      const at = index[String(r[t.id])];
      if (at) sh.getRange(at, 1, 1, head.length).setValues([line]); else append.push(line);
    });
    if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, head.length).setNumberFormat('@').setValues(append);
    return { updated: rows.length - append.length, added: append.length };
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  if ((e.parameter.key || '') !== API_KEY) return out_({ ok: false, error: 'รหัสไม่ถูกต้อง' });
  if (e.parameter.action === 'ping') return out_({ ok: true, title: SpreadsheetApp.openById(SHEET_ID).getName() });
  const data = {};
  Object.keys(TABLES).forEach(n => data[n] = read_(n));
  return out_({ ok: true, data: data });
}

function doPost(e) {
  let body; try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  if (body.key !== API_KEY) return out_({ ok: false, error: 'รหัสไม่ถูกต้อง' });
  try {
    const res = {};
    (body.ops || []).forEach(op => { res[op.table] = upsert_(op.table, op.rows || []); });
    return out_({ ok: true, result: res });
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}
