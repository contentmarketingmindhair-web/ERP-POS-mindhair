/**
 * Mind Hair ERP · ตัวเชื่อมระหว่างเว็บกับ Google Sheet ฐานข้อมูล
 * วิธีติดตั้ง: Deploy > New deployment > Web app · Execute as: Me · Who has access: Anyone
 * ความปลอดภัย: ทุกคำขอข้อมูลต้องมาพร้อม token ที่ได้จากการล็อกอิน (User/Password) · รหัสผ่านเก็บแบบ hash + salt
 * ช่างและผู้ช่วยได้ชื่อ/เบอร์ลูกค้าแบบปิดบางส่วนเท่านั้น
 */
const SHEET_ID = '1GUGA9QhMZJwRsFGMHeaDbQzJc4BVm2aW1W6NJxK1PIU';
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
  users: { id: 'user', bool: ['active', 'approved'] },
  invites: { id: 'code' },
};
const PRIVATE = ['users', 'invites'];            // อ่าน/เขียนผ่านคำสั่งเฉพาะเท่านั้น
const USER_ADMIN = ['owner', 'hr'];              // ตั้งค่าบัญชีผู้ใช้ได้
const MASK_ROLES = ['stylist', 'assistant'];     // เห็นข้อมูลลูกค้าแบบปิดบางส่วน
const SESSION_SEC = 21600;                       // ล็อกอินอยู่ได้ 6 ชั่วโมง

function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(name) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function read_(name) {
  const t = TABLES[name], sh = sheet_(name);
  if (sh.getLastRow() < 1) return [];
  const v = sh.getDataRange().getDisplayValues();
  const head = v.shift() || [];
  return v.filter(r => r.join('') !== '').map(r => {
    const o = {};
    head.forEach((h, i) => {
      if (!h) return;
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

// ช่าง/ผู้ช่วย: ลงทะเบียนลูกค้า walk-in ใหม่ได้ (เบอร์ห้ามซ้ำ) · ลูกค้าเดิมอัปเดตได้แค่แต้ม/จำนวนครั้ง/มาล่าสุด/PDPA ห้ามแก้ชื่อเบอร์
const STAFF_CUST_FIELDS = ['id', 'points', 'bills', 'last', 'pdpa'];
function staffCust_(rows, me) {
  const cur = read_('customers'), ids = {}, phones = {};
  const dig = (x) => String(x || '').replace(/\D/g, '');
  cur.forEach(c => { ids[String(c.id)] = 1; if (dig(c.phone).length >= 9) phones[dig(c.phone)] = 1; });
  return rows.map(r => {
    if (ids[String(r.id)]) { const o = {}; STAFF_CUST_FIELDS.forEach(k => { if (k in r) o[k] = r[k]; }); return o; }
    const ph = dig(r.phone);
    if (ph.length < 9) throw new Error('กรุณาใส่เบอร์โทรลูกค้าให้ครบ');
    if (phones[ph]) throw new Error('เบอร์นี้มีในระบบแล้ว ค้นด้วย 4 ตัวท้ายแทนการลงทะเบียนใหม่');
    phones[ph] = 1; ids[String(r.id)] = 1;
    return Object.assign({}, r, { createdBy: me.user, createdRole: me.role, created: r.created || new Date().toISOString() });
  });
}

function upsert_(name, rows) {
  const t = TABLES[name]; if (!t) throw new Error('unknown table ' + name);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_(name);
    let head = sh.getLastRow() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].filter(String) : [];
    // เพิ่มคอลัมน์ใหม่อัตโนมัติ
    const extra = [];
    rows.forEach(r => Object.keys(r).forEach(k => { if (head.indexOf(k) < 0 && extra.indexOf(k) < 0) extra.push(k); }));
    if (extra.length) { head = head.concat(extra); sh.getRange(1, 1, 1, head.length).setValues([head]); }
    const v = sh.getDataRange().getValues(), idc = head.indexOf(t.id), index = {};
    for (let i = 1; i < v.length; i++) index[String(v[i][idc])] = i + 1;
    const toCell = (h, x) => (t.json && t.json.indexOf(h) >= 0) ? JSON.stringify(x || []) : (x === null || x === undefined ? '' : x);
    const append = [];
    rows.forEach(r => {
      const at = index[String(r[t.id])];
      if (at) {
        const cur = v[at - 1];
        const line = head.map((h, i) => (h in r ? toCell(h, r[h]) : (cur[i] === undefined ? '' : cur[i])));
        sh.getRange(at, 1, 1, head.length).setValues([line]);
      } else append.push(head.map(h => toCell(h, r[h])));
    });
    if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, head.length).setNumberFormat('@').setValues(append);
    return { updated: rows.length - append.length, added: append.length };
  } finally { lock.releaseLock(); }
}

// ---------- ผู้ใช้ & ล็อกอิน ----------
function hash_(salt, pw) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8)); }
function pub_(u) { return { user: u.user, name: u.name, nick: u.nick, phone: u.phone, role: u.role, branch: u.branch, staff: u.staff, active: !!u.active, approved: !!u.approved, created: u.created }; }
function findUser_(user) { const k = String(user || '').trim().toLowerCase(); return read_('users').find(u => String(u.user).toLowerCase() === k); }
function session_(tok) {
  if (!tok) return null;
  const v = CacheService.getScriptCache().get('s_' + tok); if (!v) return null;
  const u = findUser_(JSON.parse(v).user);
  return u && u.active ? u : null;
}
function newSession_(u) { const t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); CacheService.getScriptCache().put('s_' + t, JSON.stringify({ user: u.user }), SESSION_SEC); return t; }
function setPass_(row, pass) {
  if (!pass || String(pass).length < 6) throw new Error('รหัสผ่านต้องยาวอย่างน้อย 6 ตัว');
  row.salt = Utilities.getUuid(); row.hash = hash_(row.salt, pass);
}
function validUser_(user) { if (!/^[a-zA-Z0-9._-]{3,30}$/.test(String(user || ''))) throw new Error('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ - ยาว 3–30 ตัว'); }
function maskName_(n) { n = String(n || ''); const m = n.match(/^(คุณ)?(.)/); return m ? (m[1] || 'คุณ') + m[2] + '***' : ''; }
function maskPhone_(p) { const d = String(p || '').replace(/\D/g, ''); return d.length >= 7 ? d.slice(0, 3) + '-xxx-' + d.slice(-4) : ''; }
function hits_(key, max) { // กันเดารหัสผ่าน
  const c = CacheService.getScriptCache(), n = Number(c.get(key) || 0) + 1; c.put(key, String(n), 900);
  if (n > max) throw new Error('ลองหลายครั้งเกินไป กรุณารอ 15 นาที');
}

function handle_(b) {
  const a = b.action;
  if (a === 'status') return { ok: true, needsSetup: read_('users').length === 0, title: SpreadsheetApp.openById(SHEET_ID).getName() };
  if (a === 'setup') { // สร้างบัญชีเจ้าของคนแรก (ทำได้ครั้งเดียวตอนยังไม่มีผู้ใช้)
    if (read_('users').length) throw new Error('ตั้งค่าไปแล้ว');
    validUser_(b.user); const row = { user: String(b.user).trim(), name: b.name || 'เจ้าของ', role: 'owner', branch: 'ALL', active: true, approved: true, created: new Date().toISOString() };
    setPass_(row, b.pass); upsert_('users', [row]);
    return { ok: true, token: newSession_(row), user: pub_(row) };
  }
  if (a === 'login') {
    hits_('login_' + String(b.user || '').toLowerCase(), 8);
    const u = findUser_(b.user);
    if (!u || !u.hash || hash_(u.salt, String(b.pass || '')) !== u.hash) throw new Error('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    if (!u.active) throw new Error('บัญชียังไม่ได้รับการอนุมัติจาก HR');
    return { ok: true, token: newSession_(u), user: pub_(u) };
  }
  if (a === 'inviteGet') { const iv = read_('invites').find(x => x.code === b.code); return { ok: true, valid: !!(iv && iv.status === 'open'), role: iv && iv.role, branch: iv && iv.branch }; }
  if (a === 'inviteSubmit') {
    hits_('inv_' + b.code, 10);
    const iv = read_('invites').find(x => x.code === b.code);
    if (!iv || iv.status !== 'open') throw new Error('ลิงก์นี้ใช้ไม่ได้แล้ว');
    validUser_(b.user); if (findUser_(b.user)) throw new Error('ชื่อผู้ใช้นี้มีคนใช้แล้ว');
    const row = { user: String(b.user).trim(), name: String(b.name || '').slice(0, 80), nick: String(b.nick || '').slice(0, 40), phone: String(b.phone || '').slice(0, 20), role: iv.role || '', branch: iv.branch || '', staff: String(b.nick || ''), active: false, created: new Date().toISOString() };
    setPass_(row, b.pass); upsert_('users', [row]); upsert_('invites', [{ code: iv.code, status: 'used', user: row.user }]);
    return { ok: true };
  }
  // ---------- ต้องล็อกอินแล้ว ----------
  const me = session_(b.token);
  if (!me) return { ok: false, error: 'กรุณาเข้าสู่ระบบใหม่', auth: true };
  const admin = USER_ADMIN.indexOf(me.role) >= 0;
  if (a === 'data') {
    const data = {};
    Object.keys(TABLES).forEach(n => { if (PRIVATE.indexOf(n) < 0) data[n] = read_(n); });
    if (MASK_ROLES.indexOf(me.role) >= 0) data.customers = data.customers.map(c => Object.assign({}, c, { name: maskName_(c.name), phone: maskPhone_(c.phone), phone2: '', line: '', email: '', birthday: '' }));
    if (admin) { data.users = read_('users').map(pub_); data.invites = read_('invites'); }
    return { ok: true, data: data, me: pub_(me) };
  }
  if (a === 'save') {
    const res = {}, errors = [];
    (b.ops || []).forEach(op => {
      if (PRIVATE.indexOf(op.table) >= 0) throw new Error('ไม่มีสิทธิ์');
      let rows = op.rows || [];
      if (op.table === 'customers' && MASK_ROLES.indexOf(me.role) >= 0) {
        // ตรวจทีละแถว: แถวที่ผิด (เช่นเบอร์ซ้ำ) ไม่ทำให้บิลหรือข้อมูลอื่นในรอบเดียวกันหาย
        rows = rows.map(r => { try { return staffCust_([r], me)[0]; } catch (e) { errors.push(String(e.message || e)); return null; } }).filter(Boolean);
        if (!rows.length) return;
      }
      res[op.table] = upsert_(op.table, rows);
    });
    return { ok: true, result: res, errors: errors };
  }
  if (a === 'userSave') {
    if (!admin) throw new Error('เฉพาะ HR / เจ้าของ');
    const r = b.row || {}; validUser_(r.user);
    const cur = findUser_(r.user);
    if (b.isNew && cur) throw new Error('ชื่อผู้ใช้นี้มีคนใช้แล้ว');
    if (r.role === 'owner' && me.role !== 'owner') throw new Error('ตั้งตำแหน่งเจ้าของได้เฉพาะเจ้าของ');
    if (cur && cur.role === 'owner' && me.role !== 'owner') throw new Error('แก้บัญชีเจ้าของได้เฉพาะเจ้าของ');
    const row = { user: cur ? cur.user : String(r.user).trim(), name: r.name, nick: r.nick, phone: r.phone, role: r.role, branch: r.branch, staff: r.staff, active: !!r.active, approved: true };
    if (!cur) row.created = new Date().toISOString();
    if (r.pass) setPass_(row, r.pass); else if (!cur) throw new Error('ใส่รหัสผ่านเริ่มต้น');
    upsert_('users', [row]);
    return { ok: true, user: pub_(Object.assign({}, cur || {}, row)) };
  }
  if (a === 'inviteCreate') {
    if (!admin) throw new Error('เฉพาะ HR / เจ้าของ');
    const code = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    const row = { code: code, role: b.role || '', branch: b.branch || '', created: new Date().toISOString(), by: me.user, status: 'open', note: String(b.note || '').slice(0, 80) };
    upsert_('invites', [row]); return { ok: true, invite: row };
  }
  if (a === 'inviteClose') { if (!admin) throw new Error('เฉพาะ HR / เจ้าของ'); upsert_('invites', [{ code: b.code, status: 'closed' }]); return { ok: true }; }
  if (a === 'whoami') return { ok: true, me: pub_(me) };
  throw new Error('unknown action');
}

function doGet() { return out_({ ok: true, app: 'Mind Hair ERP' }); }
function doPost(e) {
  let body; try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  try { return out_(handle_(body)); } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}
