// كود متجر منصة «المنيو الرقمي»، والطلب هنا يروح لـ trial.js بدل السيرفر
(() => {
  'use strict';
  // Storage that never throws: the code-mode preview runs in a sandboxed (opaque) origin where the
  // browser refuses localStorage/sessionStorage. There it falls back to memory for the visit.
  const safeStore = (kind) => {
    try {
      const st = window[kind];
      st.getItem('x');
      return st;
    } catch {
      const m = new Map();
      return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
    }
  };
  const localStorage = safeStore('localStorage');
  const sessionStorage = safeStore('sessionStorage');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /** Tiny element builder: h('div', {class:'x', onclick}, 'text', child). */
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('aria-')) { if (v !== null && v !== undefined) el.setAttribute(k, String(v)); continue; }
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }

  const clean = (kids) => kids.flat().filter((k) => k !== null && k !== undefined && k !== false);
  /** append / replaceChildren / prepend that skip null children (the native ones print "null"). */
  const ap = (el, ...kids) => el.append(...clean(kids));
  const rc = (el, ...kids) => el.replaceChildren(...clean(kids));
  const pp = (el, ...kids) => el.prepend(...clean(kids));
  const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const T = {
    ar: {
      pairs: 'أضف معه', added: (n) => `أُضيف «${n}» إلى السلة`, copied: 'تم النسخ', copiedHint: 'نسخنا الكود، وستجده في خانة الكوبون عند إتمام الطلب.',
      add: 'أضف', addToCart: 'أضف للسلة', soldOut: 'نفد', required: 'إلزامي', optional: 'اختياري', choose: (min, max) => (min === max ? `اختر ${min}` : max > 1 ? `حتى ${max}` : 'اختر 1'),
      notes: 'ملاحظة على الطلب (اختياري)', cart: 'السلة', viewCart: 'عرض السلة', checkout: 'متابعة الطلب', subtotal: 'المجموع', delivery: 'التوصيل', total: 'الإجمالي',
      vatIncl: 'الأسعار شاملة ضريبة القيمة المضافة', empty: 'السلة فارغة', remove: 'حذف', placeOrder: 'تأكيد الطلب', pay: 'المتابعة للدفع', policies: 'سياسات المتجر', sending: 'جارٍ الإرسال…',
      name: 'الاسم', phone: 'رقم الجوال', zone: 'الحي', address: 'العنوان بالتفصيل', addressNotes: 'ملاحظات للمندوب (اختياري)', orderNotes: 'ملاحظات للطلب (اختياري)',
      when: 'وقت الطلب', asap: 'في أقرب وقت', schedule: 'جدولة', pickTime: 'اختر الوقت', payment: 'طريقة الدفع', orderType: 'نوع الطلب',
      types: { pickup: 'استلام من الفرع', delivery: 'توصيل', table: 'على الطاولة' },
      pays: { cash: 'نقدًا', network: 'شبكة (مدى / بطاقة) عند الاستلام', online: 'دفع إلكتروني الآن' },
      tablePays: { cash: 'نقدًا للنادل', network: 'شبكة عند النادل', online: 'دفع إلكتروني الآن' },
      table: (l) => `طاولة ${l}`, callWaiter: 'طلب النادل', askBill: 'طلب الفاتورة', sent: 'تم إبلاغ الموظفين', unavailable: 'غير متاح حاليًا',
      notice: { ordering_off: 'الطلب الإلكتروني غير متاح حاليًا. يمكنك تصفح المنيو.', busy: 'المتجر مشغول جدًا الآن. حاول بعد قليل.', no_order_types: 'الطلب الإلكتروني غير متاح حاليًا.', closedPre: 'المتجر مغلق الآن — يمكنك جدولة طلبك.', closed: 'المتجر مغلق الآن.', branch_paused: 'هذا الفرع لا يستقبل طلبات الآن. يمكنك اختيار فرع آخر.' },
      testPay: 'وضع الدفع تجريبي: لن يتم خصم أي مبلغ.', minOrder: (a) => `الحد الأدنى للطلب ${a}`, free: 'مجاني', eta: (m) => `خلال ${m} دقيقة تقريبًا`,
      allergens: { gluten: 'جلوتين', milk: 'حليب', eggs: 'بيض', nuts: 'مكسرات', peanuts: 'فول سوداني', sesame: 'سمسم', soy: 'صويا', fish: 'سمك', shellfish: 'قشريات', mustard: 'خردل', celery: 'كرفس', sulphites: 'كبريتات' },
      contains: 'يحتوي على:', kcal: 'سعرة',
      errors: {
        not_accepting_orders: 'المتجر لا يستقبل طلبات الآن.', store_closed: 'المتجر مغلق الآن. يمكنك جدولة الطلب لوقت لاحق إن كان متاحًا.', store_busy: 'المتجر مشغول جدًا الآن. حاول بعد قليل.',
        product_sold_out: 'أحد المنتجات نفد. أزله من السلة وحاول مجددًا.', product_unavailable: 'أحد المنتجات لم يعد متاحًا. أزله من السلة.', invalid_options: 'راجع خيارات أحد المنتجات.',
        option_unavailable: 'أحد الخيارات لم يعد متاحًا.', below_minimum: 'الطلب أقل من الحد الأدنى.', zone_unavailable: 'لا نوصل لهذا الحي.', prepayment_required: 'هذا الطلب يتطلب الدفع الإلكتروني مسبقًا.',
        prepayment_unavailable: 'هذا الطلب يتطلب دفعًا مسبقًا غير متاح الآن.', slot_full: 'هذا الوقت ممتلئ. اختر وقتًا آخر.', too_soon: 'اختر وقتًا أبعد قليلًا.', too_far: 'اختر تاريخًا أقرب.',
        closed_at_time: 'المتجر مغلق في الوقت المختار.', table_not_found: 'رمز الطاولة غير صالح. اطلب المساعدة من الموظف.', rate_limited: 'محاولات كثيرة. انتظر قليلًا.',
        empty_cart: 'السلة فارغة.', branch_required: 'اختر الفرع أولًا.', branch_unavailable: 'هذا الفرع غير متاح الآن. اختر فرعًا آخر.', online_payment_unavailable: 'الدفع الإلكتروني غير متاح الآن.', payment_provider_error: 'تعذر بدء الدفع. جرّب طريقة أخرى.', payment_provider_unreachable: 'تعذر الاتصال بشركة الدفع. حاول بعد قليل أو اختر طريقة أخرى.',
        below_online_minimum: 'المبلغ أقل من ريال، ولا يمكن دفعه إلكترونيًا. اختر طريقة دفع أخرى.', payment_time_over: 'انتهى وقت الدفع لهذا الطلب. يمكنك الطلب من جديد.',
        order_type_unavailable: 'نوع الطلب غير متاح.', payment_method_unavailable: 'طريقة الدفع غير متاحة لهذا النوع.', below_min_qty: 'الكمية أقل من الحد الأدنى.', above_max_qty: 'الكمية أكبر من المسموح.',
        product_type_unavailable: 'أحد المنتجات غير متاح لهذا النوع من الطلب.', disk_full: 'طلبك ما انحفظ: المتجر ما يقدر يستقبل طلبات الآن. اتصل بالمتجر أو حاول بعد قليل.', network: 'تعذر الاتصال بالمتجر. تحقق من الإنترنت.', validation_failed: 'تحقق من البيانات المدخلة.',
      },
      track: {
        steps: { new: 'تم استلام الطلب', accepted: 'تم قبول الطلب', preparing: 'قيد التجهيز', ready: 'جاهز', out_for_delivery: 'خرج للتوصيل', delivered: 'تم التوصيل', picked_up: 'تم الاستلام', served: 'تم التقديم' },
        awaiting: 'بانتظار إتمام الدفع', completePay: 'إكمال الدفع', notPaid: 'لم يكتمل الدفع', notPaidHint: 'لم يُخصم أي مبلغ. أعد المحاولة، أو جرّب بطاقة أخرى.',
        payAgain: 'ادفع مرة أخرى', payBefore: (t) => `ادفع قبل ${t} حتى لا يُلغى الطلب.`, cancelOrder: 'إلغاء الطلب', cancelSure: 'اضغط مرة أخرى لتأكيد الإلغاء', payFailed: 'لم يتم الدفع. أُلغي الطلب ولن يُخصم أي مبلغ.', canceled: 'تم إلغاء الطلب.', rejected: 'تعذر قبول الطلب.',
        completed: 'اكتمل الطلب. شكرًا لك!', code: 'رمز الاستلام', arrived: 'وصلت إلى الفرع', arrivedDone: 'تم إبلاغ الفرع بوصولك', eta: 'الوقت المتوقع', paid: 'مدفوع', unpaid: 'غير مدفوع',
        refunded: 'تم استرجاع المبلغ', partRefunded: 'تم استرجاع جزء من المبلغ', scheduled: 'موعد الطلب', table: 'الطاولة', checking: 'جارٍ التحقق من الدفع…',
      },
    },
    en: {
      pairs: 'Goes well with', added: (n) => `Added ${n} to the cart`, copied: 'Copied', copiedHint: 'Code copied. You will find it in the coupon field at checkout.',
      add: 'Add', addToCart: 'Add to cart', soldOut: 'Sold out', required: 'Required', optional: 'Optional', choose: (min, max) => (min === max ? `Choose ${min}` : max > 1 ? `Up to ${max}` : 'Choose 1'),
      notes: 'Special request (optional)', cart: 'Cart', viewCart: 'View cart', checkout: 'Checkout', subtotal: 'Subtotal', delivery: 'Delivery', total: 'Total',
      vatIncl: 'Prices include VAT', empty: 'Your cart is empty', remove: 'Remove', placeOrder: 'Place order', pay: 'Continue to payment', policies: 'Store policies', sending: 'Sending…',
      name: 'Name', phone: 'Mobile number', zone: 'District', address: 'Full address', addressNotes: 'Notes for the driver (optional)', orderNotes: 'Order notes (optional)',
      when: 'When', asap: 'As soon as possible', schedule: 'Schedule', pickTime: 'Pick a time', payment: 'Payment', orderType: 'Order type',
      types: { pickup: 'Pickup', delivery: 'Delivery', table: 'At the table' },
      pays: { cash: 'Cash', network: 'Card at pickup', online: 'Pay online now' },
      tablePays: { cash: 'Cash to the waiter', network: 'Card with the waiter', online: 'Pay online now' },
      table: (l) => `Table ${l}`, callWaiter: 'Call waiter', askBill: 'Ask for the bill', sent: 'Staff notified', unavailable: 'Unavailable',
      notice: { ordering_off: 'Online ordering is not available right now.', busy: 'We are very busy right now. Please try shortly.', no_order_types: 'Online ordering is not available right now.', closedPre: 'Closed now — you can schedule your order.', closed: 'Closed now.', branch_paused: 'This branch is not taking orders now. You can choose another branch.' },
      testPay: 'Test payment mode: no money will be charged.', minOrder: (a) => `Minimum order ${a}`, free: 'Free', eta: (m) => `About ${m} min`,
      allergens: { gluten: 'Gluten', milk: 'Milk', eggs: 'Eggs', nuts: 'Tree nuts', peanuts: 'Peanuts', sesame: 'Sesame', soy: 'Soy', fish: 'Fish', shellfish: 'Shellfish', mustard: 'Mustard', celery: 'Celery', sulphites: 'Sulphites' },
      contains: 'Contains:', kcal: 'kcal',
      errors: { disk_full: 'Your order was not saved: the store cannot take orders right now. Call the store, or try again shortly.' },
      track: {
        steps: { new: 'Order received', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', out_for_delivery: 'Out for delivery', delivered: 'Delivered', picked_up: 'Picked up', served: 'Served' },
        awaiting: 'Waiting for payment', completePay: 'Complete payment', notPaid: 'The payment did not go through', notPaidHint: 'Nothing was charged. Try again, or use another card.',
        payAgain: 'Pay again', payBefore: (t) => `Pay before ${t} to keep your order.`, cancelOrder: 'Cancel the order', cancelSure: 'Tap again to cancel', payFailed: 'Payment not completed. The order was cancelled and nothing was charged.', canceled: 'Order cancelled.', rejected: 'The store could not accept this order.',
        completed: 'Order completed. Thank you!', code: 'Pickup code', arrived: "I'm at the store", arrivedDone: 'The store knows you are here', eta: 'Expected', paid: 'Paid', unpaid: 'Unpaid',
        refunded: 'Refunded', partRefunded: 'Partially refunded', scheduled: 'Scheduled for', table: 'Table', checking: 'Checking payment…',
      },
    },
  }[lang];

  // Loyalty texts (the program name comes from the store's settings).
  const LT = lang === 'en'
    ? {
        join: (n) => `Join ${n} and collect points with this order`, bonus: (p) => `+${p} welcome points after your first completed order`,
        consent: 'I agree to receive offers and messages from this store', balance: (p) => `Your balance: ${p} points`, stamps: (c, t) => `${c} of ${t} stamps`, none: 'No reward',
        pts: 'points', stmp: 'stamps', addFirst: (n) => `Add ${n} to your cart to use this reward`, phoneNote: 'Rewards are used only with the mobile number registered on the card.',
        reward: 'Loyalty reward', willEarn: 'Points for this order are added when it is completed.', earned: (p) => `You earned ${p} points with this order`, card: 'View my loyalty card', copied: 'Copied', saved: 'Saved', title: 'Loyalty',
        errors: { loyalty_card_mismatch: 'The saved loyalty card belongs to another mobile number. Use that number or order without a reward.', insufficient_balance: 'Not enough points for this reward.', reward_product_missing: 'Add the free item to your cart first.', reward_unavailable: 'This reward is no longer available.', loyalty_unavailable: 'The loyalty program is not available right now.',
          coupon_invalid: 'This code is not valid.', coupon_expired: 'This code has expired.', coupon_not_started: 'This code is not active yet.', coupon_used_up: 'This code has been fully used.',
          coupon_customer_limit: 'You have already used this code.', coupon_first_order_only: 'This code is for your first order only.', coupon_type_unavailable: 'This code does not work for this order type.', coupon_branch_unavailable: 'This code does not work at this branch.',
          coupon_not_combinable: 'This code cannot be combined with a loyalty reward.', coupon_no_items: 'This code is for items that are not in your cart.', coupon_needs_phone: 'Enter your mobile number first to use this code.', coupon_min_order: 'Add more items to use this code.', curbside_unavailable: 'Curbside pickup is not available right now.', product_not_available_now: 'An item is not served at this time. Remove it or choose another time.', no_table_available: 'No table is free at this time. Choose another time.', slot_unavailable: 'This time is not available.', reservation_exists: 'You already have a booking. Cancel it first.', party_size_unavailable: 'This party size cannot be booked.', reservations_unavailable: 'Booking is not available right now.', waitlist_unavailable: 'The waitlist is not available right now.', invalid_state: 'This cannot be done now.', group_closed: 'The group order is closed for changes.', not_host: 'Only the host can do this.', group_full: 'This group is full.', subscription_invalid: 'This subscription is not valid.', subscription_phone_mismatch: 'This subscription belongs to another mobile number.', subscription_expired: 'This subscription has expired.', subscription_used_up: 'No items left on this subscription.', subscription_daily_limit: 'Today’s items are used.', subscription_no_items: 'No covered item in your cart.' },
        inStore: 'In store', atCar: 'At my car', car: 'Car (model, colour, plate)', carPh: 'White Camry — ABC 1234', imHere: "I'm in the car", spot: 'Parking spot (optional)', carLine: (c) => `Curbside pickup: ${c}`, atCarDone: (s) => `The store knows you are here${s ? ` (${s})` : ''}; your order will be brought to your car.`, pickupHow: 'Pickup',
        code: 'Discount code', apply: 'Apply', removeCode: 'Remove', applied: (n) => `Applied: ${n}`, codeLine: (c) => `Discount (${c})`, minFor: (a) => `Add items up to ${a} to use this code.`,
      }
    : {
        join: (n) => `انضم إلى ${n} واجمع النقاط مع هذا الطلب`, bonus: (p) => `+${p} نقطة ترحيبية بعد اكتمال أول طلب`,
        consent: 'أوافق على استلام العروض والرسائل من المتجر', balance: (p) => `رصيدك: ${p} نقطة`, stamps: (c, t) => `${c} من ${t} أختام`, none: 'بدون مكافأة',
        pts: 'نقطة', stmp: 'ختم', addFirst: (n) => `أضف ${n} إلى السلة لاستخدام هذه المكافأة`, phoneNote: 'تُستبدل المكافآت فقط برقم الجوال المسجل في البطاقة.',
        inStore: 'من الفرع', atCar: 'من السيارة', car: 'وصف السيارة (النوع واللون واللوحة)', carPh: 'كامري بيضاء — أ ب ج 1234', imHere: 'أنا في السيارة', spot: 'رقم الموقف أو المكان (اختياري)', carLine: (c) => `الاستلام من السيارة: ${c}`, atCarDone: (s) => `تم إبلاغ الفرع وسيصلك الطلب إلى سيارتك${s ? ` (${s})` : ''}.`, pickupHow: 'طريقة الاستلام',
        code: 'كود الخصم', apply: 'تطبيق', removeCode: 'إزالة', applied: (n) => `تم تطبيق: ${n}`, codeLine: (c) => `الخصم (${c})`, minFor: (a) => `أضف منتجات حتى ${a} لاستخدام هذا الكود.`,
        reward: 'مكافأة الولاء', willEarn: 'تُضاف نقاط هذا الطلب إلى بطاقتك عند اكتماله.', earned: (p) => `حصلت على ${p} نقطة من هذا الطلب`, card: 'عرض بطاقة الولاء', copied: 'تم النسخ', saved: 'تم الحفظ', title: 'الولاء',
        errors: { loyalty_card_mismatch: 'بطاقة الولاء المحفوظة مسجلة برقم جوال آخر. استخدم الرقم نفسه أو اطلب بدون مكافأة.', insufficient_balance: 'رصيدك لا يكفي لهذه المكافأة.', reward_product_missing: 'أضف المنتج المجاني إلى السلة أولًا.', reward_unavailable: 'هذه المكافأة لم تعد متاحة.', loyalty_unavailable: 'برنامج الولاء غير متاح الآن.',
          coupon_invalid: 'الكود غير صحيح.', coupon_expired: 'انتهت صلاحية هذا الكود.', coupon_not_started: 'هذا الكود لم يبدأ بعد.', coupon_used_up: 'انتهت الاستخدامات المتاحة لهذا الكود.',
          coupon_customer_limit: 'استخدمت هذا الكود من قبل.', coupon_first_order_only: 'هذا الكود لأول طلب فقط.', coupon_type_unavailable: 'الكود لا يعمل مع نوع الطلب هذا.', coupon_branch_unavailable: 'الكود لا يعمل في هذا الفرع.',
          coupon_not_combinable: 'لا يمكن الجمع بين الكود ومكافأة الولاء.', coupon_no_items: 'الكود لمنتجات غير موجودة في سلتك.', coupon_needs_phone: 'أدخل رقم جوالك أولًا لاستخدام هذا الكود.', coupon_min_order: 'أضف منتجات أكثر لاستخدام هذا الكود.', curbside_unavailable: 'الاستلام من السيارة غير متاح الآن.', product_not_available_now: 'أحد المنتجات لا يُقدَّم في هذا الوقت. أزله من السلة أو اختر وقتًا آخر.', no_table_available: 'لا توجد طاولة متاحة في هذا الوقت. اختر وقتًا آخر.', slot_unavailable: 'هذا الوقت غير متاح.', reservation_exists: 'لديك حجز قائم. ألغه أولًا لحجز وقت آخر.', party_size_unavailable: 'عدد الأشخاص غير متاح للحجز.', reservations_unavailable: 'الحجز غير متاح الآن.', waitlist_unavailable: 'قائمة الانتظار غير متاحة الآن.', invalid_state: 'لا يمكن تنفيذ ذلك الآن.', group_closed: 'الطلب الجماعي مغلق للتعديل.', not_host: 'فقط صاحب الطلب الجماعي يستطيع ذلك.', group_full: 'المجموعة ممتلئة.', subscription_invalid: 'الاشتراك غير صالح.', subscription_phone_mismatch: 'الاشتراك مسجل برقم جوال آخر.', subscription_expired: 'انتهى الاشتراك.', subscription_used_up: 'لا يوجد رصيد في الاشتراك.', subscription_daily_limit: 'استخدمت حد اليوم من الاشتراك.', subscription_no_items: 'لا يوجد في السلة منتج يشمله الاشتراك.' },
      };
  /** The box that is empty or wrong, when the store says which one. */
  const FIELD = lang === 'en'
    ? { customerName: 'Enter your name.', name: 'Enter your name.', customerPhone: 'Enter your mobile number.', phone: 'Enter a Saudi mobile, for example 0501234567.', zoneId: 'Choose your area.', addressText: 'Write your address in more detail.', carDetails: 'Describe your car so we can find you.' }
    : { customerName: 'اكتب اسمك.', name: 'اكتب اسمك.', customerPhone: 'اكتب رقم جوالك.', phone: 'رقم الجوال غير صحيح. مثال: 0501234567', zoneId: 'اختر الحي.', addressText: 'اكتب عنوانك بتفصيل أكثر.', carDetails: 'اكتب نوع سيارتك ولونها.' };
  const errText = (e) => (e.code === 'validation_failed' && FIELD[e.details?.field]) || LT.errors[e.code] || (T.errors && T.errors[e.code]) || T.errors?.validation_failed || e.message || 'Error';
  const RT = lang === 'en'
    ? { book: 'Book a table', wait: 'Join the waitlist', date: 'Date', party: 'Guests', time: 'Time', none: 'No free time on this day. Try another date.', notes: 'Notes (optional)', confirm: 'Confirm booking', join: 'Join the queue',
        status: { booked: 'Confirmed', seated: 'Seated', completed: 'Completed', canceled: 'Cancelled', no_show: 'Missed' }, code: 'Booking code', cancel: 'Cancel booking', canceled: 'Your booking was cancelled.',
        pos: (n) => `You are number ${n} in line`, ready: (t) => `Your table is ready${t ? ` (table ${t})` : ''}. Please go to the host.`, seatedW: 'You have been seated. Enjoy!', left: 'You left the waitlist.', leave: 'Leave the waitlist', quote: (m) => `Estimated wait: about ${m} min` }
    : { book: 'احجز طاولة', wait: 'انضم لقائمة الانتظار', date: 'التاريخ', party: 'عدد الأشخاص', time: 'الوقت', none: 'لا يوجد وقت متاح في هذا اليوم. جرّب تاريخًا آخر.', notes: 'ملاحظات (اختياري)', confirm: 'تأكيد الحجز', join: 'انضم للقائمة',
        status: { booked: 'مؤكد', seated: 'تم الجلوس', completed: 'مكتمل', canceled: 'ملغى', no_show: 'لم يحضر' }, code: 'رمز الحجز', cancel: 'إلغاء الحجز', canceled: 'تم إلغاء حجزك.',
        pos: (n) => `ترتيبك ${n} في القائمة`, ready: (t) => `طاولتك جاهزة${t ? ` (طاولة ${t})` : ''}. توجه إلى الاستقبال.`, seatedW: 'تم إجلاسك. بالعافية!', left: 'غادرت قائمة الانتظار.', leave: 'مغادرة القائمة', quote: (m) => `الانتظار المتوقع: نحو ${m} دقيقة` };
  const whenText = (ms) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));

  // Set from the page data: the store chose Arabic-Indic digits (١٢٣) for the Arabic page.
  let arabicDigits = false;
  const num = (v) => (arabicDigits ? String(v).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d))) : String(v));
  // Next to Arabic-Indic digits a middle dot reads as a zero (٠): a dash separates instead.
  const sep = () => (arabicDigits ? ' – ' : ' · ');
  const money = (h) => {
    const whole = Math.trunc(h / 100), frac = Math.abs(h % 100);
    const text = num(frac ? `${whole}.${String(frac).padStart(2, '0')}` : String(whole));
    return lang === 'ar' ? `${text} ر.س` : `SAR ${text}`;
  };
  const time = (ms) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { timeZone: 'Asia/Riyadh', weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));

  const api = (method, url, body) => window.trialApi(method, url, body);


  const tracking = document.getElementById('tracking');
  // The plain tracking page (while the store is hidden) is only the order; in the store's layout the
  // order page also gets the header, search and cart (initTracking runs at the end, below).
  if (tracking && !document.getElementById('store-data')) return initTracking(tracking);
  const loyaltyCard = document.getElementById('loyalty-card');
  if (loyaltyCard) return initCard(loyaltyCard);
  const resPage = document.getElementById('reservation-page');
  const waitPage = document.getElementById('waitlist-page');
  if (resPage) initReservationPage(resPage);
  if (waitPage) initWaitlistPage(waitPage);
  if ((resPage || waitPage) && !document.getElementById('store-data')) return;

  // ---------------- menu: search & category chips ----------------
  // Every search box on the page (a theme's menu bar, the designer's search element) filters the menu.
  const qs = $$('#q, input[data-search]').filter((el, i, all) => all.indexOf(el) === i), secs = $$('[data-sec]'), chips = $$('.chip'), nores = $('#nores');
  qs.forEach((q) => q.addEventListener('input', () => {
    qs.forEach((o) => { if (o !== q) o.value = q.value; });
    const v = q.value.trim().toLowerCase();
    let any = 0;
    secs.forEach((s) => {
      let n = 0;
      s.querySelectorAll('.item').forEach((i) => { const hit = !v || i.dataset.q.includes(v); i.classList.toggle('hide', !hit); if (hit) n++; });
      s.classList.toggle('hide', !n);
      any += n;
    });
    if (nores) nores.hidden = !!any;
  }));
  // Scroll-spy: highlight the category being read and slide its chip into view inside the chip strip.
  // Never use scrollIntoView here: on a chip inside the sticky bar it scrolls the whole page too, which
  // fights the customer's own scrolling (the page jumps back up or stutters).
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const centerIn = (box, el) => {
    if (!box) return;
    const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    // Element.scrollBy moves only that box's own content (a no-op if it does not scroll), never the page.
    if (box.scrollWidth > box.clientWidth + 1) box.scrollBy({ left: (a.left + a.width / 2) - (b.left + b.width / 2), behavior: motion });
    else if (box.scrollHeight > box.clientHeight + 1) box.scrollBy({ top: (a.top + a.height / 2) - (b.top + b.height / 2), behavior: motion });
  };
  if (chips.length && secs.length) {
    const bar = $('.bar');
    let current = null, queued = false;
    const spy = () => {
      queued = false;
      const shown = secs.filter((s) => !s.classList.contains('hide') && s.offsetParent !== null);
      if (!shown.length) return;
      // The section under a line just below the sticky bar; the last one once the page bottom is reached.
      const line = Math.max(130, (bar ? bar.getBoundingClientRect().bottom : 0) + 16);
      let active = shown[0];
      for (const s of shown) { if (s.getBoundingClientRect().top <= line) active = s; else break; }
      const doc = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2) active = shown[shown.length - 1];
      if (active.id === current) return;
      current = active.id;
      chips.forEach((c) => {
        const on = c.getAttribute('href') === '#' + current;
        c.classList.toggle('on', on);
        if (on) centerIn(c.parentElement, c);
      });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(spy); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
    qs.forEach((q) => q.addEventListener('input', queue));
    spy();
  }

  // ---------------- theme behaviours (slider) ----------------
  $$('[data-autoplay]').forEach((sl) => {
    const track = sl.querySelector('.track');
    const every = Number(sl.dataset.autoplay) * 1000;
    if (!track || !every || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Advance only while the slider is on screen and not being touched, and scroll the track alone,
    // never the page (scrollIntoView would pull an off-screen slider back into view).
    let visible = false, touchedAt = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }).observe(sl);
    track.addEventListener('pointerdown', () => { touchedAt = Date.now(); }, { passive: true });
    track.addEventListener('touchstart', () => { touchedAt = Date.now(); }, { passive: true });
    setInterval(() => {
      const slides = [...track.children];
      if (slides.length < 2 || !visible || document.hidden || sl.matches(':hover') || Date.now() - touchedAt < every) return;
      const b = track.getBoundingClientRect(), mid = b.left + b.width / 2;
      const dist = (el) => { const r = el.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - mid); };
      const cur = slides.reduce((best, el, k) => (dist(el) < dist(slides[best]) ? k : best), 0);
      centerIn(track, slides[(cur + 1) % slides.length]);
    }, every);
  });

  // ---------------- side menu and account panel (fixed template) ----------------
  // [data-open="drawer|account"] opens a side panel; [data-close] inside it (or Esc) closes it.
  let openPanel = null, panelOpener = null;
  const panelHooks = {};
  function closePanel() {
    if (!openPanel) return;
    openPanel.hidden = true;
    $$(`[data-open="${openPanel.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'));
    openPanel = null;
    document.body.style.overflow = '';
    if (panelOpener && document.contains(panelOpener)) panelOpener.focus({ preventScroll: true });
    panelOpener = null;
  }
  function openPanelById(id, opener) {
    const el = document.getElementById(id);
    if (!el || !el.classList.contains('drawer')) return;
    if (openPanel && openPanel !== el) { const keep = panelOpener; closePanel(); panelOpener = keep; }
    el.hidden = false;
    openPanel = el;
    panelOpener = panelOpener || opener;
    $$(`[data-open="${id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
    document.body.style.overflow = 'hidden';
    (el.querySelector('.dr-x') || el.querySelector('a,button'))?.focus({ preventScroll: true });
    if (panelHooks[id]) panelHooks[id]();
  }
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openPanelById(b.dataset.open, b); }));
  $$('.drawer').forEach((d) => d.addEventListener('click', (e) => {
    const x = e.target.closest('[data-close]');
    if (x && d.contains(x)) closePanel();
  }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openPanel) closePanel(); });

  // ---------------- ready code («كود HTML») ----------------
  // It sits in a tree of its own. Older browsers do not build that tree while they read the page, and no
  // browser follows a link to a place inside one.
  $$('template[shadowrootmode]').forEach((t) => {
    t.parentNode.attachShadow({ mode: 'open' }).append(t.content);
    t.remove();
  });
  $$('.custom-html').forEach(({ shadowRoot: tree }) => {
    if (!tree) return;
    const px = (el, what) => parseFloat(getComputedStyle(el)[what]) || 0;
    const header = document.body.classList.contains('no-sticky') ? 0 : ($('.site-header')?.offsetHeight ?? 0);
    // What the page keeps at the top of the screen stays under the store's header (StorePreview.tsx does the same).
    const scrolls = (el) => !!el && (/auto|scroll|hidden/.test(getComputedStyle(el).overflow) || scrolls(el.parentElement));
    $$('*', tree).forEach((el) => {
      const { position, top } = getComputedStyle(el);
      if (position === 'sticky' && top !== 'auto' && !scrolls(el.parentElement)) el.style.top = `${parseFloat(top) + header}px`;
    });
    tree.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      const to = a && a.hash.length > 1 && tree.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!to) return;
      e.preventDefault();
      const room = px(to, 'scrollMarginTop') + px($('x-html', tree), 'scrollPaddingTop');
      window.scrollTo({ top: to.getBoundingClientRect().top + window.scrollY - header - (room || 12), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      to.focus({ preventScroll: true });
    });
  });

  // ---------------- product carousels and slider dots ----------------
  $$('.prods').forEach((sec) => {
    const rail = sec.querySelector('.rail');
    const prev = sec.querySelector('[data-scroll="-1"]'), next = sec.querySelector('[data-scroll="1"]');
    if (!rail || !prev || !next) return;
    const rtl = () => getComputedStyle(rail).direction === 'rtl';
    const ends = () => {
      const max = rail.scrollWidth - rail.clientWidth, pos = Math.abs(rail.scrollLeft);
      prev.disabled = pos < 4;
      next.disabled = pos > max - 4;
    };
    [prev, next].forEach((b) => b.addEventListener('click', () => {
      rail.scrollBy({ left: (rtl() ? -1 : 1) * Number(b.dataset.scroll) * rail.clientWidth * 0.85, behavior: motion });
    }));
    rail.addEventListener('scroll', () => requestAnimationFrame(ends), { passive: true });
    addEventListener('resize', ends, { passive: true });
    ends();
  });
  $$('.slider').forEach((sl) => {
    const track = sl.querySelector('.track'), dots = $$('.dots i', sl);
    if (!track || !dots.length) return;
    const mark = () => {
      const b = track.getBoundingClientRect(), mid = b.left + b.width / 2;
      let best = 0, bestD = Infinity;
      [...track.children].forEach((el, k) => { const r = el.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bestD) { bestD = d; best = k; } });
      dots.forEach((d, k) => d.classList.toggle('on', k === best));
    };
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    mark();
  });

  const dataEl = document.getElementById('store-data');
  if (!dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  arabicDigits = lang === 'ar' && D.design?.digits === 'arabic';
  const O = D.ordering || { accepting: false, types: [] };
  const canOrder = !!O.accepting && !D.preview;
  const cartKey = `cart:${D.slug}`;
  const custKey = `customer:${D.slug}`;
  const tableKey = `table:${D.slug}`;
  const LY = D.loyalty && D.loyalty.enabled ? D.loyalty : null;
  const cardKey = `loyalty:${D.slug}`;
  // «My loyalty card» in the loyalty section, for a customer who already has a card on this device.
  try {
    const token = localStorage.getItem(cardKey);
    if (token) $$('[data-loyalty-card]').forEach((a) => { a.href = `/l/${encodeURIComponent(token)}`; a.hidden = false; });
  } catch { /* private mode */ }

  // ---------------- «حسابي»: orders on this device, and email sign-in when the store offers it ----------------
  const PG = D.links || {};
  const productUrl = (id) => (PG.product || '/p/{id}').replace('{id}', encodeURIComponent(id));
  // The customer's details on this device (name, mobile and the last delivery address), merged.
  const saveCust = (v) => { let cur = {}; try { cur = JSON.parse(localStorage.getItem(custKey)) || {}; } catch { /* none */ } localStorage.setItem(custKey, JSON.stringify({ ...cur, ...v })); };
  const ordersKey = `orders:${D.slug}`;
  const myOrders = () => { try { const v = JSON.parse(localStorage.getItem(ordersKey)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const signedKey = `acct:${D.slug}`;
  const A = lang === 'en'
    ? { signIn: 'Enter your mobile and email, and we send a sign-in code to your email. Then you can see your orders on any device.', email: 'Email', send: 'Send sign-in code', sending: 'Sending…', codeSent: ['We sent a 6-digit code to ', '. Check your inbox (and spam).'], code: 'Code', enter: 'Sign in', change: 'Change the mobile or email', resend: 'Send a new code', resendIn: (s) => `New code in ${s}s`,
      deviceOrders: 'Orders on this device', accountOrders: 'My orders', none: 'No orders yet.', browse: 'Browse the menu', details: 'My details', name: 'Name', phone: 'Mobile', save: 'Save', saved: 'Saved', logout: 'Sign out', del: 'Delete my account', delAsk: 'Delete your account? Your orders stay with the store but are no longer linked to you.',
      card: 'My loyalty card', order: (n) => `Order #${n}`, noLogin: 'Your orders placed from this device appear here.', errors: { phone_required: 'Enter your mobile number.', bad_phone: 'Enter a valid Saudi mobile, for example 0501234567.', invalid_email: 'Enter a valid email address.', code_invalid: 'The code is not correct.', code_expired: 'The code expired. Ask for a new one.', code_recently_sent: 'A code was just sent. Wait a moment.', rate_limited: 'Too many attempts. Try again later.', mail_failed: 'The code could not be sent now. Try again later.', accounts_unavailable: 'Sign-in is not available now.', network: 'No connection. Try again.', validation_failed: 'Check the details.' } }
    : { signIn: 'اكتب رقم جوالك وبريدك، ويصلك رمز الدخول على البريد. بعدها تتابع طلباتك من أي جهاز.', email: 'البريد الإلكتروني', send: 'إرسال رمز الدخول', sending: 'جارٍ الإرسال…', codeSent: ['أرسلنا رمزًا من 6 أرقام إلى ', '. افحص البريد الوارد (والرسائل غير المرغوبة).'], code: 'الرمز', enter: 'دخول', change: 'تعديل الجوال أو البريد', resend: 'إرسال رمز جديد', resendIn: (s) => `رمز جديد بعد ${s} ث`,
      deviceOrders: 'طلبات على هذا الجهاز', accountOrders: 'طلباتي', none: 'لا توجد طلبات بعد.', browse: 'تصفح المنيو', details: 'بياناتي', name: 'الاسم', phone: 'رقم الجوال', save: 'حفظ', saved: 'تم الحفظ', logout: 'تسجيل الخروج', del: 'حذف حسابي', delAsk: 'حذف حسابك؟ تبقى طلباتك لدى المتجر لكنها لا ترتبط بك بعد الآن.',
      card: 'بطاقة الولاء', order: (n) => `طلب رقم ${n}`, noLogin: 'تظهر هنا طلباتك التي أرسلتها من هذا الجهاز.', errors: { phone_required: 'اكتب رقم جوالك.', bad_phone: 'اكتب رقم جوال سعودي صحيح، مثل 0501234567.', invalid_email: 'اكتب بريدًا إلكترونيًا صحيحًا.', code_invalid: 'الرمز غير صحيح.', code_expired: 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا.', code_recently_sent: 'أُرسل رمز للتو. انتظر قليلًا.', rate_limited: 'محاولات كثيرة. حاول لاحقًا.', mail_failed: 'تعذر إرسال الرمز الآن. حاول لاحقًا.', accounts_unavailable: 'الدخول غير متاح الآن.', network: 'لا يوجد اتصال. حاول مرة أخرى.', validation_failed: 'تحقق من البيانات.' } };
  const aErr = (e) => A.errors[e.code] || (e.details?.field === 'phone' ? A.errors.bad_phone : e.message) || A.errors.validation_failed;
  // What this device remembers of the customer (typed at checkout or at sign-in).
  const keptCust = () => { try { return JSON.parse(localStorage.getItem(custKey)) || {}; } catch { return {}; } };
  // A Saudi mobile as people type it («0501234567», «٠٥٠ ١٢٣ ٤٥٦٧», «+966 50…»). The server checks it again.
  const mobileOk = (v) => /^(?:\+?966|0)5\d{8}$/.test(String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, ''));
  // «10 ديسمبر 2026 في 9:30 م» (Gregorian, Riyadh time).
  const dateFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const localPhone = (p) => (p ? String(p).replace(/^\+966/, '0') : '');
  // A dot on «حسابي» while an order placed here in the last few hours may still be in progress.
  const recentOrder = myOrders().some((o) => Date.now() - o.at < 6 * 36e5);
  $$('.hd-dot').forEach((d) => { d.hidden = !recentOrder; });

  // «لاتيه ×2، كرواسون +1»: from the account list, or from the order itself for orders on this device.
  const orderSummary = (o) => o.summary || (Array.isArray(o.items) ? o.items.slice(0, 3).map((i) => (i.quantity > 1 ? `${i.name} ×${num(i.quantity)}` : i.name)).join('، ') + (o.items.length > 3 ? ` +${num(o.items.length - 3)}` : '') : '');
  // One order in «طلباتي»: its number and date, its total and status; opens the order's own page.
  function orderRow(o) {
    const done = ['completed', 'rejected', 'canceled', 'delivered', 'picked_up', 'served'].includes(o.status);
    return h('a', { class: 'ord', href: `${PG.order}${encodeURIComponent(o.trackingToken)}` },
      h('div', null, h('strong', { text: A.order(num(o.number)) }), h('small', { text: num(dateFmt.format(new Date(o.createdAt))) }), orderSummary(o) ? h('small', { class: 'sum', text: orderSummary(o) }) : null),
      h('div', { class: 'ord-end' }, h('b', { text: money(o.total) }), h('span', { class: `ost${done ? '' : ' on'}`, text: o.statusAr || o.status })));
  }
  async function deviceOrderRows() {
    const list = myOrders().slice(0, 10);
    const out = [];
    const keep = [];
    for (const o of list) {
      try {
        const v = await api('GET', `/api/public/orders/${encodeURIComponent(o.t)}`);
        out.push(orderRow({ ...v, trackingToken: o.t }));
        keep.push(o);
      } catch (e) {
        if (e.code !== 'not_found') keep.push(o);
      }
    }
    if (keep.length !== list.length) localStorage.setItem(ordersKey, JSON.stringify(keep));
    return out;
  }
  function loyaltyLink() {
    const token = localStorage.getItem(cardKey);
    return token ? h('a', { class: 'btn', href: `/l/${encodeURIComponent(token)}` }, A.card) : null;
  }

  // The page's title, its tab and its path follow what it shows.
  function setAccountTitle(name) {
    const title = document.getElementById('acct-title');
    if (!title) return;
    title.textContent = name;
    const crumb = document.querySelector('.pg-acct .crumbs [aria-current="page"]');
    if (crumb) crumb.textContent = name;
    document.title = document.title.replace(/^[^—]+—/, `${name} —`);
  }

  // «حسابي»: the mobile and the email, then the code that arrives by email; the first time, the name; then the account.
  async function renderAccount() {
    const body = document.getElementById('account-body');
    if (!body) return;
    let st = { login: false, account: null };
    try { st = await api('GET', '/api/public/account'); } catch { /* offline: device orders only */ }
    if (st.account) localStorage.setItem(signedKey, '1'); else localStorage.removeItem(signedKey);
    if (st.account && (!st.account.name || !st.account.phone)) { setAccountTitle('أكمل بياناتك'); renderProfileStep(body, st.account); return; }
    if (st.account) { setAccountTitle('حسابي'); return renderSignedIn(body, st.account); }
    const rows = await deviceOrderRows();
    if (st.login) {
      setAccountTitle('تسجيل الدخول');
      rc(body, signInForm(), rows.length ? [h('h3', { text: A.deviceOrders }), ...rows] : null);
      // The first box still empty (the device may remember the mobile).
      ($$('input', body).find((i) => !i.value) || $('input', body))?.focus({ preventScroll: true });
      return;
    }
    // The store has not turned on email sign-in: the orders sent from this device.
    setAccountTitle('طلباتي');
    rc(body, h('h3', { text: A.deviceOrders }), rows.length ? rows : [h('p', { class: 'muted', text: A.noLogin }), h('a', { class: 'btn p', href: PG.menu || '/' }, A.browse)], loyaltyLink());
  }

  // The first sign-in: the customer's name (and the mobile, for an account from before it was asked at sign-in).
  function renderProfileStep(body, acc) {
    const name = h('input', { autocomplete: 'name', value: acc.name || keptCust().name || '', maxlength: '60', required: true });
    const phone = acc.phone ? null : h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', dir: 'ltr', value: keptCust().phone || '', maxlength: '20', required: true, placeholder: '05xxxxxxxx' });
    const err = h('p', { class: 'err', hidden: true, role: 'alert' });
    const btn = h('button', { class: 'btn p', type: 'submit' }, 'حفظ ومتابعة');
    const fail = (text, el) => { err.textContent = text; err.hidden = false; el?.focus(); };
    const form = h('form', { class: 'acct-form', novalidate: true },
      h('p', { class: 'muted' }, 'أهلًا بك! هذه أول مرة تدخل بهذا البريد:', h('br'), h('bdi', { dir: 'ltr', class: 'em', text: acc.email }), h('br'), phone ? 'اكتب اسمك ورقم جوالك لنكمل حسابك.' : 'اكتب اسمك لنكمل حسابك.'),
      h('label', { class: 'field' }, A.name, name), phone ? h('label', { class: 'field' }, A.phone, phone) : null, err, btn);
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true;
      if (!name.value.trim()) return fail('اكتب اسمك.', name);
      if (phone && !mobileOk(phone.value)) return fail(phone.value.trim() ? A.errors.bad_phone : A.errors.phone_required, phone);
      btn.disabled = true;
      try {
        const r = await api('PUT', '/api/public/account', { name: name.value.trim(), phone: phone ? phone.value.trim() : acc.phone });
        saveCust({ name: r.account.name || '', phone: localPhone(r.account.phone) });
        await renderAccount();
      } catch (e) {
        btn.disabled = false;
        fail(aErr(e), e.details?.field === 'phone' ? phone : null);
      }
    });
    rc(body, form);
    name.focus({ preventScroll: true });
  }

  function signInForm() {
    const box = h('div', { class: 'acct-login' });
    const err = h('p', { class: 'err', hidden: true, role: 'alert' });
    const fail = (e, el) => { err.textContent = aErr(e); err.hidden = false; el?.focus(); };
    // Step 1: the mobile and the email (as this device remembers them).
    const stepWho = (who = { phone: localPhone(keptCust().phone), email: keptCust().email || '' }) => {
      const phone = h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', dir: 'ltr', maxlength: '20', placeholder: '05xxxxxxxx', value: who.phone, required: true });
      const email = h('input', { type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'none', spellcheck: 'false', dir: 'ltr', maxlength: '254', placeholder: 'name@example.com', value: who.email, required: true });
      const btn = h('button', { class: 'btn p', type: 'submit' }, A.send);
      const form = h('form', { class: 'acct-form', novalidate: true }, h('label', { class: 'field' }, A.phone, phone), h('label', { class: 'field' }, A.email, email), err, btn);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        err.hidden = true;
        const next = { phone: phone.value.trim(), email: email.value.trim().toLowerCase() };
        if (!mobileOk(next.phone)) return fail({ code: next.phone ? 'bad_phone' : 'phone_required' }, phone);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(next.email)) return fail({ code: 'invalid_email' }, email);
        btn.disabled = true; btn.textContent = A.sending;
        try {
          await api('POST', '/api/public/account/code', next);
          stepCode(next);
        } catch (e) {
          if (e.code === 'code_recently_sent') stepCode(next, e.details?.retryAfterSec);
          else fail(e, e.details?.field === 'phone' ? phone : e.details?.field === 'email' ? email : null);
        } finally { btn.disabled = false; btn.textContent = A.send; }
      });
      rc(box, h('p', { class: 'muted', text: A.signIn }), form);
      (who.phone ? email : phone).focus({ preventScroll: true });
    };
    // Step 2: the code from the email.
    const stepCode = (who, wait = 45) => {
      const code = h('input', { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]*', dir: 'ltr', class: 'otp', 'aria-label': A.code });
      const btn = h('button', { class: 'btn p', type: 'submit' }, A.enter);
      const again = h('button', { class: 'linkbtn', type: 'button', disabled: true });
      let left = Number(wait) || 45;
      const tick = () => { again.textContent = left > 0 ? A.resendIn(left) : A.resend; again.disabled = left > 0; if (left-- > 0) setTimeout(tick, 1000); };
      tick();
      again.addEventListener('click', async () => {
        err.hidden = true; again.disabled = true;
        try { await api('POST', '/api/public/account/code', who); left = 45; tick(); } catch (e) { left = Number(e.details?.retryAfterSec) || 0; tick(); fail(e); }
      });
      const form = h('form', { class: 'acct-form', novalidate: true }, h('label', { class: 'field' }, A.code, code), err, btn);
      let busy = false;
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (busy) return;
        err.hidden = true;
        busy = true; btn.disabled = true;
        try {
          const r = await api('POST', '/api/public/account/verify', { ...who, code: code.value.replace(/\D/g, ''), orders: myOrders().map((o) => o.t) });
          localStorage.setItem(signedKey, '1');
          saveCust({ email: who.email, phone: localPhone(r.account?.phone) || who.phone, ...(r.account?.name && !keptCust().name ? { name: r.account.name } : {}) });
          await renderAccount();
        } catch (e) { fail(e); code.select(); } finally { busy = false; btn.disabled = false; }
      });
      code.addEventListener('input', () => { code.value = code.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 6); if (code.value.length === 6) form.requestSubmit(); });
      rc(box, h('p', { class: 'muted' }, A.codeSent[0], h('bdi', { dir: 'ltr', class: 'em', text: who.email }), A.codeSent[1]), form, h('div', { class: 'acct-row' }, again, h('button', { class: 'linkbtn', type: 'button', onclick: () => { err.hidden = true; stepWho(who); } }, A.change)));
      code.focus({ preventScroll: true });
    };
    stepWho();
    return box;
  }

  async function renderSignedIn(body, acc) {
    const name = h('input', { autocomplete: 'name', value: acc.name || '', maxlength: '60' });
    const phone = h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', dir: 'ltr', value: localPhone(acc.phone), maxlength: '20' });
    const msg = h('p', { class: 'muted', hidden: true });
    const err = h('p', { class: 'err', hidden: true });
    const saveBtn = h('button', { class: 'btn', type: 'submit' }, A.save);
    const form = h('form', { class: 'acct-form', novalidate: true }, h('h3', { text: A.details }), h('label', { class: 'field' }, A.name, name), h('label', { class: 'field' }, A.phone, phone), h('p', { class: 'muted em', text: `البريد: ${acc.email}` }), err, msg, saveBtn);
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true; msg.hidden = true; saveBtn.disabled = true;
      try {
        const r = await api('PUT', '/api/public/account', { name: name.value.trim(), phone: phone.value.trim() });
        saveCust({ name: r.account.name || '', phone: localPhone(r.account.phone) });
        msg.textContent = A.saved; msg.hidden = false;
      } catch (e) { err.textContent = aErr(e); err.hidden = false; } finally { saveBtn.disabled = false; }
    });
    let orders = [];
    try { orders = (await api('GET', '/api/public/account/orders')).orders; } catch { /* shown empty */ }
    // Favourites: the ones saved on this device join the account's (and the other way round).
    const local = favList();
    const merged = [...new Set([...(acc.favorites || []), ...local])];
    favSave(merged, merged.length !== (acc.favorites || []).length);
    const initial = (acc.name || acc.email).trim().charAt(0).toUpperCase();
    const lyBox = h('section', { class: 'acct-sec', id: 'points', hidden: true });
    const favBox = h('section', { class: 'acct-sec', id: 'favs' });
    const drawFavs = () => {
      const list = favList().map(product).filter(Boolean);
      rc(favBox, h('h3', { text: list.length ? `المفضلة (${num(list.length)})` : 'المفضلة' }),
        list.length ? h('div', { class: 'fav-list' }, list.map((p) => h('div', { class: 'fav' },
          h('a', { class: 'fav-a', href: productUrl(p.id) },
            p.img ? h('img', { src: p.img, alt: '', loading: 'lazy' }) : h('span', { class: 'ph', 'aria-hidden': 'true', text: p.n.slice(0, 1) }),
            h('span', null, h('strong', { text: p.n }), h('small', { text: p.a ? money(p.p) : p.sn || T.soldOut }))),
          h('button', { class: 'fav-x', type: 'button', 'aria-label': `إزالة ${p.n} من المفضلة`, onclick: () => { favSave(favList().filter((x) => x !== p.id), true); drawFavs(); } }, heartIcon(true)))))
          : h('p', { class: 'muted', text: 'اضغط «أضف للمفضلة» في صفحة أي منتج ليظهر هنا.' }));
    };
    drawFavs();
    rc(body,
      h('div', { class: 'acct-id' }, h('span', { class: 'av', text: initial }), h('div', null,
        h('small', { class: 'hi', text: 'أهلًا' }),
        h('strong', { text: acc.name || acc.email }),
        acc.phone ? h('small', null, h('bdi', { dir: 'ltr', text: localPhone(acc.phone) })) : null,
        h('small', { class: 'em' }, h('bdi', { dir: 'ltr', text: acc.email })))),
      h('nav', { class: 'acct-nav', 'aria-label': 'أقسام الحساب' },
        h('a', { href: '#orders' }, 'طلباتي'), h('a', { href: '#points', hidden: true, 'data-points-link': true }, 'نقاطي'), h('a', { href: '#favs' }, 'المفضلة'), h('a', { href: '#details' }, 'بياناتي')),
      lyBox,
      h('section', { class: 'acct-sec', id: 'orders' },
        h('h3', { text: orders.length ? `${A.accountOrders} (${num(orders.length)})` : A.accountOrders }),
        orders.length ? orders.map(orderRow) : [h('p', { class: 'muted', text: A.none }), h('a', { class: 'btn p', href: PG.menu || '/' }, A.browse)]),
      favBox,
      h('section', { class: 'acct-sec', id: 'details' }, form),
      h('div', { class: 'acct-row' },
        h('button', { class: 'linkbtn', type: 'button', onclick: async () => { try { await api('POST', '/api/public/account/logout', {}); } catch { /* signed out locally anyway */ } localStorage.removeItem(signedKey); renderAccount(); } }, A.logout),
        h('button', { class: 'linkbtn danger', type: 'button', onclick: async () => { if (!confirm(A.delAsk)) return; try { await api('DELETE', '/api/public/account'); localStorage.removeItem(signedKey); saveCust({ email: '' }); renderAccount(); } catch (e) { err.textContent = aErr(e); err.hidden = false; } } }, A.del)));
    void renderPoints(lyBox);
    if (location.hash && document.getElementById(location.hash.slice(1))) document.getElementById(location.hash.slice(1)).scrollIntoView();
  }

  // «نقاطي»: the balance, the stamps, the rewards and what is left for each, the recent history and the card.
  // Not a member yet: the program, and «انضم الآن» (or the card already kept on this device joins the account).
  const ptsWord = (n) => (n === 1 ? 'نقطة' : n === 2 ? 'نقطتان' : n >= 3 && n <= 10 ? 'نقاط' : 'نقطة');
  const shortDate = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long' });
  async function renderPoints(box) {
    let ly;
    try { ly = await api('GET', '/api/public/account/loyalty'); } catch { return; }
    if (!ly.enabled) return;
    const card = localStorage.getItem(cardKey);
    if (!ly.member && card) {
      try { ly = await api('POST', '/api/public/account/loyalty/link', { cardToken: card }); } catch (e) { if (e.code === 'card_not_found') localStorage.removeItem(cardKey); }
    }
    box.hidden = false;
    $$('[data-points-link]').forEach((a) => { a.hidden = false; });
    const prog = ly.program;
    const earn = [prog.points ? `كل 1 ر.س = ${num(prog.points.perSar)} ${ptsWord(prog.points.perSar)}` : '', prog.stamps ? `ختم مع كل طلب، و${num(prog.stamps.target)} أختام = مكافأة` : ''].filter(Boolean).join(' · ');
    const m = ly.member;
    if (!m) {
      const err = h('p', { class: 'err', hidden: true, role: 'alert' });
      const join = h('button', { class: 'btn p', type: 'button' }, 'انضم الآن');
      join.addEventListener('click', async () => {
        err.hidden = true; join.disabled = true;
        try { await api('POST', '/api/public/account/loyalty/join', {}); await renderPoints(box); } catch (e) {
          join.disabled = false;
          err.textContent = e.code === 'already_member' ? 'رقم جوالك مسجّل في البرنامج من قبل. افتح رابط بطاقة الولاء على هذا الجهاز مرة واحدة، أو اطلب وأنت مسجّل الدخول، وتظهر نقاطك هنا.'
            : e.code === 'phone_required' ? 'أضف رقم جوالك في «بياناتي» أولًا.' : aErr(e);
          err.hidden = false;
        }
      });
      rc(box, h('div', { class: 'ly-card' },
        h('div', { class: 'ly-top' }, h('span', { class: 'ly-ic', 'aria-hidden': 'true' }, starIcon()), h('div', null, h('small', { text: 'برنامج الولاء' }), h('strong', { text: prog.name }))),
        earn ? h('p', { class: 'muted', text: `اكسب مع طلباتك: ${earn}.` }) : null,
        prog.signupBonus ? h('p', { class: 'muted', text: `هدية الانضمام: ${num(prog.signupBonus)} ${ptsWord(prog.signupBonus)} مع أول طلب مكتمل.` }) : null,
        prog.rewards.length ? h('ul', { class: 'ly-rw' }, prog.rewards.slice(0, 4).map((r) => h('li', null, h('span', { text: r.name }), h('small', { text: `${num(r.cost)} ${r.currency === 'points' ? ptsWord(r.cost) : 'ختم'}` })))) : null,
        err, join));
      return;
    }
    // The card on this device too: rewards are offered at checkout.
    localStorage.setItem(cardKey, m.cardToken);
    const balance = (r) => (r.currency === 'points' ? m.points : m.stamps ? m.stamps.count : 0);
    rc(box, h('div', { class: 'ly-card' },
      h('div', { class: 'ly-top' }, h('span', { class: 'ly-ic', 'aria-hidden': 'true' }, starIcon()), h('div', null, h('small', { text: m.programName }), h('strong', { class: 'ly-pts', text: `${num(m.points)} ${ptsWord(m.points)}` }))),
      m.stamps ? h('div', { class: 'ly-stamps', 'aria-label': `${num(m.stamps.count)} من ${num(m.stamps.target)} أختام` }, Array.from({ length: m.stamps.target }, (_, i) => h('i', { class: i < Math.min(m.stamps.count, m.stamps.target) ? 'on' : '' })), h('small', { text: `${num(Math.min(m.stamps.count, m.stamps.target))} من ${num(m.stamps.target)} أختام` })) : null,
      m.expiringSoon ? h('p', { class: 'ly-warn', text: `${num(m.expiringSoon.points)} ${ptsWord(m.expiringSoon.points)} تنتهي في ${num(shortDate.format(new Date(m.expiringSoon.at)))}` }) : null,
      earn ? h('p', { class: 'muted', text: `اكسب مع طلباتك: ${earn}. تُضاف النقاط بعد اكتمال الطلب.` }) : null,
      m.rewards.length ? h('div', { class: 'ly-sub' }, h('b', { text: 'المكافآت' }), h('ul', { class: 'ly-rw' }, m.rewards.map((r) => {
        const have = balance(r);
        const pct = Math.min(100, Math.round((have / r.cost) * 100));
        return h('li', { class: r.affordable ? 'on' : '' },
          h('span', { text: r.name }),
          h('small', { text: r.affordable ? 'متاحة لك — اخترها عند إتمام الطلب' : `باقي ${num(r.cost - have)} ${r.currency === 'points' ? ptsWord(r.cost - have) : 'ختم'}` }),
          h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${pct}%` })));
      }))) : null,
      m.samePhone ? null : h('p', { class: 'muted', text: `بطاقتك مسجّلة بالرقم ${m.phoneHint}: استخدمه عند الطلب لتستبدل مكافآتك.` }),
      m.history.length ? h('details', { class: 'ly-hist' }, h('summary', { text: 'سجل النقاط' }), h('ul', null, m.history.map((x) => h('li', null,
        h('span', { text: x.reason || (x.amount > 0 ? 'إضافة' : 'خصم') }), h('small', { text: num(shortDate.format(new Date(x.created_at))) }),
        h('b', { class: x.amount > 0 ? 'plus' : 'minus', text: `${x.amount > 0 ? '+' : '−'}${num(Math.abs(x.amount))}${x.kind === 'stamps' ? ' ختم' : ''}` }))))) : null,
      h('a', { class: 'btn', href: `/l/${encodeURIComponent(m.cardToken)}` }, 'بطاقة الولاء (رمز للكاشير)')));
  }
  function starIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '22'); svg.setAttribute('height', '22');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z'); path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }
  function heartIcon(filled) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '18'); svg.setAttribute('height', '18'); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z'); path.setAttribute('fill', filled ? 'currentColor' : 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '1.8');
    svg.append(path);
    return svg;
  }

  // «المفضلة»: kept on this device, and in the account while signed in.
  const favKey = `fav:${D.slug}`;
  function favList() { try { const v = JSON.parse(localStorage.getItem(favKey)); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } }
  function favSave(list, sync) {
    localStorage.setItem(favKey, JSON.stringify(list.slice(0, 100)));
    if (sync && localStorage.getItem(signedKey)) api('PUT', '/api/public/account/favorites', { ids: list.slice(0, 100) }).catch(() => { /* kept on the device */ });
  }
  // The account page (/account): sign-in, my orders and my details.
  if (document.getElementById('account-body')) void renderAccount();

  // ---------------- table mode ----------------
  const params = new URLSearchParams(location.search);
  if (params.get('coupon')) {
    if (/^[A-Za-z0-9_-]{3,24}$/.test(params.get('coupon'))) sessionStorage.setItem(`coupon:${D.slug}`, params.get('coupon').toUpperCase());
    params.delete('coupon');
    history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : '') + location.hash);
  }
  if (params.get('table')) {
    sessionStorage.setItem(tableKey, params.get('table'));
    params.delete('table');
    history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : '') + location.hash);
  }
  const tableToken = sessionStorage.getItem(tableKey);
  let tableLabel = null;
  // Pages built freely may have no notice area: add one at the top so ordering messages still show.
  const notice = $('#order-notice') || (() => {
    const el = h('div', { id: 'order-notice', class: 'wrap' });
    pp(document.body, el);
    return el;
  })();
  if (tableToken) {
    api('GET', `/api/public/tables/${encodeURIComponent(tableToken)}`).then((t) => {
      tableLabel = t.label;
      const status = h('span', { class: 'muted' });
      const ask = (type) => async () => {
        try {
          await api('POST', `/api/public/tables/${encodeURIComponent(tableToken)}/requests`, { type });
          status.textContent = T.sent;
        } catch (e) {
          status.textContent = errText(e);
        }
      };
      pp(notice, h('div', { class: 'tablebar' }, h('strong', { text: T.table(t.label) }), h('button', { class: 'mini', type: 'button', onclick: ask('waiter') }, T.callWaiter), h('button', { class: 'mini', type: 'button', onclick: ask('bill') }, T.askBill), status));
    }).catch(() => sessionStorage.removeItem(tableKey));
  }
  if (!canOrder && O.reason && O.reason !== 'not_published') {
    ap(notice, h('div', { class: 'notice', text: T.notice[O.reason] || T.notice.ordering_off }));
  } else if (canOrder && !O.openNow) {
    ap(notice, h('div', { class: 'notice', text: O.preorder ? T.notice.closedPre : T.notice.closed }));
  }


  // ---------------- booking a table / joining the waitlist from the menu ----------------
  const loadJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  if (D.reservations && !tableToken && !resPage && !waitPage) {
    const R = D.reservations;
    const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    const partySel = () => h('select', {}, ...Array.from({ length: R.maxParty - R.minParty + 1 }, (_, i) => h('option', { value: String(R.minParty + i) }, String(R.minParty + i))));
    const contact = () => { const c = loadJson(custKey, {}); return { name: h('input', { autocomplete: 'name', maxlength: 60, value: c.name || '' }), phone: h('input', { type: 'tel', dir: 'ltr', autocomplete: 'tel', placeholder: '05XXXXXXXX', value: c.phone || '' }) }; };
    let bid = 0;
    const lbl = (text, input) => { input.id ||= `b-${++bid}`; return h('div', { class: 'field' }, h('label', { for: input.id, text }), input); };
    const openBooking = () => sheet((panel) => {
      const date = h('input', { type: 'date', min: today(), max: new Date(Date.now() + 3 * 3600000 + R.maxDaysAhead * 86400000).toISOString().slice(0, 10), value: today() });
      const party = partySel();
      party.value = String(Math.min(R.maxParty, Math.max(R.minParty, 2)));
      const slots = h('div', { class: 'seg', style: 'flex-wrap:wrap' });
      const c = contact();
      const notes = h('input', { maxlength: 200 });
      const err = h('div', { class: 'err', hidden: true, role: 'alert' });
      let at = null;
      const submit = h('button', { class: 'primary', type: 'button', disabled: true }, RT.confirm);
      const loadSlots = async () => {
        at = null; submit.disabled = true;
        rc(slots, h('span', { class: 'muted', text: '…' }));
        try {
          const r = await api('GET', `/api/public/reservations/slots?date=${date.value}&party=${party.value}${D.branchId ? `&branch=${D.branchId}` : ''}`);
          const free = r.slots.filter((s) => s.available);
          rc(slots, free.length ? free.map((s) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: (e) => { at = s.at; slots.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.target))); submit.disabled = false; } }, s.time)) : h('p', { class: 'muted', text: RT.none }));
        } catch (e) { rc(slots, h('p', { class: 'muted', text: errText(e) })); }
      };
      date.addEventListener('change', loadSlots);
      party.addEventListener('change', loadSlots);
      submit.addEventListener('click', async () => {
        err.hidden = true; submit.disabled = true;
        try {
          const r = await api('POST', '/api/public/reservations', { branchId: D.branchId || undefined, startsAt: at, partySize: Number(party.value), name: c.name.value.trim(), phone: c.phone.value.trim(), notes: notes.value.trim() || undefined });
          saveCust({ name: c.name.value.trim(), phone: c.phone.value.trim() });
          location.href = r.url;
        } catch (e) { err.textContent = errText(e); err.hidden = false; submit.disabled = false; }
      });
      ap(panel, h('h2', { text: RT.book }), lbl(RT.date, date), lbl(RT.party, party), lbl(RT.time, slots), lbl(T.name, c.name), lbl(T.phone, c.phone), lbl(RT.notes, notes), err, h('div', { class: 'actions-row' }, submit));
      void loadSlots();
    });
    const openWait = () => sheet((panel) => {
      const party = partySel();
      const c = contact();
      const err = h('div', { class: 'err', hidden: true, role: 'alert' });
      const submit = h('button', { class: 'primary', type: 'button' }, RT.join);
      submit.addEventListener('click', async () => {
        err.hidden = true; submit.disabled = true;
        try {
          const r = await api('POST', '/api/public/waitlist', { branchId: D.branchId || undefined, partySize: Number(party.value), name: c.name.value.trim(), phone: c.phone.value.trim() });
          location.href = r.url;
        } catch (e) { err.textContent = errText(e); err.hidden = false; submit.disabled = false; }
      });
      ap(panel, h('h2', { text: RT.wait }), lbl(RT.party, party), lbl(T.name, c.name), lbl(T.phone, c.phone), err, h('div', { class: 'actions-row' }, submit));
    });
    ap(notice, h('div', { class: 'tablebar' }, R.online ? h('button', { class: 'mini', type: 'button', onclick: openBooking }, RT.book) : null, R.waitlistOnline ? h('button', { class: 'mini', type: 'button', onclick: openWait }, RT.wait) : null));
    // «حجز طاولة» links placed by the merchant on the page.
    if (R.online) $$('[data-reserve]').forEach((el) => el.addEventListener('click', (ev) => { ev.preventDefault(); openBooking(); }));
  }

  // ---------------- cart state ----------------
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let cart = load(cartKey, []).filter((l) => D.products[l.id]);
  const cartPage = document.getElementById('cart-page');
  const save = () => { localStorage.setItem(cartKey, JSON.stringify(cart)); renderBar(); renderCartPage(); };
  // A page shown again with «back», or open in a second tab, still has the cart it had: take the saved one.
  const reread = () => { cart = load(cartKey, []).filter((l) => D.products[l.id]); renderBar(); renderCartPage(); };
  addEventListener('pageshow', (e) => { if (e.persisted) reread(); });
  addEventListener('storage', (e) => { if (e.key === cartKey) reread(); });
  const product = (id) => D.products[id];
  const optionPrice = (p, ids) => {
    let sum = 0;
    for (const g of p.g || []) for (const o of g.o) if (ids.includes(o.id)) sum += o.p;
    return sum;
  };
  const unitPrice = (l) => product(l.id).p + optionPrice(product(l.id), l.mods);
  const subtotal = () => cart.reduce((s, l) => s + unitPrice(l) * l.q, 0);
  const count = () => cart.reduce((s, l) => s + l.q, 0);

  // Cart buttons placed by the merchant (free designer / code): they replace the default cart bar.
  const cartEls = $$('[data-cart]');
  if (!O.accepting && !D.preview) cartEls.forEach((el) => { el.hidden = true; });
  cartEls.forEach((el) => el.addEventListener('click', () => { if (canOrder) openCart(); }));
  $$('[data-cart-open]').forEach((el) => el.addEventListener('click', () => { if (canOrder) openCart(); }));
  let bar = null;
  function renderBar() {
    if (bar) bar.remove();
    bar = null;
    document.body.classList.toggle('has-cart', canOrder && cart.length > 0 && !cartPage);
    $$('[data-cart-count]').forEach((el) => { el.textContent = num(count()); });
    // The header cart's badge: only with something in the cart.
    $$('[data-cart-badge]').forEach((el) => { el.textContent = num(count()); el.hidden = !canOrder || !cart.length; });
    $$('[data-cart-total]').forEach((el) => { el.textContent = cart.length ? money(subtotal()) : ''; });
    cartEls.forEach((el) => el.classList.toggle('empty', !cart.length));
    document.dispatchEvent(new CustomEvent('store:cart', { detail: { count: count(), total: subtotal() } }));
    // No bar on the cart page itself.
    if (!canOrder || !cart.length || cartEls.length || cartPage) return;
    bar = h('button', { class: 'cartbar', type: 'button', onclick: openCart, 'aria-label': T.viewCart }, bagIcon(26), h('span', { class: 'n', text: num(count()) }), T.viewCart, h('span', { class: 't', text: money(subtotal()) }));
    ap(document.body, bar);
  }
  function bagIcon(size) {
    const bag = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    bag.setAttribute('viewBox', '0 0 24 24'); bag.setAttribute('width', String(size)); bag.setAttribute('height', String(size)); bag.setAttribute('class', 'ic'); bag.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '1.8');
    bag.append(path);
    return bag;
  }

  // ---------------- sheets ----------------
  let openSheet = null;
  function sheet(build, onClose) {
    closeSheet();
    const scrim = h('div', { class: 'scrim', onclick: closeSheet });
    const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'grab' }), h('button', { class: 'x', type: 'button', 'aria-label': '×', onclick: closeSheet }, '×'));
    build(panel);
    ap(document.body, scrim, panel);
    document.body.style.overflow = 'hidden';
    openSheet = { scrim, panel, onClose };
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!openSheet) return;
    const done = openSheet.onClose;
    openSheet.scrim.remove();
    openSheet.panel.remove();
    openSheet = null;
    if (done) done();
    document.body.style.overflow = '';
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  let toastEl = null, toastTimer = 0;
  function toast(text, action) {
    clearTimeout(toastTimer);
    toastEl?.remove();
    toastEl = h('div', { class: 'toast', role: 'status' }, h('span', { text }), action ? h('button', { type: 'button', onclick: () => { toastEl?.remove(); toastEl = null; action.run(); } }, action.label) : null);
    ap(document.body, toastEl);
    toastTimer = setTimeout(() => { toastEl?.remove(); toastEl = null; }, 3500);
  }

  // ---------------- branches ----------------
  // With several branches the customer picks one; the page (prices, availability, hours) is
  // rendered for that branch (?b=), and the choice is remembered for the next visit.
  const branches = O.branches || [];
  const branchKey = `branch:${D.slug}`;
  const branchBtn = document.getElementById('branch-btn');
  const BR = lang === 'en'
    ? { title: 'Choose a branch', open: 'Open now', closed: 'Closed now', paused: 'Not taking orders now' }
    : { title: 'اختر الفرع', open: 'مفتوح الآن', closed: 'مغلق الآن', paused: 'لا يستقبل طلبات الآن' };
  function goBranch(id) {
    localStorage.setItem(branchKey, id);
    const q = new URLSearchParams(location.search);
    q.set('b', id);
    location.href = `${location.pathname}?${q}`;
  }
  function openBranches() {
    sheet((panel) => ap(panel,
      h('h2', { text: BR.title }),
      h('div', { class: 'blist' }, branches.map((b) => h('button', { type: 'button', 'aria-current': String(b.id === D.branchId), onclick: () => (b.id === D.branchId ? closeSheet() : goBranch(b.id)) },
        h('span', null, h('strong', { text: lang === 'en' && b.nameEn ? b.nameEn : b.name }), [b.district, b.city].filter(Boolean).length || b.address ? h('small', { text: [b.district, b.city].filter(Boolean).join('، ') || b.address }) : null),
        h('small', { text: !b.accepting ? BR.paused : b.openNow ? BR.open : BR.closed }))))));
  }
  if (branchBtn) {
    const fromQr = !!sessionStorage.getItem(`table:${D.slug}`);
    if (fromQr) branchBtn.remove(); // a table belongs to one branch
    else {
      const inUrl = new URLSearchParams(location.search).get('b');
      const saved = localStorage.getItem(branchKey);
      if (!inUrl && saved && saved !== D.branchId && branches.some((b) => b.id === saved)) {
        goBranch(saved);
        return;
      }
      if (inUrl) localStorage.setItem(branchKey, D.branchId);
      branchBtn.addEventListener('click', openBranches);
    }
  }

  // ---------------- product sheet ----------------
  // The options, quantity, note and «أضف للسلة» of one product: in the quick window and on the product page.
  function buyForm(p, onAdded) {
    {
      const chosen = new Map((p.g || []).map((g) => [g.id, new Set(g.o.filter((o) => o.def && o.a).slice(0, g.max).map((o) => o.id))]));
      let qty = 1;
      const notes = h('input', { maxlength: 140, placeholder: T.notes, 'aria-label': T.notes });
      const addBtn = h('button', { class: 'primary', type: 'button' });
      const groupsEl = h('div');
      const qtyText = h('span');
      const refresh = () => {
        const mods = [...chosen.values()].flatMap((s) => [...s]);
        const ok = (p.g || []).every((g) => chosen.get(g.id).size >= g.min && chosen.get(g.id).size <= g.max);
        addBtn.disabled = !ok || !p.a;
        addBtn.textContent = p.a ? `${T.addToCart}${sep()}${money((p.p + optionPrice(p, mods)) * qty)}` : p.sn || T.soldOut;
        qtyText.textContent = num(qty);
      };
      for (const g of p.g || []) {
        const single = g.max === 1;
        const set = chosen.get(g.id);
        const badge = h('span', { class: `req ${g.min > 0 ? 'on' : ''}`, text: g.min > 0 ? `${T.required} · ${T.choose(g.min, g.max)}` : `${T.optional} · ${T.choose(g.min, g.max)}` });
        const box = h('div', { class: 'group' }, h('div', { class: 'gh' }, h('b', { text: g.n }), badge));
        for (const o of g.o) {
          const input = h('input', { type: single ? 'radio' : 'checkbox', name: g.id, checked: set.has(o.id), disabled: !o.a });
          input.addEventListener('change', () => {
            if (single) { set.clear(); set.add(o.id); }
            else if (input.checked) {
              if (set.size >= g.max) { input.checked = false; return; }
              set.add(o.id);
            } else set.delete(o.id);
            refresh();
          });
          ap(box, h('label', { class: `opt ${o.a ? '' : 'na'}` }, input, h('span', { text: o.n }), o.p ? h('small', { class: 'muted', text: `+ ${money(o.p)}` }) : null, o.a ? null : h('small', { class: 'muted', text: T.unavailable })));
        }
        ap(groupsEl, box);
      }
      const qtyEl = h('div', { class: 'qty' },
        h('button', { type: 'button', 'aria-label': '+', onclick: () => { qty++; refresh(); } }, '+'),
        qtyText,
        h('button', { type: 'button', 'aria-label': '−', onclick: () => { if (qty > 1) qty--; refresh(); } }, '−'));
      addBtn.addEventListener('click', () => {
        const mods = [...chosen.values()].flatMap((s) => [...s]).sort();
        const note = notes.value.trim();
        const key = `${p.id}|${mods.join(',')}|${note}`;
        const existing = cart.find((l) => l.key === key);
        if (existing) existing.q += qty;
        else cart.push({ key, id: p.id, q: qty, mods, notes: note });
        save();
        onAdded(qty);
        qty = 1; notes.value = ''; refresh();
      });
      refresh();
      return { groupsEl, notesField: h('div', { class: 'field' }, notes), actions: h('div', { class: 'actions-row' }, qtyEl, addBtn) };
    }
  }
  function openProduct(id) {
    const p = product(id);
    if (!p) return;
    sheet((panel) => {
      const f = buyForm(p, () => { closeSheet(); if (D.design?.toast) toast(T.added(p.n), { label: T.viewCart, run: openCart }); });
      const onItsPage = document.getElementById('product-page')?.dataset.pid === p.id;
      // «أضف معه»: products the merchant suggests with this one. One tap adds it with its default
      // options; a product with a required choice opens its own window instead.
      const pairs = canOrder ? (p.pr || []).map(product).filter((x) => x && x.a) : [];
      const pairsEl = pairs.length ? h('div', { class: 'pairs' }, h('b', { text: T.pairs }), h('div', { class: 'pair-list' }, ...pairs.map((x) => {
        const needsChoice = (x.g || []).some((g) => g.min > 0);
        const btn = h('button', { type: 'button', class: 'pair-add', 'aria-label': `${T.add}: ${x.n}` }, '+');
        btn.addEventListener('click', () => {
          if (needsChoice) { openProduct(x.id); return; }
          const mods = (x.g || []).flatMap((g) => g.o.filter((o) => o.def && o.a).slice(0, g.max).map((o) => o.id)).sort();
          const key = `${x.id}|${mods.join(',')}|`;
          const line = cart.find((l) => l.key === key);
          if (line) line.q += 1;
          else cart.push({ key, id: x.id, q: 1, mods, notes: '' });
          save();
          btn.textContent = '✓';
          btn.disabled = true;
          btn.classList.add('done');
        });
        return h('div', { class: 'pair' }, x.img ? h('img', { src: x.img, alt: '' }) : h('span', { class: 'pair-ph', text: x.n.slice(0, 1) }), h('div', { class: 'grow' }, h('span', { text: x.n }), h('small', { text: money(x.p) })), btn);
      }))) : null;
      ap(panel, 
        p.img ? h('img', { class: 'hero', src: p.img, alt: '' }) : null,
        h('h2', { text: p.n }),
        p.d ? h('p', { class: 'muted', style: 'margin:0', text: p.d }) : null,
        h('div', { class: 'price', style: 'margin-top:8px' }, money(p.p), p.cp ? h('span', { class: 'was', text: money(p.cp) }) : null, p.kcal != null ? h('span', { class: 'kcal', text: `${p.kcal} ${T.kcal}` }) : null),
        p.al?.length ? h('div', { class: 'tags' }, h('span', { text: T.contains }), ...p.al.map((a) => h('span', { text: T.allergens[a] || a }))) : null,
        onItsPage ? null : h('a', { class: 'more', href: productUrl(p.id) }, 'عرض كل التفاصيل ‹'),
        f.groupsEl,
        pairsEl,
      );
      if (canOrder) ap(panel, f.notesField, f.actions);
    });
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target instanceof Element ? ev.target : null;
    const quick = t?.closest('[data-quick]');
    if (quick && product(quick.dataset.quick)) { ev.preventDefault(); openProduct(quick.dataset.quick); return; }
    const prod = t?.closest('[data-product]');
    if (prod && product(prod.dataset.product)) { ev.preventDefault(); openProduct(prod.dataset.product); return; }
    const copy = t?.closest('[data-copy]');
    if (copy) {
      ev.preventDefault();
      const code = copy.dataset.copy;
      navigator.clipboard?.writeText(code).catch(() => {});
      // Filled in for the customer at checkout as well.
      sessionStorage.setItem(`coupon:${D.slug}`, code);
      copy.classList.add('done');
      const label = copy.querySelector('span');
      if (label) label.textContent = T.copied;
      toast(T.copiedHint);
    }
  });
  $$('[data-id]').forEach((el) => {
    // Store pages: the name links to the product page and «+» opens the quick window (above).
    if (el.querySelector('.pl')) return;
    el.addEventListener('click', () => openProduct(el.dataset.id));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProduct(el.dataset.id); } });
  });

  // ---------------- the cart page (/cart) ----------------
  // Every «السلة» (header, bottom bar, «عرض السلة» after adding) leads to the cart page.
  function openCart() {
    if (cartPage) { cartPage.querySelector('button, a')?.focus({ preventScroll: false }); return; }
    location.href = PG.cart || '/cart';
  }
  function renderCartPage() {
    if (!cartPage) return;
    const focused = document.activeElement && cartPage.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const menuLink = PG.menu || '/';
    if (!cart.length) {
      cartPage.classList.remove('has');
      rc(cartPage, h('div', { class: 'cp-empty' },
        h('span', { class: 'cp-ic' }, bagIcon(34)),
        h('strong', { text: 'سلتك فارغة' }),
        h('p', { text: canOrder || D.preview ? 'أضف منتجات من المنيو وستظهر هنا.' : 'المتجر لا يستقبل الطلبات الآن.' }),
        h('a', { class: 'btn p', href: menuLink }, 'تصفح المنيو')));
      return;
    }
    cartPage.classList.add('has');
    const lines = cart.map((l, i) => {
      const p = product(l.id);
      const optNames = (p.g || []).flatMap((g) => g.o.filter((o) => l.mods.includes(o.id)).map((o) => o.n));
      const remove = () => { cart = cart.filter((x) => x !== l); save(); };
      return h('div', { class: 'cp-line' },
        p.img ? h('img', { src: p.img, alt: '', loading: 'lazy' }) : h('span', { class: 'ph', 'aria-hidden': 'true', text: p.n.slice(0, 1) }),
        h('div', { class: 'cp-info' },
          h('a', { class: 'cp-name', href: productUrl(p.id) }, p.n),
          optNames.length ? h('small', { text: optNames.join('، ') }) : null,
          l.notes ? h('small', { text: l.notes }) : null,
          p.a ? null : h('small', { class: 'err', text: p.sn || T.soldOut }),
          h('div', { class: 'cp-row' },
            h('div', { class: 'qty' },
              h('button', { type: 'button', 'data-k': `${i}+`, 'aria-label': `زيادة كمية ${p.n}`, onclick: () => { l.q++; save(); } }, '+'),
              h('span', { text: num(l.q), 'aria-label': `الكمية ${num(l.q)}` }),
              h('button', { type: 'button', 'data-k': `${i}-`, 'aria-label': l.q > 1 ? `إنقاص كمية ${p.n}` : `${T.remove} ${p.n}`, onclick: () => { if (l.q > 1) { l.q--; save(); } else remove(); } }, '−')),
            h('b', { class: 'cp-price', text: money(unitPrice(l) * l.q) }))),
        h('button', { class: 'cp-del', type: 'button', 'aria-label': `${T.remove} ${p.n}`, onclick: remove }, '×'));
    });
    const sum = h('aside', { class: 'cp-sum', 'aria-label': 'ملخص الطلب' },
      h('h2', { text: 'ملخص الطلب' }),
      h('div', { class: 'cp-r' }, h('span', { text: `عدد المنتجات` }), h('span', { text: num(count()) })),
      h('div', { class: 'cp-r tot' }, h('span', { text: T.subtotal }), h('span', { text: money(subtotal()) })),
      h('p', { class: 'muted', text: `${O.taxed ? `${T.vatIncl}. ` : ''}رسوم التوصيل والخصومات تظهر عند إتمام الطلب.` }),
      canOrder
        ? h('button', { class: 'btn p', type: 'button', 'data-k': 'go', onclick: () => openCheckout() }, T.checkout)
        : h('p', { class: 'notice', text: D.preview ? 'هذه معاينة: إتمام الطلب يعمل في المتجر.' : 'المتجر لا يستقبل الطلبات الآن.' }),
      h('a', { class: 'btn', href: menuLink }, 'متابعة التسوق'));
    rc(cartPage, h('div', { class: 'cp-items' }, lines), sum);
    if (focused) (cartPage.querySelector(`[data-k="${focused}"]`) || cartPage.querySelector('[data-k="go"]'))?.focus({ preventScroll: true });
  }

  // ---------------- checkout sheet ----------------
  function openCheckout(opts = {}) {
    if (!cart.length) return;
    const types = O.types.filter((t) => (tableToken ? true : t.type !== 'table'));
    const state = {
      type: tableToken && types.some((t) => t.type === 'table') ? 'table' : (types.find((t) => t.type !== 'table') || types[0])?.type,
      payment: null,
      when: O.openNow ? 'asap' : 'schedule',
      reward: null,
      coupon: null,
      curbside: false,
      join: false,
      consent: false,
    };
    const cust = load(custKey, {});
    const savedCard = LY ? localStorage.getItem(cardKey) : null;
    let member = null;
    sheet((panel) => {
      ap(panel, h('h2', { text: T.checkout }));
      const form = h('div');
      const err = h('div', { class: 'err', hidden: true, role: 'alert' });
      const submit = h('button', { class: 'primary', type: 'button' });
      const fields = {
        name: h('input', { autocomplete: 'name', maxlength: 60, value: cust.name || '' }),
        phone: h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', dir: 'ltr', placeholder: '05XXXXXXXX', value: cust.phone || '' }),
        zone: h('select', {}, h('option', { value: '' }, '—'), ...O.zones.map((z) => h('option', { value: z.id }, `${z.name_ar}${sep()}${z.fee ? money(z.fee) : T.free}`))),
        address: h('textarea', { maxlength: 250, autocomplete: 'street-address' }, cust.address || ''),
        addressNotes: h('input', { maxlength: 200, value: cust.addressNotes || '' }),
        notes: h('textarea', { maxlength: 300 }),
        when: h('input', { type: 'datetime-local' }),
        car: h('input', { maxlength: 80, autocomplete: 'off', placeholder: LT.carPh, value: load(`car:${D.slug}`, '') }),
        coupon: h('input', { maxlength: 24, dir: 'ltr', autocomplete: 'off', autocapitalize: 'characters', value: sessionStorage.getItem(`coupon:${D.slug}`) || '' }),
      };
      let fid = 0;
      const field = (label, input) => {
        // Associate the label with the control (screen readers announce the field name).
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(input.tagName)) {
          input.id ||= `f-${++fid}`;
          return h('div', { class: 'field' }, h('label', { for: input.id, text: label }), input);
        }
        return h('div', { class: 'field', role: 'group', 'aria-label': label }, h('label', { text: label }), input);
      };
      const typeSeg = h('div', { class: 'seg' });
      const paySeg = h('div', { class: 'seg' });
      const whenSeg = h('div', { class: 'seg' });
      const sum = h('div', { class: 'sum' });
      const fee = () => {
        if (state.type !== 'delivery') return 0;
        const z = O.zones.find((z) => z.id === fields.zone.value);
        if (!z) return 0;
        if (state.coupon?.freeDelivery) return 0;
        return z.free_over != null && subtotal() >= z.free_over ? 0 : z.fee;
      };
      // Discount code: previewed by the server for this cart; the order re-checks it.
      const couponMsg = h('p', { class: 'muted', role: 'status', style: 'font-size:13px;margin:6px 0 0' });
      let couponBusy = false;
      const applyCoupon = async (quiet) => {
        const code = (state.coupon?.code || fields.coupon.value).trim();
        if (!code || couponBusy) return;
        couponBusy = true;
        try {
          state.coupon = await api('POST', '/api/public/coupons/check', {
            code, type: state.type, branchId: D.branchId || undefined, tableToken: state.type === 'table' ? tableToken : undefined, zoneId: fields.zone.value || undefined,
            customerPhone: fields.phone.value.trim() || undefined, withLoyaltyReward: !!reward(), items: cart.map((l) => ({ product_id: l.id, quantity: l.q, modifier_ids: l.mods })),
          });
          couponMsg.textContent = '';
        } catch (e) {
          state.coupon = null;
          couponMsg.textContent = e.code === 'coupon_min_order' && e.details?.minOrder ? LT.minFor(money(e.details.minOrder)) : errText(e);
          if (quiet && e.code === 'network') couponMsg.textContent = '';
        }
        couponBusy = false;
        draw();
      };
      const recheck = () => { if (state.coupon) void applyCoupon(true); };
      const couponBox = () => {
        if (!D.coupons) return null;
        const row = state.coupon
          ? h('div', { class: 'row-between' }, h('strong', { text: LT.applied(state.coupon.name) }), h('button', { class: 'mini', type: 'button', onclick: () => { state.coupon = null; fields.coupon.value = ''; sessionStorage.removeItem(`coupon:${D.slug}`); couponMsg.textContent = ''; draw(); } }, LT.removeCode))
          : h('div', { class: 'coupon-row' }, fields.coupon, h('button', { class: 'mini', type: 'button', onclick: () => applyCoupon(false) }, LT.apply));
        return h('div', { class: 'field' }, h('label', { text: LT.code }), row, couponMsg);
      };
      fields.coupon.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); void applyCoupon(false); } });
      const reward = () => (member && state.reward ? member.rewards.find((r) => r.id === state.reward) : null);
      const rewardDiscount = () => {
        const r = reward();
        if (!r) return 0;
        if (r.kind === 'product') {
          const l = cart.find((x) => x.id === r.productId);
          return l ? Math.min(product(l.id).p, subtotal()) : 0;
        }
        return Math.min(r.value, Math.floor((subtotal() * (LY.redeemMaxPercent ?? 100)) / 100));
      };
      const loyaltyBox = () => {
        if (!LY || state.type === 'table') return null;
        const box = h('div', { class: 'box loyalty' });
        if (member) {
          ap(box, h('strong', { text: `${LY.name} · ${LT.balance(member.points)}` }), member.stamps ? h('div', { class: 'muted', text: LT.stamps(member.stamps.count, member.stamps.target) }) : null);
          if (member.rewards.length) {
            const opts = [h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'reward', checked: !state.reward, onchange: () => { state.reward = null; draw(); recheck(); } }), h('span', { text: LT.none }))];
            for (const r of member.rewards) {
              const missing = r.kind === 'product' && !cart.some((l) => l.id === r.productId);
              const off = !r.affordable || missing;
              opts.push(h('label', { class: `opt ${off ? 'na' : ''}` },
                h('input', { type: 'radio', name: 'reward', disabled: off, checked: state.reward === r.id, onchange: () => { state.reward = r.id; draw(); recheck(); } }),
                h('span', { text: r.name }),
                h('small', { class: 'muted', text: `${r.cost} ${r.currency === 'points' ? LT.pts : LT.stmp}` }),
                missing && r.affordable ? h('small', { class: 'muted', text: LT.addFirst(product(r.productId)?.n || '') }) : null));
            }
            ap(box, h('div', { class: 'group', role: 'radiogroup', 'aria-label': LT.reward }, opts), h('p', { class: 'muted', style: 'font-size:12px;margin:4px 0 0', text: LT.phoneNote }));
          }
        } else {
          ap(box, h('label', { class: 'opt' }, h('input', { type: 'checkbox', checked: state.join, onchange: (ev) => { state.join = ev.target.checked; draw(); } }), h('span', null, LT.join(LY.name), LY.signupBonus ? h('small', { class: 'muted', style: 'display:block', text: LT.bonus(LY.signupBonus) }) : null)));
        }
        return box;
      };
      const draw = () => {
        rc(form);
        rc(typeSeg, ...types.filter((t) => t.type !== 'table' || tableToken).map((t) => h('button', { type: 'button', 'aria-pressed': state.type === t.type, onclick: () => { state.type = t.type; state.payment = null; draw(); recheck(); } }, t.type === 'table' && tableLabel ? T.table(tableLabel) : T.types[t.type])));
        if (typeSeg.children.length > 1) ap(form, field(T.orderType, typeSeg));
        const typeCfg = types.find((t) => t.type === state.type);
        if (!typeCfg) return;
        if (!state.payment || !typeCfg.payments.includes(state.payment)) state.payment = typeCfg.payments[0];
        const labels = state.type === 'table' ? T.tablePays : T.pays;
        rc(paySeg, ...typeCfg.payments.map((p) => h('button', { type: 'button', 'aria-pressed': state.payment === p, onclick: () => { state.payment = p; draw(); } }, labels[p])));
        if (state.type !== 'table') ap(form, field(T.name, fields.name), field(T.phone, fields.phone));
        if (state.type === 'pickup' && O.curbside) {
          ap(form, field(LT.pickupHow, h('div', { class: 'seg' },
            h('button', { type: 'button', 'aria-pressed': !state.curbside, onclick: () => { state.curbside = false; draw(); } }, LT.inStore),
            h('button', { type: 'button', 'aria-pressed': state.curbside, onclick: () => { state.curbside = true; draw(); } }, LT.atCar))));
          if (state.curbside) ap(form, field(LT.car, fields.car));
        }
        if (state.type === 'delivery') {
          ap(form, field(T.zone, fields.zone), field(T.address, fields.address), field(T.addressNotes, fields.addressNotes));
          const z = O.zones.find((z) => z.id === fields.zone.value);
          if (z) ap(form, h('p', { class: 'muted', style: 'font-size:13px;margin:6px 0 0', text: [T.eta(z.eta_minutes), z.min_order ? T.minOrder(money(z.min_order)) : ''].filter(Boolean).join(' · ') }));
        }
        if (state.type !== 'table' && O.preorder) {
          rc(whenSeg, 
            O.openNow ? h('button', { type: 'button', 'aria-pressed': state.when === 'asap', onclick: () => { state.when = 'asap'; draw(); } }, T.asap) : null,
            h('button', { type: 'button', 'aria-pressed': state.when === 'schedule', onclick: () => { state.when = 'schedule'; draw(); } }, T.schedule));
          ap(form, field(T.when, whenSeg));
          if (state.when === 'schedule') {
            const min = new Date(Date.now() + (O.preorder.leadMinutes + 5) * 60000);
            const max = new Date(Date.now() + O.preorder.maxDaysAhead * 86400000);
            const local = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            fields.when.min = local(min);
            fields.when.max = local(max);
            if (!fields.when.value) fields.when.value = local(min);
            ap(form, field(T.pickTime, fields.when));
          }
        }
        ap(form, field(T.payment, paySeg), field(T.orderNotes, fields.notes), loyaltyBox());
        if (state.type !== 'table') ap(form, h('label', { class: 'opt consent' }, h('input', { type: 'checkbox', checked: state.consent, onchange: (ev) => { state.consent = ev.target.checked; } }), h('span', { text: LT.consent })));
        ap(form, couponBox());
        const disc = state.type === 'table' ? 0 : rewardDiscount();
        const cdisc = state.coupon ? Math.max(0, Math.min(state.coupon.discount, subtotal() - disc)) : 0;
        const total = subtotal() - disc - cdisc + fee();
        rc(sum, 
          h('div', {}, h('span', { text: T.subtotal }), h('span', { text: money(subtotal()) })),
          disc ? h('div', {}, h('span', { text: LT.reward }), h('span', { text: `− ${money(disc)}` })) : null,
          cdisc ? h('div', {}, h('span', { text: LT.codeLine(state.coupon.code) }), h('span', { text: `− ${money(cdisc)}` })) : null,
          state.type === 'delivery' ? h('div', {}, h('span', { text: T.delivery }), h('span', { text: fields.zone.value ? (fee() ? money(fee()) : T.free) : '—' })) : null,
          h('div', { class: 'total' }, h('span', { text: T.total }), h('span', { text: money(total) })),
          O.taxed ? h('p', { class: 'muted', style: 'font-size:12px;margin:4px 0 0', text: T.vatIncl }) : null,
        );
        ap(form, sum);
        if (state.payment === 'online' && O.onlineTest) ap(form, h('div', { class: 'test', text: T.testPay }));
        if (typeCfg.minOrder && subtotal() < typeCfg.minOrder) ap(form, h('p', { class: 'muted', text: T.minOrder(money(typeCfg.minOrder)) }));
        // Cancelling and refunds, to read before ordering (in its own tab: what was typed stays).
        if (PG.policies) ap(form, h('p', { class: 'muted', style: 'font-size:13px;margin:12px 0 0' }, h('a', { href: PG.policies, target: '_blank', rel: 'noopener', style: 'color:inherit', text: T.policies })));
        submit.textContent = state.payment === 'online' && total > 0 ? T.pay : T.placeOrder;
      };
      fields.zone.addEventListener('change', () => { draw(); recheck(); });
      submit.addEventListener('click', async () => {
        err.hidden = true;
        submit.disabled = true;
        submit.textContent = T.sending;
        // One idempotency key per checkout attempt: double taps and retries cannot create two orders.
        const keyStore = `checkout-key:${D.slug}`;
        const idem = sessionStorage.getItem(keyStore) || (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : String(Date.now()) + Math.random().toString(36).slice(2));
        sessionStorage.setItem(keyStore, idem);
        const body = {
          idempotencyKey: idem,
          type: state.type,
          paymentMethod: state.payment,
          customerName: fields.name.value.trim(),
          customerPhone: fields.phone.value.trim(),
          zoneId: fields.zone.value || undefined,
          addressText: fields.address.value.trim() || undefined,
          addressNotes: fields.addressNotes.value.trim() || undefined,
          notes: fields.notes.value.trim() || undefined,
          tableToken: state.type === 'table' ? tableToken : undefined,
          curbside: state.type === 'pickup' && O.curbside && state.curbside ? true : undefined,
          carDetails: state.type === 'pickup' && O.curbside && state.curbside ? fields.car.value.trim() : undefined,
          branchId: state.type === 'table' ? undefined : D.branchId || undefined,
          scheduledFor: state.type !== 'table' && state.when === 'schedule' && fields.when.value ? new Date(fields.when.value).getTime() : undefined,
          items: cart.map((l) => ({ product_id: l.id, quantity: l.q, modifier_ids: l.mods, notes: l.notes || undefined })),
        };
        if (LY && state.type !== 'table') {
          if (member && savedCard && reward()) body.loyalty = { cardToken: savedCard, rewardId: state.reward };
          if (!member && state.join) body.joinLoyalty = true;
        }
        if (state.type !== 'table' && state.consent) body.marketingConsent = true;
        if (state.coupon) body.couponCode = state.coupon.code;
        try {
          const res = await api('POST', '/api/public/checkout', body);
          sessionStorage.removeItem(keyStore);
          if (state.type !== 'table') saveCust({ name: body.customerName, phone: body.customerPhone, ...(state.type === 'delivery' ? { zone: body.zoneId || '', address: body.addressText || '', addressNotes: body.addressNotes || '' } : {}) });
          if (body.carDetails) localStorage.setItem(`car:${D.slug}`, JSON.stringify(body.carDetails));
          if (res.loyalty?.cardToken) localStorage.setItem(cardKey, res.loyalty.cardToken);
          try { localStorage.setItem(ordersKey, JSON.stringify([{ t: res.trackingToken, n: res.number, at: Date.now() }, ...myOrders().filter((o) => o.t !== res.trackingToken)].slice(0, 20))); } catch { /* private mode */ }
          sessionStorage.removeItem(`coupon:${D.slug}`);
          cart = [];
          save();
          const orderPage = `${PG.order}${res.trackingToken}`;
          if (res.redirectUrl) {
            // Whoever comes back from the company's page with «back» lands on their order, where they can still pay or cancel.
            history.replaceState(null, '', orderPage);
            addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
          }
          location.href = res.redirectUrl || orderPage;
        } catch (e) {
          // A validation error means this attempt did not create an order: allow a fresh key next time.
          if (e.code !== 'network') sessionStorage.removeItem(keyStore);
          if (String(e.code).startsWith('coupon_')) state.coupon = null;
          err.textContent = e.code === 'below_minimum' && e.details?.minOrder ? T.minOrder(money(e.details.minOrder)) : e.code === 'zone_unavailable' && !body.zoneId ? FIELD.zoneId : errText(e);
          err.hidden = false;
          submit.disabled = false;
          draw();
          // Take them to the box itself, with the message under it: it may be far above the button.
          const box = { customerName: fields.name, customerPhone: fields.phone, phone: fields.phone, zoneId: fields.zone, addressText: fields.address, carDetails: fields.car, scheduledFor: fields.when }[e.details?.field];
          const place = box?.closest('.field');
          if (place) {
            place.append(err);
            box.setAttribute('aria-invalid', 'true');
            box.addEventListener('input', () => { box.removeAttribute('aria-invalid'); err.hidden = true; }, { once: true });
            box.focus();
          } else actions.before(err);
        }
      });
      draw();
      const actions = h('div', { class: 'actions-row' }, submit);
      ap(panel, form, err, actions);
      if (savedCard) api('GET', `/api/public/loyalty/card/${encodeURIComponent(savedCard)}`).then((c) => {
        if (!c.active) return;
        member = c;
        draw();
      }).catch((e) => { if (e.code === 'not_found') localStorage.removeItem(cardKey); });
    }, opts.onClose);
  }

  renderBar();
  renderCartPage();
  // A small, documented surface for the merchant's own script (code mode): open the cart or a product,
  // read the cart. Prices stay display-only; the server re-prices every order.
  // ---------------- search (the header's search button) ----------------
  const srQ = $('#sr-q'), srRes = $('#sr-res');
  if (srQ && srRes) {
    // Arabic-friendly matching: no diacritics or tatweel; أ/إ/آ → ا, ة → ه, ى → ي; every word must match.
    const norm = (s) => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const all = Object.values(D.products || {});
    const index = all.map((p) => ({ p, k: norm(`${p.n} ${p.d || ''}`) }));
    const draw = () => {
      const v = norm(srQ.value.trim());
      if (!v) { rc(srRes, h('p', { class: 'sr-hint', text: all.length ? 'اكتب اسم المنتج أو جزءًا منه' : 'لا توجد منتجات بعد' })); return; }
      const words = v.split(/\s+/);
      const hits = index.filter((x) => words.every((w) => x.k.includes(w))).slice(0, 40);
      if (!hits.length) { rc(srRes, h('p', { class: 'sr-hint', text: 'لا توجد نتائج مطابقة' })); return; }
      rc(srRes, ...hits.map(({ p }) => h('a', { class: 'sr-item', href: productUrl(p.id) },
        p.img ? h('img', { src: p.img, alt: '', loading: 'lazy' }) : h('span', { class: 'ph', 'aria-hidden': 'true', text: p.n.slice(0, 1) }),
        h('span', null, h('strong', { text: p.n }), p.a ? null : h('small', { text: p.sn || T.soldOut })),
        h('span', { class: 'pr', text: money(p.p) }))));
    };
    srQ.addEventListener('input', draw);
    srQ.addEventListener('keydown', (e) => { if (e.key === 'Enter') srRes.querySelector('.sr-item')?.click(); });
    panelHooks.search = () => { draw(); setTimeout(() => srQ.focus({ preventScroll: true }), 30); };
  }

  // ---------------- the product page (/p/…) ----------------
  const pdRoot = document.getElementById('product-page');
  const pd = pdRoot && product(pdRoot.dataset.pid);
  if (pd) {
    const buy = document.getElementById('pd-buy');
    if (canOrder) {
      const f = buyForm(pd, () => toast(T.added(pd.n), { label: T.viewCart, run: openCart }));
      rc(buy, f.groupsEl, f.notesField, f.actions);
    } else {
      const f = buyForm(pd, () => {});
      rc(buy, f.groupsEl, D.preview ? h('p', { class: 'closed', text: 'هذه معاينة: الإضافة للسلة تعمل في المتجر نفسه.' }) : null);
    }
    const fav = $('[data-fav]', pdRoot);
    const drawFav = () => {
      const on = favList().includes(pd.id);
      fav.setAttribute('aria-pressed', String(on));
      fav.querySelector('span').textContent = on ? 'في المفضلة' : 'أضف للمفضلة';
    };
    if (fav) {
      drawFav();
      fav.addEventListener('click', () => {
        const on = favList().includes(pd.id);
        favSave(on ? favList().filter((x) => x !== pd.id) : [pd.id, ...favList()], true);
        drawFav();
        toast(on ? 'أُزيل من المفضلة' : 'أُضيف إلى المفضلة', on ? null : { label: 'عرض', run: () => { location.href = `${PG.account || '/account'}#favs`; } });
      });
    }
    const share = $('[data-share]', pdRoot);
    if (share) share.addEventListener('click', async () => {
      const url = location.href.split('#')[0];
      if (navigator.share) { try { await navigator.share({ title: pd.n, url }); } catch { /* closed */ } return; }
      try { await navigator.clipboard.writeText(url); toast('نُسخ رابط المنتج'); } catch { toast(url); }
    });
  }

  // Items of an earlier order that could not be added again (see «اطلب مرة ثانية»).
  if (cartPage && sessionStorage.getItem(`reorder-skip:${D.slug}`)) {
    sessionStorage.removeItem(`reorder-skip:${D.slug}`);
    toast('بعض منتجات الطلب السابق غير متوفرة الآن فلم تُضف.');
  }

  // The order page in the store's layout (/o/…), with «اطلب مرة ثانية».
  if (tracking) {
    initTracking(tracking);
    let again = [], waiting = false;
    try { const o = JSON.parse($('#track-data').textContent); again = o.reorder || []; waiting = o.status === 'awaiting_payment'; } catch { /* none */ }
    const acts = document.querySelector('.od-actions');
    if (acts && canOrder && again.length) {
      const btn = h('button', { class: 'btn p', type: 'button', id: 'od-again' }, 'اطلب مرة ثانية');
      btn.hidden = waiting;
      btn.addEventListener('click', () => {
        let added = 0, skipped = 0;
        for (const it of again) {
          const p = product(it.id);
          const mods = (it.mods || []).slice().sort();
          const ok = p && p.a && mods.every((m) => (p.g || []).some((g) => g.o.some((o) => o.id === m && o.a)))
            && (p.g || []).every((g) => { const n = g.o.filter((o) => mods.includes(o.id)).length; return n >= g.min && n <= g.max; });
          if (!ok) { skipped++; continue; }
          const key = `${p.id}|${mods.join(',')}|${it.notes || ''}`;
          const line = cart.find((l) => l.key === key);
          if (line) line.q += it.q; else cart.push({ key, id: p.id, q: it.q, mods, notes: it.notes || '' });
          added++;
        }
        if (!added) { toast('منتجات هذا الطلب غير متوفرة الآن.'); return; }
        save();
        if (skipped) sessionStorage.setItem(`reorder-skip:${D.slug}`, '1');
        location.href = PG.cart || '/cart';
      });
      pp(acts, btn);
    }
  }

  window.Storefront = Object.freeze({ openCart: () => canOrder && openCart(), openProduct: (id) => openProduct(String(id)), cartCount: () => count(), cartTotal: () => subtotal() });

  // ---------------- «3D وحركة» ----------------
  // That code runs sealed, in a frame of its own. This page opens it when the customer is near, and takes them where a
  // press inside it asks to go: «menu», «cart», «cat:<id>» or «prod:<id>».
  const scene = $('.scene[data-drive]');
  if (scene) {
    import(scene.dataset.drive).then(({ drive }) => drive(document, { open: (to) => {
      const [kind, id] = to.split(':');
      if (kind === 'prod') return openProduct(id);
      if (kind === 'cart') return canOrder && openCart();
      const at = document.getElementById(kind === 'cat' ? `c-${id}` : 'menu');
      if (at) at.scrollIntoView({ behavior: motion });
      else location.href = `${PG.menu || '/?menu=1'}${kind === 'cat' ? `#c-${id}` : ''}`;
    } })).catch(() => { /* the section keeps its picture */ });
  }


  // ---------------- reservations & waitlist (customer pages) ----------------

  function initReservationPage(root) {
    const token = root.dataset.token;
    const body = $('#page-body');
    const draw = (r) => {
      rc(body,
        h('div', { class: 'box' }, h('div', { class: 'muted', text: RT.code }), h('div', { class: 'big', text: r.code }),
          h('p', { text: whenText(r.startsAt) }), h('p', { text: `${RT.party}: ${r.partySize} · ${r.branchName}` }),
          h('p', { class: r.status === 'booked' ? 'ok' : 'muted', text: RT.status[r.status] || r.status })),
        r.canCancel ? h('button', { type: 'button', class: 'btn ol', onclick: async (e) => { e.target.disabled = true; try { draw(await api('POST', `/api/public/reservations/${token}/cancel`)); } catch (err) { e.target.disabled = false; alert(errText(err)); } } }, RT.cancel) : null);
    };
    api('GET', `/api/public/reservations/${token}`).then(draw).catch((e) => { body.textContent = errText(e); });
  }
  function initWaitlistPage(root) {
    const token = root.dataset.token;
    const body = $('#page-body');
    let timer = null;
    const draw = (w) => {
      const main = w.status === 'waiting' ? [h('div', { class: 'big', text: String(w.position) }), h('p', { text: RT.pos(w.position) }), w.quotedMinutes ? h('p', { class: 'muted', text: RT.quote(w.quotedMinutes) }) : null]
        : w.status === 'notified' ? [h('p', { class: 'ok', style: 'font-size:20px', text: RT.ready(w.tableLabel) })]
        : w.status === 'seated' ? [h('p', { class: 'ok', text: RT.seatedW })] : [h('p', { text: RT.left })];
      rc(body, h('div', { class: 'box' }, h('p', { class: 'muted', text: `${w.name} · ${RT.party}: ${w.partySize} · ${w.branchName}` }), ...main),
        ['waiting', 'notified'].includes(w.status) ? h('button', { type: 'button', class: 'btn ol', onclick: async () => { try { draw(await api('POST', `/api/public/waitlist/${token}/leave`)); } catch (err) { alert(errText(err)); } } }, RT.leave) : null);
      if (w.status === 'notified' && navigator.vibrate) navigator.vibrate([200, 100, 200]);
      clearTimeout(timer);
      if (['waiting', 'notified'].includes(w.status)) timer = setTimeout(load, 15000);
    };
    const load = () => api('GET', `/api/public/waitlist/${token}`).then(draw).catch(() => { timer = setTimeout(load, 30000); });
    load();
  }

  // ---------------- loyalty card page ----------------
  function initCard(root) {
    const token = root.dataset.token;
    // Remember the card on this device so the menu can offer rewards at checkout.
    try { localStorage.setItem(`loyalty:${root.dataset.slug}`, token); } catch { /* private mode */ }
    const base = `/api/public/loyalty/card/${encodeURIComponent(token)}`;
    const cb = $('[data-consent]', root);
    if (cb) cb.addEventListener('change', async () => {
      cb.disabled = true;
      try { cb.checked = (await api('POST', `${base}/consent`, { marketing: cb.checked })).marketingConsent; } catch { cb.checked = !cb.checked; }
      cb.disabled = false;
    });
  }

  // ---------------- tracking page ----------------
  function initTracking(root) {
    const token = root.dataset.token;
    const body = $('#track-body');
    let view = JSON.parse($('#track-data').textContent);
    const finalStates = ['completed', 'rejected', 'canceled'];
    const flows = { pickup: ['new', 'accepted', 'preparing', 'ready', 'picked_up'], delivery: ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'delivered'], table: ['new', 'accepted', 'preparing', 'ready', 'served'] };
    const TT = T.track;
    const load = async () => { view = await api('GET', `/api/public/orders/${token}`); };
    // Paying: `checking` after coming back from the company's page, `note` what went wrong with the last press.
    let checking = false, note = '', sure = false;
    const hour = (ms) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { timeZone: 'Asia/Riyadh', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));
    /** Another page at the company, when the last one ended without a payment. */
    const payAgain = async (e) => {
      e.target.disabled = true;
      try {
        const { redirectUrl } = await api('POST', `/api/public/orders/${token}/pay`);
        if (redirectUrl) return void (location.href = redirectUrl);
        note = '';
      } catch (err) { note = errText(err); }
      await load().catch(() => {});
      draw();
    };
    const cancelOrder = async (e) => {
      if (!sure) { sure = true; return draw(); }
      e.target.disabled = true;
      try { view = await api('POST', `/api/public/orders/${token}/cancel`); note = ''; } catch (err) { note = errText(err); }
      sure = false;
      draw();
    };
    const draw = () => {
      rc(body);
      const stEl = document.getElementById('od-st'), again = document.getElementById('od-again');
      if (stEl) stEl.textContent = view.statusAr;
      if (again) again.hidden = view.status === 'awaiting_payment'; // one thing to press: pay
      if (view.status === 'awaiting_payment') {
        ap(body, h('p', { style: 'font-size:18px;font-weight:600', text: checking ? TT.checking : view.payRefused ? TT.notPaid : TT.awaiting }));
        if (!checking) {
          // A refused card, or a page they closed: some companies answer the same for both.
          if (view.payRefused) ap(body, h('p', { class: 'muted', text: TT.notPaidHint }));
          if (view.payBefore) ap(body, h('p', { class: 'muted', text: TT.payBefore(hour(view.payBefore)) }));
          if (note) ap(body, h('p', { class: 'test', role: 'alert', text: note }));
          if (view.payUrl) ap(body, h('a', { class: 'primary', href: view.payUrl, style: 'text-decoration:none' }, view.payRefused ? TT.payAgain : TT.completePay));
          else if (view.payAgain) ap(body, h('button', { class: 'primary', type: 'button', style: 'width:100%', onclick: payAgain }, TT.payAgain));
          if (view.payBefore) ap(body, h('p', { style: 'text-align:center;margin:14px 0 0' }, h('button', { class: 'linkbtn danger', type: 'button', onclick: cancelOrder }, sure ? TT.cancelSure : TT.cancelOrder)));
        }
        if (view.testPayment) ap(body, h('div', { class: 'test', text: T.testPay }));
      } else if (view.status === 'canceled') {
        ap(body, h('p', { style: 'font-size:18px;font-weight:600', text: view.paymentStatus === 'failed' ? TT.payFailed : TT.canceled }));
      } else if (view.status === 'rejected') {
        ap(body, h('p', { style: 'font-size:18px;font-weight:600', text: TT.rejected }), view.rejectReason ? h('p', { class: 'muted', text: view.rejectReason }) : null);
      } else {
        const flow = flows[view.type];
        const idx = view.status === 'completed' ? flow.length : flow.indexOf(view.status);
        ap(body, h('ol', { class: 'steps' }, ...flow.map((s, i) => h('li', { class: i < idx ? 'done' : i === idx ? 'now' : '' }, h('i'), TT.steps[s]))));
        if (view.status === 'completed') ap(body, h('p', { style: 'font-weight:600', text: TT.completed }));
        if (view.promisedAt && !finalStates.includes(view.status) && !['ready', 'picked_up', 'served', 'delivered'].includes(view.status)) ap(body, h('p', { class: 'muted', text: `${TT.eta}: ${time(view.promisedAt)}` }));
        if (view.scheduledFor) ap(body, h('p', { class: 'muted', text: `${TT.scheduled}: ${time(view.scheduledFor)}` }));
        if (view.pickupCode && !finalStates.includes(view.status)) ap(body, h('div', { class: 'box' }, h('div', { class: 'muted', text: TT.code }), h('div', { class: 'code', text: view.pickupCode })));
        if (view.type === 'pickup' && ['new', 'accepted', 'preparing', 'ready'].includes(view.status)) {
          if (view.curbside) {
            ap(body, h('p', { class: 'muted', text: LT.carLine(view.carDetails || '') }));
            if (view.customerArrived) ap(body, h('p', { style: 'font-weight:600', text: LT.atCarDone(view.arrivalNote) }));
            else {
              const spot = h('input', { maxlength: 40, placeholder: LT.spot, 'aria-label': LT.spot, style: 'width:100%;margin-top:10px' });
              ap(body, spot, h('button', { class: 'primary', type: 'button', style: 'margin-top:10px', onclick: async (e) => { e.target.disabled = true; try { view = await api('POST', `/api/public/orders/${token}/arrived`, { spot: spot.value.trim() || undefined }); } catch { e.target.disabled = false; } draw(); } }, LT.imHere));
            }
          } else if (view.customerArrived) ap(body, h('p', { class: 'muted', text: TT.arrivedDone }));
          else ap(body, h('button', { class: 'primary', type: 'button', style: 'margin-top:14px', onclick: async (e) => { e.target.disabled = true; try { view = await api('POST', `/api/public/orders/${token}/arrived`); } catch { e.target.disabled = false; } draw(); } }, TT.arrived));
        }
        if (view.tableLabel) ap(body, h('p', { class: 'muted', text: `${TT.table}: ${view.tableLabel}` }));
        if (view.branchName) ap(body, h('p', { class: 'muted', text: `${lang === 'en' ? 'Branch' : 'الفرع'}: ${view.branchName}` }));
        if (view.driverName) ap(body, h('p', { class: 'muted', text: `${lang === 'en' ? 'Your driver' : 'المندوب'}: ${view.driverName}` }));
      }
      const ly = view.loyalty;
      if (ly) {
        if (ly.cardToken) try { localStorage.setItem(`loyalty:${root.dataset.slug}`, ly.cardToken); } catch { /* private mode */ }
        const lines = [ly.pending ? h('p', { class: 'muted', style: 'margin:0', text: LT.willEarn }) : null, ly.earned > 0 ? h('p', { style: 'margin:0;font-weight:600', text: LT.earned(ly.earned) }) : null, ly.cardToken ? h('a', { class: 'primary', href: `/l/${encodeURIComponent(ly.cardToken)}`, style: 'text-decoration:none;margin-top:10px' }, LT.card) : null].filter(Boolean);
        if (lines.length) ap(body, h('div', { class: 'box' }, ...lines));
      }
      const pay = { paid: TT.paid, refunded: TT.refunded, partially_refunded: TT.partRefunded }[view.paymentStatus] || TT.unpaid;
      ap(body, h('div', { class: 'box' },
        ...view.items.map((i) => h('div', { class: 'line' }, h('div', { class: 'grow' }, h('b', { text: `${i.quantity} × ${lang === 'en' && i.nameEn ? i.nameEn : i.name}` }), i.modifiers.length ? h('small', { text: i.modifiers.join('، ') }) : null), h('span', { text: money(i.lineTotal) }))),
        h('div', { class: 'sum' },
          view.loyalty?.discount ? h('div', {}, h('span', { text: LT.reward }), h('span', { text: `− ${money(view.loyalty.discount)}` })) : null,
          view.coupon?.discount ? h('div', {}, h('span', { text: LT.codeLine(view.coupon.code) }), h('span', { text: `− ${money(view.coupon.discount)}` })) : null,
          view.deliveryFee ? h('div', {}, h('span', { text: T.delivery }), h('span', { text: money(view.deliveryFee) })) : null,
          h('div', { class: 'total' }, h('span', { text: T.total }), h('span', { text: money(view.total) })),
          h('p', { class: 'muted', style: 'font-size:12px;margin:4px 0 0', text: view.taxed ? `${T.vatIncl} · ${pay}` : pay }))));
      if (view.invoiceUrl) ap(body, h('p', { style: 'text-align:center' }, h('a', { href: view.invoiceUrl, target: '_blank', rel: 'noopener' }, lang === 'en' ? 'View the tax invoice' : 'عرض الفاتورة الضريبية')));
    };
    draw();
    addEventListener('pageshow', (e) => { if (e.persisted) load().then(draw, draw); }); // back from the company's page
    const poll = async () => {
      try {
        await load();
        draw();
      } catch { /* offline: keep showing the last known state */ }
      if (!finalStates.includes(view.status)) setTimeout(poll, view.status === 'awaiting_payment' ? 4000 : 2000);
    };
    const qs = new URLSearchParams(location.search);
    if (qs.get('return') && view.status === 'awaiting_payment') {
      // The company is asked a few times: its answer can be some seconds behind the customer, who must not pay twice.
      const waits = [2000, 3000, 5000, 8000];
      const ask = async () => {
        view = await api('POST', `/api/public/orders/${token}/verify-payment`).catch(() => view);
        const open = view.status === 'awaiting_payment' && !view.payRefused;
        checking = open && waits.length > 1;
        draw();
        setTimeout(open && waits.length ? ask : poll, open ? waits.shift() || 4000 : 4000);
      };
      checking = true;
      draw();
      ask();
    } else if (!finalStates.includes(view.status)) setTimeout(poll, 2000);
  }
})();
