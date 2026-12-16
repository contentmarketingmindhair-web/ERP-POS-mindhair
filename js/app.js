// Mind Hair ERP — ต้นแบบ UX/UI ใหม่ (ทำงานในเบราว์เซอร์อย่างเดียว ไม่บันทึกข้อมูลจริง)
(() => {
  const D = window.DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const baht = (n) => Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 });
  const k = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + "k" : String(n));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const WALK = { id: null, name: "ลูกค้า Walk-in", phone: "-", points: 0, bills: 0, tier: "ทั่วไป", pdpa: true, note: "" };
  const cust = (id) => (id ? (D.custById ? D.custById(id) : D.customers.find((c) => c.id === id)) : undefined);
  const custOr = (id) => cust(id) || WALK;
  const sty = (id) => D.stylists.find((s) => s.id === id) || { id, nick: id || "-", level: "" };
  const MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const DOW = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  const thd = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}/${m}/${String((+y + 543) % 100).padStart(2, "0")}`; };
  const thLong = (iso) => { const t = new Date(iso.slice(0, 10) + "T00:00:00"); return `${["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสฯ", "ศุกร์", "เสาร์"][t.getDay()]} ${t.getDate()} ${MON[t.getMonth()]} ${(t.getFullYear() + 543) % 100}`; };
  const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const PAYM = { CASH: "เงินสด", TRANSFER: "โอนเงิน", CREDIT_CARD: "บัตรเครดิต", QR: "QR", EWALLET: "e-Wallet" };
  const CATN = { PERM: "ยืด / ดัด", TREATMENT: "ทรีทเมนต์", COLOR: "ทำสี", STYLE: "สระ-ไดร์", CUT: "ตัดผม", OTHER: "อื่น ๆ", RETAIL: "สินค้า", ADDON: "บริการเสริม", PERK: "สิทธิพิเศษ" };
  const brName = (code) => (D.branches.find((b) => b.code === code) || { name: code }).name;
  const nowH0 = () => { const t = (D.generatedAt || "2026-12-16 14:19").slice(11); return +t.slice(0, 2) + +t.slice(3, 5) / 60; };
  const hhmm = (h) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

  // ---------- สถานะภาษาไทย (แทน BELOW_MIN / PENDING / CHECKED_IN ฯลฯ) ----------
  const APPT = {
    booked: ["นัดแล้ว", "info"], in: ["กำลังทำ", "warn"], done: ["เสร็จ รอชำระ", "ok"], noshow: ["ไม่มา", "bad"], paid: ["ชำระแล้ว", "muted"],
  };
  const LEAVE = { pending: ["รออนุมัติ", "warn"], approved: ["อนุมัติแล้ว", "ok"], rejected: ["ไม่อนุมัติ", "bad"] };
  const stockState = (s) =>
    s.qty === 0 ? ["หมด", "bad"] : s.qty < s.min ? ["ใกล้หมด", "warn"] : s.qty > s.max ? ["เกินสต็อก", "info"] : ["ปกติ", "ok"];
  const pill = ([t, c]) => `<span class="pill ${c}">${t}</span>`;

  // ---------- บทบาท → เมนูที่เห็น ----------
  const ROLES = {
    owner: { name: "เจ้าของ / ผู้บริหาร", who: "Owner", branch: "ALL" },
    cashier: { name: "แคชเชียร์ / หัวหน้าสาขา", who: "แคชเชียร์ NGW", branch: "NGW" },
    stylist: { name: "ช่าง", who: "ช่าง (ตัวอย่าง)", branch: "NGW" },
  };
  const NAV = [
    { group: "หน้าร้าน", items: [
      { id: "pos", ico: "🧾", label: "เปิดบิล (POS)", roles: ["owner", "cashier"] },
      { id: "booking", ico: "📅", label: "จองคิว", roles: ["owner", "cashier"] },
      { id: "customers", ico: "👤", label: "ลูกค้า & แต้ม", roles: ["owner", "cashier"] },
    ]},
    { group: "ของฉัน", items: [
      { id: "clock", ico: "⏰", label: "ลงเวลาเข้า-ออก", roles: ["stylist", "cashier"] },
      { id: "mycomm", ico: "💰", label: "คอมของฉัน", roles: ["stylist"] },
      { id: "myqueue", ico: "📅", label: "คิวของฉันวันนี้", roles: ["stylist"] },
      { id: "leave", ico: "📝", label: "ขอลา / สลับวัน", roles: ["stylist", "cashier"] },
    ]},
    { group: "จัดการร้าน", items: [
      { id: "dashboard", ico: "📊", label: "ภาพรวม", roles: ["owner", "cashier"] },
      { id: "stock", ico: "📦", label: "สต็อก", roles: ["owner", "cashier"], badge: () => D.stock.filter((s) => s.qty < s.min).length },
      { id: "approvals", ico: "✅", label: "รออนุมัติ", roles: ["owner"], badge: () => D.leaves.filter((l) => l.status === "pending").length + 1 },
      { id: "finance", ico: "📈", label: "กำไร-ขาดทุน", roles: ["owner"] },
    ]},
  ];
  const TITLES = {
    dashboard: "ภาพรวม", pos: "เปิดบิล (POS)", booking: "จองคิว", customers: "ลูกค้า & แต้ม", stock: "สต็อก",
    approvals: "รออนุมัติ", finance: "กำไร-ขาดทุน", clock: "ลงเวลาเข้า-ออก", mycomm: "คอมของฉัน", myqueue: "คิวของฉันวันนี้", leave: "ขอลา / สลับวัน",
  };
  const HOME = { owner: "dashboard", cashier: "pos", stylist: "clock" };

  // ---------- state ----------
  const S = {
    role: "owner",
    branch: "ALL",
    range: "7d",
    // POS
    posAppt: null, posCust: null, posCat: "perm", cart: [],
    posStylist: "", posAssist: "", pay: null, coupon: null, pdpa: false,
    posView: "new", histQ: "", histRange: "all", histPage: 0,
    // others
    custQ: "", custFilter: "all", custSel: null, custPage: 0,
    stockQ: "", stockFilter: "low",
    apTab: "leave", leaveTab: "pending",
    clockedIn: false,
    drawer: null, modal: null,
  };

  // ---------- render ----------
  function render() {
    window.MH_BRANCH = S.branch;
    const route = (location.hash.replace("#/", "") || HOME[S.role]).split("?")[0];
    const allowed = NAV.flatMap((g) => g.items).filter((i) => i.roles.includes(S.role)).map((i) => i.id);
    const page = allowed.includes(route) ? route : HOME[S.role];
    $("#app").innerHTML = `
      <div class="app ${page === "pos" ? "compact" : ""}" id="shell">
        ${sidebar(page)}
        <div class="main">
          <div class="demo-bar">🔍 ต้นแบบสำหรับทดลอง · ดูในมุมของ
            <select data-change="role">${Object.entries(ROLES).map(([r, v]) => `<option value="${r}" ${r === S.role ? "selected" : ""}>${v.name}</option>`).join("")}</select>
            <span style="opacity:.7">ข้อมูลจริงจากระบบเดิม ณ ${D.generatedAt ? thd(D.generatedAt) + " " + D.generatedAt.slice(11) : "-"} น. · ชื่อและเบอร์ลูกค้าปิดบางส่วน · กดอะไรก็ไม่กระทบระบบจริง</span>
          </div>
          <header class="topbar">
            <button class="btn ghost menu-btn" data-action="nav" aria-label="เปิดเมนู">☰</button>
            <h1>${TITLES[page]}</h1>
            <div class="spacer"></div>
            ${branchPicker()}
          </header>
          <main class="page">${PAGES[page]()}</main>
        </div>
        ${bottomNav(page)}
      </div>
      ${S.drawer ? S.drawer() : ""}
      ${S.modal ? S.modal() : ""}`;
  }

  function sidebar(page) {
    const r = ROLES[S.role];
    return `<aside class="sidebar">
      <div class="brand"><div class="brand-name"><span class="full">MIND HAIR</span><span class="short">MH</span></div><div class="brand-sub">SEEK YOUR STYLE</div></div>
      ${NAV.map((g) => {
        const items = g.items.filter((i) => i.roles.includes(S.role));
        if (!items.length) return "";
        return `<div class="nav-group"><div class="nav-label">${g.group}</div>
          ${items.map((i) => {
            const b = i.badge ? i.badge() : 0;
            return `<a class="nav-item ${i.id === page ? "active" : ""}" href="#/${i.id}" title="${i.label}"><span class="ico">${i.ico}</span><span class="lbl">${i.label}</span>${b ? `<span class="count">${b}</span>` : ""}</a>`;
          }).join("")}</div>`;
      }).join("")}
      <div class="sidebar-foot">
        <div class="me"><div class="avatar">${r.who.slice(0, 1)}</div><div class="lbl"><b>${r.who}</b><small>${r.name}</small></div></div>
        <button class="nav-item" title="ตั้งค่า"><span class="ico">⚙️</span><span class="lbl">ตั้งค่า</span></button>
        <button class="nav-item" title="ออกจากระบบ"><span class="ico">↩</span><span class="lbl">ออกจากระบบ</span></button>
      </div>
    </aside>`;
  }

  // แถบเมนูล่างสำหรับมือถือ: 4 เมนูหลักของตำแหน่ง + ปุ่มเมนูทั้งหมด
  function bottomNav(page) {
    const items = NAV.flatMap((g) => g.items).filter((i) => i.roles.includes(S.role)).slice(0, 4);
    return `<nav class="bottom-nav">${items.map((i) => {
      const b = i.badge ? i.badge() : 0;
      return `<a href="#/${i.id}" class="${i.id === page ? "on" : ""}"><span class="ico">${i.ico}${b ? `<i>${b}</i>` : ""}</span>${i.label.replace(" (POS)", "").replace("ลูกค้า & แต้ม", "ลูกค้า").replace("ลงเวลาเข้า-ออก", "ลงเวลา").replace("คิวของฉันวันนี้", "คิวของฉัน")}</a>`;
    }).join("")}<a href="#" data-action="nav"><span class="ico">☰</span>เมนู</a></nav>`;
  }

  function branchPicker() {
    if (S.role === "stylist") return `<span class="pill muted">สาขา${brName("NGW")}</span>`;
    const list = S.role === "owner" ? D.branches : D.branches.filter((b) => b.code === "NGW");
    return `<select class="select branch-select" data-change="branch" aria-label="เลือกสาขา">
      ${list.map((b) => `<option value="${b.code}" ${b.code === S.branch ? "selected" : ""}>📍 ${b.code === "ALL" ? b.name : `${b.name} (${b.code})`}</option>`).join("")}
    </select>`;
  }
  const myName = () => (D.stylists.find((x) => x.role === "ช่าง" && !x.billsOnly && x.id !== "ยังไม่ระบุช่าง") || {}).id;
  const branchLabel = () => (S.branch === "ALL" ? "ทุกสาขา" : "สาขา" + brName(S.branch));

  // ================= PAGES =================
  const PAGES = {};

  // ---------- ภาพรวม ----------
  PAGES.dashboard = () => {
    const today = D.today;
    const RANGES = { today: ["วันนี้", 1], "7d": ["7 วัน", 7], "30d": ["30 วัน", 30], month: ["เดือนนี้", 0], all: ["ทั้งหมด", 0] };
    const from = S.range === "month" ? today.slice(0, 8) + "01" : S.range === "all" ? "2000-01-01" : addDays(today, -(RANGES[S.range][1] - 1));
    const all = D.billsIn().filter((b) => b.paid);
    const rows = all.filter((b) => b.date >= from && b.date <= today);
    const days = Math.round((Date.parse(today) - Date.parse(from)) / 864e5) + 1;
    const prev = all.filter((b) => b.date >= addDays(from, -days) && b.date < from);
    const sum = rows.reduce((a, b) => a + b.total, 0), psum = prev.reduce((a, b) => a + b.total, 0);
    const delta = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
    const dS = S.range === "all" ? null : delta(sum, psum), dB = S.range === "all" ? null : delta(rows.length, prev.length);
    const custs = new Set(rows.map((b) => b.cust).filter(Boolean));
    const newC = [...custs].filter((id) => { const h = D.custBills(id); return h.length && h[h.length - 1].date >= from; }).length;
    const lowStock = D.stock.filter((s) => s.qty < s.min).length;
    const pending = D.leaves.filter((l) => l.status === "pending" && (S.branch === "ALL" || l.branch === S.branch)).length;
    const unpaid = D.billsIn().filter((b) => !b.paid).length;
    const group = (f, val = (b) => b.total) => { const m = new Map(); rows.forEach((b) => [].concat(f(b)).forEach(([k2, v]) => k2 && m.set(k2, (m.get(k2) || 0) + v))); return [...m].map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v); };
    // กราฟ: ≤31 วันแสดงรายวัน มากกว่านั้นรวมรายสัปดาห์
    const first = S.range === "all" ? (all.length ? all[all.length - 1].date : today) : from;
    const span = Math.round((Date.parse(today) - Date.parse(first)) / 864e5) + 1;
    const step = span > 31 ? 7 : 1, n = Math.ceil(span / step);
    const pts = Array.from({ length: n }, (_, i) => { const s0 = addDays(first, i * step), s1 = addDays(s0, step - 1); const t = new Date(s0 + "T00:00:00"); return { d: step === 1 ? (n <= 7 ? `${DOW[t.getDay()]} ${t.getDate()}` : `${t.getDate()}`) : `${t.getDate()} ${MON[t.getMonth()]}`, v: rows.filter((b) => b.date >= s0 && b.date <= s1).reduce((a, b) => a + b.total, 0) }; });
    const max = Math.max(1, ...pts.map((d) => d.v));
    const bars = (list) => {
      if (!list.length) return `<div class="empty">ยังไม่มีข้อมูลช่วงนี้</div>`;
      const m = list[0].v, t = list.reduce((a, b) => a + b.v, 0);
      return `<div class="bar-list">${list.map((r) => `<div class="bar-row"><span>${r.name}</span><div class="bar-track"><div class="bar-fill" style="width:${(r.v / m) * 100}%"></div></div><span class="num r" style="text-align:right">${baht(Math.round(r.v))} <span class="faint">${Math.round((r.v / t) * 100)}%</span></span></div>`).join("")}</div>`;
    };
    const dl = (v, unit = "") => (v === null ? `<div class="faint">ข้อมูลตั้งแต่ 27 ส.ค. 69</div>` : `<div class="delta ${v >= 0 ? "up" : "down"}">${v >= 0 ? "▲" : "▼"} ${Math.abs(v)}%${unit} จาก ${days} วันก่อนหน้า</div>`);
    const top = group((b) => [[b.stylist ? b.stylist + "|" + b.br : null, b.total]]).slice(0, 5);
    return `
      <div class="row" style="justify-content:space-between;margin-bottom:16px">
        <div class="seg" role="tablist">${Object.entries(RANGES).map(([v, [t]]) => `<button class="${S.range === v ? "on" : ""}" data-action="range" data-v="${v}">${t}</button>`).join("")}</div>
        <div class="faint">แสดง: <b>${branchLabel()}</b> · ${S.range === "all" ? "27 ส.ค. – " : thd(from) + " – "}${thd(today)} · อัปเดต ${D.generatedAt.slice(11)} น.</div>
      </div>

      <div class="grid g-4">
        <div class="card kpi"><div class="label">ยอดขาย</div><div class="value num">฿${baht(sum)}</div>${dl(dS)}</div>
        <div class="card kpi"><div class="label">จำนวนบิล</div><div class="value num">${baht(rows.length)}</div><div class="faint">เฉลี่ย ฿${baht(rows.length ? Math.round(sum / rows.length) : 0)}/บิล${dB === null ? "" : ` · ${dB >= 0 ? "▲" : "▼"} ${Math.abs(dB)}%`}</div></div>
        <div class="card kpi"><div class="label">ลูกค้า (ไม่ซ้ำ)</div><div class="value num">${baht(custs.size)}</div><div class="faint">มาครั้งแรก ${baht(newC)} คน</div></div>
        <div class="card kpi alert"><div class="label">สต็อกต้องสั่ง</div><div class="value num">${lowStock} รายการ</div><a href="#/stock">ดูรายการ →</a></div>
      </div>

      <div class="grid g-3 mt">
        <div class="card span-2">
          <div class="card-h"><h2>ยอดขาย${step === 1 ? "รายวัน" : "รายสัปดาห์"}</h2><span class="hint">${branchLabel()}</span></div>
          <div class="card-b"><div class="chart">${pts.map((d, i) => `<div class="col"><div class="colbar ${i === pts.length - 1 ? "today" : ""}" style="height:${(d.v / max) * 85}%">${pts.length <= 16 ? `<span class="num">${k(Math.round(d.v))}</span>` : ""}</div><div class="x">${pts.length > 16 && i % 3 ? "" : d.d}</div></div>`).join("")}</div></div>
        </div>
        <div class="card">
          <div class="card-h"><h2>สิ่งที่ต้องทำวันนี้</h2></div>
          <div class="card-b" style="padding-top:4px">
            <a class="todo" href="#/approvals"><span class="ico" style="background:var(--warn-soft)">📝</span><div><div class="t">คำร้องลารออนุมัติ</div><div class="faint">${pending} รายการ</div></div><span class="go">ดู →</span></a>
            <a class="todo" href="#/pos" data-action="toHist"><span class="ico" style="background:var(--bad-soft)">🧾</span><div><div class="t">บิลยังไม่ปิด</div><div class="faint">${unpaid} ใบ</div></div><span class="go">ดู →</span></a>
            <a class="todo" href="#/stock"><span class="ico" style="background:var(--bad-soft)">📦</span><div><div class="t">สินค้าหมด / ใกล้หมด</div><div class="faint">${lowStock} รายการ</div></div><span class="go">สั่งของ →</span></a>
            <a class="todo" href="#/booking"><span class="ico" style="background:var(--ok-soft)">📅</span><div><div class="t">คิววันนี้ · ${brName(D.oneBranch())}</div><div class="faint">${D.appts.length} คิว · ไม่มา ${D.appts.filter((a) => a.status === "noshow").length}</div></div><span class="go">ดู →</span></a>
          </div>
        </div>
      </div>

      <div class="grid g-2 mt">
        ${S.branch === "ALL" ? `<div class="card"><div class="card-h"><h2>แยกตามสาขา</h2></div><div class="card-b">${bars(group((b) => [[brName(b.br), b.total]]))}</div></div>` : ""}
        <div class="card"><div class="card-h"><h2>ช่องทางชำระเงิน</h2></div><div class="card-b">${bars(group((b) => b.pay.map((p) => [PAYM[p.method] || p.method, p.amt])))}</div></div>
        <div class="card"><div class="card-h"><h2>ประเภทบริการ</h2></div><div class="card-b">${bars(group((b) => b.items.map((i) => [CATN[i.cat] || i.cat, i.amt])))}</div></div>
        <div class="card"><div class="card-h"><h2>ช่างยอดสูงสุด 5 อันดับ</h2></div>
          <div class="card-b"><table class="table rtable"><thead><tr><th>#</th><th>ช่าง</th><th>สาขา</th><th class="r">ยอดขาย</th></tr></thead><tbody>
            ${top.map((s2, i) => `<tr><td>${i + 1}</td><td>${s2.name.split("|")[0]}</td><td>${s2.name.split("|")[1]}</td><td class="r num">฿${baht(s2.v)}</td></tr>`).join("") || `<tr><td colspan="4"><div class="empty">ยังไม่มีข้อมูล</div></td></tr>`}
          </tbody></table></div></div>
      </div>
      <div class="row end mt"><button class="btn">⬇ ส่งออก Excel</button><button class="btn">🖨 พิมพ์รายงาน</button></div>`;
  };

  // ---------- POS: แท็บ เปิดบิลใหม่ / ประวัติบิล ----------
  const posTabs = () => {
    const n = D.billsIn().length;
    return `<div class="tabs" style="margin-bottom:14px"><button class="${S.posView === "new" ? "on" : ""}" data-action="posView" data-v="new">🧾 เปิดบิลใหม่</button><button class="${S.posView === "history" ? "on" : ""}" data-action="posView" data-v="history">📚 ประวัติบิลย้อนหลัง <span class="count">${baht(n)}</span></button></div>`;
  };
  const PER = 50;
  function histRows() {
    const q = S.histQ.trim().toLowerCase(), qd = q.replace(/\D/g, "");
    const today = D.today;
    const from = { today: today, "7d": addDays(today, -6), "30d": addDays(today, -29), all: "", unpaid: "" }[S.histRange];
    return D.billsIn().filter((b) => {
      if (S.histRange === "unpaid" ? b.paid : from && b.date < from) return false;
      if (!q) return true;
      const c = b.cust ? cust(b.cust) : null;
      return b.no.toLowerCase().includes(q) || (b.stylist || "").toLowerCase().includes(q) || (c && (c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || (qd.length >= 3 && c.phone.replace(/\D/g, "").endsWith(qd)))) || b.items.some((i) => i.name.toLowerCase().includes(q));
    });
  }
  function posHistory() {
    const rows = histRows();
    const pages = Math.max(1, Math.ceil(rows.length / PER));
    const pg = Math.min(S.histPage, pages - 1);
    const view = rows.slice(pg * PER, pg * PER + PER);
    const sum = rows.filter((b) => b.paid).reduce((a, b) => a + b.total, 0);
    return `
      <div class="card"><div class="card-b">
        <div class="row" style="margin-bottom:12px">
          <input class="input" style="flex:1;min-width:220px" placeholder="🔍 เลขที่บิล · 4 ตัวท้ายเบอร์ · ชื่อลูกค้า · ช่าง · บริการ" value="${esc(S.histQ)}" data-input="histQ">
          <div class="seg">${[["today", "วันนี้"], ["7d", "7 วัน"], ["30d", "30 วัน"], ["all", "ทั้งหมด"], ["unpaid", "ยังไม่ปิด"]].map(([v, t]) => `<button class="${S.histRange === v ? "on" : ""}" data-action="histRange" data-v="${v}">${t}</button>`).join("")}</div>
        </div>
        <div class="row" style="gap:18px;margin-bottom:12px"><span><span class="faint">พบ</span> <b class="num">${baht(rows.length)}</b> <span class="faint">บิล · ${branchLabel()}</span></span><span><span class="faint">ยอดรวม (ชำระแล้ว)</span> <b class="num">฿${baht(sum)}</b></span></div>
        <div class="table-wrap"><table class="table rtable">
          <thead><tr><th>เลขที่บิล</th><th>วัน-เวลา</th>${S.branch === "ALL" ? "<th>สาขา</th>" : ""}<th>ลูกค้า</th><th>รายการ</th><th>ช่าง</th><th>ชำระ</th><th class="r">ยอด</th></tr></thead>
          <tbody>${view.map((b) => {
            const c = b.cust ? cust(b.cust) : null;
            return `<tr class="click" data-action="openBill" data-v="${b.no}"><td><b class="num">${b.no}</b>${b.paid ? "" : ` ${pill(["ยังไม่ปิด", "bad"])}`}</td><td class="num">${thd(b.date)} ${b.time.slice(11)}</td>${S.branch === "ALL" ? `<td>${b.br}</td>` : ""}<td>${c ? `${c.name}<div class="faint">${c.phone}</div>` : `<span class="faint">ไม่ระบุ</span>`}</td><td>${esc(b.items[0]?.name || "-")}${b.items.length > 1 ? ` <span class="faint">+${b.items.length - 1}</span>` : ""}</td><td>${b.stylist || "-"}${b.assist ? `<div class="faint">ผช. ${b.assist}</div>` : ""}</td><td>${b.pay.map((p) => PAYM[p.method] || p.method).join(" + ") || "-"}</td><td class="r num"><b>฿${baht(b.total)}</b></td></tr>`;
          }).join("") || `<tr><td colspan="8"><div class="empty">ไม่พบบิลที่ตรงกับเงื่อนไข</div></td></tr>`}</tbody>
        </table></div>
        <div class="row" style="justify-content:space-between;margin-top:12px"><span class="faint">หน้า ${pg + 1} / ${pages}</span><div class="row"><button class="btn sm" data-action="histPage" data-v="${pg - 1}" ${pg ? "" : "disabled"}>‹ ก่อนหน้า</button><button class="btn sm" data-action="histPage" data-v="${pg + 1}" ${pg < pages - 1 ? "" : "disabled"}>ถัดไป ›</button></div></div>
      </div></div>`;
  }
  function billDrawer(no) {
    return () => {
      const b = D.bills.find((x) => x.no === no); const c = b.cust ? cust(b.cust) : null;
      return `<div class="overlay" data-action="close"><div class="drawer" data-stop>
        <div class="drawer-h"><h3 class="num">${b.no}</h3>${b.paid ? pill(["ชำระแล้ว", "ok"]) : pill(["ยังไม่ปิดบิล", "bad"])}<button class="btn ghost" style="margin-left:auto" data-action="close">✕</button></div>
        <div class="drawer-b">
          <dl class="dl"><dt>วัน-เวลา</dt><dd>${thLong(b.date)} · ${b.time.slice(11)} น.</dd><dt>สาขา</dt><dd>${brName(b.br)}</dd><dt>ลูกค้า</dt><dd>${c ? `${c.name} · ${c.phone}` : "ไม่ระบุ"}</dd><dt>ช่าง</dt><dd>${b.stylist || "-"}${b.assist ? ` · ผู้ช่วย ${b.assist}` : ""}</dd></dl>
          <div class="mt">${b.items.map((i) => `<div class="cart-line"><div>${esc(i.name)}<div class="faint">${CATN[i.cat] || i.cat}${i.qty > 1 ? ` · ×${i.qty}` : ""}</div></div><b class="num">฿${baht(i.amt)}</b><span></span></div>`).join("")}</div>
          <div style="margin-top:12px">
            <div class="total"><span class="muted">รวม</span><span class="num">฿${baht(b.sub)}</span></div>
            ${b.disc ? `<div class="total"><span class="muted">ส่วนลด</span><span class="num up">−฿${baht(b.disc)}</span></div>` : ""}
            <div class="total grand"><span>ยอดชำระ</span><span class="num">฿${baht(b.total)}</span></div>
            ${b.pay.map((p) => `<div class="total"><span class="muted">${PAYM[p.method] || p.method}</span><span class="num">฿${baht(p.amt)}</span></div>`).join("")}
            ${b.pts ? `<div class="faint">ลูกค้าได้ +${b.pts} แต้ม</div>` : ""}
          </div>
        </div>
        <div class="drawer-f"><button class="btn xl" style="flex:1" data-action="toast" data-msg="พิมพ์ใบเสร็จ (ตัวอย่าง)">🖨 พิมพ์ใบเสร็จ</button>${c ? `<button class="btn primary xl" style="flex:1" data-action="custGo" data-v="${c.id}">👤 ดูลูกค้า</button>` : ""}</div>
      </div></div>`;
    };
  }

  // ---------- POS ----------
  // เมนูบริการ: จัดกลุ่มตามชื่อบริการ แล้วแสดงความยาวผมเป็นปุ่มเล็กเรียงกัน อ่านแบบตารางราคา
  const LEN_SHORT = { "เลยกลางหลังเป็นต้นไป": "เลยกลางหลัง+", "สั้นกว่าบ่า": "สั้นกว่าบ่า" };
  function svcGroups(items, c) {
    const groups = new Map();
    items.forEach((it) => {
      const parts = it.name.split(" · ").map((x) => x.trim());
      const g = parts.length > 1 ? parts[0] : "รายการ";
      let opt = (parts.length > 1 ? parts.slice(1) : parts).filter((x) => x !== "หญิง").join(" · ");
      opt = LEN_SHORT[opt] || opt || parts[0];
      (groups.get(g) || groups.set(g, []).get(g)).push({ ...it, opt, men: parts.includes("ชาย") || /ชาย$/.test(opt) });
    });
    return `<div class="svc-groups">${[...groups].map(([g, list]) => `
      <div class="svc-group"><div class="svc-gname">${esc(g)}</div>
        <div class="svc-opts">${list.map((it) => {
          const inCart = S.cart.find((l) => l.id === it.id);
          return `<button class="svc-opt ${inCart ? "added" : ""} ${it.men ? "men" : ""}" data-action="add" data-v="${it.id}" ${c ? "" : "disabled"} title="${esc(it.name)}"><span>${inCart ? "✓ " : ""}${esc(it.opt)}</span><b class="num">฿${baht(it.price)}</b></button>`;
        }).join("")}</div></div>`).join("")}</div>`;
  }
  PAGES.pos = () => {
    if (S.posView === "history") return posTabs() + posHistory();
    const c = cust(S.posCust);
    if (!S.posStylist || !D.stylists.some((x) => x.id === S.posStylist)) S.posStylist = (D.stylists.find((x) => x.role === "ช่าง" && x.id !== "ยังไม่ระบุช่าง") || {}).id || "";
    const unpaid = D.billsIn().filter((b) => !b.paid).length;
    const sub = S.cart.reduce((a, b) => a + b.price * b.qty, 0);
    const disc = S.coupon ? S.coupon.v : 0;
    const total = Math.max(0, sub - disc);
    const pts = Math.floor(total / 200);
    const step = !c ? 1 : !S.cart.length ? 2 : !S.pay ? 3 : 4;
    const cat = D.serviceCats.find((x) => x.id === S.posCat);
    const queue = D.appts.slice().sort((a, b) => a.start - b.start);
    const waiting = queue.filter((q) => ["in", "done", "booked"].includes(q.status));

    return posTabs() + `
    <div class="pos">
      <!-- ซ้าย: คิววันนี้ -->
      <div class="card pos-queue">
        <div class="card-h"><h3>คิววันนี้</h3><span class="hint">${waiting.length} คน</span><div class="right"><button class="btn sm" data-action="walkin">+ ลูกค้า Walk-in</button></div></div>
        <div class="card-b">
          <div class="faint" style="margin-bottom:8px">กำลังทำ / รอชำระ</div>
          ${queue.filter((q) => ["in", "done"].includes(q.status)).map(qItem).join("")}
          <div class="faint" style="margin:14px 0 8px">นัดถัดไป</div>
          ${queue.filter((q) => q.status === "booked").map(qItem).join("")}
          ${queue.length ? "" : `<div class="empty">ยังไม่มีคิววันนี้</div>`}
          ${unpaid ? `<div class="callout warn mt"><span>⚠️</span><div><b>บิลยังไม่ปิด ${unpaid} ใบ</b><br><a href="#/pos" data-action="toHist">ดูและปิดบิล →</a></div></div>` : ""}
        </div>
      </div>

      <!-- กลาง: ลูกค้า + เลือกบริการ -->
      <div class="stack">
        <div class="card"><div class="card-b">
          <div class="steps">
            ${["ลูกค้า", "บริการ", "ชำระเงิน"].map((t, i) => `<div class="${step > i + 1 ? "done" : step === i + 1 ? "cur" : ""}">${step > i + 1 ? "✓ " : `${i + 1}. `}${t}</div>`).join("")}
          </div>
          ${c ? `
          <div class="cust-box">
            <div class="avatar">${c.name.replace("คุณ", "").slice(0, 1)}</div>
            <div style="flex:1;min-width:0">
              <b style="font-size:18px">${c.name}</b> <span class="faint">${c.phone}</span>
              <div class="tags">${pill([c.tier, c.tier === "VIP" ? "warn" : c.tier === "ใหม่" ? "info" : "muted"])}<span class="pill muted">⭐ ${c.points} แต้ม</span><span class="pill muted">มาแล้ว ${c.bills} ครั้ง</span></div>
              ${c.note ? `<div class="callout bad" style="margin-top:8px;padding:6px 10px">⚠️ ${esc(c.note)}</div>` : ""}
            </div>
            <button class="btn sm ghost" data-action="clearCust">เปลี่ยน</button>
          </div>` : `
          <label class="faint" for="phone">ค้นหาลูกค้าด้วยเบอร์โทร</label>
          <div class="row"><input id="phone" class="input lg" style="flex:1" inputmode="tel" placeholder="08x-xxx-xxxx" data-input="phone"><button class="btn primary xl" data-action="findCust">ค้นหา</button></div>
          <div class="faint mt">ค้นด้วย 4 ตัวท้ายของเบอร์ได้ · ไม่เจอ? <a href="#/pos" data-action="newCust" data-from="pos">+ ลงทะเบียนลูกค้าใหม่</a></div>`}
        </div></div>

        <div class="card">
          <div class="card-h"><h3>เลือกบริการ</h3><span class="hint">กดปุ่มเพื่อเพิ่มลงบิล</span></div>
          <div class="card-b">
            <div class="seg" style="margin-bottom:14px">${D.serviceCats.map((x) => `<button class="${x.id === S.posCat ? "on" : ""}" data-action="cat" data-v="${x.id}">${x.icon} ${x.name}</button>`).join("")}</div>
            ${svcGroups(cat.items, c)}
            ${c ? "" : `<div class="faint mt">เลือกลูกค้าก่อน จึงจะเพิ่มบริการได้</div>`}
          </div>
        </div>

        <div class="card"><div class="card-h"><h3>ช่างที่ทำ</h3><span class="hint">ใช้คำนวณค่าคอมอัตโนมัติ</span></div>
          <div class="card-b grid g-2">
            <div class="field"><label>ช่างหลัก</label><select class="select" data-change="posStylist">${D.stylists.filter((s) => s.role === "ช่าง").map((s) => `<option value="${s.id}" ${s.id === S.posStylist ? "selected" : ""} ${s.off ? "disabled" : ""}>${s.nick} · ${s.level}${s.off ? " (หยุด)" : ""}</option>`).join("")}</select></div>
            <div class="field"><label>ผู้ช่วย</label><select class="select" data-change="posAssist"><option value="">— ไม่มี —</option>${D.stylists.filter((s) => s.role === "ผู้ช่วย").map((s) => `<option value="${s.id}" ${s.id === S.posAssist ? "selected" : ""}>${s.nick}</option>`).join("")}</select></div>
          </div>
        </div>
      </div>

      <!-- ขวา: บิล + ชำระเงิน -->
      <div class="card pos-pay" style="position:sticky;top:84px">
        <div class="card-h"><h3>บิล</h3><span class="hint">${c ? c.name : "ยังไม่เลือกลูกค้า"}</span></div>
        <div class="card-b">
          ${S.cart.length ? S.cart.map((l, i) => `<div class="cart-line"><div>${l.name}<div class="faint">${sty(S.posStylist)?.nick || ""}</div></div><b class="num">฿${baht(l.price * l.qty)}</b><button class="x" data-action="rm" data-v="${i}" aria-label="ลบ">✕</button></div>`).join("") : `<div class="empty"><div class="big">🧾</div>ยังไม่มีรายการ</div>`}
          <div style="margin-top:12px">
            <div class="total"><span class="muted">รวม</span><span class="num">฿${baht(sub)}</span></div>
            ${S.coupon ? `<div class="total"><span class="muted">${S.coupon.name} <a href="#/pos" data-action="unCoupon" class="faint">ยกเลิก</a></span><span class="num up">−฿${baht(disc)}</span></div>` : c ? `<div class="total"><a href="#/pos" data-action="coupon" style="color:var(--gold)">+ ใช้คูปอง / แลกแต้ม</a><span></span></div>` : ""}
            <div class="total grand"><span>ยอดชำระ</span><span class="num">฿${baht(total)}</span></div>
            ${c ? `<div class="faint">ลูกค้าจะได้ +${pts} แต้ม (ทุก 200 บาท = 1 แต้ม)</div>` : ""}
          </div>
          <div class="faint mt" style="margin-bottom:6px">วิธีชำระ</div>
          <div class="pay-grid">
            ${[["cash", "💵", "เงินสด"], ["qr", "📱", "QR"], ["card", "💳", "บัตร"], ["transfer", "🏦", "โอน"], ["wallet", "👛", "e-Wallet"], ["split", "➗", "แบ่งจ่าย"]].map(([v, i, t]) => `<button class="${S.pay === v ? "on" : ""}" data-action="pay" data-v="${v}" ${S.cart.length ? "" : "disabled"}><span class="ico">${i}</span>${t}</button>`).join("")}
          </div>
          ${c && !c.pdpa ? `<label class="check mt"><input type="checkbox" data-change="pdpa" ${S.pdpa ? "checked" : ""}><span>ลูกค้ายินยอมให้เก็บข้อมูลตาม PDPA<br><span class="faint">ให้ลูกค้าติ๊กเอง (ลูกค้าใหม่ครั้งแรก)</span></span></label>` : ""}
          <button class="btn primary xl block mt" data-action="checkout" ${step === 4 && (c.pdpa || S.pdpa) ? "" : "disabled"}>ปิดบิล ฿${baht(total)}</button>
          ${step < 4 ? `<div class="faint" style="text-align:center;margin-top:8px">${["", "ขั้นต่อไป: ค้นหาลูกค้า", "ขั้นต่อไป: เลือกบริการ", "ขั้นต่อไป: เลือกวิธีชำระ"][step]}</div>` : !c.pdpa && !S.pdpa ? `<div class="faint" style="text-align:center;margin-top:8px">ให้ลูกค้ายืนยัน PDPA ก่อนปิดบิล</div>` : ""}
        </div>
      </div>
    </div>`;
  };
  function qItem(q) {
    const c = custOr(q.cust);
    return `<button class="queue-item ${S.posAppt === q.id ? "on" : ""}" data-action="pickAppt" data-v="${q.id}">
      <span class="time num">${hhmm(q.start)}</span>
      <span class="who"><b>${c.name}</b><small>${q.svc} · ${sty(q.stylist).nick}</small></span>
      ${pill(APPT[q.status])}
    </button>`;
  }

  // ---------- จองคิว: มุมมองรายช่าง ----------
  PAGES.booking = () => {
    const H0 = 9, H1 = 21, span = H1 - H0;
    const lanes = D.stylists.filter((s) => s.role === "ช่าง" && !s.billsOnly);
    const nowH = nowH0();
    const ch = {}; D.appts.forEach((a) => (ch[a.channel] = (ch[a.channel] || 0) + 1));
    const counts = Object.fromEntries(Object.keys(APPT).map((s) => [s, D.appts.filter((a) => a.status === s).length]));
    return `
      <div class="row" style="justify-content:space-between;margin-bottom:16px">
        <div class="row">
          <button class="btn sm">‹</button><b style="font-size:18px">${thLong(D.today)}</b><button class="btn sm">›</button>
          <div class="seg"><button class="on">วัน</button><button>สัปดาห์</button><button>เดือน</button></div>
        </div>
        <button class="btn primary" data-action="newAppt">+ นัดใหม่</button>
      </div>

      <div class="grid g-4" style="margin-bottom:16px">
        <div class="card kpi"><div class="label">คิววันนี้</div><div class="value num">${D.appts.length}</div><div class="faint">${Object.entries(ch).map(([a, b]) => a + " " + b).join(" · ") || "-"}</div></div>
        <div class="card kpi"><div class="label">มาแล้ว</div><div class="value num">${counts.in + counts.done + counts.paid}</div></div>
        <div class="card kpi"><div class="label">ยังไม่มา</div><div class="value num">${counts.booked}</div></div>
        <div class="card kpi alert"><div class="label">ไม่มา</div><div class="value num">${counts.noshow}</div><a href="#/booking" data-action="toast" data-msg="ส่ง LINE เตือนลูกค้า (ตัวอย่าง)">ส่งข้อความหาลูกค้า →</a></div>
      </div>

      <div class="card">
        <div class="card-h"><h3>ตารางช่าง · ${S.branch === "ALL" ? "งามวงศ์วาน" : branchLabel()}</h3>
          <div class="right legend">${Object.entries(APPT).filter(([k2]) => k2 !== "paid").map(([, [t, c]]) => `<span class="pill ${c}">${t}</span>`).join("")}</div></div>
        <div class="card-b timeline">
          <div class="tl-grid" style="grid-template-columns:140px repeat(${span}, 1fr)">
            <div></div>${Array.from({ length: span }, (_, i) => `<div class="tl-head">${String(H0 + i).padStart(2, "0")}:00</div>`).join("")}
            ${lanes.length ? "" : `<div class="empty" style="grid-column:1/-1">ยังไม่มีคิววันนี้ในสาขานี้</div>`}${lanes.map((s) => `
              <div class="tl-name">${s.nick}<small>${s.level}${s.off ? " · หยุดวันนี้" : ""}</small></div>
              <div class="tl-lane ${s.off ? "off" : ""}" style="grid-column: span ${span}">
                ${nowH > H0 && nowH < H1 ? `<div class="now-line" style="left:${((nowH - H0) / span) * 100}%"></div>` : ""}
                ${D.appts.filter((a) => a.stylist === s.id).map((a) => `
                  <div class="appt ${a.status}" style="left:${((a.start - H0) / span) * 100}%;width:${((a.end - a.start) / span) * 100}%" data-action="openAppt" data-v="${a.id}">
                    <b>${custOr(a.cust).name}</b>${hhmm(a.start)}–${hhmm(a.end)} · ${a.svc}
                  </div>`).join("")}
                ${s.off ? `<div class="faint" style="padding:20px">หยุด (อนุมัติแล้ว)</div>` : ""}
              </div>`).join("")}
          </div>
          <div class="faint mt">💡 ช่องว่างในตาราง = ช่างว่าง กดเพื่อจองได้ทันที · ระบบเตือนถ้าเวลาชนกัน · เส้นแดง = เวลาตอนนี้</div>
        </div>
      </div>`;
  };

  // ---------- ลูกค้า ----------
  PAGES.customers = () => {
    const filters = [["all", "ทั้งหมด"], ["VIP", "VIP"], ["ประจำ", "ประจำ"], ["ใหม่", "ใหม่"], ["หายไปนาน", "หายไปนาน (60 วัน+)"]];
    const q = S.custQ.trim();
    const qd = q.replace(/\D/g, "");
    const all = D.customers.filter((c) => (S.branch === "ALL" || c.branch === S.branch) && (S.custFilter === "all" || c.tier === S.custFilter) && (!q || c.name.includes(q) || c.id.toLowerCase().includes(q.toLowerCase()) || (qd.length >= 3 && c.phone.replace(/\D/g, "").endsWith(qd))))
      .sort((a, b) => b.bills - a.bills || b.points - a.points);
    const pages = Math.max(1, Math.ceil(all.length / 50)), pg = Math.min(S.custPage, pages - 1);
    const rows = all.slice(pg * 50, pg * 50 + 50);
    const c = cust(S.custSel || rows[0]?.id);
    const hist = c ? D.custBills(c.id) : [];
    return `
    <div class="split">
      <div class="card">
        <div class="card-b">
          <div class="row" style="margin-bottom:12px">
            <input class="input" style="flex:1;min-width:200px" placeholder="🔍 ชื่อ · รหัสลูกค้า · 4 ตัวท้ายเบอร์" value="${esc(S.custQ)}" data-input="custQ">
            <button class="btn primary" data-action="newCust" data-from="customers">+ ลูกค้าใหม่</button>
          </div>
          <div class="seg" style="margin-bottom:12px">${filters.map(([v, t]) => `<button class="${S.custFilter === v ? "on" : ""}" data-action="custFilter" data-v="${v}">${t}</button>`).join("")}</div>
          <div class="table-wrap"><table class="table rtable">
            <thead><tr><th>ลูกค้า</th><th>กลุ่ม</th><th class="r">แต้ม</th><th class="r">มาแล้ว</th><th>มาล่าสุด</th></tr></thead>
            <tbody>${rows.map((r) => `<tr class="click ${r.id === c?.id ? "sel" : ""}" data-action="custSel" data-v="${r.id}"><td><b>${r.name}</b><div class="faint">${r.phone} · ${r.branch}</div></td><td>${pill([r.tier, r.tier === "VIP" ? "warn" : r.tier === "ใหม่" ? "info" : r.tier === "หายไปนาน" ? "bad" : "muted"])}</td><td class="r num">${r.points}</td><td class="r num">${r.bills} ครั้ง</td><td class="num">${r.last}</td></tr>`).join("") || `<tr><td colspan="5"><div class="empty">ไม่พบลูกค้า</div></td></tr>`}</tbody>
          </table></div>
          <div class="row" style="justify-content:space-between;margin-top:12px"><span class="faint">${baht(all.length)} คน · หน้า ${pg + 1}/${pages}</span><div class="row"><button class="btn sm" data-action="custPage" data-v="${pg - 1}" ${pg ? "" : "disabled"}>‹ ก่อนหน้า</button><button class="btn sm" data-action="custPage" data-v="${pg + 1}" ${pg < pages - 1 ? "" : "disabled"}>ถัดไป ›</button></div></div>
        </div>
      </div>
      ${c ? `<div class="card cust-detail">
        <div class="card-b">
          <div class="row"><div class="avatar" style="width:56px;height:56px;font-size:22px">${c.name.replace("คุณ", "").slice(0, 1)}</div>
            <div style="flex:1"><b style="font-size:20px">${c.name}</b><div class="faint">${c.id} · ${c.phone} · ยอดรวม ฿${baht(hist.reduce((a2, h) => a2 + h.total, 0))}</div></div>
            <button class="btn sm">✏️ แก้ไข</button></div>
          <div class="grid g-3 mt">
            <div class="card kpi" style="padding:12px"><div class="label">แต้ม</div><div class="value num" style="font-size:24px">${c.points}</div></div>
            <div class="card kpi" style="padding:12px"><div class="label">มาแล้ว</div><div class="value num" style="font-size:24px">${c.bills}</div></div>
            <div class="card kpi" style="padding:12px"><div class="label">PDPA</div><div style="margin-top:6px">${c.pdpa ? pill(["ยินยอมแล้ว", "ok"]) : pill(["ยังไม่ยินยอม", "bad"])}</div></div>
          </div>
          ${c.note ? `<div class="callout warn mt">📌 ${esc(c.note)}</div>` : ""}
          <div class="tabs mt"><button class="on">ประวัติ</button><button>แบบประเมินผม</button><button>คูปอง / แต้ม</button></div>
          <table class="table rtable"><tbody>
            ${hist.slice(0, 20).map((h) => `<tr class="click" data-action="openBill" data-v="${h.no}"><td><b>${esc(h.items.map((i) => i.name).join(", ") || "-")}</b><div class="faint">${thd(h.date)} · ${brName(h.br)}${h.stylist ? " · ช่าง" + h.stylist : ""}</div></td><td class="r num">฿${baht(h.total)}</td></tr>`).join("") || `<tr><td><div class="empty">ยังไม่มีบิล (มีแค่คิวจอง)</div></td></tr>`}
          </tbody></table>
          ${hist.length > 20 ? `<div class="faint">แสดง 20 จาก ${hist.length} บิล</div>` : ""}
          <div class="row mt"><button class="btn primary" onclick="location.hash='#/pos'">🧾 เปิดบิลให้ลูกค้านี้</button><button class="btn">📅 นัดคิว</button></div>
        </div></div>` : ""}
    </div>`;
  };

  // ---------- สต็อก ----------
  PAGES.stock = () => {
    const q = S.stockQ.trim().toLowerCase();
    const rows = D.stock.filter((s) => {
      const st = stockState(s)[0];
      const f = S.stockFilter === "all" || (S.stockFilter === "low" && (st === "หมด" || st === "ใกล้หมด")) || (S.stockFilter === "over" && st === "เกินสต็อก");
      return f && (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.br.toLowerCase() === q);
    });
    const low = D.stock.filter((s) => s.qty < s.min).length;
    return `
      <div class="grid g-4" style="margin-bottom:16px">
        <div class="card kpi alert"><div class="label">หมดแล้ว</div><div class="value num">${D.stock.filter((s) => s.qty === 0).length}</div></div>
        <div class="card kpi"><div class="label">ใกล้หมด</div><div class="value num">${D.stock.filter((s) => s.qty > 0 && s.qty < s.min).length}</div></div>
        <div class="card kpi"><div class="label">เกินสต็อก</div><div class="value num">${D.stock.filter((s) => s.qty > s.max).length}</div></div>
        <div class="card kpi"><div class="label">รายการทั้งหมด</div><div class="value num">${baht(D.stock.length)}</div><div class="faint">${branchLabel()}</div></div>
      </div>
      <div class="card"><div class="card-b">
        <div class="row" style="margin-bottom:12px">
          <input class="input" style="flex:1;min-width:200px" placeholder="🔍 ค้นหาชื่อสินค้า หรือ รหัส" value="${esc(S.stockQ)}" data-input="stockQ">
          <div class="seg">${[["low", `ต้องสั่ง (${low})`], ["over", "เกินสต็อก"], ["all", "ทั้งหมด"]].map(([v, t]) => `<button class="${S.stockFilter === v ? "on" : ""}" data-action="stockFilter" data-v="${v}">${t}</button>`).join("")}</div>
          <button class="btn">📋 นับสต็อก</button><button class="btn">+ เพิ่มสินค้า</button>
          ${S.stockFilter === "low" ? `<button class="btn primary" data-action="toast" data-msg="สร้างใบสั่งซื้อ ${low} รายการแล้ว (ตัวอย่าง)">🛒 สร้างใบสั่งซื้อทั้งหมด</button>` : ""}
        </div>
        <div class="table-wrap"><table class="table rtable">
          <thead><tr><th>รหัส</th><th>สินค้า</th><th>ประเภท</th><th>สถานะ</th><th class="r">คงเหลือ</th><th class="r">ขั้นต่ำ–สูงสุด</th><th class="r">ควรสั่ง</th><th></th></tr></thead>
          <tbody>${rows.slice(0, 300).map((s) => {
            const need = s.qty < s.min ? s.max - s.qty : 0;
            return `<tr><td class="faint">${s.code}${S.branch === "ALL" ? `<div>${s.br}</div>` : ""}</td><td><b>${s.name}</b></td><td>${s.cat}</td><td>${pill(stockState(s))}</td><td class="r num"><b>${s.qty}</b> ${s.unit}</td><td class="r num faint">${s.min}–${s.max}</td><td class="r num">${need ? `<b>${need}</b> ${s.unit}` : "—"}</td><td class="r"><button class="btn sm ghost">แก้ไข</button></td></tr>`;
          }).join("") || `<tr><td colspan="8"><div class="empty">🎉 ไม่มีรายการในกลุ่มนี้</div></td></tr>`}</tbody>
        </table></div>
      </div></div>`;
  };

  // ---------- รออนุมัติ (ลา + เงินเดือน รวมที่เดียว) ----------
  PAGES.approvals = () => {
    const mine = D.leaves.filter((l) => S.branch === "ALL" || l.branch === S.branch);
    const pend = mine.filter((l) => l.status === "pending");
    const list = mine.filter((l) => (S.leaveTab === "pending" ? l.status === "pending" : l.status !== "pending"));
    return `
      <div class="tabs">
        <button class="${S.apTab === "leave" ? "on" : ""}" data-action="apTab" data-v="leave">คำร้องลา / สลับวัน ${pend.length ? `<span class="count">${pend.length}</span>` : ""}</button>
        <button class="${S.apTab === "payroll" ? "on" : ""}" data-action="apTab" data-v="payroll">ค่าคอม / เงินเดือน <span class="count">1</span></button>
      </div>
      ${S.apTab === "leave" ? `
        <div class="seg" style="margin-bottom:16px"><button class="${S.leaveTab === "pending" ? "on" : ""}" data-action="leaveTab" data-v="pending">รออนุมัติ (${pend.length})</button><button class="${S.leaveTab === "done" ? "on" : ""}" data-action="leaveTab" data-v="done">ตัดสินแล้ว</button></div>
        <div class="stack">${list.map((l) => `
          <div class="card"><div class="card-b row" style="align-items:flex-start">
            <div class="avatar">${l.who.slice(0, 1)}</div>
            <div style="flex:1;min-width:220px">
              <div class="row" style="gap:8px"><b>${l.who}</b><span class="faint">${l.branch}</span>${pill(LEAVE[l.status])}</div>
              <div style="margin-top:4px"><b>${l.type}</b> · ${l.from}${l.to !== l.from ? " – " + l.to : ""}</div>
              <div class="muted">“${esc(l.reason)}”</div>
            </div>
            ${l.status === "pending" ? `<div class="row"><button class="btn danger-text" data-action="leave" data-v="${l.id}" data-s="rejected">ไม่อนุมัติ</button><button class="btn ok" data-action="leave" data-v="${l.id}" data-s="approved">✓ อนุมัติ</button></div>` : ""}
          </div></div>`).join("") || `<div class="card"><div class="empty"><div class="big">🎉</div>ไม่มีคำร้องค้าง</div></div>`}</div>` : `
        <div class="card"><div class="card-h"><h3>ค่าคอมสะสมจากระบบเดิม · 27 ส.ค. – ${thd(D.today)} · ทุกสาขา</h3><div class="right">${pill(["รอ HR อนุมัติ", "warn"])}</div></div>
        <div class="card-b"><div class="table-wrap"><table class="table rtable">
          <thead><tr><th>พนักงาน</th><th class="r">เงินเดือน</th><th class="r">ค่าคอม</th><th class="r">หักมาสาย</th><th class="r">รับสุทธิ</th></tr></thead>
          <tbody>${D.payroll.map((p) => `<tr><td>${p.name}</td><td class="r num faint">${p.base ? baht(p.base) : "ยังไม่ตั้ง"}</td><td class="r num">${baht(p.comm)}</td><td class="r num ${p.late ? "down" : "faint"}">${p.late ? "−" + baht(p.late) : "—"}</td><td class="r num"><b>${baht(p.net)}</b></td></tr>`).join("")}
          <tr><td><b>รวม</b></td><td class="r num">${baht(D.payroll.reduce((a, b) => a + b.base, 0))}</td><td class="r num">${baht(D.payroll.reduce((a, b) => a + b.comm, 0))}</td><td class="r num down">−${baht(D.payroll.reduce((a, b) => a + b.late, 0))}</td><td class="r num"><b>${baht(D.payroll.reduce((a, b) => a + b.net, 0))}</b></td></tr></tbody>
        </table></div>
        <div class="callout warn mt">⚠️ ระบบเดิมยังไม่ได้ตั้งเงินเดือนฐานและยังไม่มีข้อมูลลงเวลา ตัวเลขนี้จึงเป็นค่าคอมอย่างเดียว</div>
        <div class="callout info mt">ℹ️ ตรวจยอดแล้วกดอนุมัติ ระบบจะล็อกงวดนี้และส่งสลิปให้พนักงานทาง LINE</div>
        <div class="row end mt"><button class="btn">⬇ ส่งออก Excel</button><button class="btn primary" data-action="confirmPayroll">อนุมัติเงินเดือนงวดนี้</button></div>
        </div></div>`}`;
  };

  // ---------- กำไร-ขาดทุน ----------
  PAGES.finance = () => {
    const mon = S.finMonth || D.today.slice(0, 7);
    const EX = { RENT: "rent", SALARY: "salary", PRODUCT: "product", SUPPLIES: "product", COMMISSION: "comm" };
    const codes = [...new Set([...D.billsIn().map((b) => b.br), ...D.expenses.map((e) => e.br)])];
    const rows = codes.map((code) => {
      const r = { code, branch: brName(code), rev: 0, comm: 0, salary: 0, product: 0, rent: 0, other: 0, nExp: 0 };
      D.billsIn().forEach((b) => { if (b.br === code && b.paid && b.date.startsWith(mon)) r.rev += b.total; });
      D.expenses.forEach((e) => { if (e.br === code && e.period === mon) { r[EX[e.cat] || "other"] += e.amt; r.nExp++; } });
      const cost = r.comm + r.salary + r.product + r.rent + r.other; return { ...r, cost, profit: r.rev - cost };
    }).filter((r) => r.rev || r.cost).sort((a, b) => b.rev - a.rev);
    const noExp = rows.filter((r) => !r.nExp).map((r) => r.code);
    const [yy, mm] = mon.split("-").map(Number);
    const T = rows.reduce((a, r) => ({ rev: a.rev + r.rev, cost: a.cost + r.cost, profit: a.profit + r.profit }), { rev: 0, cost: 0, profit: 0 });
    return `
      <div class="row" style="justify-content:space-between;margin-bottom:16px">
        <div class="row"><button class="btn sm" data-action="finMonth" data-v="-1">‹</button><b style="font-size:18px">${["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"][mm - 1]} ${yy + 543}</b><button class="btn sm" data-action="finMonth" data-v="1">›</button></div>
        <button class="btn primary">+ บันทึกค่าใช้จ่าย</button>
      </div>
      <div class="grid g-3">
        <div class="card kpi"><div class="label">รายได้</div><div class="value num">฿${baht(T.rev)}</div></div>
        <div class="card kpi"><div class="label">ต้นทุน + ค่าใช้จ่าย</div><div class="value num">฿${baht(T.cost)}</div><div class="faint">ค่าคอม · เงินเดือน · สินค้า · ค่าเช่า · อื่น ๆ</div></div>
        <div class="card kpi"><div class="label">กำไรสุทธิ</div><div class="value num up">฿${baht(T.profit)}</div><div class="faint">${T.rev ? Math.round((T.profit / T.rev) * 100) : 0}% ของรายได้</div></div>
      </div>
      ${noExp.length ? `<div class="callout warn mt">⚠️ สาขา ${noExp.join(", ")} ยังไม่มีค่าใช้จ่ายในเดือนนี้เลย กำไรจึงสูงเกินจริง · ระบบเดิมยังไม่ได้ดึงค่าคอม/เงินเดือนเข้ามาเป็นต้นทุน</div>` : ""}
      <div class="card mt"><div class="card-b table-wrap"><table class="table rtable">
        <thead><tr><th>สาขา</th><th class="r">รายได้</th><th class="r">ค่าคอม</th><th class="r">เงินเดือน</th><th class="r">สินค้าที่ใช้</th><th class="r">ค่าเช่า</th><th class="r">อื่น ๆ</th><th class="r">กำไร</th><th class="r">%</th></tr></thead>
        <tbody>${rows.length ? "" : `<tr><td colspan="9"><div class="empty">ไม่มีข้อมูลเดือนนี้</div></td></tr>`}${rows.map((r) => `<tr><td><b>${r.branch}</b></td><td class="r num">${baht(r.rev)}</td><td class="r num faint">${baht(r.comm)}</td><td class="r num faint">${baht(r.salary)}</td><td class="r num faint">${baht(r.product)}</td><td class="r num faint">${baht(r.rent)}</td><td class="r num faint">${baht(r.other)}</td><td class="r num"><b class="${r.profit >= 0 ? "up" : "down"}">${baht(r.profit)}</b></td><td class="r num">${r.rev ? Math.round((r.profit / r.rev) * 100) + "%" : "-"}</td></tr>`).join("")}</tbody>
      </table></div></div>
      <div class="faint mt">ค่าคอม เงินเดือน และสินค้าที่ใช้ ดึงจากระบบอัตโนมัติ · ค่าเช่าและค่าใช้จ่ายอื่นกรอกเอง</div>`;
  };

  // ---------- ช่าง: ลงเวลา ----------
  PAGES.clock = () => `
    <div class="grid g-2">
      <div class="card"><div class="clock">
        <div class="faint">พุธ 16 ธันวาคม 2569 · กะ 09:00–20:45</div>
        <div class="time num">${S.clockedIn ? "14:19" : "08:52"}</div>
        <div style="margin:8px 0 20px">${S.clockedIn ? pill(["เข้างานแล้ว 08:52 · ตรงเวลา", "ok"]) : pill(["ยังไม่ได้ลงเวลา", "muted"])}</div>
        <div class="row" style="justify-content:center;margin-bottom:16px"><span class="pill ok">📍 อยู่ในร้าน (45 ม.)</span><span class="pill ok">📷 กล้องพร้อม</span></div>
        <button class="btn ${S.clockedIn ? "" : "primary"} xl" data-action="clock">${S.clockedIn ? "📷 ถ่ายเซลฟี่ & ออกงาน" : "📷 ถ่ายเซลฟี่ & เข้างาน"}</button>
        <div class="faint mt">กดปุ่มเดียว ระบบถ่ายรูปและเช็กพิกัดให้อัตโนมัติ</div>
      </div></div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>คิวของฉันวันนี้</h3><div class="right"><a href="#/myqueue" class="faint">ดูทั้งหมด →</a></div></div><div class="card-b">
          ${D.appts.filter((a) => a.stylist === myName()).map((a) => `<div class="todo"><span class="num" style="width:50px;font-weight:600">${hhmm(a.start)}</span><div><div class="t">${custOr(a.cust).name}</div><div class="faint">${esc(a.svc)}</div></div><span style="margin-left:auto">${pill(APPT[a.status])}</span></div>`).join("")}
        </div></div>
        <div class="card kpi"><div class="label">คอมเดือนนี้ (ถึงวันนี้)</div><div class="value num">฿38,367</div><a href="#/mycomm">ดูรายละเอียด →</a></div>
      </div>
    </div>`;

  PAGES.myqueue = () => `<div class="card"><div class="card-b">${D.appts.filter((a) => a.stylist === myName()).map((a) => `<div class="todo"><span class="num" style="width:110px;font-weight:600">${hhmm(a.start)}–${hhmm(a.end)}</span><div><div class="t">${custOr(a.cust).name}</div><div class="faint">${esc(a.svc)}${custOr(a.cust).note ? " · ⚠️ " + esc(custOr(a.cust).note) : ""}</div></div><span style="margin-left:auto">${pill(APPT[a.status])}</span></div>`).join("")}</div></div>`;

  PAGES.mycomm = () => `
    <div class="grid g-3">
      <div class="card kpi"><div class="label">วันนี้</div><div class="value num">฿1,240</div><div class="faint">2 บิล</div></div>
      <div class="card kpi"><div class="label">งวดนี้ (26 พ.ย. – วันนี้)</div><div class="value num">฿38,367</div><div class="delta up">▲ 8% จากงวดก่อน</div></div>
      <div class="card kpi"><div class="label">คาดว่าได้รับสุทธิ</div><div class="value num">฿53,367</div><div class="faint">รวมเงินเดือน · ไม่มีหักสาย</div></div>
    </div>
    <div class="card mt"><div class="card-h"><h3>คอมรายบิล</h3><span class="hint">ตรวจสอบย้อนหลังได้ทุกบิล</span></div><div class="card-b table-wrap"><table class="table rtable">
      <thead><tr><th>วันที่</th><th>ลูกค้า</th><th>บริการ</th><th>บทบาท</th><th class="r">ยอดบิล</th><th class="r">คอม</th></tr></thead>
      <tbody>
        <tr><td>16/12 10:30</td><td>คุณอุ๋ม</td><td>ทำสี</td><td>ช่างหลัก</td><td class="r num">1,200</td><td class="r num"><b>180</b></td></tr>
        <tr><td>16/12 09:30</td><td>คุณกุ้ง</td><td>ทำสี + ยืดดัด</td><td>ช่างหลัก</td><td class="r num">5,300</td><td class="r num"><b>1,060</b></td></tr>
        <tr><td>15/12 13:00</td><td>คุณปุ้ย</td><td>ดัดวอลลุ่ม + แชมพู</td><td>ช่างหลัก + ขายสินค้า</td><td class="r num">2,950</td><td class="r num"><b>570</b></td></tr>
      </tbody></table></div></div>`;

  PAGES.leave = () => `
    <div class="grid g-2">
      <div class="card"><div class="card-h"><h3>ส่งคำร้องใหม่</h3></div><div class="card-b">
        <div class="field"><label>ประเภท</label><div class="seg"><button class="on">ลาหยุด</button><button>สลับวันหยุด</button><button>ไปช่วยสาขา</button><button>อบรม</button></div></div>
        <div class="grid g-2"><div class="field"><label>ตั้งแต่</label><input class="input" type="date" value="2026-12-22"></div><div class="field"><label>ถึง</label><input class="input" type="date" value="2026-12-22"></div></div>
        <div class="field"><label>เหตุผล</label><input class="input" placeholder="เช่น ไปธุระที่บ้าน"></div>
        <div class="callout info">วันที่ 22 ธ.ค. คุณมีคิวลูกค้า 2 คิว ระบบจะแจ้งแอดมินให้ย้ายคิวเมื่ออนุมัติ</div>
        <button class="btn primary block mt" data-action="toast" data-msg="ส่งคำร้องให้หัวหน้าแล้ว (ตัวอย่าง)">ส่งคำร้อง</button>
      </div></div>
      <div class="card"><div class="card-h"><h3>คำร้องของฉัน</h3><span class="hint">โควตาลาเหลือ 4 วัน</span></div><div class="card-b">
        <div class="todo"><div><div class="t">สลับวันหยุด · 09/12</div><div class="faint">มาทำงานแทนวันที่ 10/12</div></div><span style="margin-left:auto">${pill(LEAVE.approved)}</span></div>
        <div class="todo"><div><div class="t">ลาหยุด · 28/11</div><div class="faint">ลาป่วย</div></div><span style="margin-left:auto">${pill(LEAVE.approved)}</span></div>
      </div></div>
    </div>`;

  // ---------- drawers / modals ----------
  function apptDrawer(id) {
    return () => {
      const a = D.appts.find((x) => x.id === id), c = custOr(a.cust);
      const primary = { booked: ["เช็กอิน ลูกค้ามาแล้ว", "checkin"], in: ["ทำเสร็จ ไปปิดบิล", "toPos"], done: ["ไปปิดบิล", "toPos"], noshow: ["นัดใหม่", "close"] }[a.status];
      return `<div class="overlay" data-action="close"><div class="drawer" data-stop>
        <div class="drawer-h"><h3>${c.name}</h3>${pill(APPT[a.status])}<button class="btn ghost" style="margin-left:auto" data-action="close">✕</button></div>
        <div class="drawer-b">
          <dl class="dl"><dt>เวลา</dt><dd>${hhmm(a.start)}–${hhmm(a.end)}</dd><dt>บริการ</dt><dd>${a.svc}</dd><dt>ช่าง</dt><dd>${sty(a.stylist).nick}</dd><dt>ช่องทาง</dt><dd>${a.channel}</dd><dt>โทร</dt><dd>${c.phone}</dd><dt>แต้ม</dt><dd>${c.points}</dd></dl>
          ${c.note ? `<div class="callout warn mt">📌 ${esc(c.note)}</div>` : ""}
        </div>
        <div class="drawer-f"><button class="btn primary xl" style="flex:1" data-action="${primary[1]}" data-v="${a.id}">${primary[0]}</button>
          <details style="position:relative"><summary class="btn" style="list-style:none;min-height:60px">⋯</summary>
            <div class="card" style="position:absolute;bottom:64px;right:0;min-width:180px;padding:6px">
              <button class="nav-item">✏️ แก้ไขคิว</button><button class="nav-item">🔁 เลื่อนนัด</button><button class="nav-item" data-action="noshow" data-v="${a.id}">🚫 ลูกค้าไม่มา</button><button class="nav-item" style="color:var(--bad)">ยกเลิกคิว</button>
            </div></details></div>
      </div></div>`;
    };
  }
  const confirmModal = (title, body, okLabel, onOk) => () => `<div class="modal-wrap" data-action="closeModal"><div class="modal" data-stop>
      <h3>${title}</h3><p class="muted">${body}</p>
      <div class="row end"><button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary" data-action="${onOk}">${okLabel}</button></div></div></div>`;
  // ---------- ลงทะเบียนลูกค้าใหม่ (ช่องข้อมูลอ้างอิงจากระบบเดิม: เบอร์ ชื่อ ชื่อเล่น เบอร์สำรอง + แบบประเมินส่วนลูกค้ากรอก + PDPA) ----------
  const NC0 = () => ({ phone: "", phone2: "", name: "", nick: "", source: "", sourceOther: "", allergy: "", allergyNote: "", member: "", note: "", pdpa: false, from: "pos", err: "" });
  const ncOpts = (key, list) => `<div class="chips">${list.map(([v, t]) => `<button type="button" class="chip ${S.nc[key] === v ? "on" : ""}" data-action="ncPick" data-k="${key}" data-v="${v}">${t}</button>`).join("")}</div>`;
  const ncModal = () => {
    const n = S.nc, digits = n.phone.replace(/\D/g, "");
    return `<div class="modal-wrap" data-action="closeModal"><div class="modal wide" data-stop>
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3 style="margin:0">ลงทะเบียนลูกค้าใหม่</h3><div class="faint">ช่องที่มี * ต้องกรอก · ใช้เวลาไม่ถึง 1 นาที</div></div><button class="btn ghost" data-action="closeModal" aria-label="ปิด">✕</button></div>
      ${n.err ? `<div class="callout bad mt">⚠️ ${n.err}</div>` : ""}
      <div class="nc-sec">ข้อมูลติดต่อ</div>
      <div class="grid g-2">
        <div class="field"><label>เบอร์โทร * <span class="faint">(${digits.length}/10)</span></label><input class="input lg" inputmode="tel" maxlength="12" placeholder="08x-xxx-xxxx" value="${esc(n.phone)}" data-nc="phone"></div>
        <div class="field"><label>ชื่อลูกค้า *</label><input class="input lg" placeholder="ชื่อ-นามสกุล หรือชื่อที่ใช้เรียก" value="${esc(n.name)}" data-nc="name"></div>
        <div class="field"><label>ชื่อเล่น</label><input class="input" placeholder="เช่น มิ้นท์ / เจ / คุณแอน" value="${esc(n.nick)}" data-nc="nick"></div>
        <div class="field"><label>เบอร์สำรอง</label><input class="input" inputmode="tel" placeholder="ไม่บังคับ" value="${esc(n.phone2)}" data-nc="phone2"></div>
      </div>
      <div class="nc-sec">รู้จักร้านจาก</div>
      ${ncOpts("source", [["facebook", "Facebook"], ["tiktok", "TikTok"], ["line", "LINE"], ["referral", "คนรู้จักแนะนำ"], ["walkin", "Walk-in"], ["other", "อื่น ๆ"]])}
      ${n.source === "other" ? `<input class="input mt" placeholder="ระบุช่องทาง" value="${esc(n.sourceOther)}" data-nc="sourceOther">` : ""}
      <div class="nc-sec">ประวัติแพ้สารเคมี</div>
      ${ncOpts("allergy", [["none", "ไม่มี"], ["yes", "เคยแพ้ (ระบุ)"]])}
      ${n.allergy === "yes" ? `<input class="input mt" placeholder="เช่น แพ้แอมโมเนีย / แพ้ยาย้อม" value="${esc(n.allergyNote)}" data-nc="allergyNote">` : ""}
      <div class="nc-sec">สนใจสมัคร MINDHAIR MEMBERSHIP</div>
      ${ncOpts("member", [["no", "ไม่สนใจ"], ["yes", "สนใจ"]])}
      <div class="field mt"><label>หมายเหตุสำหรับช่าง</label><input class="input" placeholder="เช่น ชอบช่างเปิ้ล / มา 2 คน" value="${esc(n.note)}" data-nc="note"></div>
      <label class="check"><input type="checkbox" data-nc="pdpa" ${n.pdpa ? "checked" : ""}><span><b>ลูกค้ายินยอมให้ร้านเก็บข้อมูล (PDPA)</b><br><span class="faint">ให้ลูกค้าอ่านและติ๊กเอง ไม่ติ๊กไว้ล่วงหน้า</span></span></label>
      <div class="row end mt"><button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="ncSave">${n.from === "pos" ? "ลงทะเบียน & เปิดบิล" : "ลงทะเบียนลูกค้า"}</button></div>
    </div></div>`;
  };

  const couponModal = () => `<div class="modal-wrap" data-action="closeModal"><div class="modal" data-stop>
      <h3>ใช้คูปอง / แลกแต้ม</h3><p class="faint">ลูกค้ามี ${cust(S.posCust).points} แต้ม</p>
      ${[["คูปอง 50 บาท", 50, 10], ["คูปอง 200 บาท", 200, 30], ["NEWMEMBER20 ลด 20%", 240, 0]].map(([n, v, p]) => `<button class="check" style="width:100%;margin-bottom:8px;background:none;text-align:left" data-action="useCoupon" data-n="${n}" data-v="${v}"><span style="flex:1"><b>${n}</b><br><span class="faint">${p ? `ใช้ ${p} แต้ม` : "โค้ดโปรโมชัน"}</span></span><b class="up">−฿${v}</b></button>`).join("")}
      <div class="row end"><button class="btn" data-action="closeModal">ปิด</button></div></div></div>`;

  // ---------- toast ----------
  let tt;
  function toast(msg) {
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg; document.body.appendChild(el);
    clearTimeout(tt); tt = setTimeout(() => el.remove(), 2600);
  }

  // ---------- events ----------
  const A = {
    nav: () => $("#shell").classList.toggle("nav-open"),
    range: (d) => { S.range = d.v; render(); },
    pickAppt: (d) => { const a = D.appts.find((x) => x.id === d.v); S.posAppt = a.id; S.posCust = a.cust; S.posStylist = a.stylist; S.cart = []; S.pay = null; S.coupon = null; S.pdpa = false; render(); },
    walkin: () => { S.posAppt = null; S.posCust = null; S.cart = []; S.pay = null; S.coupon = null; render(); setTimeout(() => $("#phone")?.focus(), 0); },
    clearCust: () => A.walkin(),
    findCust: () => {
      const v = ($("#phone")?.value || "").replace(/\D/g, "");
      if (v.length < 4) return toast("ใส่เบอร์ 10 หลัก หรือ 4 ตัวท้าย");
      // เบอร์ในต้นแบบถูกปิดกลาง (081-xxx-1370) จึงเทียบ 3 ตัวหน้า + 4 ตัวท้าย
      const hit = (x) => { const p = x.phone.replace(/[^\dx]/g, ""); return v.length === 10 ? p.startsWith(v.slice(0, 3)) && p.endsWith(v.slice(-4)) : p.endsWith(v); };
      const c = D.customers.find(hit);
      if (c) { S.posCust = c.id; render(); return; }
      if (v.length === 10) { S.nc = { ...NC0(), phone: v.replace(/(\d{3})(\d{3})(\d{4})/, "$1-$2-$3") }; S.modal = ncModal; render(); toast(`ไม่พบเบอร์ ${v} ในระบบ · ลงทะเบียนลูกค้าใหม่ได้เลย`); }
      else toast("ไม่พบ 4 ตัวท้ายนี้ · ใส่เบอร์ให้ครบ 10 หลักเพื่อลงทะเบียนใหม่");
    },
    newCust: (d) => { const ph = ($("#phone")?.value || "").replace(/\D/g, ""); S.nc = { ...NC0(), from: d.from || "pos", phone: ph.length === 10 ? ph.replace(/(\d{3})(\d{3})(\d{4})/, "$1-$2-$3") : "" }; S.modal = ncModal; render(); setTimeout(() => $(`[data-nc="${S.nc.phone ? "name" : "phone"}"]`)?.focus(), 0); },
    ncPick: (d) => { S.nc[d.k] = S.nc[d.k] === d.v ? "" : d.v; render(); },
    ncSave: () => {
      const n = S.nc, digits = n.phone.replace(/\D/g, "");
      n.err = digits.length !== 10 ? "เบอร์โทรต้องมี 10 หลัก" : !n.name.trim() ? "กรุณากรอกชื่อลูกค้า" : "";
      if (!n.err && D.customers.some((x) => { const p = x.phone.replace(/[^\dx]/g, ""); return p.startsWith(digits.slice(0, 3)) && p.endsWith(digits.slice(-4)); })) n.err = "เบอร์นี้อาจมีในระบบแล้ว ลองค้นหาด้วย 4 ตัวท้ายก่อน";
      if (n.err) { render(); return; }
      const max = D.customers.reduce((m, x) => Math.max(m, parseInt(x.id.slice(1)) || 0), 0);
      const id = "C" + String(max + 1).padStart(5, "0");
      const name = n.name.trim().startsWith("คุณ") ? n.name.trim() : "คุณ" + n.name.trim();
      const notes = [n.allergy === "yes" ? "แพ้: " + (n.allergyNote || "ไม่ระบุ") : "", n.note].filter(Boolean).join(" · ");
      D.customers.unshift({ id, name: name + (n.nick ? ` (${n.nick})` : ""), phone: `${digits.slice(0, 3)}-xxx-${digits.slice(-4)}`, points: 0, bills: 0, last: "-", branch: S.branch === "ALL" ? "NGW" : S.branch, tier: "ใหม่", pdpa: n.pdpa, note: notes, spend: 0 });
      S.modal = null;
      if (n.from === "pos") { S.posCust = id; S.pdpa = n.pdpa; } else { S.custSel = id; S.custQ = ""; S.custFilter = "all"; S.custPage = 0; }
      render(); toast(`✓ ลงทะเบียนแล้ว รหัส #${id.slice(1)} (ทดลอง ไม่บันทึกลงระบบจริง)`);
    },
    cat: (d) => { S.posCat = d.v; render(); },
    add: (d) => { const it = D.serviceCats.flatMap((c) => c.items).find((x) => x.id === d.v); const ex = S.cart.find((l) => l.id === it.id); ex ? ex.qty++ : S.cart.push({ ...it, qty: 1 }); render(); },
    rm: (d) => { S.cart.splice(+d.v, 1); if (!S.cart.length) S.pay = null; render(); },
    pay: (d) => { S.pay = d.v; render(); },
    coupon: () => { S.modal = couponModal; render(); },
    useCoupon: (d) => { S.coupon = { name: d.n, v: +d.v }; S.modal = null; render(); },
    unCoupon: () => { S.coupon = null; render(); },
    checkout: () => { const c = cust(S.posCust); const t = S.cart.reduce((a, b) => a + b.price * b.qty, 0) - (S.coupon?.v || 0); if (S.posAppt) D.appts.find((a) => a.id === S.posAppt).status = "paid"; c.points += Math.floor(t / 200); toast(`✓ ปิดบิล ฿${baht(t)} แล้ว · ${c.name} ได้ +${Math.floor(t / 200)} แต้ม · ตัดสต็อกแล้ว`); A.walkin(); },
    custFilter: (d) => { S.custFilter = d.v; render(); },
    custSel: (d) => { S.custSel = d.v; render(); },
    custPage: (d) => { S.custPage = +d.v; render(); window.scrollTo(0, 0); },
    custGo: (d) => { S.drawer = null; S.custSel = d.v; S.custQ = d.v; S.custFilter = "all"; S.custPage = 0; location.hash = "#/customers"; render(); },
    posView: (d) => { S.posView = d.v; render(); },
    toHist: () => { S.posView = "history"; S.histRange = "unpaid"; S.histPage = 0; if (location.hash !== "#/pos") location.hash = "#/pos"; render(); },
    histRange: (d) => { S.histRange = d.v; S.histPage = 0; render(); },
    histPage: (d) => { S.histPage = +d.v; render(); window.scrollTo(0, 0); },
    openBill: (d) => { S.drawer = billDrawer(d.v); render(); },
    finMonth: (d) => { const [y, m] = (S.finMonth || D.today.slice(0, 7)).split("-").map(Number); const t = new Date(y, m - 1 + +d.v, 1); S.finMonth = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`; render(); },
    stockFilter: (d) => { S.stockFilter = d.v; render(); },
    apTab: (d) => { S.apTab = d.v; render(); },
    leaveTab: (d) => { S.leaveTab = d.v; render(); },
    leave: (d) => { const l = D.leaves.find((x) => x.id === d.v); l.status = d.s; toast(d.s === "approved" ? `อนุมัติคำร้องของ ${l.who} แล้ว` : `ไม่อนุมัติคำร้องของ ${l.who}`); render(); },
    confirmPayroll: () => { S.modal = confirmModal("อนุมัติเงินเดือนงวดนี้?", `${D.payroll.length} คน · รวม ฿${baht(D.payroll.reduce((a, b) => a + b.net, 0))} · อนุมัติแล้วงวดนี้จะถูกล็อก แก้ไขไม่ได้`, "ยืนยันอนุมัติ", "payrollOk"); render(); },
    payrollOk: () => { S.modal = null; toast("อนุมัติเงินเดือนแล้ว (ตัวอย่าง)"); render(); },
    clock: () => { S.clockedIn = !S.clockedIn; toast(S.clockedIn ? "เข้างาน 08:52 · ตรงเวลา" : "ออกงานแล้ว"); render(); },
    openAppt: (d) => { S.drawer = apptDrawer(d.v); render(); },
    newAppt: () => toast("แตะช่องว่างในตารางช่างเพื่อจอง (ตัวอย่าง)"),
    checkin: (d) => { D.appts.find((a) => a.id === d.v).status = "in"; S.drawer = null; toast("เช็กอินแล้ว · ลูกค้าเข้าคิวหน้า POS"); render(); },
    noshow: (d) => { D.appts.find((a) => a.id === d.v).status = "noshow"; S.drawer = null; render(); },
    toPos: (d) => { S.drawer = null; location.hash = "#/pos"; A.pickAppt(d); },
    close: () => { S.drawer = null; render(); },
    closeModal: () => { S.modal = null; render(); },
    toast: (d) => toast(d.msg),
  };

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-action]");
    if (!t) return;
    const stop = e.target.closest("[data-stop]");
    if (stop && !stop.contains(t)) return;
    if (stop && t.contains(stop)) return; // คลิกในกล่อง ไม่ปิด overlay
    if (t.tagName === "A") e.preventDefault();
    A[t.dataset.action]?.(t.dataset);
  });
  document.addEventListener("change", (e) => {
    const k2 = e.target.dataset.change; if (!k2) return;
    if (k2 === "role") { S.role = e.target.value; S.branch = ROLES[S.role].branch; location.hash = "#/" + HOME[S.role]; render(); return; }
    if (k2 === "pdpa") S.pdpa = e.target.checked; else S[k2] = e.target.value;
    if (k2 === "branch") { S.histPage = 0; S.custPage = 0; S.custSel = null; S.posAppt = null; S.posStylist = ""; }
    render();
  });
  document.addEventListener("input", (e) => {
    const nk = e.target.dataset.nc;
    if (nk && S.nc) { if (nk === "pdpa") S.nc.pdpa = e.target.checked; else S.nc[nk] = e.target.value; if (nk === "phone") { const l = e.target.closest(".field")?.querySelector("label .faint"); if (l) l.textContent = `(${e.target.value.replace(/\D/g, "").length}/10)`; } return; }
    const k2 = e.target.dataset.input; if (!k2 || k2 === "phone") return;
    S[k2] = e.target.value; if (k2 === "histQ") S.histPage = 0; if (k2 === "custQ") { S.custPage = 0; S.custSel = null; } const pos = e.target.selectionStart; render();
    const el = document.querySelector(`[data-input="${k2}"]`); el.focus(); el.setSelectionRange(pos, pos);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "phone") A.findCust();
    if (e.key === "Escape" && (S.drawer || S.modal)) { S.drawer = null; S.modal = null; render(); }
  });
  window.addEventListener("hashchange", () => { $("#shell")?.classList.remove("nav-open"); render(); window.scrollTo(0, 0); });
  // มือถือ: ตารางแสดงเป็นการ์ด ใส่ชื่อคอลัมน์ให้แต่ละช่อง
  new MutationObserver(() => {
    for (const c of document.querySelectorAll(".rtable td:not([data-l])")) {
      let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan;
      const th = c.closest("table").tHead?.rows[0]?.cells[i];
      c.dataset.l = th ? th.textContent : "";
    }
  }).observe(document.body, { childList: true, subtree: true });
  // ลิงก์ตรงตามตำแหน่ง เช่น index.html?role=stylist
  const qRole = new URLSearchParams(location.search).get("role");
  if (ROLES[qRole]) { S.role = qRole; S.branch = ROLES[qRole].branch; }
  render();
})();
