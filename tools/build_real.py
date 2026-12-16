import json, datetime as dt, collections, re
d = json.load(open('/tmp/mh_raw.json'))
TZ = dt.timedelta(hours=7)
def loc(s): return (dt.datetime.fromisoformat(s.replace('Z', '+00:00')) + TZ).replace(tzinfo=None)
DEMO = {'ช่าง Junior D', 'Mind', 'ช่างซอย A', 'ช่าง Master B', 'ผู้ช่วย E', 'User ช่าง'}
nick = lambda s: None if (not s or s in DEMO) else s
first = lambda s: s.split()[0] if s else None
TODAY = loc(d['generatedAt']).date()

branches = [{'code': b['code'], 'name': b['name']} for b in d['branches']]

# services
CAT = [('STYLE', 'สระ-ไดร์', '💧'), ('CUT', 'ตัดผม', '✂️'), ('PERM', 'ยืด / ดัด', '〰️'), ('COLOR', 'ทำสี / ฟอก', '🎨'),
       ('TREATMENT', 'ทรีทเมนต์', '✨'), ('OTHER', 'อื่น ๆ', '➕')]
svc = []
for code, name, ico in CAT:
    items = [{'id': 'v%d' % i, 'name': s['name'], 'price': s['price'], 'max': s['max'], 'dur': s['dur']}
             for i, s in enumerate(d['services']) if s['cat'] == code]
    if items: svc.append({'id': code.lower(), 'name': name, 'icon': ico, 'items': items})
others = sorted({s['cat'] for s in d['services']} - {c[0] for c in CAT})
for oc in others:
    svc.append({'id': oc.lower(), 'name': oc, 'icon': '•', 'items': [{'id': 'v%d' % i, 'name': s['name'], 'price': s['price'], 'max': s['max'], 'dur': s['dur']} for i, s in enumerate(d['services']) if s['cat'] == oc]})
retail = {}
for s in d['stock']:
    if s.get('category') == 'RETAIL' and s.get('active') and s['code'] not in retail:
        retail[s['code']] = {'id': 'r_' + s['code'], 'name': s['name'], 'price': s.get('price') or 0}
if retail: svc.append({'id': 'retail', 'name': 'สินค้า', 'icon': '🛍️', 'items': list(retail.values())})

# bills
bills = []
for b in d['bills']:
    t = loc(b['paidAt']) if b['paidAt'] else dt.datetime.strptime(b['no'].split('-')[1], '%Y%m%d')
    b['_t'] = t
    bills.append([b['no'], b['br'], t.strftime('%Y-%m-%d %H:%M'), 1 if b['status'] == 'PAID' else 0, b['sub'], b['disc'], b['total'], b['pts'],
                  nick(b['sty']), nick(b['ast']), [[i['n'], i['c'], i['q'], i['a']] for i in b['items']], [[p['m'], p['a']] for p in b['pay']],
                  ('C' + b['cu']['id']) if b['cu'] else None])

# customers
cu = {}
def addc(c, br):
    k = 'C' + c['id']
    x = cu.setdefault(k, {'id': k, 'name': ('คุณ' + c['n']) if c.get('n') and not c['n'].startswith('คุณ') else (c.get('n') or 'ลูกค้า'), 'phone': c.get('p') or '-',
                          'points': 0, 'bills': 0, 'last': None, 'branch': br, 'pdpa': True, 'note': '', 'spend': 0})
    return x
for b in d['bills']:
    if not b['cu']: continue
    x = addc(b['cu'], b['br'])
    x['points'] = max(x['points'], b['cu'].get('pts') or 0); x['pdpa'] = bool(b['cu'].get('pdpa'))
    x['bills'] += 1; x['spend'] += b['total']; x['branch'] = b['br']
    t = b['_t'].strftime('%Y-%m-%d'); x['last'] = max(x['last'] or t, t)
for b in d['bookings']:
    if b['cu']: addc(b['cu'], b['br'])
for x in cu.values():
    days = (TODAY - dt.date.fromisoformat(x['last'])).days if x['last'] else None
    x['tier'] = 'ใหม่' if x['bills'] <= 1 and (days is None or days <= 60) else 'หายไปนาน' if days is not None and days > 60 else 'VIP' if x['bills'] >= 6 or x['spend'] >= 15000 else 'ประจำ' if x['bills'] >= 2 else 'ทั่วไป'
    if x['last']: y, m, dd = x['last'].split('-'); x['last'] = f"{dd}/{m}/{int(y)+543-2500:02d}"
    else: x['last'] = '-'

# appointments (all dates, compact) — สถานะไทยในแอป
ST = {'BOOKED': 'booked', 'CHECKED_IN': 'in', 'IN_SERVICE': 'in', 'NO_SHOW': 'noshow'}
CH = {'WALKIN': 'Walk-in', 'FACEBOOK': 'Facebook', 'LINE_OA': 'LINE', 'PHONE': 'โทร', 'TIKTOK': 'TikTok', 'ADMIN': 'แอดมิน', 'INBOX': 'Inbox'}
appts = []
for b in d['bookings']:
    if b['status'] == 'CANCELLED': continue
    s = loc(b['start']); h = s.hour + s.minute / 60
    e = loc(b['end']) if b['end'] else None
    eh = (e.hour + e.minute / 60) if e else min(h + 2, 21)
    st = ST.get(b['status']) or ('paid' if b['paid'] else 'done')
    appts.append({'id': b['id'], 'br': b['br'], 'date': s.strftime('%Y-%m-%d'), 'start': round(h, 2), 'end': round(max(eh, h + .5), 2),
                  'stylist': first(b['sty']) or 'ยังไม่ระบุช่าง', 'assist': first(b['ast']), 'cust': ('C' + b['cu']['id']) if b['cu'] else None,
                  'svc': (b['note'] or 'ไม่ได้ระบุบริการ'), 'status': st, 'channel': CH.get(b['src'], b['src'] or '-')})

UNIT = {}
stock = [{'br': s['br'], 'code': s['code'], 'name': s['name'], 'cat': {'RETAIL': 'ขายหน้าร้าน', 'SALON_USE': 'ใช้ในร้าน', 'EQUIPMENT': 'อุปกรณ์'}.get(s.get('category'), s.get('category') or '-'),
          'qty': s.get('qty') or 0, 'min': s.get('minQty') or 0, 'max': s.get('maxQty') or 0, 'unit': '', 'used7': 0} for s in d['stock'] if s.get('active', True)]

KIND = {'SWAP_OFF': 'สลับวันหยุด', 'LEAVE': 'ลาหยุด', 'HELP_BRANCH': 'ไปช่วยสาขา', 'TRAINING': 'เข้าอบรม'}
LST = {'PENDING': 'pending', 'APPROVED': 'approved', 'CANCELLED': 'rejected', 'REJECTED': 'rejected'}
def th(s):
    if not s: return '-'
    t = loc(s); return f"{t.day:02d}/{t.month:02d}/{(t.year+543)%100:02d}"
leaves = []
for i, l in enumerate(sorted(d['leaves'], key=lambda l: l['at'], reverse=True)):
    r = l.get('reason') or ''
    if l['kind'] == 'SWAP_OFF' and l.get('swap'): r = (r + ' · ' if r else '') + 'มาทำงานแทนวันที่ ' + th(l['swap'])
    if l['kind'] == 'HELP_BRANCH' and l.get('target'): r = (r + ' · ' if r else '') + 'ไปช่วยสาขา ' + str(l['target'])
    leaves.append({'id': 'l%d' % i, 'who': l['who'] or '-', 'branch': l['br'], 'type': KIND.get(l['kind'], l['kind']), 'from': th(l['from']), 'to': th(l['to']),
                   'reason': r or '-', 'status': LST.get(l['status'], 'pending')})

expenses = [{'br': e['br'], 'cat': e['cat'], 'desc': e['desc'], 'amt': e['amt'], 'period': e['period']} for e in d['expenses']]
S = d['summary']
payroll = [{'name': p['name'], 'base': 0, 'comm': p['commission'], 'late': p['lateFines'], 'net': p['net']} for p in S['payroll'] if p['name'] not in DEMO]

REAL = {'generatedAt': loc(d['generatedAt']).strftime('%Y-%m-%d %H:%M'), 'today': TODAY.isoformat(), 'branches': branches, 'serviceCats': svc,
        'bills': bills, 'customers': list(cu.values()), 'appts': appts, 'stock': stock, 'leaves': leaves, 'expenses': expenses, 'payroll': payroll,
        'billFields': 'no,br,time,paid,sub,disc,total,pts,stylist,assist,items[name,cat,qty,amt],pay[method,amt],cust'}
js = '// ข้อมูลจริงจากระบบเดิม (hair.erp-life.com) ดึงแบบอ่านอย่างเดียว · ชื่อ/เบอร์ลูกค้าถูกปิดบางส่วนเพื่อความเป็นส่วนตัว\nwindow.REAL=' + json.dumps(REAL, ensure_ascii=False, separators=(',', ':')) + ';\n'
open('/home/claude/erp-pos-mindhair/js/realdata.js', 'w').write(js)
# safety scan
assert not re.search(r'0\d{2}-?\d{3}-?\d{4}', js), 'phone leak'
print(len(js), len(bills), len(cu), len(appts), len(stock), len(leaves), len(payroll), [c['id'] + ':' + str(len(c['items'])) for c in svc])
print(collections.Counter(a['br'] for a in appts if a['date'] == REAL['today']))
