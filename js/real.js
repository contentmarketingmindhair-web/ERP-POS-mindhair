// เชื่อมข้อมูลจริง (window.REAL) เข้ากับหน้าจอต้นแบบ · ข้อมูลกรองตามสาขาที่เลือก (window.MH_BRANCH)
(() => {
  const R = window.REAL, D = window.DATA;
  if (!R) return;
  window.MH_BRANCH = window.MH_BRANCH || "ALL";
  const br = () => window.MH_BRANCH;
  // หน้าที่ต้องดูทีละสาขา (คิว/ตารางช่าง) ถ้าเลือก "ทุกสาขา" จะแสดงสาขางามวงศ์วาน
  const one = () => (br() === "ALL" ? "NGW" : br());
  const inBr = (code) => br() === "ALL" || code === br();

  const F = ["no", "br", "time", "paid", "sub", "disc", "total", "pts", "stylist", "assist", "items", "pay", "cust"];
  const bills = R.bills.map((b) => {
    const o = {}; F.forEach((k, i) => (o[k] = b[i]));
    o.date = o.time.slice(0, 10);
    o.items = o.items.map(([name, cat, qty, amt]) => ({ name, cat, qty, amt }));
    o.pay = o.pay.map(([method, amt]) => ({ method, amt }));
    return o;
  }).reverse(); // ใหม่สุดก่อน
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

  const todays = () => R.appts.filter((a) => a.br === one() && a.date === R.today);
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
