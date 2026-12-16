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
  try { ST = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { ST = {}; }
  const blank = { newCust: [], custEdit: {}, newBills: [], billPaid: {}, newAppts: [], apptEdit: {}, newLeaves: [], leaveEdit: {}, stockEdit: {}, newStock: [], expenses: [], clock: [] };
  for (const k in blank) if (!ST[k]) ST[k] = blank[k];
  window.MH_STORE = ST;
  window.MH_SAVE = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { console.warn(e); } };
  window.MH_RESET = () => { localStorage.removeItem(KEY); location.reload(); };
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
  D.addAppt = (a) => { R.appts.push(a); ST.newAppts.push(a); window.MH_SAVE(); };
  D.editAppt = (a, patch) => { Object.assign(a, patch); if (ST.newAppts.includes(a)) {} else ST.apptEdit[a.id] = { ...(ST.apptEdit[a.id] || {}), ...patch }; window.MH_SAVE(); };
  D.addCust = (c) => { R.customers.unshift(c); custMap.set(c.id, c); ST.newCust.push(c); window.MH_SAVE(); };
  D.editCust = (c, patch) => { Object.assign(c, patch); if (!ST.newCust.includes(c)) ST.custEdit[c.id] = { ...(ST.custEdit[c.id] || {}), ...patch }; window.MH_SAVE(); };
  D.addBill = (b) => { bills.unshift(b); ST.newBills.push(b); if (b.cust) (byCust.get(b.cust) || byCust.set(b.cust, []).get(b.cust)).unshift(b); window.MH_SAVE(); };
  D.payBill = (b, method) => { b.paid = 1; b.pay = [{ method, amt: b.total }]; if (ST.newBills.includes(b)) {} else ST.billPaid[b.no] = method; window.MH_SAVE(); };
  D.addLeave = (l) => { R.leaves.unshift(l); ST.newLeaves.push(l); window.MH_SAVE(); };
  D.setLeave = (l, status) => { l.status = status; if (!ST.newLeaves.includes(l)) ST.leaveEdit[l.id] = status; window.MH_SAVE(); };
  D.editStock = (x, patch) => { Object.assign(x, patch); if (!ST.newStock.includes(x)) ST.stockEdit[x.br + "|" + x.code] = { ...(ST.stockEdit[x.br + "|" + x.code] || {}), ...patch }; window.MH_SAVE(); };
  D.addStock = (x) => { R.stock.unshift(x); ST.newStock.push(x); window.MH_SAVE(); };
  D.addExpense = (e) => { R.expenses.push(e); ST.expenses.push(e); window.MH_SAVE(); };
  D.clockLog = ST.clock;
  D.addClock = (r) => { ST.clock.unshift(r); window.MH_SAVE(); };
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
})();
