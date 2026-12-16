// โหลดข้อมูล: ถ้าเชื่อม Google Drive ไว้ อ่านจาก Google Sheet · ถ้ายังไม่เชื่อม ใช้ข้อมูลตั้งต้นในเว็บ
(() => {
  const V = document.currentScript.dataset.v || "1";
  const load = (src) => new Promise((ok, err) => { const s = document.createElement("script"); s.src = `${src}?v=${V}`; s.onload = ok; s.onerror = err; document.body.appendChild(s); });
  // ลิงก์ตั้งค่าครั้งเดียว: app.html#connect=<url>|<key> → จำไว้ในเครื่อง แล้วลบออกจากแถบที่อยู่
  const m = location.hash.match(/^#connect=([^|]+)\|(.+)$/);
  if (m) { localStorage.setItem("mh_drive", JSON.stringify({ url: decodeURIComponent(m[1]), key: decodeURIComponent(m[2]) })); history.replaceState(null, "", location.pathname + location.search + "#/"); }
  let cfg = null; try { cfg = JSON.parse(localStorage.getItem("mh_drive") || "null"); } catch (e) {}
  const pad = (n) => String(n).padStart(2, "0");
  function fromDrive(t) {
    const now = new Date(), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const cats = [];
    t.services.forEach((s) => { let c = cats.find((x) => x.id === s.cat); if (!c) cats.push((c = { id: s.cat, name: s.catName, icon: s.icon, items: [] })); c.items.push({ id: s.id, name: s.name, price: s.price }); });
    const F = ["no", "br", "time", "paid", "sub", "disc", "total", "pts", "stylist", "assist", "items", "pay", "cust"];
    const bills = t.bills.slice().sort((a, b) => String(a.time).localeCompare(String(b.time))).map((b) => F.map((k) => (k === "items" ? (b.items || []).map((i) => [i.name, i.cat, i.qty, i.amt]) : k === "pay" ? (b.pay || []).map((p) => [p.method, p.amt]) : b[k])));
    return {
      generatedAt: `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}`, today, branches: t.branches, serviceCats: cats, bills,
      customers: t.customers.map((c) => ({ ...c, note: c.note || "", last: c.last || "-" })),
      appts: t.appointments.map((a) => ({ ...a, start: +a.start, end: +a.end })),
      stock: t.stock, leaves: t.leaves, expenses: t.expenses, payroll: t.payroll, clock: t.clock || [], staff: t.staff || [], settings: t.settings || [],
    };
  }
  (async () => {
    await load("js/data.js");
    if (cfg && cfg.url) {
      document.getElementById("app").innerHTML = `<div style="display:grid;place-items:center;min-height:100vh;font-family:sans-serif;color:#6b6258">กำลังโหลดข้อมูลจาก Google Drive…</div>`;
      try {
        const r = await fetch(`${cfg.url}?key=${encodeURIComponent(cfg.key)}`);
        const j = await r.json(); if (!j.ok) throw new Error(j.error || "โหลดไม่สำเร็จ");
        window.REAL = fromDrive(j.data); window.MH_DRIVE = cfg;
      } catch (e) { window.MH_DRIVE_ERR = String(e.message || e); await load("js/realdata.js"); }
    } else await load("js/realdata.js");
    await load("js/real.js"); await load("js/app.js");
  })();
})();
