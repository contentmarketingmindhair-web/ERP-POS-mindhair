// เริ่มต้นระบบ: ถ้าตั้งค่าตัวเชื่อม Google ไว้ ต้องล็อกอินก่อน แล้วดึงข้อมูลจาก Google Sheet ตามสิทธิ์ของตำแหน่ง
// ถ้ายังไม่ตั้งค่า ใช้ข้อมูลตัวอย่างในเว็บ (ชื่อ/เบอร์ลูกค้าปิดบางส่วน)
(() => {
  const V = document.currentScript.dataset.v || "1";
  const load = (src) => new Promise((ok, err) => { const s = document.createElement("script"); s.src = `${src}?v=${V}`; s.onload = ok; s.onerror = err; document.body.appendChild(s); });
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TOK = "mh_tok";
  const $app = () => document.getElementById("app");
  function fromDrive(t) {
    const now = new Date(), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const cats = [];
    (t.services || []).forEach((s) => { let c = cats.find((x) => x.id === s.cat); if (!c) cats.push((c = { id: s.cat, name: s.catName, icon: s.icon, items: [] })); c.items.push({ id: s.id, name: s.name, price: s.price }); });
    const F = ["no", "br", "time", "paid", "sub", "disc", "total", "pts", "stylist", "assist", "items", "pay", "cust"];
    const bills = (t.bills || []).slice().sort((a, b) => String(a.time).localeCompare(String(b.time))).map((b) => F.map((k) => (k === "items" ? (b.items || []).map((i) => [i.name, i.cat, i.qty, i.amt]) : k === "pay" ? (b.pay || []).map((p) => [p.method, p.amt]) : b[k])));
    return {
      generatedAt: `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}`, today, branches: t.branches || [], serviceCats: cats, bills,
      customers: (t.customers || []).map((c) => ({ ...c, note: c.note || "", last: c.last || "-" })),
      appts: (t.appointments || []).map((a) => ({ ...a, start: +a.start, end: +a.end })),
      stock: t.stock || [], leaves: t.leaves || [], expenses: t.expenses || [], payroll: t.payroll || [], clock: t.clock || [], staff: t.staff || [], settings: t.settings || [],
    };
  }
  const api = async (action, body = {}) => {
    const r = await fetch(window.MH_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, token: localStorage.getItem(TOK), ...body }) });
    return r.json();
  };
  window.MH_CALL = api;
  window.MH_LOGOUT = () => { localStorage.removeItem(TOK); location.hash = "#/"; location.reload(); };

  // ---------- หน้าจอก่อนเข้าระบบ ----------
  const shell = (inner) => `<div class="login"><div class="card login-card"><div class="brand" style="text-align:center"><div class="brand-name" style="font-size:30px">MIND HAIR</div><div class="brand-sub">SEEK YOUR STYLE</div></div>${inner}</div></div>`;
  const field = (id, label, type = "text", ph = "") => `<div class="field"><label for="${id}">${label}</label><input class="input" id="${id}" type="${type}" placeholder="${ph}" autocomplete="${type === "password" ? "current-password" : "off"}" ${type === "text" ? 'autocapitalize="none"' : ""}></div>`;
  const val = (id) => (document.getElementById(id)?.value || "").trim();
  const busy = (on, msg = "") => { const b = document.getElementById("go"); if (b) { b.disabled = on; b.textContent = on ? "กำลังตรวจสอบ…" : b.dataset.t; } const e = document.getElementById("err"); if (e) e.innerHTML = msg ? `<div class="callout bad mt">⚠️ ${esc(msg)}</div>` : ""; };
  const loading = (t) => { $app().innerHTML = `<div style="display:grid;place-items:center;min-height:100vh;font-family:sans-serif;color:#6b6258">${t}</div>`; };

  function loginScreen(needsSetup) {
    $app().innerHTML = shell(needsSetup ? `
      <h3 style="text-align:center;margin:20px 0 6px">ตั้งค่าครั้งแรก · สร้างบัญชีเจ้าของ</h3><div class="faint" style="text-align:center;margin-bottom:16px">บัญชีนี้เป็นตำแหน่ง "เจ้าของ" ใช้เพิ่มบัญชีให้ HR และพนักงานต่อไป</div>
      ${field("nm", "ชื่อ")}${field("us", "ชื่อผู้ใช้ (User)", "text", "เช่น owner")}${field("pw", "รหัสผ่าน (อย่างน้อย 6 ตัว)", "password")}${field("pw2", "ยืนยันรหัสผ่าน", "password")}
      <div id="err"></div><button class="btn primary xl block mt" id="go" data-t="สร้างบัญชีและเข้าสู่ระบบ">สร้างบัญชีและเข้าสู่ระบบ</button>` : `
      <h3 style="text-align:center;margin:20px 0 16px">เข้าสู่ระบบ</h3>
      ${field("us", "ชื่อผู้ใช้ (User)")}${field("pw", "รหัสผ่าน (Password)", "password")}
      <div id="err"></div><button class="btn primary xl block mt" id="go" data-t="เข้าสู่ระบบ">เข้าสู่ระบบ</button>
      <div class="faint" style="text-align:center;margin-top:14px">ลืมรหัสผ่านหรือยังไม่มีบัญชี ติดต่อฝ่ายบุคคล (HR)</div>`);
    const go = async () => {
      const user = val("us"), pass = document.getElementById("pw").value;
      if (!user || !pass) return busy(false, "กรอกชื่อผู้ใช้และรหัสผ่าน");
      if (needsSetup && pass !== document.getElementById("pw2").value) return busy(false, "รหัสผ่านไม่ตรงกัน");
      busy(true);
      try {
        const j = await api(needsSetup ? "setup" : "login", { user, pass, name: val("nm") });
        if (!j.ok) return busy(false, j.error);
        localStorage.setItem(TOK, j.token); start();
      } catch (e) { busy(false, "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง"); }
    };
    document.getElementById("go").onclick = go;
    $app().addEventListener("keydown", (e) => e.key === "Enter" && go());
    document.getElementById(needsSetup ? "nm" : "us").focus();
  }

  async function inviteScreen(code) {
    loading("กำลังเปิดลิงก์สมัคร…");
    let iv; try { iv = await api("inviteGet", { code }); } catch (e) { iv = { ok: false }; }
    if (!iv.ok || !iv.valid) { $app().innerHTML = shell(`<div class="callout bad mt">ลิงก์สมัครนี้ใช้ไม่ได้ หรือถูกใช้ไปแล้ว · ติดต่อฝ่ายบุคคล</div>`); return; }
    $app().innerHTML = shell(`
      <h3 style="text-align:center;margin:20px 0 6px">สมัครบัญชีพนักงาน</h3><div class="faint" style="text-align:center;margin-bottom:16px">กรอกข้อมูลของคุณ แล้ว HR จะอนุมัติให้เข้าใช้งาน</div>
      ${field("nm", "ชื่อ-นามสกุล *")}${field("nk", "ชื่อเล่น (ที่ใช้ในร้าน) *")}${field("ph", "เบอร์โทร *", "tel", "08x-xxx-xxxx")}
      ${field("us", "ตั้งชื่อผู้ใช้ (User) *", "text", "ภาษาอังกฤษ/ตัวเลข เช่น nok01")}${field("pw", "ตั้งรหัสผ่าน (อย่างน้อย 6 ตัว) *", "password")}${field("pw2", "ยืนยันรหัสผ่าน *", "password")}
      <div id="err"></div><button class="btn primary xl block mt" id="go" data-t="ส่งใบสมัคร">ส่งใบสมัคร</button>`);
    document.getElementById("go").onclick = async () => {
      const b = { code, name: val("nm"), nick: val("nk"), phone: val("ph"), user: val("us"), pass: document.getElementById("pw").value };
      if (!b.name || !b.nick || !b.phone || !b.user || !b.pass) return busy(false, "กรอกข้อมูลที่มี * ให้ครบ");
      if (b.pass !== document.getElementById("pw2").value) return busy(false, "รหัสผ่านไม่ตรงกัน");
      busy(true);
      try { const j = await api("inviteSubmit", b); if (!j.ok) return busy(false, j.error);
        history.replaceState(null, "", location.pathname);
        $app().innerHTML = shell(`<div class="callout ok mt">✅ ส่งใบสมัครแล้ว · เมื่อ HR อนุมัติ เข้าใช้งานด้วยชื่อผู้ใช้ <b>${esc(b.user)}</b> ได้เลย</div><a class="btn block mt" href="${location.pathname}">ไปหน้าเข้าสู่ระบบ</a>`);
      } catch (e) { busy(false, "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง"); }
    };
  }

  async function start() {
    loading("กำลังโหลดข้อมูลจาก Google Drive…");
    let j;
    try { j = localStorage.getItem(TOK) ? await api("data") : { ok: false, auth: true }; } catch (e) { j = { ok: false, error: "เชื่อมต่อไม่ได้" }; }
    if (!j.ok) {
      if (j.auth) { let st = { needsSetup: false }; try { st = await api("status"); } catch (e) {} localStorage.removeItem(TOK); return loginScreen(!!st.needsSetup); }
      $app().innerHTML = shell(`<div class="callout bad mt">⚠️ ${esc(j.error || "โหลดข้อมูลไม่สำเร็จ")}</div><button class="btn block mt" onclick="location.reload()">ลองใหม่</button>`); return;
    }
    window.REAL = fromDrive(j.data); window.MH_USER = j.me; window.MH_USERS = j.data.users || null; window.MH_INVITES = j.data.invites || null;
    window.MH_DRIVE = { url: window.MH_API, token: localStorage.getItem(TOK) };
    await load("js/real.js"); await load("js/app.js");
  }

  // ถ้ามีเวอร์ชันใหม่บนเว็บ แต่เบราว์เซอร์ยังจำหน้าเก่าไว้ ให้โหลดใหม่อัตโนมัติ
  (async () => { try { const v = (await (await fetch(`version.txt?t=${Date.now()}`, { cache: "no-store" })).text()).trim();
    if (v && v !== V && sessionStorage.getItem("mh_upd") !== v) { sessionStorage.setItem("mh_upd", v); await fetch(location.pathname, { cache: "reload" }); location.reload(); } } catch (e) {} })();
  (async () => {
    await load("js/config.js"); await load("js/data.js");
    // ลิงก์ตั้งค่าครั้งแรก: app.html#api=<ที่อยู่ /exec> (ใช้ก่อนใส่ที่อยู่ใน config.js)
    const ap = location.hash.match(/^#api=(https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec)$/);
    if (ap) { localStorage.setItem("mh_api", ap[1]); history.replaceState(null, "", location.pathname + "#/"); }
    if (!window.MH_API && localStorage.getItem("mh_api")) window.MH_API = localStorage.getItem("mh_api");
    if (!window.MH_API) { await load("js/realdata.js"); await load("js/real.js"); await load("js/app.js"); return; }
    const inv = location.hash.match(/^#invite=([a-zA-Z0-9]+)/);
    if (inv) return inviteScreen(inv[1]);
    start();
  })();
})();
