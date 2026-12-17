// เชื่อมข้อมูลจริง (window.REAL) เข้ากับหน้าจอต้นแบบ · ข้อมูลกรองตามสาขาที่เลือก (window.MH_BRANCH)
(() => {
  const R = window.REAL, D = window.DATA;
  if (!R) return;
  window.MH_BRANCH = window.MH_BRANCH || "ALL";
  const br = () => window.MH_BRANCH;
  // หน้าที่ต้องดูทีละสาขา (คิว/ตารางช่าง) ถ้าเลือก "ทุกสาขา" จะแสดงสาขางามวงศ์วาน
  const one = () => (br() === "ALL" ? "NGW" : br());
  const inBr = (code) => br() === "ALL" || code === br();

  // ---------- ที่เก็บข้อมูลที่ทดลองกรอก (อยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น) ----------
  const KEY = "mh_proto_v1";
  let ST = {};
  const DRIVE = !!window.MH_DRIVE;
  if (!DRIVE) { try { ST = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { ST = {}; } }
  const blank = { newCust: [], custEdit: {}, newBills: [], billPaid: {}, newAppts: [], apptEdit: {}, newLeaves: [], leaveEdit: {}, stockEdit: {}, newStock: [], expenses: [], clock: [], settings: {}, staff: {}, svcEdit: {}, newSvc: [] };
  for (const k in blank) if (!ST[k]) ST[k] = blank[k];
  window.MH_STORE = ST;
  window.MH_SAVE = DRIVE ? () => {} : () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { console.warn(e); } };
  window.MH_RESET = () => { localStorage.removeItem(KEY); location.reload(); };
  // ---------- ซิงก์ขึ้น Google Drive (เมื่อเชื่อมแล้ว) ----------
  const queue = {}; let timer = null;
  window.MH_SYNC_STATE = DRIVE ? "ok" : "local";
  const flush = async () => {
    timer = null; const ops = Object.entries(queue).map(([table, m]) => ({ table, rows: [...m.values()] })); for (const k2 in queue) delete queue[k2];
    if (!ops.length) return;
    window.MH_SYNC_STATE = "saving"; window.MH_ONSYNC && window.MH_ONSYNC();
    try {
      const r = await fetch(window.MH_DRIVE.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "save", token: window.MH_DRIVE.token, ops }) });
      const j = await r.json(); if (j.auth) { window.MH_LOGOUT && window.MH_LOGOUT(); return; } if (!j.ok) throw new Error(j.error || "save failed");
      if (j.errors && j.errors.length) j.errors.forEach((m) => window.MH_NOTIFY && window.MH_NOTIFY(m)); // ข้อผิดพลาดจากการตรวจข้อมูล ไม่ลองซ้ำ
      window.MH_SYNC_STATE = "ok";
    } catch (e) {
      console.warn(e); window.MH_SYNC_STATE = "error";
      ops.forEach((op) => op.rows.forEach((row) => sync(op.table, row, true))); // เก็บไว้ลองใหม่
      setTimeout(() => !timer && (timer = setTimeout(flush, 100)), 8000);
    }
    window.MH_ONSYNC && window.MH_ONSYNC();
  };
  const IDK = { staff: "name", settings: "key", services: "id", customers: "id", bills: "no", appointments: "id", stock: "key", leaves: "id", expenses: "id", clock: "id" };
  function sync(table, row, noTimer) {
    if (!DRIVE) return;
    const r = { ...row }; delete r._row; if (table === "stock") r.key = r.br + "|" + r.code;
    (queue[table] = queue[table] || new Map()).set(String(r[IDK[table]]), r);
    if (!noTimer && !timer) timer = setTimeout(flush, 700);
  }
  window.MH_PUSH = async (ops) => { const r = await fetch(window.MH_DRIVE.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "save", token: window.MH_DRIVE.token, ops }) }); return r.json(); };
  // ใส่ข้อมูลที่เคยกรอกกลับเข้าไป
  R.customers.unshift(...ST.newCust);
  R.customers.forEach((c) => ST.custEdit[c.id] && Object.assign(c, ST.custEdit[c.id]));
  R.appts.push(...ST.newAppts);
  R.appts.forEach((a) => ST.apptEdit[a.id] && Object.assign(a, ST.apptEdit[a.id]));
  R.leaves.unshift(...ST.newLeaves);
  R.leaves.forEach((l) => ST.leaveEdit[l.id] && (l.status = ST.leaveEdit[l.id]));
  R.stock.unshift(...ST.newStock);
  R.stock.forEach((x) => ST.stockEdit[x.br + "|" + x.code] && Object.assign(x, ST.stockEdit[x.br + "|" + x.code]));
  R.expenses.push(...ST.expenses);

  const F = ["no", "br", "time", "paid", "sub", "disc", "total", "pts", "stylist", "assist", "items", "pay", "cust"];
  const bills = R.bills.map((b) => {
    const o = {}; F.forEach((k, i) => (o[k] = b[i]));
    o.date = o.time.slice(0, 10);
    o.items = o.items.map(([name, cat, qty, amt]) => ({ name, cat, qty, amt }));
    o.pay = o.pay.map(([method, amt]) => ({ method, amt }));
    return o;
  }).reverse(); // ใหม่สุดก่อน
  bills.unshift(...ST.newBills.slice().reverse());
  bills.forEach((b) => { const p = ST.billPaid[b.no]; if (p) { b.paid = 1; b.pay = [{ method: p, amt: b.total }]; } });
  const custMap = new Map(R.customers.map((c) => [c.id, c]));
  const byCust = new Map();
  bills.forEach((b) => { if (b.cust) (byCust.get(b.cust) || byCust.set(b.cust, []).get(b.cust)).push(b); });

  const def = (k, get) => Object.defineProperty(D, k, { get, configurable: true });
  D.branches = [{ code: "ALL", name: "ทุกสาขา" }, ...R.branches];
  D.serviceCats = R.serviceCats.map((c) => (c.id === "perk" ? { ...c, name: "สิทธิ์ลูกค้า", icon: "🎁" } : c));
  D.customers = R.customers;
  D.leaves = R.leaves;
  D.payroll = R.payroll;
  D.today = R.today;
  D.generatedAt = R.generatedAt;
  D.bills = bills;
  D.oneBranch = one;
  D.custBills = (id) => byCust.get(id) || [];
  D.billsIn = () => bills.filter((b) => inBr(b.br));
  D.custById = (id) => custMap.get(id) || D.customers.find((c) => c.id === id);

  const live = (a) => a.status !== "cancelled";
  const todays = () => R.appts.filter((a) => a.br === one() && a.date === R.today && live(a));
  D.apptsOn = (date) => R.appts.filter((a) => a.br === one() && a.date === date && live(a));
  D.apptsRange = (from, to) => R.appts.filter((a) => a.br === one() && a.date >= from && a.date <= to && live(a));
  D.apptById = (id) => R.appts.find((a) => a.id === id);
  D.addAppt = (a) => { R.appts.push(a); ST.newAppts.push(a); window.MH_SAVE(); sync("appointments", a); };
  D.editAppt = (a, patch) => { Object.assign(a, patch); if (ST.newAppts.includes(a)) {} else ST.apptEdit[a.id] = { ...(ST.apptEdit[a.id] || {}), ...patch }; window.MH_SAVE(); sync("appointments", a); };
  D.addCust = (c) => { R.customers.unshift(c); custMap.set(c.id, c); ST.newCust.push(c); window.MH_SAVE(); sync("customers", c); };
  D.editCust = (c, patch) => { Object.assign(c, patch); if (!ST.newCust.includes(c)) ST.custEdit[c.id] = { ...(ST.custEdit[c.id] || {}), ...patch }; window.MH_SAVE(); sync("customers", c); };
  D.addBill = (b) => { bills.unshift(b); ST.newBills.push(b); if (b.cust) (byCust.get(b.cust) || byCust.set(b.cust, []).get(b.cust)).unshift(b); window.MH_SAVE(); sync("bills", b); };
  D.payBill = (b, method) => { b.paid = 1; b.pay = [{ method, amt: b.total }]; if (ST.newBills.includes(b)) {} else ST.billPaid[b.no] = method; window.MH_SAVE(); sync("bills", b); };
  D.addLeave = (l) => { R.leaves.unshift(l); ST.newLeaves.push(l); window.MH_SAVE(); sync("leaves", l); };
  D.setLeave = (l, status) => { l.status = status; if (!ST.newLeaves.includes(l)) ST.leaveEdit[l.id] = status; window.MH_SAVE(); sync("leaves", l); };
  D.editStock = (x, patch) => { Object.assign(x, patch); if (!ST.newStock.includes(x)) ST.stockEdit[x.br + "|" + x.code] = { ...(ST.stockEdit[x.br + "|" + x.code] || {}), ...patch }; window.MH_SAVE(); sync("stock", x); };
  D.addStock = (x) => { R.stock.unshift(x); ST.newStock.push(x); window.MH_SAVE(); sync("stock", x); };
  D.addExpense = (e) => { if (!e.id) e.id = "e" + Date.now().toString(36); R.expenses.push(e); ST.expenses.push(e); window.MH_SAVE(); sync("expenses", e); };
  if (DRIVE && R.clock) ST.clock.push(...R.clock.slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)));
  D.clockLog = ST.clock;
  D.addClock = (r) => { r.id = r.id || "c" + Date.now().toString(36); ST.clock.unshift(r); window.MH_SAVE(); sync("clock", r); };
  def("appts", todays);
  def("apptsAll", () => R.appts.filter((a) => inBr(a.br)));
  def("stock", () => R.stock.filter((s) => inBr(s.br)));
  def("expenses", () => R.expenses.filter((e) => inBr(e.br)));
  // รายชื่อช่าง: จากคิววันนี้ (ชื่อจริง) + บิล 60 วันล่าสุด (ชื่อเล่น)
  def("stylists", () => {
    const b = one(), seen = new Map();
    todays().forEach((a) => { if (!seen.has(a.stylist)) seen.set(a.stylist, { id: a.stylist, nick: a.stylist, level: a.stylist === "ยังไม่ระบุช่าง" ? "รอจัดช่าง" : "ช่าง", branch: b, role: "ช่าง" }); });
    const since = new Date(Date.parse(R.today) - 60 * 864e5).toISOString().slice(0, 10);
    bills.filter((x) => x.br === b && x.date >= since).forEach((x) => {
      if (x.stylist && !seen.has(x.stylist)) seen.set(x.stylist, { id: x.stylist, nick: x.stylist, level: "ช่าง", branch: b, role: "ช่าง", billsOnly: true });
      if (x.assist && !seen.has(x.assist)) seen.set(x.assist, { id: x.assist, nick: x.assist, level: "ผู้ช่วย", branch: b, role: "ผู้ช่วย" });
    });
    todays().forEach((a) => { if (a.assist && !seen.has(a.assist)) seen.set(a.assist, { id: a.assist, nick: a.assist, level: "ผู้ช่วย", branch: b, role: "ผู้ช่วย" }); });
    return [...seen.values()];
  });

  // ---------- ตั้งค่า (สิทธิ์ตามบทบาท, แชทบอท) ----------
  if (DRIVE) { (R.settings || []).forEach((r) => { try { ST.settings[r.key] = JSON.parse(r.value); } catch (e) { ST.settings[r.key] = r.value; } }); (R.staff || []).forEach((r) => { ST.staff[r.name] = { role: r.role, branch: r.branch, rate: +r.rate || 0 }; }); }
  D.getSet = (k, def) => (ST.settings[k] === undefined ? def : ST.settings[k]);
  D.setSet = (k, v) => { ST.settings[k] = v; window.MH_SAVE(); sync("settings", { key: k, value: JSON.stringify(v) }); };

  // ---------- บริการ & ราคา ----------
  const svcRow = (c, it) => ({ id: it.id, cat: c.id, catName: c.name, icon: c.icon, name: it.name, price: it.price });
  D.serviceCats.forEach((c) => c.items.forEach((it) => ST.svcEdit[it.id] && Object.assign(it, ST.svcEdit[it.id])));
  ST.newSvc.forEach((r) => { const c = D.serviceCats.find((x) => x.id === r.cat); if (c && !c.items.some((i) => i.id === r.id)) c.items.push({ id: r.id, name: r.name, price: r.price }); });
  D.editSvc = (catId, id, patch) => { const c = D.serviceCats.find((x) => x.id === catId), it = c.items.find((i) => i.id === id); Object.assign(it, patch); const n = ST.newSvc.find((r) => r.id === id); if (n) Object.assign(n, patch); else ST.svcEdit[id] = { ...(ST.svcEdit[id] || {}), ...patch }; window.MH_SAVE(); sync("services", svcRow(c, it)); };
  D.addSvc = (catId, name, price) => { const c = D.serviceCats.find((x) => x.id === catId), it = { id: "n" + Date.now().toString(36), name, price }; c.items.push(it); ST.newSvc.push({ ...it, cat: catId }); window.MH_SAVE(); sync("services", svcRow(c, it)); return it; };

  // ---------- พนักงาน & อัตราค่าคอม ----------
  // ผู้ช่วย = 5% คงที่ · ช่าง = % ที่ตั้งได้รายคน (ค่าเริ่มต้นประเมินจากค่าคอมระบบเดิม ÷ ยอดบิลของช่างคนนั้น)
  D.ASSIST_RATE = 5;
  let staffCache = null;
  const buildStaff = () => {
    const m = new Map(), since = new Date(Date.parse(R.today) - 120 * 864e5).toISOString().slice(0, 10);
    const add = (name, role, b) => { if (!name || name === "ยังไม่ระบุช่าง") return; const x = m.get(name); if (!x) m.set(name, { name, role, branch: b, n: { [b]: 1 } }); else { x.n[b] = (x.n[b] || 0) + 1; if (role === "ช่าง") x.role = "ช่าง"; } };
    bills.filter((x) => x.date >= since).forEach((x) => { add(x.stylist, "ช่าง", x.br); add(x.assist, "ผู้ช่วย", x.br); });
    R.appts.filter((a) => a.date >= since).forEach((a) => { add(a.stylist, "ช่าง", a.br); add(a.assist, "ผู้ช่วย", a.br); });
    const rev = {}; bills.filter((b) => b.paid && b.date >= "2026-08-27" && b.date <= R.generatedAt.slice(0, 10)).forEach((b) => b.stylist && (rev[b.stylist] = (rev[b.stylist] || 0) + b.total));
    return [...m.values()].map((x) => {
      const branch = Object.entries(x.n).sort((a, b) => b[1] - a[1])[0][0];
      const pr = (R.payroll || []).find((p) => p.name === x.name);
      let rate = x.role === "ผู้ช่วย" ? D.ASSIST_RATE : 10;
      if (x.role === "ช่าง" && pr && rev[x.name]) { const r = Math.round((pr.comm / rev[x.name]) * 200) / 2; if (r >= 3 && r <= 40) rate = r; }
      const o = { name: x.name, role: x.role, branch, rate, ...(ST.staff[x.name] || {}) };
      if (o.role === "ผู้ช่วย") o.rate = D.ASSIST_RATE;
      return o;
    }).sort((a, b) => a.branch.localeCompare(b.branch) || (a.role === b.role ? a.name.localeCompare(b.name, "th") : a.role === "ช่าง" ? -1 : 1));
  };
  D.staffAll = () => (staffCache = staffCache || buildStaff());
  D.staffBy = (name) => D.staffAll().find((x) => x.name === name);
  D.setStaff = (name, patch) => { ST.staff[name] = { ...(ST.staff[name] || {}), ...patch }; const x = D.staffBy(name); if (x) { Object.assign(x, patch); if (x.role === "ผู้ช่วย") x.rate = D.ASSIST_RATE; } window.MH_SAVE(); sync("staff", { name, role: x.role, branch: x.branch, rate: x.rate, active: true }); };
  // ค่าคอมของแต่ละบิล: ช่างหลักได้ % ของยอดบิล ผู้ช่วยได้ 5%
  D.billComm = (b) => { const s = b.stylist && D.staffBy(b.stylist), out = []; if (b.stylist) out.push({ name: b.stylist, role: "ช่าง", rate: s ? s.rate : 10, amt: (b.total * (s ? s.rate : 10)) / 100 }); if (b.assist) out.push({ name: b.assist, role: "ผู้ช่วย", rate: D.ASSIST_RATE, amt: (b.total * D.ASSIST_RATE) / 100 }); return out; };
})();
