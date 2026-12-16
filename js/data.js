// ข้อมูลตัวอย่างสำหรับต้นแบบ (ไม่ใช่ข้อมูลจริง)
window.DATA = (() => {
  const branches = [
    { code: "ALL", name: "ทุกสาขา" },
    { code: "NGW", name: "งามวงศ์วาน" },
    { code: "MPK", name: "เมเจอร์ปิ่นเกล้า" },
    { code: "CTR", name: "เซ็นทรัลรามอินทรา" },
    { code: "BCS", name: "บิ๊กซีสมุทรปราการ" },
    { code: "BCW", name: "บิ๊กซีวงศ์สว่าง" },
    { code: "TTP", name: "เดอะมอลล์ท่าพระ" },
    { code: "TBK", name: "เดอะมอลล์บางกะปิ" },
    { code: "BCO", name: "บิ๊กซีอ่อนนุช" },
    { code: "FPR", name: "ฟิวเจอร์พาร์ครังสิต" },
    { code: "CTC", name: "เซ็นทรัลชลบุรี" },
    { code: "CTN", name: "เซ็นทรัลนครปฐม" },
  ];

  const stylists = [
    { id: "s1", nick: "เปิ้ล", level: "Master", branch: "NGW", role: "ช่าง" },
    { id: "s2", nick: "ลิน", level: "Senior", branch: "NGW", role: "ช่าง" },
    { id: "s3", nick: "อร", level: "Senior", branch: "NGW", role: "ช่าง" },
    { id: "s4", nick: "ดาว", level: "Junior", branch: "NGW", role: "ช่าง", off: true },
    { id: "a1", nick: "ปอย", level: "ผู้ช่วย", branch: "NGW", role: "ผู้ช่วย" },
    { id: "a2", nick: "หนูเล็ก", level: "ผู้ช่วย", branch: "NGW", role: "ผู้ช่วย" },
    { id: "a3", nick: "แอนนี่", level: "ผู้ช่วย", branch: "NGW", role: "ผู้ช่วย" },
  ];

  // หมวดบริการ → ปุ่มกดเร็วในหน้า POS
  const serviceCats = [
    { id: "wash", name: "สระ-ไดร์", icon: "💧", items: [
      { id: "w1", name: "สระ-ไดร์ ผมสั้น", price: 150 },
      { id: "w2", name: "สระ-ไดร์ ผมยาว", price: 250 },
      { id: "w3", name: "สระ-ไดร์ ลอนสวย", price: 350 },
      { id: "w4", name: "สระซอย", price: 400 },
    ]},
    { id: "perm", name: "ยืด / ดัด", icon: "〰️", items: [
      { id: "p1", name: "ยืดตรง ประบ่า", price: 2000 },
      { id: "p2", name: "ยืดตรง ยาวกลางหลัง", price: 3000 },
      { id: "p3", name: "ดัดวอลลุ่ม", price: 2500 },
      { id: "p4", name: "ยืดโคนดัดปลาย", price: 3500 },
      { id: "p5", name: "เติมโคน", price: 1800 },
    ]},
    { id: "color", name: "ทำสี / ฟอก", icon: "🎨", items: [
      { id: "c1", name: "ทำสี ผมสั้น", price: 1200 },
      { id: "c2", name: "ทำสี ผมยาว", price: 2200 },
      { id: "c3", name: "ไฮไลท์", price: 2500 },
      { id: "c4", name: "บาลายาจ", price: 3500 },
      { id: "c5", name: "ฟอก (เพิ่ม)", price: 1500 },
    ]},
    { id: "treat", name: "ทรีทเมนต์", icon: "✨", items: [
      { id: "t1", name: "ทรีทเมนต์ฟื้นฟู", price: 500 },
      { id: "t2", name: "เคราติน KG", price: 2500 },
      { id: "t3", name: "เคราติน Smoothing", price: 2000 },
    ]},
    { id: "retail", name: "สินค้า", icon: "🛍️", items: [
      { id: "r1", name: "แชมพู Professional", price: 450 },
      { id: "r2", name: "ครีมนวด Professional", price: 450 },
      { id: "r3", name: "อาร์แกนออยล์ เซรั่ม", price: 690 },
    ]},
  ];

  const customers = [
    { id: "C02493", name: "คุณปุ้ย", phone: "081-234-5671", points: 120, bills: 9, last: "15/11/69", branch: "NGW", tier: "ประจำ", pdpa: true, note: "แพ้แอมโมเนีย ใช้สีออร์แกนิก" },
    { id: "C01655", name: "คุณณิชา", phone: "089-765-4321", points: 46, bills: 3, last: "02/12/69", branch: "NGW", tier: "ทั่วไป", pdpa: true, note: "" },
    { id: "C02528", name: "คุณกุ้ง", phone: "086-111-2233", points: 210, bills: 14, last: "28/11/69", branch: "NGW", tier: "VIP", pdpa: true, note: "ชอบช่างเปิ้ล" },
    { id: "C02489", name: "คุณลำดวน", phone: "082-555-0101", points: 12, bills: 1, last: "-", branch: "NGW", tier: "ใหม่", pdpa: false, note: "" },
    { id: "C02568", name: "คุณสุภาพร", phone: "084-909-1122", points: 88, bills: 6, last: "10/10/69", branch: "MPK", tier: "ประจำ", pdpa: true, note: "มา 2 คน แม่-ลูก" },
    { id: "C02552", name: "คุณอุ๋ม", phone: "085-303-4455", points: 30, bills: 2, last: "01/09/69", branch: "NGW", tier: "หายไปนาน", pdpa: true, note: "" },
    { id: "C01387", name: "คุณเจี๊ยบ", phone: "087-777-8899", points: 156, bills: 11, last: "20/11/69", branch: "CTR", tier: "ประจำ", pdpa: true, note: "เติมโคนทุก 3 เดือน" },
    { id: "C02576", name: "คุณขวัญ", phone: "083-246-8100", points: 5, bills: 1, last: "05/12/69", branch: "NGW", tier: "ใหม่", pdpa: true, note: "" },
  ];

  // คิววันนี้ (สาขา NGW) — start/end เป็นชั่วโมงทศนิยม
  const appts = [
    { id: "q1", cust: "C02528", stylist: "s2", start: 9.5, end: 12.5, svc: "ทำสี + ยืดดัด", status: "in", channel: "Facebook" },
    { id: "q2", cust: "C01655", stylist: "s1", start: 9.5, end: 12, svc: "ยืดโคน + ทำสี", status: "noshow", channel: "LINE" },
    { id: "q3", cust: "C02489", stylist: "s1", start: 12.5, end: 15, svc: "ดัดวอลลุ่ม", status: "booked", channel: "LINE" },
    { id: "q4", cust: "C02552", stylist: "s3", start: 10.5, end: 12.5, svc: "ทำสี", status: "done", channel: "Facebook" },
    { id: "q5", cust: "C01387", stylist: "s1", start: 15.5, end: 17.5, svc: "เติมโคน", status: "booked", channel: "LINE" },
    { id: "q6", cust: "C02576", stylist: "s3", start: 14, end: 16.5, svc: "ยืดผม", status: "booked", channel: "Facebook" },
    { id: "q7", cust: "C02493", stylist: "s2", start: 13.5, end: 16, svc: "ดัดวอลลุ่ม", status: "booked", channel: "โทร" },
    { id: "q8", cust: "C02568", stylist: "s3", start: 17, end: 19.5, svc: "ดัด + ทำสี (2 คน)", status: "booked", channel: "Facebook" },
  ];

  const salesWeek = [
    { d: "พฤ 10", v: 195900 }, { d: "ศ 11", v: 116800 }, { d: "ส 12", v: 147900 },
    { d: "อา 13", v: 165200 }, { d: "จ 14", v: 85200 }, { d: "อ 15", v: 62800 }, { d: "พ 16", v: 41200 },
  ];
  const byBranch = [
    { name: "งามวงศ์วาน", v: 283950 }, { name: "เมเจอร์ปิ่นเกล้า", v: 205650 },
    { name: "เซ็นทรัลรามอินทรา", v: 153650 }, { name: "บิ๊กซีสมุทรปราการ", v: 131700 },
  ];
  const byPay = [
    { name: "บัตรเครดิต", v: 355700 }, { name: "โอนเงิน", v: 323250 }, { name: "เงินสด", v: 96000 },
  ];
  const bySvc = [
    { name: "ยืด / ดัด", v: 365100 }, { name: "ทรีทเมนต์", v: 173000 }, { name: "ทำสี", v: 151600 },
    { name: "อื่น ๆ / สินค้า", v: 66150 }, { name: "สระ-ไดร์", v: 19100 },
  ];
  const topStylists = [
    { name: "เปิ้ล", branch: "NGW", v: 126900 }, { name: "แอนนา", branch: "CTR", v: 93750 },
    { name: "ลิน", branch: "NGW", v: 83050 }, { name: "ชีแนม", branch: "MPK", v: 73500 }, { name: "เตเต้", branch: "MPK", v: 71400 },
  ];

  const stock = [
    { code: "SH-01", name: "แชมพู Professional 250ml", cat: "ขายหน้าร้าน", qty: 5, min: 10, max: 60, unit: "ขวด", used7: 8 },
    { code: "CN-01", name: "ครีมนวด Professional 250ml", cat: "ขายหน้าร้าน", qty: 32, min: 10, max: 60, unit: "ขวด", used7: 6 },
    { code: "SR-01", name: "เซรั่มบำรุงผม", cat: "ขายหน้าร้าน", qty: 14, min: 6, max: 24, unit: "ขวด", used7: 2 },
    { code: "DYE-IN", name: "สีผม (ใช้ในร้าน)", cat: "ใช้ในร้าน", qty: 67, min: 10, max: 100, unit: "หลอด", used7: 21 },
    { code: "EDOL-01", name: "EDOL B-11 Brown 80g", cat: "ใช้ในร้าน", qty: 0, min: 2, max: 4, unit: "หลอด", used7: 3 },
    { code: "EDOL-02", name: "EDOL OXY 6% 1000ml", cat: "ใช้ในร้าน", qty: 1, min: 6, max: 12, unit: "ขวด", used7: 4 },
    { code: "CLP-01", name: "อาร์แกนออยล์ เซรั่ม 100ml", cat: "ขายหน้าร้าน", qty: 0, min: 6, max: 12, unit: "ขวด", used7: 1 },
    { code: "MDF-01", name: "ผ้าขนหนูนาโน 36x82 cm", cat: "อุปกรณ์", qty: 0, min: 12, max: 120, unit: "ผืน", used7: 0 },
    { code: "KG-01", name: "เคราติน KG ชุดใหญ่", cat: "ใช้ในร้าน", qty: 9, min: 4, max: 10, unit: "ชุด", used7: 2 },
    { code: "CN-02", name: "ครีมนวด Professional 250ml (สาขา BCO)", cat: "ขายหน้าร้าน", qty: 120, min: 10, max: 60, unit: "ขวด", used7: 1 },
  ];

  const leaves = [
    { id: "l1", who: "วนาลี (ชีแนม)", branch: "MPK", type: "ลาหยุด", from: "14/12/69", to: "15/12/69", reason: "ไปธุระต่างจังหวัด", status: "pending" },
    { id: "l2", who: "ภควดี (แอม)", branch: "MPK", type: "สลับวันหยุด", from: "15/12/69", to: "15/12/69", reason: "มาทำงานแทนวันที่ 21/12", status: "pending" },
    { id: "l3", who: "บัววัน (หนูเล็ก)", branch: "NGW", type: "ไปช่วยสาขา", from: "18/12/69", to: "19/12/69", reason: "ช่วยสาขา CTR ช่วงลูกค้าเยอะ", status: "pending" },
    { id: "l4", who: "ดาวัน (ปอย)", branch: "NGW", type: "สลับวันหยุด", from: "09/12/69", to: "09/12/69", reason: "มาทำงานแทนวันที่ 10/12", status: "approved" },
    { id: "l5", who: "ทิพวัน (ก้อย)", branch: "BCS", type: "ลาหยุด", from: "08/12/69", to: "08/12/69", reason: "ลาป่วย", status: "approved" },
    { id: "l6", who: "จารุภัส (เจี๊ยบ)", branch: "MPK", type: "เข้าอบรม", from: "05/12/69", to: "05/12/69", reason: "อบรมเคราตินกับซัพพลายเออร์", status: "rejected" },
  ];

  const payroll = [
    { name: "เปิ้ล", base: 15000, comm: 38367, late: 0, net: 53367 },
    { name: "ลิน", base: 15000, comm: 26140, late: 0, net: 41140 },
    { name: "แอนนี่", base: 12000, comm: 13507.5, late: 100, net: 25407.5 },
    { name: "อร", base: 15000, comm: 10000, late: 0, net: 25000 },
    { name: "หนูเล็ก", base: 12000, comm: 11000, late: 0, net: 23000 },
    { name: "เอ", base: 12000, comm: 8179, late: 100, net: 20079 },
    { name: "ปอย", base: 12000, comm: 6727.5, late: 100, net: 18627.5 },
  ];

  const pnl = [
    { branch: "งามวงศ์วาน", rev: 595580, comm: 142940, salary: 96000, product: 41690, rent: 85000, other: 22400 },
    { branch: "เมเจอร์ปิ่นเกล้า", rev: 528470, comm: 126830, salary: 84000, product: 36990, rent: 92000, other: 18300 },
    { branch: "เซ็นทรัลรามอินทรา", rev: 366750, comm: 88020, salary: 72000, product: 25670, rent: 98000, other: 15800 },
    { branch: "บิ๊กซีสมุทรปราการ", rev: 297350, comm: 71360, salary: 60000, product: 20810, rent: 55000, other: 12100 },
  ];

  return { branches, stylists, serviceCats, customers, appts, salesWeek, byBranch, byPay, bySvc, topStylists, stock, leaves, payroll, pnl };
})();
