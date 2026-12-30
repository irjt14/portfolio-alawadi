// المتجر التجريبي: السلة والطلب والتتبّع كلها داخل متصفح الزائر. ما ينرسل طلب ولا اسم ولا رقم لأي مكان.
(() => {
  'use strict';
  const el = document.getElementById('store-data'); if (!el) return;
  const D = JSON.parse(el.textContent), KEY = `trial-orders:${D.slug}`, CUST = `customer:${D.slug}`;
  let held = [];   // إذا المتصفح يمنع الحفظ، نكمل من الذاكرة
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return held; } };
  const write = (l) => { held = l; try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* التصفح الخاص */ } };
  const fail = (code, details) => { throw { code, details }; };

  // بيانات جاهزة، عشان الزائر ما يحتاج يكتب اسمه ورقمه
  try { if (!localStorage.getItem(CUST)) localStorage.setItem(CUST, JSON.stringify({ name: 'زائر المتجر', phone: '0500000000', zone: D.ordering.zones[0].id, address: 'حي حطين، مبنى 12، الدور الأول' })); } catch { /* التصفح الخاص */ }

  const AR = { new: 'جديد', accepted: 'مقبول', preparing: 'قيد التحضير', ready: 'جاهز', out_for_delivery: 'في الطريق', completed: 'مكتمل' };
  const FLOW = { pickup: [['new', 5], ['accepted', 11], ['preparing', 22], ['ready', 40], ['completed']], delivery: [['new', 5], ['accepted', 11], ['preparing', 22], ['ready', 29], ['out_for_delivery', 44], ['completed']] };
  const lines = (items) => items.map((i) => {
    const p = D.products[i.product_id] || fail('product_unavailable'), all = (p.g || []).flatMap((g) => g.o), mods = (i.modifier_ids || []).map((m) => all.find((o) => o.id === m)).filter(Boolean);
    return { p, q: i.quantity, mods, notes: i.notes || '', total: (p.p + mods.reduce((s, m) => s + m.p, 0)) * i.quantity };
  });
  const sum = (l) => l.reduce((s, x) => s + x.total, 0);
  function coupon(code, subtotal, phone) {
    if (String(code).trim().toUpperCase() !== 'ASR10') fail('coupon_invalid');
    if (!phone) fail('coupon_needs_phone');
    if (read().length) fail('coupon_first_order_only');
    return { code: 'ASR10', name: 'هدية أول طلب', discount: Math.round(subtotal * .1), freeDelivery: false };
  }
  /** الطلب يمشي لحاله: يتقبّل، يتحضّر، يجهز، ويوصل */
  function view(o) {
    const s = (Date.now() - o.at) / 1000, status = (FLOW[o.type] || FLOW.pickup).find(([, until]) => !until || s < until)[0];
    return { ...o.view, status, statusAr: AR[status], paymentStatus: status === 'completed' ? 'paid' : 'unpaid', customerArrived: !!o.arrived, promisedAt: o.at + 15 * 6e4 };
  }
  function checkout(b) {
    if (!b.customerName) fail('validation_failed', { field: 'customerName' });
    if (!/^(?:\+?966|0)5\d{8}$/.test(String(b.customerPhone).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, ''))) fail('validation_failed', { field: 'phone' });
    const l = lines(b.items), sub = sum(l), type = D.ordering.types.find((t) => t.type === b.type) || fail('type_unavailable'), zone = b.type === 'delivery' ? D.ordering.zones.find((z) => z.id === b.zoneId) || fail('zone_unavailable') : null;
    if (zone && String(b.addressText || '').length < 5) fail('validation_failed', { field: 'addressText' });
    if (sub < type.minOrder) fail('below_minimum', { minOrder: type.minOrder });
    const cut = b.couponCode ? coupon(b.couponCode, sub, b.customerPhone) : null, fee = zone && !(zone.free_over != null && sub >= zone.free_over) ? zone.fee : 0, list = read(), at = Date.now(), t = Math.random().toString(36).slice(2, 12), number = 1042 + list.length;
    write([{ t, at, type: b.type, view: {
      number, type: b.type, paymentMethod: b.paymentMethod, pickupCode: b.type === 'pickup' ? String(1000 + Math.floor(Math.random() * 9000)) : null, zoneName: zone?.name_ar || null, scheduledFor: b.scheduledFor || null, createdAt: at,
      subtotal: sub, deliveryFee: fee, total: sub - (cut?.discount || 0) + fee, taxed: D.ordering.taxed,
      items: l.map((x) => ({ name: x.p.n, quantity: x.q, lineTotal: x.total, modifiers: x.mods.map((m) => m.n), notes: x.notes || null })),
      reorder: b.items.map((i) => ({ id: i.product_id, q: i.quantity, mods: i.modifier_ids || [], notes: i.notes || '' })),
      loyalty: b.joinLoyalty ? { earned: 0, discount: 0, cardToken: null, pending: true } : null, coupon: cut ? { code: cut.code, discount: cut.discount } : null, branchName: D.ordering.branch.name, driverName: null } }, ...list].slice(0, 20));
    return { trackingToken: t, number, status: 'new', loyalty: b.joinLoyalty ? { joined: true } : null };
  }

  window.trialApi = async (method, url, body) => {
    await new Promise((r) => setTimeout(r, 260));
    if (url === '/api/public/coupons/check') return coupon(body.code, sum(lines(body.items)), body.customerPhone);
    if (url === '/api/public/checkout') return checkout(body);
    if (url === '/api/public/account') return { login: false, account: null };
    const m = /^\/api\/public\/orders\/([a-z0-9]+)(\/arrived)?$/.exec(url);
    if (m) {
      const list = read(), o = list.find((x) => x.t === m[1]) || fail('not_found');
      if (m[2]) { o.arrived = true; write(list); }
      return view(o);
    }
    fail('network');
  };

  // صفحة الطلب: نعبّيها من الطلب المحفوظ قبل ما يشتغل كود المتجر
  const track = document.getElementById('tracking');
  if (track) {
    const o = read().find((x) => x.t === new URLSearchParams(location.search).get('t'));
    if (!o) { location.replace(D.links.account); return; }
    const v = view(o), name = `طلب رقم ${v.number}`, when = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(o.at);
    track.dataset.token = o.t; document.getElementById('track-data').textContent = JSON.stringify(v); document.getElementById('od-st').textContent = v.statusAr;
    track.querySelector('.pg-h').textContent = name; document.querySelector('.crumbs [aria-current]').textContent = name; document.title = `${name}، عصاري`;
    track.querySelector('.od-meta').textContent = `${when} · ${o.type === 'delivery' ? 'توصيل' : 'استلام من الفرع'}`;
  }

  // «الاتجاهات»: المقهى مو حقيقي، فما نودّي الزائر لمكان ما له علاقة
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-trial]'); if (!a) return;
    e.preventDefault(); let n = document.querySelector('.trial-note');
    if (!n) { n = document.createElement('div'); n.className = 'trial-note'; n.setAttribute('role', 'status'); document.body.append(n); }
    n.textContent = 'هنا تفتح خريطة الفرع. عصاري مقهى تجريبي، فما له موقع.'; n.classList.add('on'); clearTimeout(n.t); n.t = setTimeout(() => n.classList.remove('on'), 3200);
  });
})();

// الصور خفيفة، فننزّلها كلها بعد ما تفتح الصفحة، وما يطلع مربع فاضي لو نزل الزائر بسرعة
addEventListener('load', () => document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }));
