// Mind Hair ERP — ต้นแบบ UX/UI ใหม่ (ทำงานในเบราว์เซอร์อย่างเดียว ไม่บันทึกข้อมูลจริง)
(() => {
  const D = window.DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const baht = (n) => Number(n).toLocaleString("th-TH", { maximumFractionDigits: 2 });
  const k = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + "k" : String(n));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const WALK = { id: null, name: "ลูกค้า Walk-in", phone: "-", points: 0, bills: 0, tier: "ทั่วไป", pdpa: true, note: "" };
  const cust0 = (id) => (id ? (D.custById ? D.custById(id) : D.customers.find((c) => c.id === id)) : undefined);
  // ผู้ทดสอบที่ดูในมุมช่าง/ผู้ช่วย เห็นชื่อ/เบอร์ลูกค้าแบบปิดบางส่วนเหมือนช่างจริง
  const maskC = (c) => { const n = String(c.name || ""), m = n.match(/^(คุณ)?(.)/), d = String(c.phone || "").replace(/\D/g, ""); return { ...c, name: m ? (m[1] || "คุณ") + m[2] + "***" : n, phone: d.length >= 7 ? d.slice(0, 3) + "-xxx-" + d.slice(-4) : c.phone }; };
  const cust = (id) => { const c = cust0(id); return c && window.MH_USER && window.MH_USER.role === "tester" && ["stylist", "assistant"].includes(S.role) ? maskC(c) : c; };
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
  // ตามที่เจ้าของกำหนด: เจ้าของ/ผู้บริหาร/HR เห็นทุกเมนู (ผู้บริหารกำหนดสิทธิ์ไม่ได้)
  // ช่าง (ค่าคอม % ตั้งได้รายคน) กับ ผู้ช่วย (5%) เห็นเฉพาะข้อมูลของตัวเอง
  const ROLES = {
    owner: { name: "เจ้าของ", who: "Owner", branch: "ALL", all: true },
    exec: { name: "ผู้บริหาร", who: "ผู้บริหาร", branch: "ALL", all: true },
    hr: { name: "ฝ่ายบุคคล (HR)", who: "HR", branch: "ALL", all: true },
    account: { name: "บัญชี", who: "บัญชี", branch: "ALL", all: true },
    manager: { name: "ผู้จัดการสาขา", who: "ผู้จัดการ NGW", branch: "NGW" },
    central: { name: "รหัสกลางหน้าร้าน", who: "หน้าร้าน NGW", branch: "NGW" },
    admin: { name: "แอดมิน", who: "แอดมิน", branch: "ALL", all: true },
    stylist: { name: "ช่าง", who: "ช่าง (ตัวอย่าง)", branch: "NGW", staff: "ช่าง" },
    assistant: { name: "ผู้ช่วยช่าง", who: "ผู้ช่วย (ตัวอย่าง)", branch: "NGW", staff: "ผู้ช่วย" },
    tester: { name: "ทดสอบ (ดูทุกตำแหน่ง)", who: "ผู้ทดสอบ", branch: "ALL", all: true },
  };
  const isStaff = () => !!ROLES[S.role].staff;
  const NAV = [
    { group: "หน้าร้าน", items: [
      { id: "pos", ico: "🧾", label: "POS ลงยอด" },
      { id: "booking", ico: "📅", label: "จองคิว" },
      { id: "customers", ico: "👤", label: "ลูกค้า" },
      { id: "promo", ico: "🎉", label: "โปรโมชั่น" },
      { id: "chatbot", ico: "🤖", label: "แชทบอท" },
      { id: "feedback", ico: "📣", label: "ร้องเรียน / คำแนะนำ", badge: () => fbSeen().filter((f) => fbUnread(f)).length },
    ]},
    { group: "ของฉัน", items: [
      { id: "mycomm", ico: "💰", label: "คอมของฉัน" },
      { id: "leave", ico: "📝", label: "ลางาน" },
      { id: "clock", ico: "⏰", label: "ลงเวลาเข้า-ออก" },
      { id: "myqueue", ico: "📅", label: "คิวของฉันวันนี้" },
    ]},
    { group: "จัดการร้าน", items: [
      { id: "dashboard", ico: "📊", label: "รายงาน" },
      { id: "services", ico: "✂️", label: "บริการ & ราคา" },
      { id: "commission", ico: "💵", label: "ค่าคอมพนักงาน" },
      { id: "team", ico: "👥", label: "วันทำงานของช่าง" },
      { id: "stock", ico: "📦", label: "สต็อก", badge: () => D.stock.filter((s) => s.qty < s.min).length },
      { id: "approvals", ico: "✅", label: "คำร้องลา", badge: () => D.leaves.filter((l) => l.status === "pending").length },
      { id: "finance", ico: "📈", label: "การเงิน" },
      { id: "users", ico: "🪪", label: "บัญชีผู้ใช้ & ตำแหน่ง", badge: () => usersList().filter((u) => !u.active && !u.approved).length },
      { id: "perms", ico: "🔐", label: "สิทธิ์ตามตำแหน่ง" },
    ]},
  ];
  // สิทธิ์ตั้งต้น (เจ้าของ/HR แก้ได้ในหน้า "สิทธิ์การใช้งาน")
  const TOP = ["owner", "exec", "hr"];
  const PERM_DEFAULT = {
    pos: [...TOP, "account", "central", "stylist", "assistant"],
    booking: [...TOP, "account", "central", "admin", "stylist"],
    customers: [...TOP, "account", "admin"],
    promo: [...TOP, "account", "admin"],
    chatbot: [...TOP, "account", "central", "admin", "stylist", "assistant"],
    mycomm: ["admin", "stylist", "assistant"],
    leave: [...TOP, "account", "central", "stylist", "assistant"],
    clock: [...TOP],
    myqueue: [...TOP],
    dashboard: [...TOP, "account", "manager"],
    team: [...TOP, "manager"],
    feedback: Object.keys(ROLES),
    services: [...TOP, "account", "admin", "stylist", "assistant"],
    commission: [...TOP, "account", "central"],
    stock: [...TOP, "account", "manager", "central", "stylist", "assistant"],
    approvals: [...TOP, "central"],
    finance: [...TOP, "account"],
    perms: ["owner", "hr"],
  };
  // แก้ไขได้ (นอกเหนือจากดู): บริการ&ราคา และ % ค่าคอม
  const EDIT_DEFAULT = { services: [...TOP, "account"], commission: [...TOP, "account"], feedback: [...TOP, "admin"] };
  const PERM_LOCK = ["owner", "hr"]; // กำหนดสิทธิ์ได้
  const perms = () => D.getSet("perms2", PERM_DEFAULT);
  const can = (page, role = S.role) => role === "tester" ? true : page === "perms" || page === "users" ? PERM_LOCK.includes(role) : (perms()[page] || PERM_DEFAULT[page] || []).includes(role);
  const canEdit = (page, role = S.role) => (D.getSet("permsEdit2", EDIT_DEFAULT)[page] || []).includes(role);
  const navItems = () => NAV.flatMap((g) => g.items).filter((i) => can(i.id));
  const TITLES = {
    dashboard: "รายงาน", pos: "POS ลงยอด", promo: "โปรโมชั่น", booking: "จองคิว", customers: "ลูกค้า", stock: "สต็อก", chatbot: "แชทบอท LINE",
    approvals: "คำร้องลา", finance: "การเงิน (กำไร-ขาดทุน)", clock: "ลงเวลาเข้า-ออก", mycomm: "คอมของฉัน", myqueue: "คิวของฉันวันนี้", leave: "ลางาน",
    services: "บริการ & ราคา", feedback: "ร้องเรียน / คำแนะนำจากลูกค้า", team: "วันทำงานของช่าง · ใครมา ใครหยุด", commission: "ค่าคอมพนักงาน", perms: "สิทธิ์การใช้งานตามตำแหน่ง", users: "บัญชีผู้ใช้ & ตำแหน่ง",
  };
  const HOME_PREF = { owner: "dashboard", exec: "dashboard", hr: "approvals", account: "dashboard", manager: "dashboard", central: "pos", admin: "customers", stylist: "pos", assistant: "pos", tester: "dashboard" };
  const HOME = new Proxy({}, { get: (_, r) => (can(HOME_PREF[r], r) ? HOME_PREF[r] : (NAV.flatMap((g) => g.items).find((i) => can(i.id, r)) || { id: "clock" }).id) });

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
    if (S.loggedOut) {
      $("#app").innerHTML = `<div class="login"><div class="card login-card"><div class="brand" style="text-align:center"><div class="brand-name" style="font-size:30px">MIND HAIR</div><div class="brand-sub">SEEK YOUR STYLE</div></div>
        <h3 style="text-align:center;margin:20px 0 6px">เข้าสู่ระบบ</h3><div class="faint" style="text-align:center;margin-bottom:16px">ต้นแบบ: เลือกตำแหน่งเพื่อเข้าใช้งาน (ระบบจริงใช้รหัสพนักงาน + PIN)</div>
        ${Object.entries(ROLES).map(([r, v]) => `<button class="btn xl block" style="margin-bottom:10px" data-action="login" data-v="${r}">${v.name}</button>`).join("")}</div></div>`;
      return;
    }
    const route = (location.hash.replace("#/", "") || HOME[S.role]).split("?")[0];
    const allowed = navItems().map((i) => i.id);
    const page = allowed.includes(route) ? route : HOME[S.role];
    $("#app").innerHTML = `
      <div class="app ${page === "pos" ? "compact" : ""}" id="shell">
        ${sidebar(page)}
        <div class="main">
          <div class="demo-bar">${window.MH_USER && window.MH_USER.role === "tester" ? `🧪 <b>${esc(window.MH_USER.name || window.MH_USER.user)}</b> · ทดสอบ · ดูในมุมของ <select data-change="role">${Object.entries(ROLES).map(([r, v]) => `<option value="${r}" ${r === S.role ? "selected" : ""}>${v.name}</option>`).join("")}</select>` : window.MH_USER ? `👤 <b>${esc(window.MH_USER.name || window.MH_USER.user)}</b> · ${ROLES[S.role].name}${window.MH_USER.branch && window.MH_USER.branch !== "ALL" ? " · สาขา" + brName(window.MH_USER.branch) : ""}` : `🔍 โหมดตัวอย่าง · ดูในมุมของตำแหน่ง
            <select data-change="role">${Object.entries(ROLES).map(([r, v]) => `<option value="${r}" ${r === S.role ? "selected" : ""}>${v.name}</option>`).join("")}</select>`}
            <span style="opacity:.8">${window.MH_DRIVE ? `☁️ ฐานข้อมูล Google Drive · <b data-sync>${{ ok: "บันทึกแล้ว", saving: "กำลังบันทึก…", error: "⚠️ บันทึกไม่สำเร็จ กำลังลองใหม่" }[window.MH_SYNC_STATE]}</b>` : `💾 ข้อมูลทดลองเก็บในเครื่องนี้`} · ${window.MH_USER ? (ROLES[S.role].staff ? "ข้อมูลลูกค้าปิดบางส่วนสำหรับตำแหน่งนี้" : "ข้อมูลลูกค้าเต็ม") : "ชื่อและเบอร์ลูกค้าปิดบางส่วน"} · ไม่กระทบระบบเดิม</span>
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
        const items = g.items.filter((i) => can(i.id));
        if (!items.length) return "";
        return `<div class="nav-group"><div class="nav-label">${g.group}</div>
          ${items.map((i) => {
            const b = i.badge ? i.badge() : 0;
            return `<a class="nav-item ${i.id === page ? "active" : ""}" href="#/${i.id}" title="${i.label}"><span class="ico">${i.ico}</span><span class="lbl">${i.label}</span>${b ? `<span class="count">${b}</span>` : ""}</a>`;
          }).join("")}</div>`;
      }).join("")}
      <div class="sidebar-foot">
        <div class="me"><div class="avatar">${r.who.slice(0, 1)}</div><div class="lbl"><b>${r.who}</b><small>${r.name}</small></div></div>
        <button class="nav-item" title="ตั้งค่า" data-action="settings"><span class="ico">⚙️</span><span class="lbl">ตั้งค่า</span></button>
        <button class="nav-item" title="ออกจากระบบ" data-action="logout"><span class="ico">↩</span><span class="lbl">ออกจากระบบ</span></button>
      </div>
    </aside>`;
  }

  // แถบเมนูล่างสำหรับมือถือ: 4 เมนูหลักของตำแหน่ง + ปุ่มเมนูทั้งหมด
  function bottomNav(page) {
    const items = navItems().slice(0, 4);
    return `<nav class="bottom-nav">${items.map((i) => {
      const b = i.badge ? i.badge() : 0;
      return `<a href="#/${i.id}" class="${i.id === page ? "on" : ""}"><span class="ico">${i.ico}${b ? `<i>${b}</i>` : ""}</span>${i.label.replace(" (POS)", "").replace("POS ลงยอด", "POS").replace("ร้องเรียน / คำแนะนำ", "ร้องเรียน").replace("วันทำงานของช่าง", "ใครมา-หยุด").replace("ค่าคอมพนักงาน", "ค่าคอม").replace("ลงเวลาเข้า-ออก", "ลงเวลา").replace("คิวของฉันวันนี้", "คิวของฉัน")}</a>`;
    }).join("")}<a href="#" data-action="nav"><span class="ico">☰</span>เมนู</a></nav>`;
  }

  function branchPicker() {
    if (isStaff()) return `<span class="pill muted">สาขา${brName(S.branch === "ALL" ? "NGW" : S.branch)}</span>`;
    const list = ROLES[S.role].all ? D.branches : D.branches.filter((b) => b.code === ROLES[S.role].branch);
    return `<select class="select branch-select" data-change="branch" aria-label="เลือกสาขา">
      ${list.map((b) => `<option value="${b.code}" ${b.code === S.branch ? "selected" : ""}>📍 ${b.code === "ALL" ? b.name : `${b.name} (${b.code})`}</option>`).join("")}
    </select>`;
  }
  const myName = () => (window.MH_USER && window.MH_USER.staff) || (D.stylists.find((x) => x.role === "ช่าง" && !x.billsOnly && x.id !== "ยังไม่ระบุช่าง") || {}).id;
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
      <div class="row end mt no-print"><button class="btn" data-action="exportDash">⬇ ส่งออก Excel (ทุกบิล)</button><button class="btn" data-action="print">🖨 พิมพ์รายงาน</button></div>`;
  };

  // ---------- POS: แท็บ เปิดบิลใหม่ / ประวัติบิล ----------
  const posTabs = () => {
    const n = billsSeen().length;
    return `<div class="tabs" style="margin-bottom:14px"><button class="${S.posView === "new" ? "on" : ""}" data-action="posView" data-v="new">🧾 เปิดบิลใหม่</button><button class="${S.posView === "history" ? "on" : ""}" data-action="posView" data-v="history">📚 ประวัติบิลย้อนหลัง <span class="count">${baht(n)}</span></button></div>`;
  };
  const PER = 50;
  const meBill = () => (S.role === "assistant" ? myAssist() : myNick());
  const billsSeen = () => (isStaff() ? D.billsIn().filter((b) => b.stylist === meBill() || b.assist === meBill()) : D.billsIn());
  function histRows() {
    const q = S.histQ.trim().toLowerCase(), qd = q.replace(/\D/g, "");
    const today = D.today;
    const from = { today: today, "7d": addDays(today, -6), "30d": addDays(today, -29), all: "", unpaid: "" }[S.histRange];
    return billsSeen().filter((b) => {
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
        ${b.paid ? "" : `<div class="drawer-f" style="border-top:0;padding-bottom:0;flex-wrap:wrap"><div class="faint" style="width:100%">ปิดบิลนี้ด้วย</div>${[["CASH", "💵 เงินสด"], ["TRANSFER", "🏦 โอน"], ["CREDIT_CARD", "💳 บัตร"], ["QR", "📱 QR"]].map(([m, t]) => `<button class="btn" style="flex:1" data-action="payUnpaid" data-v="${b.no}" data-m="${m}">${t}</button>`).join("")}</div>`}
        <div class="drawer-f"><button class="btn xl" style="flex:1" data-action="printBill">🖨 พิมพ์ใบเสร็จ</button>${c ? `<button class="btn primary xl" style="flex:1" data-action="custGo" data-v="${c.id}">👤 ดูลูกค้า</button>` : ""}</div>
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
    if (isStaff() && !S.posStylist) { S.posStylist = S.role === "stylist" ? myNick() : ""; if (S.role === "assistant") S.posAssist = myAssist(); }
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
    const date = S.bookDate || D.today, view = S.bookView || "day";
    const H0 = 9, H1 = 21, span = H1 - H0;
    const list = D.apptsOn(date).filter((a) => S.role !== "stylist" || a.stylist === myName());
    const ch = {}; list.forEach((a) => (ch[a.channel] = (ch[a.channel] || 0) + 1));
    const counts = Object.fromEntries(Object.keys(APPT).map((s) => [s, list.filter((a) => a.status === s).length]));
    const head = `
      <div class="row" style="justify-content:space-between;margin-bottom:16px">
        <div class="row">
          <button class="btn sm" data-action="bookNav" data-v="-1" aria-label="ก่อนหน้า">‹</button>
          <b style="font-size:18px;min-width:150px;text-align:center">${view === "month" ? `${MON[+date.slice(5, 7) - 1]} ${+date.slice(0, 4) + 543}` : view === "week" ? `${thd(weekStart(date))} – ${thd(addDays(weekStart(date), 6))}` : thLong(date)}</b>
          <button class="btn sm" data-action="bookNav" data-v="1" aria-label="ถัดไป">›</button>
          ${date !== D.today ? `<button class="btn sm ghost" data-action="bookToday">วันนี้</button>` : ""}
          <div class="seg">${[["day", "วัน"], ["week", "สัปดาห์"], ["month", "เดือน"]].map(([v, t]) => `<button class="${view === v ? "on" : ""}" data-action="bookView" data-v="${v}">${t}</button>`).join("")}</div>
        </div>
        <button class="btn primary" data-action="newAppt">+ นัดใหม่</button>
      </div>`;
    if (view !== "day") return head + bookingCal(date, view);
    // จัดคิวที่เวลาทับกันให้แยกเป็นแถวในช่างคนเดียวกัน
    const names = S.role === "stylist" ? [myName()] : [...new Set([...D.stylists.filter((s) => s.role === "ช่าง" && !s.billsOnly).map((s) => s.id), ...list.map((a) => a.stylist)])];
    const lanes = names.map((n) => {
      const rows = [];
      list.filter((a) => a.stylist === n).sort((a, b) => a.start - b.start).forEach((a) => { let r = rows.findIndex((end) => end <= a.start + 0.01); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = a.end; a._row = r; });
      return { id: n, rows: Math.max(1, rows.length), level: n === "ยังไม่ระบุช่าง" ? "รอจัดช่าง" : "ช่าง" };
    });
    const nowH = date === D.today ? nowH0() : -1;
    return head + `
      <div class="grid g-4" style="margin-bottom:16px">
        <div class="card kpi"><div class="label">คิว${date === D.today ? "วันนี้" : "วันนั้น"}</div><div class="value num">${list.length}</div><div class="faint">${Object.entries(ch).map(([a, b]) => a + " " + b).join(" · ") || "-"}</div></div>
        <div class="card kpi"><div class="label">มาแล้ว</div><div class="value num">${counts.in + counts.done + counts.paid}</div></div>
        <div class="card kpi"><div class="label">ยังไม่มา</div><div class="value num">${counts.booked}</div></div>
        <div class="card kpi alert"><div class="label">ไม่มา</div><div class="value num">${counts.noshow}</div><a href="#/booking" data-action="remind">ส่งข้อความหาลูกค้า →</a></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>ตารางช่าง · ${brName(D.oneBranch())}</h3>
          <div class="right legend">${Object.entries(APPT).map(([, [t, c]]) => `<span class="pill ${c}">${t}</span>`).join("")}</div></div>
        <div class="card-b timeline">
          <div class="tl-grid" style="grid-template-columns:140px repeat(${span}, 1fr)">
            <div></div>${Array.from({ length: span }, (_, i) => `<div class="tl-head">${String(H0 + i).padStart(2, "0")}:00</div>`).join("")}
            ${lanes.length ? "" : `<div class="empty" style="grid-column:1/-1">ยังไม่มีคิววันนี้ในสาขานี้ · กด + นัดใหม่</div>`}${lanes.map((s) => `
              <div class="tl-name">${s.id}<small>${s.level}</small></div>
              <div class="tl-lane" style="grid-column: span ${span};height:${s.rows * 54 + 10}px" data-action="slot" data-s="${esc(s.id)}" title="กดช่องว่างเพื่อจองคิว">
                ${nowH > H0 && nowH < H1 ? `<div class="now-line" style="left:${((nowH - H0) / span) * 100}%"></div>` : ""}
                ${list.filter((a) => a.stylist === s.id).map((a) => `
                  <div class="appt ${a.status}" style="left:${((Math.max(a.start, H0) - H0) / span) * 100}%;width:${((Math.min(a.end, H1) - Math.max(a.start, H0)) / span) * 100}%;top:${5 + a._row * 54}px;height:48px" data-action="openAppt" data-v="${a.id}">
                    <b>${custOr(a.cust).name}</b>${hhmm(a.start)}–${hhmm(a.end)} · ${esc(a.svc)}
                  </div>`).join("")}
              </div>`).join("")}
          </div>
          <div class="faint mt">💡 กดช่องว่างในแถวของช่าง = จองคิวเวลานั้นทันที · ระบบเตือนถ้าเวลาชนกัน · เส้นแดง = เวลาตอนนี้</div>
        </div>
      </div>`;
  };
  const weekStart = (iso) => { const d = new Date(iso + "T00:00:00").getDay(); return addDays(iso, -((d + 6) % 7)); };
  function bookingCal(date, view) {
    if (view === "week") {
      const ws = weekStart(date);
      const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
      return `<div class="week-grid">${days.map((d) => {
        const l = D.apptsOn(d).sort((a, b) => a.start - b.start);
        return `<div class="card week-day ${d === D.today ? "today" : ""}"><div class="card-h"><h3 style="cursor:pointer" data-action="bookGo" data-v="${d}">${thLong(d).split(" ").slice(0, 3).join(" ")}</h3><span class="hint">${l.length} คิว</span></div>
          <div class="card-b">${l.map((a) => `<button class="queue-item" data-action="openAppt" data-v="${a.id}"><span class="time num">${hhmm(a.start)}</span><span class="who"><b>${custOr(a.cust).name}</b><small>${esc(a.svc)} · ${a.stylist}</small></span></button>`).join("") || `<div class="faint">ว่าง</div>`}</div></div>`;
      }).join("")}</div>`;
    }
    const first = date.slice(0, 8) + "01", start = weekStart(first);
    const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
    const all = D.apptsRange(cells[0], cells[41]).filter((a) => S.role !== "stylist" || a.stylist === myName());
    return `<div class="card"><div class="card-b"><div class="month-grid">${["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"].map((d) => `<div class="mh">${d}</div>`).join("")}${cells.map((d) => {
      const n = all.filter((a) => a.date === d).length;
      return `<button class="mday ${d.slice(0, 7) !== date.slice(0, 7) ? "out" : ""} ${d === D.today ? "today" : ""}" data-action="bookGo" data-v="${d}"><span>${+d.slice(8)}</span>${n ? `<b>${n} คิว</b>` : ""}</button>`;
    }).join("")}</div><div class="faint mt">กดวันที่เพื่อดูตารางช่างของวันนั้น</div></div></div>`;
  }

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
            <button class="btn sm" data-action="custEdit" data-v="${c.id}">✏️ แก้ไข</button></div>
          <div class="grid g-3 mt">
            <div class="card kpi" style="padding:12px"><div class="label">แต้ม</div><div class="value num" style="font-size:24px">${c.points}</div></div>
            <div class="card kpi" style="padding:12px"><div class="label">มาแล้ว</div><div class="value num" style="font-size:24px">${c.bills}</div></div>
            <div class="card kpi" style="padding:12px"><div class="label">PDPA</div><div style="margin-top:6px">${c.pdpa ? pill(["ยินยอมแล้ว", "ok"]) : pill(["ยังไม่ยินยอม", "bad"])}</div></div>
          </div>
          ${c.note ? `<div class="callout warn mt">📌 ${esc(c.note)}</div>` : ""}
          <div class="tabs mt">${[["hist", "ประวัติ"], ["assess", "แบบประเมินผม"], ["coupon", "คูปอง / แต้ม"]].map(([v, t]) => `<button class="${(S.custTab || "hist") === v ? "on" : ""}" data-action="custTab" data-v="${v}">${t}</button>`).join("")}</div>
          ${(S.custTab || "hist") === "assess" ? `<div class="stack">
            ${c.note ? `<div class="callout warn">📌 ${esc(c.note)}</div>` : ""}
            <dl class="dl"><dt>PDPA</dt><dd>${c.pdpa ? "ยินยอมแล้ว" : "ยังไม่ยินยอม"}</dd><dt>มาแล้ว</dt><dd>${c.bills} ครั้ง · ล่าสุด ${c.last}</dd><dt>บริการที่ทำบ่อย</dt><dd>${[...new Set(hist.flatMap((h) => h.items.map((i) => CATN[i.cat] || i.cat)))].slice(0, 4).join(", ") || "-"}</dd><dt>ช่างประจำ</dt><dd>${Object.entries(hist.reduce((m, h) => (h.stylist && (m[h.stylist] = (m[h.stylist] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, k2]) => `${n} (${k2})`).join(", ") || "-"}</dd></dl>
            <div class="faint">แบบประเมินผมฉบับเต็ม (รูปก่อน-หลัง ลายเซ็น) ระบบเดิมเก็บแยกไว้ ยังไม่ได้ดึงมาในต้นแบบนี้ · แก้ข้อควรระวังได้ที่ปุ่ม ✏️ แก้ไข</div></div>`
          : (S.custTab || "hist") === "coupon" ? `<div class="stack"><div class="card kpi" style="padding:12px"><div class="label">แต้มคงเหลือ</div><div class="value num">${c.points}</div><div class="faint">ทุก 200 บาท = 1 แต้ม</div></div>
            ${[["คูปอง 50 บาท", 10], ["คูปอง 200 บาท", 30], ["ทรีทเมนต์ Collagen ฟรี", 50]].map(([n, pt]) => `<div class="todo"><div><div class="t">${n}</div><div class="faint">ใช้ ${pt} แต้ม</div></div><button class="btn sm ${c.points >= pt ? "primary" : ""}" style="margin-left:auto" data-action="redeem" data-c="${c.id}" data-n="${n}" data-p="${pt}" ${c.points >= pt ? "" : "disabled"}>แลก</button></div>`).join("")}</div>` : `
          <table class="table rtable"><tbody>
            ${hist.slice(0, 20).map((h) => `<tr class="click" data-action="openBill" data-v="${h.no}"><td><b>${esc(h.items.map((i) => i.name).join(", ") || "-")}</b><div class="faint">${thd(h.date)} · ${brName(h.br)}${h.stylist ? " · ช่าง" + h.stylist : ""}</div></td><td class="r num">฿${baht(h.total)}</td></tr>`).join("") || `<tr><td><div class="empty">ยังไม่มีบิล (มีแค่คิวจอง)</div></td></tr>`}
          </tbody></table>
          ${hist.length > 20 ? `<div class="faint">แสดง 20 จาก ${hist.length} บิล</div>` : ""}`}
          <div class="row mt"><button class="btn primary" data-action="custBill" data-v="${c.id}">🧾 เปิดบิลให้ลูกค้านี้</button><button class="btn" data-action="newAppt" data-c="${c.id}">📅 นัดคิว</button></div>
        </div></div>` : ""}
    </div>`;
  };

  // ---------- สต็อก ----------
  const stockRows = () => { const q = S.stockQ.trim().toLowerCase(); return D.stock.filter((s) => {
      const st = stockState(s)[0];
      const f = S.stockFilter === "all" || (S.stockFilter === "low" && (st === "หมด" || st === "ใกล้หมด")) || (S.stockFilter === "over" && st === "เกินสต็อก");
      return f && (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.br.toLowerCase() === q);
    }); };
  PAGES.stock = () => {
    const rows = stockRows();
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
          <button class="btn" data-action="stockCount">📋 นับสต็อก</button><button class="btn" data-action="stockAdd">+ เพิ่มสินค้า</button><button class="btn" data-action="exportStock">⬇ Excel</button>
          ${S.stockFilter === "low" ? `<button class="btn primary" data-action="po">🛒 สร้างใบสั่งซื้อทั้งหมด</button>` : ""}
        </div>
        <div class="table-wrap"><table class="table rtable">
          <thead><tr><th>รหัส</th><th>สินค้า</th><th>ประเภท</th><th>สถานะ</th><th class="r">คงเหลือ</th><th class="r">ขั้นต่ำ–สูงสุด</th><th class="r">ควรสั่ง</th><th></th></tr></thead>
          <tbody>${rows.slice(0, 300).map((s) => {
            const need = s.qty < s.min ? s.max - s.qty : 0;
            return `<tr><td class="faint">${s.code}${S.branch === "ALL" ? `<div>${s.br}</div>` : ""}</td><td><b>${s.name}</b></td><td>${s.cat}</td><td>${pill(stockState(s))}</td><td class="r num"><b>${s.qty}</b> ${s.unit}</td><td class="r num faint">${s.min}–${s.max}</td><td class="r num">${need ? `<b>${need}</b> ${s.unit}` : "—"}</td><td class="r"><button class="btn sm ghost" data-action="stockEdit" data-v="${esc(s.br + "|" + s.code)}">แก้ไข</button></td></tr>`;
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
        <div class="card"><div class="card-h"><h3>ค่าคอมสะสมจากระบบเดิม · 27 ส.ค. – ${thd(D.today)} · ทุกสาขา</h3><div class="right">${S.payrollOk ? pill(["อนุมัติแล้ว", "ok"]) : pill(["รอ HR อนุมัติ", "warn"])}</div></div>
        <div class="card-b"><div class="table-wrap"><table class="table rtable">
          <thead><tr><th>พนักงาน</th><th class="r">เงินเดือน</th><th class="r">ค่าคอม</th><th class="r">หักมาสาย</th><th class="r">รับสุทธิ</th></tr></thead>
          <tbody>${D.payroll.map((p) => `<tr><td>${p.name}</td><td class="r num faint">${p.base ? baht(p.base) : "ยังไม่ตั้ง"}</td><td class="r num">${baht(p.comm)}</td><td class="r num ${p.late ? "down" : "faint"}">${p.late ? "−" + baht(p.late) : "—"}</td><td class="r num"><b>${baht(p.net)}</b></td></tr>`).join("")}
          <tr><td><b>รวม</b></td><td class="r num">${baht(D.payroll.reduce((a, b) => a + b.base, 0))}</td><td class="r num">${baht(D.payroll.reduce((a, b) => a + b.comm, 0))}</td><td class="r num down">−${baht(D.payroll.reduce((a, b) => a + b.late, 0))}</td><td class="r num"><b>${baht(D.payroll.reduce((a, b) => a + b.net, 0))}</b></td></tr></tbody>
        </table></div>
        <div class="callout warn mt">⚠️ ระบบเดิมยังไม่ได้ตั้งเงินเดือนฐานและยังไม่มีข้อมูลลงเวลา ตัวเลขนี้จึงเป็นค่าคอมอย่างเดียว</div>
        <div class="callout info mt">ℹ️ ตรวจยอดแล้วกดอนุมัติ ระบบจะล็อกงวดนี้และส่งสลิปให้พนักงานทาง LINE</div>
        <div class="row end mt"><button class="btn" data-action="exportPay">⬇ ส่งออก Excel</button>${S.payrollOk ? pill(["อนุมัติแล้ว · ล็อกงวด", "ok"]) : `<button class="btn primary" data-action="confirmPayroll">อนุมัติงวดนี้</button>`}</div>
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
        <button class="btn primary" data-action="expense">+ บันทึกค่าใช้จ่าย</button>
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
  PAGES.myqueue = () => `<div class="card"><div class="card-b">${D.appts.filter((a) => a.stylist === myName()).map((a) => `<div class="todo"><span class="num" style="width:110px;font-weight:600">${hhmm(a.start)}–${hhmm(a.end)}</span><div><div class="t">${custOr(a.cust).name}</div><div class="faint">${esc(a.svc)}${custOr(a.cust).note ? " · ⚠️ " + esc(custOr(a.cust).note) : ""}</div></div><span style="margin-left:auto">${pill(APPT[a.status])}</span></div>`).join("")}</div></div>`;

  PAGES.clock = () => {
    const today = new Date().toISOString().slice(0, 10), log = D.clockLog.filter((r) => r.date === today);
    const inRec = log.find((r) => r.type === "in"), last = log[0];
    const working = last && last.type === "in";
    return `
    <div class="grid g-2">
      <div class="card"><div class="clock">
        <div class="faint">${thLong(today)} · กะ 09:00–20:45</div>
        <div class="time num" data-live-clock>${nowClock()}</div>
        <div style="margin:8px 0 20px">${working ? pill([`เข้างานแล้ว ${inRec.time}${inRec.time > "09:00" ? " · สาย" : " · ตรงเวลา"}`, inRec.time > "09:00" ? "warn" : "ok"]) : last ? pill([`ออกงานแล้ว ${last.time}`, "muted"]) : pill(["ยังไม่ได้ลงเวลาวันนี้", "muted"])}</div>
        <button class="btn ${working ? "" : "primary"} xl" data-action="clock">${working ? "📷 ถ่ายเซลฟี่ & ออกงาน" : "📷 ถ่ายเซลฟี่ & เข้างาน"}</button>
        <div class="faint mt">ระบบจริงจะถ่ายรูปและเช็กพิกัดร้านอัตโนมัติ · ต้นแบบนี้บันทึกเวลาอย่างเดียว</div>
        ${D.clockLog.length ? `<div class="mt" style="text-align:left">${D.clockLog.slice(0, 6).map((r) => `<div class="todo"><div><div class="t">${r.type === "in" ? "เข้างาน" : "ออกงาน"} ${r.time}</div><div class="faint">${thd(r.date)}</div></div></div>`).join("")}</div>` : ""}
      </div></div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>คิวของฉันวันนี้</h3><div class="right"><a href="#/myqueue" class="faint">ดูทั้งหมด →</a></div></div><div class="card-b">
          ${D.appts.filter((a) => a.stylist === myName()).map((a) => `<div class="todo"><span class="num" style="width:50px;font-weight:600">${hhmm(a.start)}</span><div><div class="t">${custOr(a.cust).name}</div><div class="faint">${esc(a.svc)}</div></div><span style="margin-left:auto">${pill(APPT[a.status])}</span></div>`).join("") || `<div class="faint">ไม่มีคิว</div>`}
        </div></div>
        <div class="card kpi"><div class="label">อัตราค่าคอมของฉัน</div><div class="value num">${S.role === "assistant" ? D.ASSIST_RATE : (D.staffBy(myNick()) || { rate: 10 }).rate}%</div><a href="#/mycomm">ดูคอมของฉัน →</a></div>
      </div>
    </div>`;
  };
  // หน้า "คอมของฉัน" ใช้บิลจริงของช่างที่ยอดสูงสุดในสาขาเป็นตัวอย่าง
  const myNick = () => { if (window.MH_USER && window.MH_USER.staff) return window.MH_USER.staff; const m = {}; D.bills.forEach((b) => b.br === "NGW" && b.stylist && (m[b.stylist] = (m[b.stylist] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "-"; };
  const myAssist = () => { if (window.MH_USER && window.MH_USER.staff) return window.MH_USER.staff; const m = {}; D.bills.forEach((b) => b.br === "NGW" && b.assist && (m[b.assist] = (m[b.assist] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "-"; };
  PAGES.mycomm = () => {
    if (S.role === "admin") return `<div class="callout info">💬 ค่าคอมของแอดมินยังไม่มีสูตรในระบบเดิม เช่น คิดจากจำนวนคิวที่จองได้ หรือยอดบิลจากลูกค้าที่แอดมินปิดการขาย · บอกสูตรมาได้ แล้วหน้านี้จะคำนวณให้อัตโนมัติ</div>
      <div class="grid g-3 mt"><div class="card kpi"><div class="label">คิวที่จองวันนี้ (ทุกช่องทางออนไลน์)</div><div class="value num">${D.appts.filter((a) => a.channel !== "Walk-in").length}</div></div></div>`;
    const asst = S.role === "assistant", me = asst ? myAssist() : myNick(), st = D.staffBy(me) || { rate: asst ? D.ASSIST_RATE : 10 };
    const mine = D.bills.filter((b) => b.paid && (asst ? b.assist === me : b.stylist === me));
    const cm = (b) => ((D.billComm(b).find((c) => c.name === me && c.role === (asst ? "ผู้ช่วย" : "ช่าง")) || {}).amt || 0);
    const sum = (l) => l.reduce((a, b) => a + cm(b), 0);
    const today = mine.filter((b) => b.date === D.today), month = mine.filter((b) => b.date.startsWith(D.today.slice(0, 7)));
    return `
    <div class="callout info" style="margin-bottom:16px">ℹ️ ตัวอย่างจากบิลจริงของ${asst ? "ผู้ช่วย" : "ช่าง"}${esc(me)} · ${asst ? "ผู้ช่วยได้ค่าคอม 5% ของยอดบิลที่ช่วย" : `ได้ค่าคอม ${st.rate}% ของยอดบิลทั้งหมด (ผู้จัดการตั้งได้รายคน)`}</div>
    <div class="grid g-3">
      <div class="card kpi"><div class="label">คอมวันนี้</div><div class="value num">฿${baht(Math.round(sum(today)))}</div><div class="faint">${today.length} บิล</div></div>
      <div class="card kpi"><div class="label">คอมเดือนนี้</div><div class="value num">฿${baht(Math.round(sum(month)))}</div><div class="faint">${month.length} บิล</div></div>
      <div class="card kpi"><div class="label">อัตราค่าคอม</div><div class="value num">${st.rate}%</div><div class="faint">${asst ? "ผู้ช่วยช่าง · คงที่" : "ช่าง"}</div></div>
    </div>
    <div class="card mt"><div class="card-h"><h3>บิลที่ฉันทำ</h3><span class="hint">${mine.length} บิล · กดดูใบเสร็จได้</span></div><div class="card-b table-wrap"><table class="table rtable">
      <thead><tr><th>วันที่</th><th>ลูกค้า</th><th>บริการ</th><th class="r">ยอดบิล</th><th class="r">คอมของฉัน</th></tr></thead>
      <tbody>${mine.slice(0, 40).map((b) => `<tr class="click" data-action="openBill" data-v="${b.no}"><td class="num">${thd(b.date)} ${b.time.slice(11)}</td><td>${b.cust ? custOr(b.cust).name : "-"}</td><td>${esc(b.items.map((i) => i.name).join(" + "))}</td><td class="r num">฿${baht(b.total)}</td><td class="r num"><b>฿${baht(Math.round(cm(b)))}</b></td></tr>`).join("")}</tbody></table></div></div>`;
  };

  PAGES.leave = () => {
    if (!S.lf) S.lf = { type: "ลาหยุด", from: addDays(D.today, 1), to: addDays(D.today, 1), reason: "", err: "" };
    const me = myName(), mine = D.leaves.filter((l) => l.who === me);
    const q = S.lf.from ? D.apptsRange(S.lf.from, S.lf.to || S.lf.from).filter((a) => a.stylist === me).length : 0;
    return `
    <div class="grid g-2">
      <div class="card"><div class="card-h"><h3>ส่งคำร้องใหม่</h3><span class="hint">${me}</span></div><div class="card-b">
        ${errBox("lf")}
        <div class="field"><label>ประเภท</label><div class="seg">${["ลาหยุด", "สลับวันหยุด", "ไปช่วยสาขา", "เข้าอบรม"].map((t) => `<button class="${S.lf.type === t ? "on" : ""}" data-action="lfType" data-v="${t}">${t}</button>`).join("")}</div></div>
        <div class="grid g-2"><div class="field"><label>ตั้งแต่</label>${inp("lf", "from", 'type="date"')}</div><div class="field"><label>ถึง</label>${inp("lf", "to", 'type="date"')}</div></div>
        <div class="field"><label>เหตุผล</label>${inp("lf", "reason", `placeholder="${S.lf.type === "สลับวันหยุด" ? "เช่น มาทำงานแทนวันที่ 28/12" : S.lf.type === "ไปช่วยสาขา" ? "เช่น ช่วยสาขา CTR" : "เช่น ไปธุระที่บ้าน"}"`)}</div>
        ${q ? `<div class="callout warn">ช่วงนี้คุณมีคิวลูกค้า ${q} คิว เมื่ออนุมัติ แอดมินต้องย้ายคิวให้</div>` : `<div class="callout info">ช่วงนี้คุณยังไม่มีคิวลูกค้า</div>`}
        <button class="btn primary block mt" data-action="leaveSend">ส่งคำร้อง</button>
      </div></div>
      <div class="card"><div class="card-h"><h3>คำร้องของฉัน</h3><span class="hint">${mine.length} รายการ</span></div><div class="card-b">
        ${mine.map((l) => `<div class="todo"><div><div class="t">${l.type} · ${l.from}${l.to !== l.from ? " – " + l.to : ""}</div><div class="faint">${esc(l.reason)}</div></div><span style="margin-left:auto">${pill(LEAVE[l.status])}</span></div>`).join("") || `<div class="faint">ยังไม่มีคำร้อง</div>`}
      </div></div>
    </div>`;
  };

  // ---------- ค่าคอมพนักงาน ----------
  const monthsList = () => [...new Set(D.bills.map((b) => b.date.slice(0, 7)))].sort().reverse().slice(0, 6);
  const thMonth = (ym) => { const [y, m] = ym.split("-"); return ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."][+m - 1] + " " + (+y + 543); };
  const commRows = (ym) => {
    const staff = D.staffAll().filter((x) => S.branch === "ALL" || x.branch === S.branch), map = new Map(staff.map((x) => [x.name, { ...x, bills: 0, rev: 0, comm: 0 }]));
    D.billsIn().filter((b) => b.paid && b.date.startsWith(ym)).forEach((b) => D.billComm(b).forEach((c) => { const r = map.get(c.name); if (r) { r.bills++; r.rev += b.total; r.comm += c.amt; } }));
    return [...map.values()];
  };
  PAGES.commission = () => {
    const ym = S.cmMonth || (S.cmMonth = D.today.slice(0, 7)), rows = commRows(ym), ed = canEdit("commission");
    const st = rows.filter((r) => r.role === "ช่าง"), as = rows.filter((r) => r.role === "ผู้ช่วย"), tot = rows.reduce((a, r) => a + r.comm, 0);
    return `
    <div class="callout info" style="margin-bottom:16px">💡 <b>ช่าง</b> (ช่างใหญ่) ได้ค่าคอมเป็น % ของยอดบิลทั้งหมด ตั้งได้รายคน · <b>ผู้ช่วย</b> (ผู้ช่วยช่าง) ได้ 5% ของยอดบิลที่ช่วย ${ed ? "· กด ✏️ เพื่อแก้ % หรือเปลี่ยนบทบาท" : "· ดูได้อย่างเดียว"}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px"><div class="seg">${monthsList().map((m) => `<button class="${m === ym ? "on" : ""}" data-action="cmMonth" data-v="${m}">${thMonth(m)}</button>`).join("")}</div><div class="spacer"></div><button class="btn" data-action="cmExport">⬇ ส่งออก Excel</button></div>
    <div class="grid g-3">
      <div class="card kpi"><div class="label">ค่าคอมรวม ${thMonth(ym)}</div><div class="value num">฿${baht(Math.round(tot))}</div><div class="faint">${branchLabel()}</div></div>
      <div class="card kpi"><div class="label">ช่าง</div><div class="value num">${st.length} คน</div><div class="faint">คอมรวม ฿${baht(Math.round(st.reduce((a, r) => a + r.comm, 0)))}</div></div>
      <div class="card kpi"><div class="label">ผู้ช่วย (5%)</div><div class="value num">${as.length} คน</div><div class="faint">คอมรวม ฿${baht(Math.round(as.reduce((a, r) => a + r.comm, 0)))}</div></div>
    </div>
    <div class="card mt"><div class="card-b table-wrap"><table class="table rtable">
      <thead><tr><th>พนักงาน</th><th>บทบาท</th><th>สาขา</th><th class="r">อัตราคอม</th><th class="r">บิล</th><th class="r">ยอดบิล</th><th class="r">ค่าคอม</th>${ed ? "<th></th>" : ""}</tr></thead>
      <tbody>${rows.sort((a, b) => b.comm - a.comm).map((r) => `<tr><td><b>${esc(r.name)}</b></td><td>${pill([r.role, r.role === "ช่าง" ? "info" : "muted"])}</td><td>${r.branch}</td><td class="r num"><b>${r.rate}%</b>${r.role === "ผู้ช่วย" ? ' <span class="faint">คงที่</span>' : ""}</td><td class="r num">${r.bills}</td><td class="r num">฿${baht(r.rev)}</td><td class="r num"><b>฿${baht(Math.round(r.comm))}</b></td>${ed ? `<td class="r"><button class="btn sm" data-action="staffEdit" data-v="${esc(r.name)}">✏️ แก้</button></td>` : ""}</tr>`).join("") || `<tr><td colspan="8" class="empty">ไม่มีข้อมูลเดือนนี้</td></tr>`}</tbody></table></div></div>`;
  };
  const staffModal = () => { const f = S.sf, ex = 3000;
    return modal(`ตั้งค่าคอม · ${esc(f.name)}`, `${errBox("sf")}
      <div class="nc-sec">บทบาท</div>${pick("sf", "role", [["ช่าง", "ช่าง (ช่างใหญ่)"], ["ผู้ช่วย", "ผู้ช่วยช่าง"]])}
      ${f.role === "ช่าง" ? `<div class="field mt"><label>ค่าคอม % ของยอดบิลทั้งหมด *</label>${inp("sf", "rate", 'type="number" min="0" max="100" step="0.5" inputmode="decimal"')}</div>
        <div class="callout info">ตัวอย่าง: บิล ฿${baht(ex)} → ช่างได้ ฿${baht((ex * (+f.rate || 0)) / 100)}</div>`
      : `<div class="callout info mt">ผู้ช่วยได้ค่าคอม 5% คงที่ · ตัวอย่าง: บิล ฿${baht(ex)} → ได้ ฿${baht(ex * 0.05)}</div>`}`,
      `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="staffSave">บันทึก</button>`, `สาขา ${f.branch}`); };

  // ---------- บริการ & ราคา ----------
  PAGES.services = () => {
    const cats = D.serviceCats.filter((c) => c.id !== "retail"), cid = cats.some((c) => c.id === S.svcCat) ? S.svcCat : cats[0].id, c = cats.find((x) => x.id === cid), ed = canEdit("services");
    return `
    ${ed ? "" : `<div class="callout info" style="margin-bottom:16px">👁 ดูได้อย่างเดียว · แก้ราคาได้เฉพาะเจ้าของ ผู้บริหาร ฝ่ายบุคคล และบัญชี</div>`}
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px"><div class="seg">${cats.map((x) => `<button class="${x.id === cid ? "on" : ""}" data-action="svcCat" data-v="${x.id}">${x.icon} ${x.name} <span class="faint">${x.items.length}</span></button>`).join("")}</div><div class="spacer"></div>${ed ? `<button class="btn primary" data-action="svcNew">＋ เพิ่มบริการ</button>` : ""}</div>
    <div class="card"><div class="card-b table-wrap"><table class="table rtable">
      <thead><tr><th>บริการ</th><th class="r">ราคาเริ่มต้น</th><th class="r">ราคาสูงสุด</th>${ed ? "<th></th>" : ""}</tr></thead>
      <tbody>${c.items.map((it) => `<tr><td><b>${esc(it.name)}</b></td><td class="r num">฿${baht(it.price)}</td><td class="r num faint">${it.max ? "฿" + baht(it.max) : "—"}</td>${ed ? `<td class="r"><button class="btn sm" data-action="svcEdit" data-v="${it.id}">✏️ แก้</button></td>` : ""}</tr>`).join("")}</tbody></table></div></div>`;
  };
  const svcModal = () => modal(S.sv.id ? "แก้ไขบริการ" : "เพิ่มบริการ", `${errBox("sv")}
      <div class="field mt"><label>ชื่อบริการ *</label>${inp("sv", "name", 'placeholder="เช่น ดัดดิจิตอล · ผมยาว"')}</div>
      <div class="field"><label>ราคา (บาท) *</label>${inp("sv", "price", 'type="number" min="0" inputmode="numeric"')}</div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="svcSave">บันทึก</button>`, (D.serviceCats.find((c) => c.id === S.sv.cat) || {}).name);

  // ---------- แชทบอท LINE ----------
  const BOT_DEFAULT = [
    { kw: "เปิด, ปิด, กี่โมง, เวลา", reply: "Mind Hair เปิดทุกวัน 09:00–20:45 น. ค่ะ" },
    { kw: "ราคา, เท่าไร, เท่าไหร่", reply: "ราคาขึ้นกับความยาวผมค่ะ เช่น ตัดผม 500.- ดัด/ยืดเริ่ม 1,500.- ส่งรูปผมมาให้ช่างประเมินได้เลยค่ะ" },
    { kw: "จอง, คิว, นัด", reply: "จองคิวได้เลยค่ะ แจ้ง วัน-เวลา บริการ และช่างที่ต้องการ แอดมินจะยืนยันคิวให้ค่ะ" },
    { kw: "ที่อยู่, สาขา, แผนที่, อยู่ไหน", reply: "Mind Hair มีสาขางามวงศ์วาน และสาขาอื่น ๆ ค่ะ บอกสาขาที่สะดวก แอดมินส่งแผนที่ให้ค่ะ" },
    { kw: "โปร, ส่วนลด, สมาชิก", reply: "สมาชิกสะสมแต้มทุกบิล แลกส่วนลดได้ค่ะ ดูโปรเดือนนี้ได้ที่หน้าร้านหรือสอบถามแอดมินค่ะ" },
  ];
  const botRules = () => D.getSet("chatbot", BOT_DEFAULT);
  const botAnswer = (q) => { const t = q.toLowerCase(); const r = botRules().find((x) => x.kw.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean).some((k) => t.includes(k))); return r ? r.reply : "ไม่ตรงกับคำตอบอัตโนมัติ → ส่งต่อให้แอดมินตอบ"; };
  PAGES.chatbot = () => { if (!S.bt) S.bt = { q: "", ans: "" }; const rules = botRules();
    return `
    <div class="grid g-2">
      <div class="card"><div class="card-h"><h3>คำตอบอัตโนมัติ</h3><div class="right"><button class="btn sm primary" data-action="botNew">＋ เพิ่ม</button></div></div><div class="card-b">
        <div class="faint" style="margin-bottom:10px">เมื่อลูกค้าพิมพ์คำที่ตรงกับ "คำค้น" บอทจะตอบข้อความนี้ทันที ถ้าไม่ตรงจะส่งให้แอดมิน</div>
        ${rules.map((r, i) => `<div class="todo"><div style="flex:1"><div class="t">${esc(r.kw)}</div><div class="faint">${esc(r.reply)}</div></div><button class="btn sm" data-action="botEdit" data-v="${i}">✏️</button><button class="btn sm" data-action="botDel" data-v="${i}">🗑</button></div>`).join("") || `<div class="empty">ยังไม่มีคำตอบ</div>`}
      </div></div>
      <div class="card"><div class="card-h"><h3>ลองถามบอท</h3></div><div class="card-b">
        <div class="row"><input class="input" style="flex:1" placeholder="พิมพ์เหมือนลูกค้า เช่น ร้านเปิดกี่โมง" value="${esc(S.bt.q)}" data-f="bt.q"><button class="btn primary" data-action="botTest">ถาม</button></div>
        ${S.bt.ans ? `<div class="callout ${S.bt.hit ? "ok" : "warn"} mt">🤖 ${esc(S.bt.ans)}</div>` : ""}
        <div class="faint mt">ระบบจริงเชื่อมกับ LINE OA ของร้าน</div>
      </div></div>
    </div>`; };
  const botModal = () => modal(S.bm.i >= 0 ? "แก้คำตอบอัตโนมัติ" : "เพิ่มคำตอบอัตโนมัติ", `${errBox("bm")}
      <div class="field mt"><label>คำค้น (คั่นด้วย , ) *</label>${inp("bm", "kw", 'placeholder="เช่น จอดรถ, ที่จอด"')}</div>
      <div class="field"><label>ข้อความตอบกลับ *</label><textarea class="input" rows="4" data-f="bm.reply">${esc(S.bm.reply)}</textarea></div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="botSave">บันทึก</button>`);

  // ---------- โปรโมชั่น ----------
  const PROMO_DEFAULT = [
    { name: "สมาชิกใหม่ ลด 10%", detail: "ลดทุกบริการในบิลแรกหลังสมัครสมาชิก", from: "2026-12-01", to: "2026-12-31", on: true },
    { name: "แลกแต้ม 100 แต้ม = ส่วนลด 100 บาท", detail: "ใช้ได้ทุกสาขา", from: "2026-01-01", to: "2026-12-31", on: true },
  ];
  const promos = () => D.getSet("promos", PROMO_DEFAULT);
  PAGES.promo = () => `
    <div class="row" style="margin-bottom:16px"><div class="faint">${promos().filter((p) => p.on).length} โปรที่เปิดใช้อยู่</div><div class="spacer"></div><button class="btn primary" data-action="promoNew">＋ เพิ่มโปรโมชั่น</button></div>
    <div class="grid g-2">${promos().map((p, i) => `<div class="card"><div class="card-b"><div class="row" style="justify-content:space-between"><b>${esc(p.name)}</b>${pill(p.on ? ["เปิดใช้", "ok"] : ["ปิด", "muted"])}</div>
      <div class="faint" style="margin:6px 0">${esc(p.detail)}</div><div class="faint num">${thd(p.from)} – ${thd(p.to)}</div>
      <div class="row mt"><button class="btn sm" data-action="promoEdit" data-v="${i}">✏️ แก้</button><button class="btn sm" data-action="promoToggle" data-v="${i}">${p.on ? "ปิดโปร" : "เปิดโปร"}</button></div></div></div>`).join("") || `<div class="empty">ยังไม่มีโปรโมชั่น</div>`}</div>`;
  const promoModal = () => modal(S.pm.i >= 0 ? "แก้โปรโมชั่น" : "เพิ่มโปรโมชั่น", `${errBox("pm")}
      <div class="field mt"><label>ชื่อโปร *</label>${inp("pm", "name", 'placeholder="เช่น ทำสีแถมทรีตเมนต์"')}</div>
      <div class="field"><label>รายละเอียด</label>${inp("pm", "detail", 'placeholder="เงื่อนไข / สาขาที่ร่วม"')}</div>
      <div class="grid g-2"><div class="field"><label>เริ่ม</label>${inp("pm", "from", 'type="date"')}</div><div class="field"><label>ถึง</label>${inp("pm", "to", 'type="date"')}</div></div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="promoSave">บันทึก</button>`);

  // ---------- วันทำงานของช่าง (ผู้จัดการสาขา) ----------
  const leaveIso = (t) => { const [d, m, y] = String(t).split("/"); return y ? `${2500 + +y - 543}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : String(t).slice(0, 10); };
  const leaveOn = (who, date) => D.leaves.find((l) => l.who === who && l.status === "approved" && l.type !== "สลับวันหยุด" && leaveIso(l.from) <= date && date <= leaveIso(l.to));
  const teamOf = (br) => { const since = addDays(D.today, -60), m = new Map();
    D.apptsAll.filter((a) => a.br === br && a.date >= since).forEach((a) => { [[a.stylist, "ช่าง"], [a.assist, "ผู้ช่วย"]].forEach(([n, r]) => { if (n && !["ยังไม่ระบุช่าง", "ช่าง", "ช่างซอย"].includes(n) && !m.has(n)) m.set(n, r); }); });
    D.leaves.filter((l) => l.branch === br && !m.has(l.who)).forEach((l) => m.set(l.who, "ช่าง"));
    return [...m.entries()].map(([name, role]) => ({ name, role })).sort((a, b) => a.name.localeCompare(b.name, "th")); };
  PAGES.team = () => {
    const br = D.oneBranch(), date = S.tmDate || D.today, ym = date.slice(0, 7), team = teamOf(br);
    const appts = D.apptsAll.filter((a) => a.br === br && a.date.startsWith(ym));
    const q = (n, d) => appts.filter((a) => a.date === d && (a.stylist === n || a.assist === n)).length;
    const clocked = (n, d) => D.clockLog.some((c) => c.date === d && c.type === "in" && c.who === n);
    const st = (n, d) => { const l = leaveOn(n, d); if (l) return ["off", l.type]; const k = q(n, d); if (k || clocked(n, d)) return ["in", k ? `${k} คิว` : "ลงเวลาแล้ว"]; return ["none", "ไม่มีคิว"]; };
    const today = team.map((t) => ({ ...t, s: st(t.name, date) }));
    const days = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), dl = Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
    const grp = (k) => today.filter((t) => t.s[0] === k);
    const chip = (t) => `<div class="todo"><div><div class="t">${esc(t.name)}</div><div class="faint">${t.role}</div></div><span style="margin-left:auto">${pill([t.s[1], { in: "ok", off: "bad", none: "muted" }[t.s[0]]])}</span></div>`;
    return `
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px"><b style="font-size:18px">สาขา${brName(br)}</b><div class="spacer"></div>
      <button class="btn sm" data-action="tmNav" data-v="-1">‹</button><input class="input" type="date" value="${date}" data-change="tmDate" style="width:170px"><button class="btn sm" data-action="tmNav" data-v="1">›</button>
      ${date !== D.today ? `<button class="btn sm ghost" data-action="tmToday">วันนี้</button>` : ""}</div>
    <div class="grid g-3">
      <div class="card"><div class="card-h"><h3>✅ มาทำงาน</h3><span class="hint">${grp("in").length} คน</span></div><div class="card-b">${grp("in").map(chip).join("") || `<div class="faint">—</div>`}</div></div>
      <div class="card"><div class="card-h"><h3>🏖 หยุด / ลา</h3><span class="hint">${grp("off").length} คน</span></div><div class="card-b">${grp("off").map(chip).join("") || `<div class="faint">ไม่มีคนลา</div>`}</div></div>
      <div class="card"><div class="card-h"><h3>⚪ ไม่มีคิว</h3><span class="hint">${grp("none").length} คน</span></div><div class="card-b">${grp("none").map(chip).join("") || `<div class="faint">—</div>`}</div></div>
    </div>
    <div class="card mt"><div class="card-h"><h3>ตารางวันทำงาน ${thMonth(ym)}</h3><span class="hint">✓ = มีคิว/ลงเวลา · ลา = ลาที่อนุมัติแล้ว</span></div><div class="card-b table-wrap"><table class="table" style="font-size:12px">
      <thead><tr><th>ชื่อ</th>${dl.map((d) => `<th style="text-align:center;padding:4px;${d === date ? "background:var(--accent-soft,#f3e7d3)" : ""}">${+d.slice(8)}</th>`).join("")}<th class="r">มา</th><th class="r">ลา</th></tr></thead>
      <tbody>${team.map((t) => { let w = 0, o = 0; const cells = dl.map((d) => { const [k] = d > D.today ? ["future"] : st(t.name, d); if (k === "in") w++; if (k === "off") o++; return `<td style="text-align:center;padding:4px">${k === "in" ? '<span style="color:#2e7d4f">✓</span>' : k === "off" ? '<span style="color:#b3261e">ลา</span>' : ""}</td>`; }).join("");
        return `<tr><td><b>${esc(t.name)}</b> <span class="faint">${t.role}</span></td>${cells}<td class="r num"><b>${w}</b></td><td class="r num">${o}</td></tr>`; }).join("")}</tbody></table></div></div>
    <div class="faint mt">ข้อมูลวันทำงานอิงจากคิวลูกค้าและคำร้องลาที่อนุมัติ · เมื่อพนักงานใช้ปุ่มลงเวลา ระบบจะนับจากเวลาเข้างานจริง</div>`;
  };

  // ---------- ร้องเรียน / คำแนะนำ ----------
  // แอดมินกรอก · ทุกบทบาทเห็น · ถ้าระบุช่าง จะส่งถึงช่างคนนั้นด้วย (ช่างคนอื่นไม่เห็นเรื่องที่ระบุชื่อคนอื่น)
  const FB_TYPE = { suggest: ["💡 คำแนะนำ", "info"], comment: ["💬 คำติชม", "warn"] };
  const FB_TONE = { praise: ["👍 ชม", "ok"], complain: ["👎 ติ / ร้องเรียน", "bad"] };
  // ด้านของเรื่อง (HR เป็นคนจัด)
  const FB_CAT = { quality: ["✂️ Quality · ผลงาน", "info"], service: ["🤝 Service · การต้อนรับ", "warn"], work: ["🧴 การทำงาน", "muted"] };
  // ลำดับ: แอดมินบันทึกเรื่องลูกค้า / เจ้าของเขียนจดหมาย → ไปที่ HR ก่อน → HR เลือกด้าน แล้วส่งต่อ → ทุกตำแหน่งเห็นตามสิทธิ์
  const isHR = () => ["hr", "owner"].includes(S.role); // เห็นคิวรอคัดกรอง
  const canScreen = () => S.role === "hr"; // เลือกด้านและส่งต่อได้เฉพาะฝ่ายบุคคล
  const fbAll = () => D.getSet("feedback", []);
  // เรื่องเก่าที่ยังไม่มีด้าน ให้กลับไปรอ HR คัดกรอง
  const released = (f) => f.status === "out" || (!f.status && !!f.cat);
  const fbSeen = () => {
    const all = fbAll();
    if (isStaff()) return all.filter((f) => released(f) && (!f.staff || f.staff === meBill()));
    const mine = (f) => f.by === ROLES[S.role].who;
    return all.filter((f) => (released(f) || isHR() || mine(f)) && (ROLES[S.role].all || f.br === ROLES[S.role].branch || !f.br));
  };
  const fbUnread = (f) => (!released(f) ? canScreen() : !(f.read || []).includes(S.role + ":" + (isStaff() ? meBill() : "")));
  const fbCard = (f, me) => {
    const un = fbUnread(f), hrq = !released(f);
    const tags = `${f.src === "owner" ? "" : pill(FB_TYPE[f.type] || FB_TYPE.comment)}${f.type === "comment" && f.tone ? pill(FB_TONE[f.tone]) : ""}${f.cat ? pill(FB_CAT[f.cat]) : ""}${f.staff ? pill([(f.staff === me ? "ถึงคุณ · " : "ช่าง ") + f.staff, "info"]) : pill(["ทั้งร้าน", "muted"])}${hrq ? pill(["รอ HR คัดกรอง", "warn"]) : ""}`;
    const act = hrq ? (canScreen() ? `<div class="row mt" style="gap:6px;flex-wrap:wrap"><span class="faint">เลือกด้าน (ไม่บังคับ):</span>${Object.entries(FB_CAT).map(([k, v]) => `<button class="btn sm ${f.cat === k ? "primary" : ""}" data-action="fbCat" data-id="${f.id}" data-v="${k}">${v[0]}</button>`).join("")}<button class="btn sm primary" data-action="fbRelease" data-v="${f.id}">📤 ส่งต่อให้ทีม${f.cat ? "" : " (ไม่ระบุด้าน)"}</button></div>` : `<div class="faint mt">⏳ อยู่ที่ฝ่ายบุคคล · รอ HR ส่งต่อให้ทีม</div>`)
      : un ? `<button class="btn sm" data-action="fbRead" data-v="${f.id}">✓ รับทราบ</button>` : `<span class="faint">✓ รับทราบแล้ว</span>`;
    if (f.src === "owner") return `<div class="letter ${un ? "unread" : ""}"><div class="seal">MH</div>
      <div class="letter-head">✉️ จดหมายจากเจ้าของ${f.staff ? ` · ถึง${f.staff === me ? "คุณ" : ""} ${esc(f.staff)}` : " · ถึงทีม Mind Hair"}</div>
      <div class="letter-tags">${tags}</div><div class="letter-body">${esc(f.detail)}</div>
      <div class="letter-foot"><span>— ${esc(f.by)} · ${thd(f.date)}</span>${hrq ? "" : act}</div>${hrq ? act : ""}</div>`;
    return `<div class="card" style="${un ? "border-left:4px solid var(--accent,#a07a3c)" : ""}"><div class="card-b">
      <div class="row" style="gap:6px;flex-wrap:wrap">${tags}<span class="faint">${f.br ? "สาขา" + brName(f.br) + " · " : ""}${thd(f.date)} · ${esc(f.channel || "")}${f.cust ? " · ลูกค้า " + esc(f.cust) : ""}</span><div class="spacer"></div>${hrq ? "" : act}</div>
      <div style="margin-top:8px;white-space:pre-wrap">${esc(f.detail)}</div><div class="faint" style="margin-top:6px">บันทึกโดย ${esc(f.by)}</div>${hrq ? act : ""}</div></div>`;
  };
  PAGES.feedback = () => {
    const all = fbSeen(), ed = canEdit("feedback"), me = isStaff() ? meBill() : "", q = all.filter((f) => !released(f));
    const t = S.fbTab || (isHR() && q.length ? "hr" : "all");
    const list = all.filter((f) => t === "all" ? released(f) : t === "hr" ? !released(f) : t === "mine" ? f.staff === me && released(f) : t === "owner" ? f.src === "owner" && released(f) : t === "none" ? released(f) && !f.cat : released(f) && f.cat === t);
    const n = (fn) => all.filter((f) => released(f) && fn(f)).length;
    return `
    <div class="callout info" style="margin-bottom:16px"><span>📮 ลำดับ: แอดมินบันทึกเรื่องจากลูกค้า หรือเจ้าของเขียนจดหมาย → <b>ฝ่ายบุคคลคัดกรอง</b> และเลือกด้านถ้าเข้ากับ Quality / Service / การทำงาน (ไม่บังคับ) → ส่งต่อให้ทุกตำแหน่งเห็น · เรื่องที่ระบุช่าง จะถึงช่างคนนั้นด้วย</span></div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px"><div class="seg">
      ${isHR() || q.length ? `<button class="${t === "hr" ? "on" : ""}" data-action="fbTab" data-v="hr">📥 รอ HR คัดกรอง ${q.length}</button>` : ""}
      <button class="${t === "all" ? "on" : ""}" data-action="fbTab" data-v="all">ทั้งหมด ${n(() => true)}</button>
      ${Object.entries(FB_CAT).map(([k, v]) => `<button class="${t === k ? "on" : ""}" data-action="fbTab" data-v="${k}">${v[0].split(" · ")[0]} ${n((f) => f.cat === k)}</button>`).join("")}
      <button class="${t === "none" ? "on" : ""}" data-action="fbTab" data-v="none">อื่น ๆ ${n((f) => !f.cat)}</button>
      <button class="${t === "owner" ? "on" : ""}" data-action="fbTab" data-v="owner">✉️ จากเจ้าของ ${n((f) => f.src === "owner")}</button>
      ${isStaff() ? `<button class="${t === "mine" ? "on" : ""}" data-action="fbTab" data-v="mine">ถึงฉัน ${n((f) => f.staff === me)}</button>` : ""}
    </div><div class="spacer"></div>${S.role === "owner" ? `<button class="btn" data-action="fbLetter">✉️ เขียนจดหมายถึงทีม</button>` : ""}${ed ? `<button class="btn primary" data-action="fbNew">＋ บันทึกเรื่องจากลูกค้า</button>` : ""}</div>
    <div class="stack">${list.map((f) => fbCard(f, me)).join("") || `<div class="empty">${t === "hr" ? "ไม่มีเรื่องรอคัดกรอง" : "ยังไม่มีเรื่อง"}</div>`}</div>`;
  };
  const fbStaffSel = (o) => sel(o, "staff", [["", "— ไม่ระบุ (ทั้งร้าน) —"], ...D.staffAll().filter((x) => !S[o].br || x.branch === S[o].br).map((x) => [x.name, `${x.name} · ${x.role} · ${x.branch}`])]);
  const fbModal = () => { const f = S.fb;
    return modal("บันทึกเรื่องจากลูกค้า", `${errBox("fb")}
      <div class="nc-sec">หมวด</div>${pick("fb", "type", [["suggest", "💡 คำแนะนำ"], ["comment", "💬 คำติชม"]])}
      ${f.type === "comment" ? `<div class="nc-sec">ชม หรือ ติ</div>${pick("fb", "tone", [["praise", "👍 ชม"], ["complain", "👎 ติ / ร้องเรียน"]])}` : ""}
      <div class="grid g-2 mt"><div class="field"><label>สาขา</label>${sel("fb", "br", D.branches.filter((b) => b.code !== "ALL").map((b) => [b.code, `${b.name} (${b.code})`]))}</div>
        <div class="field"><label>ระบุช่าง (ถ้ามี)</label>${fbStaffSel("fb")}</div></div>
      <div class="grid g-2"><div class="field"><label>ช่องทาง</label>${sel("fb", "channel", ["LINE", "Facebook", "โทรศัพท์", "หน้าร้าน", "Google Review", "อื่น ๆ"].map((x) => [x, x]))}</div><div class="field"><label>ลูกค้า (ถ้ามี)</label>${inp("fb", "cust", 'placeholder="ชื่อเล่น / 4 ตัวท้ายเบอร์"')}</div></div>
      <div class="field"><label>รายละเอียด *</label><textarea class="input" rows="4" data-f="fb.detail" placeholder="ลูกค้าแจ้งว่า…">${esc(f.detail)}</textarea></div>
      <div class="callout info">เรื่องนี้จะไปที่ <b>ฝ่ายบุคคล</b> ก่อน เพื่อคัดกรองและเลือกด้าน แล้วจึงส่งต่อให้ทีม${f.staff ? ` และช่าง${esc(f.staff)}` : ""}</div>`,
      `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="fbSave">ส่งให้ฝ่ายบุคคล</button>`); };
  const letterModal = () => { const f = S.fl;
    return modal("✉️ จดหมายจากเจ้าของ", `${errBox("fl")}
      <div class="grid g-2 mt"><div class="field"><label>สาขา</label>${sel("fl", "br", [["", "ทุกสาขา"], ...D.branches.filter((b) => b.code !== "ALL").map((b) => [b.code, `${b.name} (${b.code})`])])}</div><div class="field"><label>ถึง</label>${fbStaffSel("fl")}</div></div>
      <div class="nc-sec">ชม หรือ ติ</div>${pick("fl", "tone", [["praise", "👍 ชม"], ["complain", "👎 ติ / ข้อแนะนำ"]])}
      <div class="field mt"><label>ข้อความ *</label><textarea class="input" rows="6" data-f="fl.detail" placeholder="เขียนถึงทีม…">${esc(f.detail)}</textarea></div>
      <div class="callout info">จดหมายจะไปที่ฝ่ายบุคคลก่อน แล้วจึงส่งต่อให้ทีมในรูปแบบจดหมายปิดผนึก</div>`,
      `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="fbLetterSave">ส่งจดหมาย</button>`); };

  // ---------- บัญชีผู้ใช้ & ตำแหน่ง (HR / เจ้าของ) ----------
  // ตำแหน่ง = สิทธิ์ที่เห็นเมนู · HR เพิ่ม/แก้บัญชีเองได้ หรือส่งลิงก์ให้พนักงานกรอกสมัครเอง แล้วกดอนุมัติ
  const LIVE = () => !!window.MH_USER;
  const usersList = () => (LIVE() ? window.MH_USERS || [] : D.getSet("demoUsers", [
    { user: "owner", name: "เจ้าของร้าน", role: "owner", branch: "ALL", active: true, approved: true },
    { user: "hr01", name: "ฝ่ายบุคคล", role: "hr", branch: "ALL", active: true, approved: true },
    { user: "front.ngw", name: "รหัสกลาง งามวงศ์วาน", role: "central", branch: "NGW", active: true, approved: true },
  ]));
  const invitesList = () => (LIVE() ? (window.MH_INVITES || []).filter((i) => i.status === "open") : D.getSet("demoInvites", []));
  const inviteUrl = (code) => `${location.origin}${location.pathname}#invite=${code}`;
  const roleOpts = () => Object.entries(ROLES).filter(([r]) => !["owner", "tester"].includes(r) || S.role === "owner").map(([r, v]) => [r, v.name]);
  PAGES.users = () => {
    const all = usersList(), pend = all.filter((u) => !u.active && !u.approved), act = all.filter((u) => u.active || u.approved), inv = invitesList();
    const row = (u) => `<tr><td><b>${esc(u.user)}</b></td><td>${esc(u.name || "")}${u.nick ? ` <span class="faint">(${esc(u.nick)})</span>` : ""}</td><td>${ROLES[u.role] ? pill([ROLES[u.role].name, "info"]) : pill(["ยังไม่กำหนด", "warn"])}</td><td>${u.branch === "ALL" || !u.branch ? "ทุกสาขา" : brName(u.branch)}</td><td>${u.active ? pill(["ใช้งาน", "ok"]) : u.approved ? pill(["ปิดใช้งาน", "muted"]) : pill(["รออนุมัติ", "warn"])}</td><td class="r"><button class="btn sm ${u.active || u.approved ? "" : "primary"}" data-action="userEdit" data-v="${esc(u.user)}">${u.active || u.approved ? "✏️ แก้" : "✅ ตรวจ & อนุมัติ"}</button></td></tr>`;
    return `
    ${LIVE() ? "" : `<div class="callout info" style="margin-bottom:16px">โหมดตัวอย่าง · บัญชีในหน้านี้ยังไม่ใช้ล็อกอินจริง เมื่อเปิดใช้ตัวเชื่อม Google แล้ว รหัสผ่านจะเก็บแบบเข้ารหัสใน Google Sheet</div>`}
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px"><div class="faint">${act.length} บัญชีใช้งาน${pend.length ? ` · <b style="color:var(--bad,#b3261e)">${pend.length} รออนุมัติ</b>` : ""}</div><div class="spacer"></div>
      <button class="btn" data-action="invNew">🔗 สร้างลิงก์สมัคร</button><button class="btn primary" data-action="userNew">＋ เพิ่มผู้ใช้</button></div>
    ${pend.length ? `<div class="card" style="border-left:4px solid var(--accent,#a07a3c);margin-bottom:16px"><div class="card-h"><h3>ใบสมัครรออนุมัติ</h3></div><div class="card-b table-wrap"><table class="table rtable"><thead><tr><th>ผู้ใช้</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>สาขา</th><th>สถานะ</th><th></th></tr></thead><tbody>${pend.map(row).join("")}</tbody></table></div></div>` : ""}
    <div class="card"><div class="card-b table-wrap"><table class="table rtable"><thead><tr><th>ผู้ใช้</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>สาขา</th><th>สถานะ</th><th></th></tr></thead><tbody>${act.map(row).join("")}</tbody></table></div></div>
    ${inv.length ? `<div class="card mt"><div class="card-h"><h3>ลิงก์สมัครที่ยังเปิดอยู่</h3><span class="hint">ส่งให้คนที่จะสมัคร 1 ลิงก์ต่อ 1 คน</span></div><div class="card-b">${inv.map((i) => `<div class="todo"><div style="flex:1;min-width:0"><div class="t">${ROLES[i.role] ? ROLES[i.role].name : "ยังไม่กำหนดตำแหน่ง"}${i.branch && i.branch !== "ALL" ? " · " + brName(i.branch) : ""}${i.note ? " · " + esc(i.note) : ""}</div><div class="faint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(inviteUrl(i.code))}</div></div><button class="btn sm" data-action="copyMsg" data-v="${esc(inviteUrl(i.code))}">📋 คัดลอก</button><button class="btn sm" data-action="invClose" data-v="${i.code}">ปิดลิงก์</button></div>`).join("")}</div></div>` : ""}`;
  };
  const userModal = () => { const f = S.uf;
    return modal(f.isNew ? "เพิ่มผู้ใช้" : `บัญชี ${esc(f.user)}`, `${errBox("uf")}${f.msg ? `<div class="callout info mt">${f.msg}</div>` : ""}
      <div class="grid g-2 mt"><div class="field"><label>ชื่อผู้ใช้ (User) *</label>${f.isNew ? inp("uf", "user", 'placeholder="a-z 0-9 เช่น nok01" autocapitalize="none"') : `<div class="input" style="background:#f6f2ec">${esc(f.user)}</div>`}</div>
        <div class="field"><label>${f.isNew ? "รหัสผ่านเริ่มต้น *" : "ตั้งรหัสผ่านใหม่ (เว้นว่าง = ไม่เปลี่ยน)"}</label>${inp("uf", "pass", 'type="password" autocomplete="new-password" placeholder="อย่างน้อย 6 ตัว"')}</div></div>
      <div class="grid g-2"><div class="field"><label>ชื่อ-นามสกุล</label>${inp("uf", "name")}</div><div class="field"><label>ชื่อเล่น</label>${inp("uf", "nick")}</div></div>
      <div class="grid g-2"><div class="field"><label>ตำแหน่ง *</label>${sel("uf", "role", [["", "— เลือกตำแหน่ง —"], ...roleOpts()])}</div><div class="field"><label>สาขา</label>${sel("uf", "branch", D.branches.map((b) => [b.code, b.code === "ALL" ? "ทุกสาขา" : `${b.name} (${b.code})`]))}</div></div>
      <div class="grid g-2"><div class="field"><label>เบอร์โทร</label>${inp("uf", "phone", 'type="tel"')}</div><div class="field"><label>ชื่อในบิล/คิว (ช่าง/ผู้ช่วย)</label>${inp("uf", "staff", 'placeholder="ใช้จับคู่ค่าคอมและคิว"')}</div></div>
      <label class="check"><input type="checkbox" data-f="uf.active" ${f.active ? "checked" : ""}><span><b>เปิดใช้งานบัญชีนี้</b><br><span class="faint">ปิด = เข้าสู่ระบบไม่ได้ (ใช้ตอนพนักงานลาออก)</span></span></label>`,
      `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="userSave">${f.isNew ? "เพิ่มผู้ใช้" : "บันทึก"}</button>`); };
  const invModal = () => { const f = S.iv;
    return modal("สร้างลิงก์สมัครรายบุคคล", f.link ? `<div class="callout ok mt">✅ สร้างลิงก์แล้ว · ส่งให้ผู้สมัครทาง LINE ได้เลย ใช้ได้ 1 คน</div>
        <div class="input mt" style="word-break:break-all;height:auto">${esc(f.link)}</div><button class="btn primary block mt" data-action="copyMsg" data-v="${esc(f.link)}">📋 คัดลอกลิงก์</button>
        <div class="faint mt">ผู้สมัครกรอก ชื่อ ชื่อเล่น เบอร์ และตั้ง User/Password เอง · ใบสมัครจะขึ้นในหน้านี้ให้กดอนุมัติ</div>` : `${errBox("iv")}
      <div class="faint mt">กำหนดตำแหน่งและสาขาไว้ก่อนได้ หรือเว้นไว้แล้วค่อยกำหนดตอนอนุมัติ</div>
      <div class="grid g-2 mt"><div class="field"><label>ตำแหน่ง</label>${sel("iv", "role", [["", "— กำหนดตอนอนุมัติ —"], ...roleOpts().filter(([r]) => r !== "owner")])}</div><div class="field"><label>สาขา</label>${sel("iv", "branch", D.branches.map((b) => [b.code, b.code === "ALL" ? "ทุกสาขา" : `${b.name} (${b.code})`]))}</div></div>
      <div class="field"><label>หมายเหตุ (เช่น ชื่อผู้สมัคร)</label>${inp("iv", "note")}</div>`,
      f.link ? `<button class="btn" data-action="closeModal">ปิด</button>` : `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="invCreate">สร้างลิงก์</button>`); };

  // ---------- สิทธิ์การใช้งาน (เฉพาะเจ้าของ) ----------
  PAGES.perms = () => { const roles = Object.keys(ROLES), P = perms(), E = D.getSet("permsEdit2", EDIT_DEFAULT);
    const cell = (on, act, p, r, lock) => `<td class="c" style="text-align:center"><input type="checkbox" ${on ? "checked" : ""} ${lock ? "disabled" : ""} data-action="${act}" data-p="${p}" data-r="${r}" style="width:20px;height:20px"></td>`;
    return `
    <div class="callout info" style="margin-bottom:16px">🔐 ติ๊กเพื่อกำหนดว่าแต่ละตำแหน่งเห็นเมนูไหน · บันทึกทันที · เมนู "สิทธิ์" และ "บัญชีผู้ใช้" เปิดได้เฉพาะเจ้าของและฝ่ายบุคคล · ช่างและผู้ช่วยเห็นข้อมูลลูกค้าแบบปิดบางส่วน · ช่างและผู้ช่วยเห็นเฉพาะข้อมูลของตัวเอง</div>
    <div class="card"><div class="card-h"><h3>เมนูที่เห็น</h3><div class="right"><button class="btn sm" data-action="permReset">คืนค่าตั้งต้น</button></div></div><div class="card-b table-wrap"><table class="table">
      <thead><tr><th>เมนู</th>${roles.map((r) => `<th style="text-align:center">${ROLES[r].name}</th>`).join("")}</tr></thead>
      <tbody>${NAV.flatMap((g) => g.items).map((i) => `<tr><td>${i.ico} ${i.label}</td>${roles.map((r) => cell(["perms", "users"].includes(i.id) ? PERM_LOCK.includes(r) : (P[i.id] || []).includes(r), "permToggle", i.id, r, ["perms", "users"].includes(i.id))).join("")}</tr>`).join("")}</tbody></table></div></div>
    <div class="card mt"><div class="card-h"><h3>แก้ไขได้ (นอกจากดู)</h3></div><div class="card-b table-wrap"><table class="table">
      <thead><tr><th>เรื่อง</th>${roles.map((r) => `<th style="text-align:center">${ROLES[r].name}</th>`).join("")}</tr></thead>
      <tbody>${[["services", "✂️ แก้บริการ & ราคา"], ["commission", "💵 แก้ % ค่าคอม / บทบาทช่าง"], ["feedback", "📣 บันทึกเรื่องร้องเรียน / คำแนะนำ"]].map(([k, t]) => `<tr><td>${t}</td>${roles.map((r) => cell((E[k] || []).includes(r), "permEditToggle", k, r)).join("")}</tr>`).join("")}</tbody></table></div></div>`; };

  // ---------- drawers / modals ----------
  function apptDrawer(id) {
    return () => {
      const a = D.apptById(id), c = custOr(a.cust);
      const primary = { booked: ["เช็กอิน ลูกค้ามาแล้ว", "checkin"], in: ["ทำเสร็จ ไปปิดบิล", "toPos"], done: ["ไปปิดบิล", "toPos"], noshow: ["นัดใหม่", "rebook"], paid: ["ดูประวัติลูกค้า", "custGoAppt"] }[a.status] || ["ปิด", "close"];
      return `<div class="overlay" data-action="close"><div class="drawer" data-stop>
        <div class="drawer-h"><h3>${c.name}</h3>${pill(APPT[a.status])}<button class="btn ghost" style="margin-left:auto" data-action="close">✕</button></div>
        <div class="drawer-b">
          <dl class="dl"><dt>เวลา</dt><dd>${hhmm(a.start)}–${hhmm(a.end)}</dd><dt>บริการ</dt><dd>${a.svc}</dd><dt>วันที่</dt><dd>${thLong(a.date)}</dd><dt>ช่าง</dt><dd>${sty(a.stylist).nick}</dd><dt>ช่องทาง</dt><dd>${a.channel}</dd><dt>โทร</dt><dd>${c.phone}</dd><dt>แต้ม</dt><dd>${c.points}</dd></dl>
          ${c.note ? `<div class="callout warn mt">📌 ${esc(c.note)}</div>` : ""}
        </div>
        <div class="drawer-f"><button class="btn primary xl" style="flex:1" data-action="${primary[1]}" data-v="${a.id}">${primary[0]}</button>
          <details style="position:relative"><summary class="btn" style="list-style:none;min-height:60px">⋯</summary>
            <div class="card" style="position:absolute;bottom:64px;right:0;min-width:180px;padding:6px">
              <button class="nav-item" data-action="editAppt" data-v="${a.id}">✏️ แก้ไขคิว</button><button class="nav-item" data-action="moveAppt" data-v="${a.id}">🔁 เลื่อนนัด</button>${a.status === "booked" ? `<button class="nav-item" data-action="noshow" data-v="${a.id}">🚫 ลูกค้าไม่มา</button>` : ""}<button class="nav-item" style="color:var(--bad)" data-action="cancelAppt" data-v="${a.id}">ยกเลิกคิว</button>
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

  // =============== ฟอร์ม / หน้าต่างย่อย (ทุกปุ่มใช้งานได้ ข้อมูลเก็บในเบราว์เซอร์เครื่องนี้) ===============
  const inp = (o, k, attrs = "") => `<input class="input" value="${esc(S[o][k] ?? "")}" data-f="${o}.${k}" ${attrs}>`;
  const pick = (o, k, list) => `<div class="chips">${list.map(([v, t]) => `<button type="button" class="chip ${String(S[o][k]) === String(v) ? "on" : ""}" data-action="fPick" data-o="${o}" data-k="${k}" data-v="${v}">${t}</button>`).join("")}</div>`;
  const sel = (o, k, list) => `<select class="select" data-f="${o}.${k}">${list.map(([v, t]) => `<option value="${esc(v)}" ${String(S[o][k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  const modal = (title, body, foot, sub = "") => `<div class="modal-wrap" data-action="closeModal"><div class="modal wide" data-stop>
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3 style="margin:0">${title}</h3>${sub ? `<div class="faint">${sub}</div>` : ""}</div><button class="btn ghost" data-action="closeModal" aria-label="ปิด">✕</button></div>
      ${body}<div class="row end mt">${foot}</div></div></div>`;
  const errBox = (o) => (S[o].err ? `<div class="callout bad mt">⚠️ ${S[o].err}</div>` : "");
  const TIMES = Array.from({ length: 24 }, (_, i) => 9 + i * 0.5);
  function downloadCSV(name, rows) {
    const csv = "﻿" + rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast(`⬇ ดาวน์โหลด ${name} แล้ว (เปิดด้วย Excel ได้)`);
  }
  const nowClock = () => { const t = new Date(); return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; };

  // ----- นัดคิว (ใหม่ / แก้ไข / เลื่อน) -----
  const apptModal = () => {
    const f = S.af, c = f.custId ? cust(f.custId) : null;
    const stylists = [...new Set([...D.stylists.filter((s) => s.role === "ช่าง" && !s.billsOnly).map((s) => s.id), ...D.stylists.filter((s) => s.role === "ช่าง").map((s) => s.id), "ยังไม่ระบุช่าง"])];
    return modal(f.id ? (f.mode === "move" ? "เลื่อนนัด" : "แก้ไขคิว") : "นัดคิวใหม่", `
      ${errBox("af")}
      <div class="nc-sec">ลูกค้า</div>
      ${c ? `<div class="cust-box"><div class="avatar">${c.name.replace("คุณ", "").slice(0, 1)}</div><div style="flex:1"><b>${c.name}</b> <span class="faint">${c.phone}</span>${c.note ? `<div class="faint">⚠️ ${esc(c.note)}</div>` : ""}</div>${f.id ? "" : `<button class="btn sm ghost" data-action="afClearCust">เปลี่ยน</button>`}</div>`
        : `<div class="row"><input class="input" style="flex:1" placeholder="4 ตัวท้ายเบอร์ หรือ ชื่อลูกค้า" value="${esc(f.q || "")}" data-f="af.q"><button class="btn" data-action="afFind">ค้นหา</button></div><div class="faint" style="margin-top:6px">เว้นว่างได้ = ลูกค้า Walk-in · ลูกค้าใหม่ลงทะเบียนตอนมาถึงร้าน</div>`}
      <div class="grid g-2 mt">
        <div class="field"><label>วันที่</label>${inp("af", "date", 'type="date"')}</div>
        <div class="field"><label>เวลาเริ่ม</label>${sel("af", "start", TIMES.map((h) => [h, hhmm(h)]))}</div>
        <div class="field"><label>ใช้เวลา</label>${sel("af", "dur", [[1, "1 ชม."], [1.5, "1.5 ชม."], [2, "2 ชม."], [2.5, "2.5 ชม."], [3, "3 ชม."], [4, "4 ชม."], [5, "5 ชม."]])}</div>
        <div class="field"><label>ช่าง</label>${sel("af", "stylist", stylists.map((n) => [n, n]))}</div>
      </div>
      <div class="field"><label>บริการที่ลูกค้าต้องการ</label>${inp("af", "svc", 'placeholder="เช่น ยืดโคน + ทำสี"')}</div>
      ${f.mode === "move" ? "" : `<div class="nc-sec">ช่องทางที่จอง</div>${pick("af", "channel", [["Facebook", "Facebook"], ["LINE", "LINE"], ["โทร", "โทร"], ["TikTok", "TikTok"], ["Walk-in", "Walk-in"]])}`}`,
      `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="afSave">${f.id ? "บันทึก" : "จองคิว"}</button>`, `สาขา${brName(D.oneBranch())}`);
  };
  const openApptForm = (patch = {}) => { S.af = { date: S.bookDate || D.today, start: 10, dur: 2, stylist: (D.stylists.find((s) => s.role === "ช่าง" && !s.billsOnly && s.id !== "ยังไม่ระบุช่าง") || {}).id || "ยังไม่ระบุช่าง", svc: "", channel: "LINE", custId: null, q: "", err: "", ...patch }; S.modal = apptModal; S.drawer = null; render(); };

  // ----- แก้ไขลูกค้า -----
  const custEditModal = () => modal("แก้ไขข้อมูลลูกค้า", `${errBox("ce")}
      <div class="field mt"><label>ชื่อลูกค้า</label>${inp("ce", "name")}</div>
      <div class="field"><label>เบอร์โทร</label><input class="input" value="${esc(S.ce.phone)}" disabled><div class="faint">ในต้นแบบนี้เบอร์ถูกปิดบางส่วนเพื่อความเป็นส่วนตัว จึงแก้ไม่ได้</div></div>
      <div class="field"><label>หมายเหตุ / ข้อควรระวัง (แสดงให้ช่างเห็นทุกครั้ง)</label>${inp("ce", "note", 'placeholder="เช่น แพ้แอมโมเนีย / ชอบช่างเปิ้ล"')}</div>
      <label class="check"><input type="checkbox" data-f="ce.pdpa" ${S.ce.pdpa ? "checked" : ""}><span><b>ลูกค้ายินยอมให้ร้านเก็บข้อมูล (PDPA)</b><br><span class="faint">ให้ลูกค้าติ๊กเอง</span></span></label>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="ceSave">บันทึก</button>`, S.ce.id);

  // ----- สต็อก -----
  const stockKey = (x) => x.br + "|" + x.code;
  const stockEditModal = () => modal("แก้ไขสินค้า", `${errBox("se")}
      <div class="grid g-3 mt"><div class="field"><label>คงเหลือ</label>${inp("se", "qty", 'type="number" min="0" inputmode="numeric"')}</div><div class="field"><label>ขั้นต่ำ</label>${inp("se", "min", 'type="number" min="0"')}</div><div class="field"><label>สูงสุด</label>${inp("se", "max", 'type="number" min="0"')}</div></div>
      <div class="faint">ต่ำกว่าขั้นต่ำ = ขึ้นในรายการต้องสั่ง · ระบบแนะนำให้สั่งจนถึงจำนวนสูงสุด</div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="seSave">บันทึก</button>`, `${S.se.code} · ${esc(S.se.name)} · ${S.se.br}`);
  const stockCountModal = () => modal("นับสต็อก", `
      <div class="faint mt" style="margin-bottom:8px">กรอกจำนวนที่นับได้จริง ช่องที่ไม่แก้จะคงค่าเดิม · แสดง ${S.sc.rows.length} รายการตามตัวกรองที่เลือก</div>
      <div class="table-wrap" style="max-height:52vh;overflow:auto"><table class="table"><thead><tr><th>สินค้า</th><th class="r">ในระบบ</th><th class="r" style="width:110px">นับได้</th></tr></thead><tbody>
      ${S.sc.rows.map((k2, i) => { const x = D.stock.find((y) => stockKey(y) === k2); return `<tr><td><b>${esc(x.name)}</b><div class="faint">${x.code} · ${x.br}</div></td><td class="r num">${x.qty}</td><td class="r"><input class="input" style="width:90px;text-align:right" type="number" min="0" inputmode="numeric" value="${esc(S.sc.v[i] ?? "")}" placeholder="${x.qty}" data-f="sc.v.${i}"></td></tr>`; }).join("")}
      </tbody></table></div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="scSave">บันทึกผลนับ</button>`, branchLabel());
  const stockAddModal = () => modal("เพิ่มสินค้าใหม่", `${errBox("sa")}
      <div class="grid g-2 mt"><div class="field"><label>รหัสสินค้า *</label>${inp("sa", "code", 'placeholder="เช่น SH-02"')}</div><div class="field"><label>สาขา</label>${sel("sa", "br", D.branches.filter((b) => b.code !== "ALL").map((b) => [b.code, `${b.name} (${b.code})`]))}</div></div>
      <div class="field"><label>ชื่อสินค้า *</label>${inp("sa", "name", 'placeholder="เช่น แชมพู Keratin 350ml"')}</div>
      <div class="nc-sec">ประเภท</div>${pick("sa", "cat", [["ขายหน้าร้าน", "ขายหน้าร้าน"], ["ใช้ในร้าน", "ใช้ในร้าน"], ["อุปกรณ์", "อุปกรณ์"]])}
      <div class="grid g-3 mt"><div class="field"><label>คงเหลือ</label>${inp("sa", "qty", 'type="number" min="0"')}</div><div class="field"><label>ขั้นต่ำ</label>${inp("sa", "min", 'type="number" min="0"')}</div><div class="field"><label>สูงสุด</label>${inp("sa", "max", 'type="number" min="0"')}</div></div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="saSave">เพิ่มสินค้า</button>`);
  const poRows = () => D.stock.filter((x) => x.qty < x.min).map((x) => ({ x, need: Math.max(0, (x.max || x.min) - x.qty) })).filter((r) => r.need > 0);
  const poModal = () => { const rows = poRows(); return modal("ใบสั่งซื้อ", `
      <div class="faint mt" style="margin-bottom:8px">${rows.length} รายการ · สั่งให้ถึงจำนวนสูงสุด · ${branchLabel()}</div>
      <div class="table-wrap" style="max-height:52vh;overflow:auto"><table class="table"><thead><tr><th>สินค้า</th><th>สาขา</th><th class="r">คงเหลือ</th><th class="r">สั่ง</th></tr></thead><tbody>
      ${rows.map(({ x, need }) => `<tr><td><b>${esc(x.name)}</b><div class="faint">${x.code}</div></td><td>${x.br}</td><td class="r num">${x.qty}</td><td class="r num"><b>${need}</b></td></tr>`).join("") || `<tr><td colspan="4"><div class="empty">ไม่มีรายการต้องสั่ง</div></td></tr>`}
      </tbody></table></div>`,
    `<button class="btn" data-action="closeModal">ปิด</button><button class="btn" data-action="poCSV">⬇ ดาวน์โหลด Excel</button><button class="btn primary xl" data-action="poReceive">✓ ของมาครบแล้ว รับเข้าสต็อก</button>`, "ส่งไฟล์ให้ซัพพลายเออร์ได้ทันที"); };

  // ----- ค่าใช้จ่าย -----
  const EXCAT = [["RENT", "ค่าเช่า"], ["SALARY", "เงินเดือน"], ["PRODUCT", "สินค้า / วัสดุ"], ["UTILITY", "ค่าน้ำ-ไฟ"], ["OTHER", "อื่น ๆ"]];
  const expenseModal = () => modal("บันทึกค่าใช้จ่าย", `${errBox("ex")}
      <div class="grid g-2 mt"><div class="field"><label>สาขา</label>${sel("ex", "br", D.branches.filter((b) => b.code !== "ALL").map((b) => [b.code, `${b.name} (${b.code})`]))}</div><div class="field"><label>เดือน</label>${inp("ex", "period", 'type="month"')}</div></div>
      <div class="nc-sec">หมวด</div>${pick("ex", "cat", EXCAT)}
      <div class="grid g-2 mt"><div class="field"><label>จำนวนเงิน (บาท) *</label>${inp("ex", "amt", 'type="number" min="0" inputmode="decimal" placeholder="0"')}</div><div class="field"><label>รายละเอียด</label>${inp("ex", "desc", 'placeholder="เช่น ค่าเช่าเดือน ธ.ค."')}</div></div>`,
    `<button class="btn" data-action="closeModal">ยกเลิก</button><button class="btn primary xl" data-action="exSave">บันทึก</button>`);

  // ----- ส่งข้อความเตือนลูกค้า -----
  const remindModal = () => {
    const list = D.apptsOn(S.bookDate || D.today).filter((a) => ["booked", "noshow"].includes(a.status));
    const msg = (a) => `สวัสดีค่ะ ${custOr(a.cust).name} Mind Hair สาขา${brName(a.br)} ขอยืนยันนัด${a.status === "noshow" ? "ที่พลาดไป" : ""} ${thd(a.date)} เวลา ${hhmm(a.start)} น. (${a.svc}) สะดวกตอบกลับเพื่อยืนยันหรือเลื่อนนัดได้เลยค่ะ`;
    return modal("ส่งข้อความเตือนลูกค้า", `
      <div class="callout info mt">ℹ️ ระบบจริงจะส่งผ่าน LINE OA อัตโนมัติ ในต้นแบบนี้กด "คัดลอก" แล้ววางในแชทได้เลย</div>
      <div class="stack mt" style="max-height:50vh;overflow:auto">${list.map((a) => `<div class="card"><div class="card-b"><div class="row" style="justify-content:space-between"><b>${custOr(a.cust).name}</b>${pill(APPT[a.status])}</div><div class="faint" style="margin:6px 0">${esc(msg(a))}</div><button class="btn sm" data-action="copyMsg" data-v="${esc(msg(a))}">📋 คัดลอก</button></div></div>`).join("") || `<div class="empty">ไม่มีลูกค้าที่ต้องเตือน</div>`}</div>`,
      `<button class="btn" data-action="closeModal">ปิด</button>`, `${list.length} คน`);
  };

  // ----- ตั้งค่า -----
  const localCount = () => { let st = {}; try { st = JSON.parse(localStorage.getItem("mh_proto_v1") || "{}"); } catch (e) {} return ["newCust", "newBills", "newAppts", "newLeaves", "expenses", "newStock", "clock"].reduce((a, k2) => a + (st[k2]?.length || 0), 0) + ["apptEdit", "stockEdit", "leaveEdit", "custEdit", "billPaid"].reduce((a, k2) => a + Object.keys(st[k2] || {}).length, 0); };
  const settingsModal = () => {
    if (!S.dc) { let c = {}; try { c = JSON.parse(localStorage.getItem("mh_drive") || "{}"); } catch (e) {} S.dc = { url: c.url || "", key: c.key || "", err: "", msg: "" }; }
    const on = !!window.MH_DRIVE, n = localCount();
    return modal("ตั้งค่า", `
      <div class="nc-sec">ฐานข้อมูล</div>
      ${on ? `<div class="callout ok">✅ เชื่อม Google Drive แล้ว · ทุกการบันทึกเขียนลง Google Sheet "Mind Hair ERP Database" ในโฟลเดอร์ Mind Hair ERP Data · สถานะล่าสุด: ${{ ok: "บันทึกครบ", saving: "กำลังบันทึก…", error: "บันทึกไม่สำเร็จ กำลังลองใหม่" }[window.MH_SYNC_STATE] || "-"}</div>`
        : `<div class="callout warn">โหมดตัวอย่าง · ข้อมูลที่ทดลองกรอกเก็บในเบราว์เซอร์เครื่องนี้เท่านั้น · ชื่อและเบอร์ลูกค้าปิดบางส่วน</div>`}
      ${on && n ? `<div class="callout info mt">มีข้อมูลที่เคยกรอกไว้ในเครื่องนี้ ${n} รายการ<div class="mt"><button class="btn primary" data-action="dcMigrate">⬆ ย้ายข้อมูลจากเครื่องนี้ขึ้น Drive</button></div></div>` : ""}
      <div class="nc-sec">ข้อมูลระบบ</div>
      <dl class="dl"><dt>ข้อมูล ณ</dt><dd>${thd(D.generatedAt)} ${D.generatedAt.slice(11)} น.</dd><dt>ผู้ใช้</dt><dd>${window.MH_USER ? esc(window.MH_USER.user) + " · " + esc(window.MH_USER.name || "") : ROLES[S.role].who} · ${ROLES[S.role].name}</dd></dl>`,
      `<button class="btn" data-action="closeModal">ปิด</button>${on ? "" : `<button class="btn danger-text" data-action="resetAsk">🗑 ล้างข้อมูลทดลองในเครื่อง</button>`}`);
  };

  const couponModal = () => `<div class="modal-wrap" data-action="closeModal"><div class="modal" data-stop>
      <h3>ใช้คูปอง / แลกแต้ม</h3><p class="faint">ลูกค้ามี ${cust(S.posCust).points} แต้ม</p>
      ${[["คูปอง 50 บาท", 50, 10], ["คูปอง 200 บาท", 200, 30], ["NEWMEMBER20 ลด 20%", Math.round(S.cart.reduce((a, b) => a + b.price * b.qty, 0) * 0.2), 0]].map(([n, v, p]) => `<button class="check" style="width:100%;margin-bottom:8px;background:none;text-align:left" data-action="useCoupon" data-n="${n}" data-v="${v}" data-p="${p}" ${p > (cust(S.posCust).points || 0) ? "disabled" : ""}><span style="flex:1"><b>${n}</b><br><span class="faint">${p ? `ใช้ ${p} แต้ม` : "โค้ดโปรโมชัน"}</span></span><b class="up">−฿${v}</b></button>`).join("")}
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
    userNew: () => { S.uf = { isNew: true, user: "", pass: "", name: "", nick: "", phone: "", role: "", branch: "NGW", staff: "", active: true, err: "" }; S.modal = userModal; render(); },
    userEdit: (d) => { const u = usersList().find((x) => x.user === d.v); S.uf = { isNew: false, pass: "", err: "", ...u, nick: u.nick || "", phone: u.phone || "", staff: u.staff || u.nick || "", branch: u.branch || "NGW", active: u.active || !u.approved, msg: !u.active && !u.approved ? "ใบสมัครนี้รออนุมัติ · ตรวจข้อมูล เลือกตำแหน่ง แล้วกดบันทึก" : "" }; S.modal = userModal; render(); },
    userSave: async () => {
      const f = S.uf;
      if (!/^[a-zA-Z0-9._-]{3,30}$/.test(f.user || "")) { f.err = "ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ - ยาว 3–30 ตัว"; return render(); }
      if (!f.role) { f.err = "เลือกตำแหน่ง"; return render(); }
      if ((f.isNew || f.pass) && String(f.pass).length < 6) { f.err = "รหัสผ่านอย่างน้อย 6 ตัว"; return render(); }
      if (f.isNew && usersList().some((u) => u.user.toLowerCase() === f.user.toLowerCase())) { f.err = "ชื่อผู้ใช้นี้มีคนใช้แล้ว"; return render(); }
      const row = { user: f.user.trim(), name: f.name, nick: f.nick, phone: f.phone, role: f.role, branch: ROLES[f.role].all ? "ALL" : f.branch === "ALL" ? "NGW" : f.branch, staff: f.staff, active: !!f.active, approved: true };
      if (LIVE()) {
        f.err = ""; f.msg = "กำลังบันทึก…"; render();
        try { const j = await window.MH_CALL("userSave", { row: { ...row, pass: f.pass || "" }, isNew: f.isNew }); if (!j.ok) { f.msg = ""; f.err = j.error; return render(); }
          const l = window.MH_USERS, i = l.findIndex((u) => u.user === j.user.user); if (i >= 0) l[i] = j.user; else l.push(j.user);
        } catch (e) { f.msg = ""; f.err = "เชื่อมต่อไม่ได้ ลองใหม่"; return render(); }
      } else { const l = usersList().slice(), i = l.findIndex((u) => u.user === row.user); if (i >= 0) l[i] = { ...l[i], ...row }; else l.push(row); D.setSet("demoUsers", l); }
      S.modal = null; toast(`บันทึกบัญชี ${row.user} · ${ROLES[row.role].name}`); render();
    },
    invNew: () => { S.iv = { role: "", branch: "NGW", note: "", err: "", link: "" }; S.modal = invModal; render(); },
    invCreate: async () => {
      const f = S.iv, br = f.role && ROLES[f.role].all ? "ALL" : f.branch;
      if (LIVE()) {
        try { const j = await window.MH_CALL("inviteCreate", { role: f.role, branch: br, note: f.note }); if (!j.ok) { f.err = j.error; return render(); } (window.MH_INVITES = window.MH_INVITES || []).push(j.invite); f.link = inviteUrl(j.invite.code); }
        catch (e) { f.err = "เชื่อมต่อไม่ได้ ลองใหม่"; return render(); }
      } else { const code = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); D.setSet("demoInvites", [...invitesList(), { code, role: f.role, branch: br, note: f.note, status: "open" }]); f.link = inviteUrl(code); }
      render();
    },
    invClose: async (d) => {
      if (LIVE()) { try { await window.MH_CALL("inviteClose", { code: d.v }); const i = window.MH_INVITES.find((x) => x.code === d.v); if (i) i.status = "closed"; } catch (e) { return toast("เชื่อมต่อไม่ได้"); } }
      else D.setSet("demoInvites", invitesList().filter((i) => i.code !== d.v));
      toast("ปิดลิงก์แล้ว"); render();
    },
    fbTab: (d) => { S.fbTab = d.v; render(); },
    fbNew: () => { S.fb = { type: "suggest", tone: "complain", br: D.oneBranch(), staff: "", channel: "LINE", cust: "", detail: "", err: "" }; S.modal = fbModal; render(); },
    fbSave: () => { const f = S.fb; if (!f.type) { f.err = "เลือกหมวด"; render(); return; } if (!f.detail.trim()) { f.err = "ใส่รายละเอียด"; render(); return; } const l = fbAll().slice(); l.unshift({ id: "f" + Date.now().toString(36), src: "customer", status: "hr", date: D.today, type: f.type, tone: f.type === "comment" ? f.tone : "", br: f.br, staff: f.staff, channel: f.channel, cust: f.cust.trim(), detail: f.detail.trim(), by: ROLES[S.role].who, read: [] }); D.setSet("feedback", l); S.modal = null; toast("ส่งให้ฝ่ายบุคคลคัดกรองแล้ว"); render(); },
    fbLetter: () => { S.fl = { br: "", staff: "", tone: "praise", detail: "", err: "" }; S.modal = letterModal; render(); },
    fbLetterSave: () => { const f = S.fl; if (!f.detail.trim()) { f.err = "เขียนข้อความ"; render(); return; } const l = fbAll().slice(); l.unshift({ id: "f" + Date.now().toString(36), src: "owner", status: "hr", date: D.today, type: "comment", tone: f.tone, br: f.br, staff: f.staff, channel: "จดหมายจากเจ้าของ", cust: "", detail: f.detail.trim(), by: ROLES[S.role].who, read: [] }); D.setSet("feedback", l); S.modal = null; toast("ส่งจดหมายให้ฝ่ายบุคคลแล้ว"); render(); },
    fbCat: (d) => { if (!canScreen()) return toast("เฉพาะฝ่ายบุคคล"); D.setSet("feedback", fbAll().map((f) => (f.id === d.id ? { ...f, cat: f.cat === d.v ? "" : d.v } : f))); render(); },
    fbRelease: (d) => { if (!canScreen()) return toast("เฉพาะฝ่ายบุคคล"); const x = fbAll().find((f) => f.id === d.v); if (!x) return; D.setSet("feedback", fbAll().map((f) => (f.id === d.v ? { ...f, status: "out", hrBy: ROLES[S.role].who } : f))); toast(x.staff ? `ส่งต่อให้ทีม และช่าง${x.staff}แล้ว` : "ส่งต่อให้ทีมแล้ว"); render(); },
    fbRead: (d) => { const k = S.role + ":" + (isStaff() ? meBill() : ""); const l = fbAll().map((f) => (f.id === d.v ? { ...f, read: [...(f.read || []), k] } : f)); D.setSet("feedback", l); render(); },
    tmNav: (d) => { S.tmDate = addDays(S.tmDate || D.today, +d.v); render(); },
    tmToday: () => { S.tmDate = D.today; render(); },
    promoNew: () => { S.pm = { i: -1, name: "", detail: "", from: D.today, to: addDays(D.today, 30), err: "" }; S.modal = promoModal; render(); },
    promoEdit: (d) => { S.pm = { i: +d.v, ...promos()[+d.v], err: "" }; S.modal = promoModal; render(); },
    promoSave: () => { const f = S.pm; if (!f.name.trim()) { f.err = "ใส่ชื่อโปร"; render(); return; } const l = promos().slice(), r = { name: f.name.trim(), detail: f.detail.trim(), from: f.from, to: f.to, on: f.i >= 0 ? l[f.i].on : true }; if (f.i >= 0) l[f.i] = r; else l.unshift(r); D.setSet("promos", l); S.modal = null; toast("บันทึกโปรโมชั่นแล้ว"); render(); },
    promoToggle: (d) => { const l = promos().map((p) => ({ ...p })); l[+d.v].on = !l[+d.v].on; D.setSet("promos", l); render(); },
    cmMonth: (d) => { S.cmMonth = d.v; render(); },
    cmExport: () => { const ym = S.cmMonth || D.today.slice(0, 7); downloadCSV(`ค่าคอม-${ym}.csv`, [["พนักงาน", "บทบาท", "สาขา", "อัตรา %", "บิล", "ยอดบิล", "ค่าคอม"], ...commRows(ym).map((r) => [r.name, r.role, r.branch, r.rate, r.bills, r.rev, Math.round(r.comm)])]); },
    staffEdit: (d) => { const x = D.staffBy(d.v); S.sf = { name: x.name, role: x.role, rate: x.rate, branch: x.branch, err: "" }; S.modal = staffModal; render(); },
    staffSave: () => { const f = S.sf, rate = f.role === "ผู้ช่วย" ? D.ASSIST_RATE : +f.rate; if (f.role === "ช่าง" && !(rate >= 0 && rate <= 100 && f.rate !== "")) { f.err = "ใส่ % ระหว่าง 0–100"; render(); return; } D.setStaff(f.name, { role: f.role, rate }); S.modal = null; toast(`บันทึกแล้ว · ${f.name} ${f.role} ${rate}%`); render(); },
    svcCat: (d) => { S.svcCat = d.v; render(); },
    svcNew: () => { const cats = D.serviceCats.filter((c) => c.id !== "retail"); S.sv = { cat: cats.some((c) => c.id === S.svcCat) ? S.svcCat : cats[0].id, id: "", name: "", price: "", err: "" }; S.modal = svcModal; render(); },
    svcEdit: (d) => { const c = D.serviceCats.find((x) => x.items.some((i) => i.id === d.v)), it = c.items.find((i) => i.id === d.v); S.sv = { cat: c.id, id: it.id, name: it.name, price: it.price, err: "" }; S.modal = svcModal; render(); },
    svcSave: () => { const f = S.sv; if (!f.name.trim() || !(+f.price >= 0) || f.price === "") { f.err = "กรอกชื่อและราคาให้ครบ"; render(); return; } if (f.id) D.editSvc(f.cat, f.id, { name: f.name.trim(), price: +f.price }); else D.addSvc(f.cat, f.name.trim(), +f.price); S.modal = null; toast("บันทึกบริการแล้ว"); render(); },
    botTest: () => { const a = botAnswer(S.bt.q || ""); S.bt.ans = a; S.bt.hit = !a.startsWith("ไม่ตรง"); render(); },
    botNew: () => { S.bm = { i: -1, kw: "", reply: "", err: "" }; S.modal = botModal; render(); },
    botEdit: (d) => { const r = botRules()[+d.v]; S.bm = { i: +d.v, kw: r.kw, reply: r.reply, err: "" }; S.modal = botModal; render(); },
    botSave: () => { const f = S.bm; if (!f.kw.trim() || !f.reply.trim()) { f.err = "กรอกคำค้นและข้อความตอบกลับ"; render(); return; } const list = botRules().slice(); const r = { kw: f.kw.trim(), reply: f.reply.trim() }; if (f.i >= 0) list[f.i] = r; else list.push(r); D.setSet("chatbot", list); S.modal = null; toast("บันทึกคำตอบแล้ว"); render(); },
    botDel: (d) => { const list = botRules().slice(); list.splice(+d.v, 1); D.setSet("chatbot", list); toast("ลบแล้ว"); render(); },
    permToggle: (d) => { const P = JSON.parse(JSON.stringify(perms())); const l = P[d.p] || (P[d.p] = []); const i = l.indexOf(d.r); if (i >= 0) l.splice(i, 1); else l.push(d.r); D.setSet("perms2", P); toast(`${ROLES[d.r].name}: ${i >= 0 ? "ซ่อน" : "แสดง"}เมนู ${TITLES[d.p]}`); render(); },
    permEditToggle: (d) => { const E = JSON.parse(JSON.stringify(D.getSet("permsEdit2", EDIT_DEFAULT))); const l = E[d.p] || (E[d.p] = []); const i = l.indexOf(d.r); if (i >= 0) l.splice(i, 1); else l.push(d.r); D.setSet("permsEdit2", E); render(); },
    permReset: () => { D.setSet("perms2", PERM_DEFAULT); D.setSet("permsEdit2", EDIT_DEFAULT); toast("คืนค่าสิทธิ์ตั้งต้นแล้ว"); render(); },
    // ----- ฟอร์มทั่วไป -----
    fPick: (d) => { S[d.o][d.k] = String(S[d.o][d.k]) === d.v ? "" : d.v; render(); },
    // ----- นัดคิว -----
    newAppt: (d) => openApptForm(d && d.c ? { custId: d.c } : {}),
    slot: (d, e, t) => {
      if (e.target.closest(".appt")) return;
      const r = t.getBoundingClientRect(); const h = 9 + Math.floor(((e.clientX - r.left) / r.width) * 12 * 2) / 2;
      openApptForm({ stylist: d.s, start: Math.min(20.5, Math.max(9, h)) });
    },
    afFind: () => {
      const q = (S.af.q || "").trim(), qd = q.replace(/\D/g, "");
      const c = qd.length >= 4 ? D.customers.find((x) => x.phone.replace(/[^\dx]/g, "").endsWith(qd.slice(-4))) : q ? D.customers.find((x) => x.name.includes(q)) : null;
      if (c) { S.af.custId = c.id; S.af.err = ""; } else S.af.err = "ไม่พบลูกค้า · ลองใช้ 4 ตัวท้ายเบอร์ หรือเว้นว่างเป็น Walk-in";
      render();
    },
    afClearCust: () => { S.af.custId = null; render(); },
    afSave: () => {
      const f = S.af, start = +f.start, end = Math.min(21, start + +f.dur);
      if (!f.date) { f.err = "เลือกวันที่"; return render(); }
      const clash = D.apptsOn(f.date).find((a) => a.id !== f.id && a.stylist === f.stylist && f.stylist !== "ยังไม่ระบุช่าง" && a.start < end && start < a.end);
      if (clash && !f.force) { f.err = `ช่าง${f.stylist}มีคิว ${custOr(clash.cust).name} ${hhmm(clash.start)}–${hhmm(clash.end)} ชนกัน · กดบันทึกอีกครั้งถ้าต้องการจองซ้อน`; f.force = true; return render(); }
      const patch = { date: f.date, start, end, stylist: f.stylist, svc: f.svc.trim() || "ไม่ได้ระบุบริการ", cust: f.custId || null };
      if (f.id) { D.editAppt(D.apptById(f.id), f.mode === "move" ? { ...patch, status: "booked" } : patch); toast(f.mode === "move" ? `เลื่อนนัดเป็น ${thd(f.date)} ${hhmm(start)} แล้ว` : "บันทึกการแก้ไขคิวแล้ว"); }
      else { D.addAppt({ id: "n" + Date.now().toString(36), br: D.oneBranch(), ...patch, assist: null, status: "booked", channel: f.channel || "-" }); toast(`✓ จองคิว ${thd(f.date)} ${hhmm(start)} · ช่าง${f.stylist} แล้ว`); }
      S.modal = null; S.bookDate = f.date; render();
    },
    editAppt: (d) => { const a = D.apptById(d.v); openApptForm({ id: a.id, date: a.date, start: a.start, dur: Math.max(0.5, Math.round((a.end - a.start) * 2) / 2), stylist: a.stylist, svc: a.svc === "ไม่ได้ระบุบริการ" ? "" : a.svc, custId: a.cust, channel: a.channel }); },
    moveAppt: (d) => { A.editAppt(d); S.af.mode = "move"; render(); },
    rebook: (d) => { const a = D.apptById(d.v); openApptForm({ custId: a.cust, svc: a.svc, stylist: a.stylist, date: addDays(D.today, 1) }); },
    cancelAppt: (d) => { S.cancelId = d.v; S.drawer = null; S.modal = confirmModal("ยกเลิกคิวนี้?", `${custOr(D.apptById(d.v).cust).name} · ${hhmm(D.apptById(d.v).start)} · คิวจะหายจากตารางช่าง`, "ยืนยันยกเลิก", "cancelOk"); render(); },
    cancelOk: () => { D.editAppt(D.apptById(S.cancelId), { status: "cancelled" }); S.modal = null; toast("ยกเลิกคิวแล้ว"); render(); },
    bookNav: (d) => { const v = S.bookView || "day", cur = S.bookDate || D.today; if (v === "month") { const t = new Date(cur.slice(0, 8) + "01T00:00:00"); t.setMonth(t.getMonth() + +d.v); S.bookDate = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-01`; } else S.bookDate = addDays(cur, (v === "week" ? 7 : 1) * +d.v); render(); },
    bookView: (d) => { S.bookView = d.v; render(); },
    bookGo: (d) => { S.bookDate = d.v; S.bookView = "day"; render(); },
    bookToday: () => { S.bookDate = D.today; render(); },
    remind: () => { S.modal = remindModal; render(); },
    copyMsg: (d) => { navigator.clipboard?.writeText(d.v).then(() => toast("คัดลอกข้อความแล้ว วางในแชท LINE ได้เลย"), () => toast("คัดลอกไม่ได้ ลองกดค้างที่ข้อความแล้วคัดลอกเอง")); },
    // ----- ลูกค้า -----
    custEdit: (d) => { const c = cust(d.v); S.ce = { id: c.id, name: c.name, phone: c.phone, note: c.note || "", pdpa: !!c.pdpa, err: "" }; S.modal = custEditModal; render(); },
    ceSave: () => { if (!S.ce.name.trim()) { S.ce.err = "กรุณากรอกชื่อ"; return render(); } D.editCust(cust(S.ce.id), { name: S.ce.name.trim(), note: S.ce.note.trim(), pdpa: S.ce.pdpa }); S.modal = null; toast("บันทึกข้อมูลลูกค้าแล้ว"); render(); },
    custTab: (d) => { S.custTab = d.v; render(); },
    custBill: (d) => { S.posCust = d.v; S.posAppt = null; S.cart = []; S.pay = null; S.coupon = null; S.posView = "new"; location.hash = "#/pos"; render(); },
    redeem: (d) => { const c = cust(d.c); if (c.points < +d.p) return toast("แต้มไม่พอ"); D.editCust(c, { points: c.points - +d.p }); toast(`แลก ${d.n} แล้ว · เหลือ ${c.points} แต้ม · ใช้ได้ตอนเปิดบิล`); render(); },
    // ----- สต็อก -----
    stockEdit: (d) => { const x = D.stock.find((y) => stockKey(y) === d.v); S.se = { key: d.v, code: x.code, name: x.name, br: x.br, qty: x.qty, min: x.min, max: x.max, err: "" }; S.modal = stockEditModal; render(); },
    seSave: () => { const f = S.se, n = (v) => Math.max(0, parseInt(v) || 0); if (n(f.max) && n(f.max) < n(f.min)) { f.err = "สูงสุดต้องไม่น้อยกว่าขั้นต่ำ"; return render(); } D.editStock(D.stock.find((y) => stockKey(y) === f.key), { qty: n(f.qty), min: n(f.min), max: n(f.max) }); S.modal = null; toast("บันทึกสต็อกแล้ว"); render(); },
    stockCount: () => { S.sc = { rows: stockRows().slice(0, 60).map(stockKey), v: {} }; S.modal = stockCountModal; render(); },
    scSave: () => { let n = 0; S.sc.rows.forEach((k2, i) => { const v = S.sc.v[i]; if (v !== undefined && v !== "") { D.editStock(D.stock.find((y) => stockKey(y) === k2), { qty: Math.max(0, parseInt(v) || 0) }); n++; } }); S.modal = null; toast(`บันทึกผลนับ ${n} รายการแล้ว`); render(); },
    stockAdd: () => { S.sa = { code: "", name: "", br: D.oneBranch(), cat: "ขายหน้าร้าน", qty: 0, min: 0, max: 0, err: "" }; S.modal = stockAddModal; render(); },
    saSave: () => { const f = S.sa; if (!f.code.trim() || !f.name.trim()) { f.err = "กรอกรหัสและชื่อสินค้า"; return render(); } if (D.stock.some((x) => x.br === f.br && x.code === f.code.trim())) { f.err = "รหัสนี้มีในสาขานี้แล้ว"; return render(); } D.addStock({ br: f.br, code: f.code.trim(), name: f.name.trim(), cat: f.cat || "ขายหน้าร้าน", qty: +f.qty || 0, min: +f.min || 0, max: +f.max || 0, unit: "", used7: 0 }); S.modal = null; S.stockFilter = "all"; S.stockQ = f.code.trim(); toast("เพิ่มสินค้าแล้ว"); render(); },
    po: () => { S.modal = poModal; render(); },
    poCSV: () => downloadCSV(`ใบสั่งซื้อ-${S.branch}-${D.today}.csv`, [["รหัส", "สินค้า", "สาขา", "คงเหลือ", "ขั้นต่ำ", "สูงสุด", "จำนวนสั่ง"], ...poRows().map(({ x, need }) => [x.code, x.name, x.br, x.qty, x.min, x.max, need])]),
    poReceive: () => { const r = poRows(); r.forEach(({ x, need }) => D.editStock(x, { qty: x.qty + need })); S.modal = null; toast(`รับเข้าสต็อก ${r.length} รายการแล้ว`); render(); },
    // ----- การเงิน -----
    expense: () => { S.ex = { br: D.oneBranch(), period: S.finMonth || D.today.slice(0, 7), cat: "RENT", amt: "", desc: "", err: "" }; S.modal = expenseModal; render(); },
    exSave: () => { const f = S.ex, amt = parseFloat(f.amt); if (!(amt > 0)) { f.err = "ใส่จำนวนเงินมากกว่า 0"; return render(); } D.addExpense({ br: f.br, cat: f.cat || "OTHER", desc: f.desc.trim() || (EXCAT.find((c) => c[0] === f.cat) || [, "อื่น ๆ"])[1], amt, period: f.period }); S.modal = null; S.finMonth = f.period; toast(`บันทึกค่าใช้จ่าย ฿${baht(amt)} แล้ว`); render(); },
    exportDash: () => { const rows = D.billsIn().filter((b) => b.paid); downloadCSV(`ยอดขาย-${S.branch}-${D.today}.csv`, [["เลขที่บิล", "วันที่", "เวลา", "สาขา", "ลูกค้า", "ช่าง", "ผู้ช่วย", "รายการ", "ส่วนลด", "ยอดชำระ", "วิธีชำระ"], ...rows.map((b) => [b.no, b.date, b.time.slice(11), b.br, b.cust ? custOr(b.cust).name : "", b.stylist || "", b.assist || "", b.items.map((i) => i.name).join(" + "), b.disc, b.total, b.pay.map((p) => PAYM[p.method] || p.method).join(" + ")])]); },
    exportPay: () => downloadCSV(`ค่าคอม-${D.today}.csv`, [["พนักงาน", "เงินเดือน", "ค่าคอม", "หักสาย", "สุทธิ"], ...D.payroll.map((p) => [p.name, p.base, p.comm, p.late, p.net])]),
    exportStock: () => downloadCSV(`สต็อก-${S.branch}-${D.today}.csv`, [["รหัส", "สินค้า", "สาขา", "ประเภท", "คงเหลือ", "ขั้นต่ำ", "สูงสุด"], ...stockRows().map((x) => [x.code, x.name, x.br, x.cat, x.qty, x.min, x.max])]),
    print: () => window.print(),
    printBill: () => { document.body.classList.add("print-drawer"); window.print(); setTimeout(() => document.body.classList.remove("print-drawer"), 500); },
    payUnpaid: (d) => { const b = D.bills.find((x) => x.no === d.v); D.payBill(b, d.m); toast(`ปิดบิล ${b.no} ด้วย${PAYM[d.m]} แล้ว`); S.drawer = billDrawer(b.no); render(); },
    // ----- ระบบ -----
    settings: () => { S.dc = null; S.modal = settingsModal; render(); },
    dcConnect: async () => {
      const f = S.dc, url = f.url.trim(), key = f.key.trim();
      if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)) { f.err = "URL ต้องเป็นแบบ https://script.google.com/macros/s/…/exec"; return render(); }
      if (!key) { f.err = "ใส่รหัสลับ"; return render(); }
      f.err = ""; f.msg = "กำลังทดสอบการเชื่อมต่อ…"; render();
      try { const j = await (await fetch(`${url}?action=ping&key=${encodeURIComponent(key)}`)).json(); if (!j.ok) throw new Error(j.error); localStorage.setItem("mh_drive", JSON.stringify({ url, key })); f.msg = `เชื่อมกับ "${esc(j.title)}" สำเร็จ กำลังโหลดใหม่…`; render(); setTimeout(() => location.reload(), 900); }
      catch (e) { f.msg = ""; f.err = "เชื่อมไม่สำเร็จ: " + (e.message || e) + " · ตรวจ URL / รหัส และตั้งสิทธิ์เข้าถึงเป็น Anyone"; render(); }
    },
    dcOff: () => { localStorage.removeItem("mh_drive"); location.reload(); },
    dcMigrate: async () => {
      let st = {}; try { st = JSON.parse(localStorage.getItem("mh_proto_v1") || "{}"); } catch (e) {}
      const ops = [], put = (table, rows) => rows.length && ops.push({ table, rows });
      const cust2 = Object.entries(st.custEdit || {}).map(([id, p]) => { const c = cust(id); if (!c) return null; Object.assign(c, p); return c; }).filter(Boolean);
      put("customers", [...(st.newCust || []), ...cust2]);
      const bills2 = Object.entries(st.billPaid || {}).map(([no, m]) => { const b = D.bills.find((x) => x.no === no); if (!b) return null; b.paid = 1; b.pay = [{ method: m, amt: b.total }]; return b; }).filter(Boolean);
      put("bills", [...(st.newBills || []), ...bills2]);
      const appts2 = Object.entries(st.apptEdit || {}).map(([id, p]) => { const a = D.apptById(id); if (!a) return null; Object.assign(a, p); return a; }).filter(Boolean);
      put("appointments", [...(st.newAppts || []), ...appts2].map((a) => { const r = { ...a }; delete r._row; return r; }));
      const leaves2 = Object.entries(st.leaveEdit || {}).map(([id, v]) => { const l = D.leaves.find((x) => x.id === id); if (!l) return null; l.status = v; return l; }).filter(Boolean);
      put("leaves", [...(st.newLeaves || []), ...leaves2]);
      const stock2 = Object.entries(st.stockEdit || {}).map(([k2, p]) => { const x = D.stock.find((y) => y.br + "|" + y.code === k2); if (!x) return null; Object.assign(x, p); return x; }).filter(Boolean);
      put("stock", [...(st.newStock || []), ...stock2].map((x) => ({ ...x, key: x.br + "|" + x.code })));
      put("expenses", (st.expenses || []).map((e, i) => ({ id: e.id || "m" + Date.now().toString(36) + i, ...e })));
      put("clock", (st.clock || []).map((r, i) => ({ id: r.id || "mc" + Date.now().toString(36) + i, ...r })));
      if (!ops.length) { toast("ไม่มีข้อมูลในเครื่องให้ย้าย"); return; }
      toast("กำลังย้ายข้อมูลขึ้น Drive…");
      try { const j = await window.MH_PUSH(ops); if (!j.ok) throw new Error(j.error); localStorage.removeItem("mh_proto_v1"); toast(`✓ ย้ายข้อมูล ${ops.reduce((a, o) => a + o.rows.length, 0)} รายการขึ้น Drive แล้ว`); setTimeout(() => location.reload(), 1200); }
      catch (e) { toast("ย้ายไม่สำเร็จ: " + (e.message || e)); }
    },
    resetAsk: () => { S.modal = confirmModal("ล้างข้อมูลทดลองทั้งหมด?", "บิล คิว ลูกค้า สต็อก และค่าใช้จ่ายที่กรอกในต้นแบบนี้จะหายทั้งหมด กลับเป็นข้อมูลตั้งต้นจากระบบเดิม", "ล้างข้อมูล", "resetOk"); render(); },
    resetOk: () => window.MH_RESET(),
    logout: () => { S.modal = confirmModal("ออกจากระบบ?", window.MH_USER ? "ต้องใส่ชื่อผู้ใช้และรหัสผ่านใหม่เมื่อเข้าใช้ครั้งถัดไป" : "ต้องเลือกตำแหน่งเข้าสู่ระบบใหม่", "ออกจากระบบ", "logoutOk"); render(); },
    logoutOk: () => { S.modal = null; if (window.MH_USER) return window.MH_LOGOUT(); S.loggedOut = true; render(); },
    login: (d) => { S.loggedOut = false; S.role = d.v; S.branch = ROLES[d.v].branch; location.hash = "#/" + HOME[d.v]; render(); },
    // ----- พนักงาน -----
    lfType: (d) => { S.lf.type = d.v; render(); },
    leaveSend: () => {
      const f = S.lf; if (!f.from || !f.to || f.to < f.from) { f.err = "ตรวจวันที่ให้ถูกต้อง"; return render(); }
      if (!f.reason.trim()) { f.err = "กรอกเหตุผลสั้น ๆ"; return render(); }
      const th = (iso) => thd(iso);
      D.addLeave({ id: "nl" + Date.now().toString(36), who: myName() || "ฉัน", branch: D.oneBranch(), type: f.type, from: th(f.from), to: th(f.to), reason: f.reason.trim(), status: "pending" });
      S.lf = { type: f.type, from: "", to: "", reason: "", err: "" }; toast("ส่งคำร้องให้หัวหน้าแล้ว · รออนุมัติในเมนู รออนุมัติ"); render();
    },
    nav: () => $("#shell").classList.toggle("nav-open"),
    range: (d) => { S.range = d.v; render(); },
    pickAppt: (d) => { const a = D.apptById(d.v); S.posAppt = a.id; S.posCust = a.cust; S.posStylist = a.stylist; S.cart = []; S.pay = null; S.coupon = null; S.pdpa = false; render(); },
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
      const id = "W" + Date.now().toString(36).toUpperCase(); // ไม่ชนกันแม้หลายเครื่องลงพร้อมกัน
      const name = n.name.trim().startsWith("คุณ") ? n.name.trim() : "คุณ" + n.name.trim();
      const notes = [n.allergy === "yes" ? "แพ้: " + (n.allergyNote || "ไม่ระบุ") : "", n.note].filter(Boolean).join(" · ");
      const live = !!(window.MH_DRIVE && window.MH_DRIVE.token);
      const row = { id, name: name + (n.nick ? ` (${n.nick})` : ""), phone: live ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}` : `${digits.slice(0, 3)}-xxx-${digits.slice(-4)}`, points: 0, bills: 0, last: "-", branch: S.branch === "ALL" ? D.oneBranch() : S.branch, tier: "ใหม่", pdpa: n.pdpa, note: notes, spend: 0, source: n.source || "", gender: n.gender || "", birthday: n.birthday || "", createdBy: myName() };
      if (D.addCust) D.addCust(row); else D.customers.unshift(row);
      S.modal = null;
      if (n.from === "pos") { S.posCust = id; S.pdpa = n.pdpa; } else { S.custSel = id; S.custQ = ""; S.custFilter = "all"; S.custPage = 0; }
      render(); toast(`✓ ลงทะเบียนแล้ว รหัส #${id.slice(1)}${live ? "" : " (โหมดตัวอย่าง เก็บในเครื่องนี้)"}`);
    },
    cat: (d) => { S.posCat = d.v; render(); },
    add: (d) => { const it = D.serviceCats.flatMap((c) => c.items).find((x) => x.id === d.v); const ex = S.cart.find((l) => l.id === it.id); ex ? ex.qty++ : S.cart.push({ ...it, qty: 1 }); render(); },
    rm: (d) => { S.cart.splice(+d.v, 1); if (!S.cart.length) S.pay = null; render(); },
    pay: (d) => { S.pay = d.v; render(); },
    coupon: () => { S.modal = couponModal; render(); },
    useCoupon: (d) => { S.coupon = { name: d.n, v: +d.v, p: +d.p || 0 }; S.modal = null; render(); },
    unCoupon: () => { S.coupon = null; render(); },
    checkout: () => {
      const c = cust(S.posCust), br = D.oneBranch();
      const sub = S.cart.reduce((a, b) => a + b.price * b.qty, 0), disc = Math.min(sub, S.coupon?.v || 0), t = sub - disc, pts = Math.floor(t / 200);
      const ymd = D.today.replace(/-/g, ""), seq = D.bills.filter((b) => b.br === br && b.no.includes("-" + ymd + "-")).length + 1;
      const no = `${br}-${ymd}-${String(seq).padStart(4, "0")}`;
      const PM = { cash: "CASH", qr: "QR", card: "CREDIT_CARD", transfer: "TRANSFER", wallet: "EWALLET" };
      const pay = S.pay === "split" ? [{ method: "CASH", amt: Math.ceil(t / 2) }, { method: "TRANSFER", amt: t - Math.ceil(t / 2) }] : [{ method: PM[S.pay] || "CASH", amt: t }];
      const catOf = (id) => (D.serviceCats.find((x) => x.items.some((i) => i.id === id)) || { id: "other" }).id.toUpperCase();
      D.addBill({ no, br, time: `${D.today} ${nowClock()}`, date: D.today, paid: 1, sub, disc, total: t, pts, stylist: S.posStylist || null, assist: S.posAssist || null, items: S.cart.map((l) => ({ name: l.name, cat: catOf(l.id), qty: l.qty, amt: l.price * l.qty })), pay, cust: c.id });
      if (S.posAppt) D.editAppt(D.apptById(S.posAppt), { status: "paid" });
      D.editCust(c, { points: (c.points || 0) + pts - (S.coupon?.p || 0), bills: (c.bills || 0) + 1, last: thd(D.today), pdpa: c.pdpa || S.pdpa });
      let cut = 0; S.cart.forEach((l) => { if (l.id.startsWith("r_")) { const x = D.stock.find((y) => y.br === br && y.code === l.id.slice(2)) || D.stock.find((y) => y.code === l.id.slice(2)); if (x) { D.editStock(x, { qty: Math.max(0, x.qty - l.qty) }); cut++; } } });
      toast(`✓ ปิดบิล ${no} ฿${baht(t)} · ${c.name} +${pts} แต้ม${cut ? ` · ตัดสต็อก ${cut} รายการ` : ""}`); A.walkin();
    },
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
    leave: (d) => { const l = D.leaves.find((x) => x.id === d.v); D.setLeave(l, d.s); toast(d.s === "approved" ? `อนุมัติคำร้องของ ${l.who} แล้ว` : `ไม่อนุมัติคำร้องของ ${l.who}`); render(); },
    confirmPayroll: () => { S.modal = confirmModal("อนุมัติเงินเดือนงวดนี้?", `${D.payroll.length} คน · รวม ฿${baht(D.payroll.reduce((a, b) => a + b.net, 0))} · อนุมัติแล้วงวดนี้จะถูกล็อก แก้ไขไม่ได้`, "ยืนยันอนุมัติ", "payrollOk"); render(); },
    payrollOk: () => { S.modal = null; S.payrollOk = true; toast("อนุมัติงวดนี้แล้ว · ล็อกงวด"); render(); },
    clock: () => { const t = nowClock(), inNow = !(D.clockLog[0] && D.clockLog[0].type === "in" && D.clockLog[0].date === new Date().toISOString().slice(0, 10)); D.addClock({ who: myName(), br: D.oneBranch(), type: inNow ? "in" : "out", time: t, date: new Date().toISOString().slice(0, 10) }); toast(inNow ? `เข้างาน ${t} แล้ว` : `ออกงาน ${t} แล้ว`); render(); },
    openAppt: (d) => { S.drawer = apptDrawer(d.v); render(); },
    checkin: (d) => { D.editAppt(D.apptById(d.v), { status: "in" }); S.drawer = null; toast("เช็กอินแล้ว · ลูกค้าเข้าคิวหน้า POS"); render(); },
    noshow: (d) => { D.editAppt(D.apptById(d.v), { status: "noshow" }); S.drawer = null; toast("บันทึกว่าลูกค้าไม่มาแล้ว"); render(); },
    custGoAppt: (d) => { const a = D.apptById(d.v); if (a.cust) A.custGo({ v: a.cust }); else A.close(); },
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
    A[t.dataset.action]?.(t.dataset, e, t);
  });
  document.addEventListener("change", (e) => {
    const fk = e.target.dataset.f;
    if (fk) { const [o, ...path] = fk.split("."); let obj = S[o]; while (path.length > 1) { const k3 = path.shift(); obj = obj[k3] = obj[k3] || {}; } obj[path[0]] = e.target.type === "checkbox" ? e.target.checked : e.target.value; if (fk === "lf.from" || fk === "lf.to" || fk === "fb.staff" || fk === "fb.br" || fk === "fl.br") render(); return; }
    const k2 = e.target.dataset.change; if (!k2) return;
    if (k2 === "role" && window.MH_USER && window.MH_USER.role !== "tester") return;
    if (k2 === "role") { S.role = e.target.value; S.branch = ROLES[S.role].branch; location.hash = "#/" + HOME[S.role]; render(); return; }
    if (k2 === "pdpa") S.pdpa = e.target.checked; else S[k2] = e.target.value;
    if (k2 === "branch") { S.histPage = 0; S.custPage = 0; S.custSel = null; S.posAppt = null; S.posStylist = ""; }
    render();
  });
  document.addEventListener("input", (e) => {
    const fk = e.target.dataset.f;
    if (fk) { const [o, ...path] = fk.split("."); let obj = S[o]; while (path.length > 1) { const k3 = path.shift(); obj = obj[k3] = obj[k3] || {}; } obj[path[0]] = e.target.type === "checkbox" ? e.target.checked : e.target.value; if (S[o]) { S[o].err = ""; S[o].force = false; } return; }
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
  if (window.MH_USER) { const u = window.MH_USER; S.role = ROLES[u.role] ? u.role : "stylist"; S.branch = ROLES[S.role].all ? "ALL" : u.branch && u.branch !== "ALL" ? u.branch : ROLES[S.role].branch; ROLES[S.role] = { ...ROLES[S.role], branch: S.branch, who: u.nick || u.name || u.user }; }
  window.MH_ONSYNC = () => { const el = document.querySelector("[data-sync]"); if (el) el.textContent = { ok: "บันทึกแล้ว", saving: "กำลังบันทึก…", error: "⚠️ บันทึกไม่สำเร็จ กำลังลองใหม่" }[window.MH_SYNC_STATE]; };
  // ---------- ดึงหน้าลงเพื่อรีเฟรช (มือถือ / iPad) ----------
  (() => {
    const el = document.createElement("div"); el.className = "ptr"; el.innerHTML = `<div class="ptr-ico">↻</div><div class="ptr-txt">ดึงลงเพื่อรีเฟรช</div>`; document.body.appendChild(el);
    const TH = 80, MAX = 120; let y0 = null, d = 0, busy = false;
    const scrolledParent = (t) => { for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) return true; return false; };
    const set = (v) => { d = v; const k = Math.min(1, v / TH); el.style.transform = `translate(-50%, ${Math.min(v, MAX) - 60}px)`; el.style.opacity = k; el.querySelector(".ptr-ico").style.transform = `rotate(${k * 270}deg)`; el.classList.toggle("ready", v >= TH); el.querySelector(".ptr-txt").textContent = v >= TH ? "ปล่อยเพื่อรีเฟรช" : "ดึงลงเพื่อรีเฟรช"; };
    addEventListener("touchstart", (e) => { if (busy || S.modal || S.drawer || window.scrollY > 0 || e.touches.length > 1 || scrolledParent(e.target)) { y0 = null; return; } y0 = e.touches[0].clientY; el.style.transition = "none"; }, { passive: true });
    addEventListener("touchmove", (e) => { if (y0 === null) return; const dy = e.touches[0].clientY - y0; if (dy <= 0 || window.scrollY > 0) { set(0); return; } set(dy * 0.5); if (e.cancelable && dy > 10) e.preventDefault(); }, { passive: false });
    addEventListener("touchend", () => { if (y0 === null) return; y0 = null; el.style.transition = ""; if (d >= TH) { busy = true; el.classList.add("spin"); el.querySelector(".ptr-txt").textContent = "กำลังรีเฟรช…"; el.style.transform = "translate(-50%, 20px)"; setTimeout(() => location.reload(), 450); } else set(0); });
  })();
  window.MH_NOTIFY = (m) => toast("⚠️ " + m);
  render();
})();
