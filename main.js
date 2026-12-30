(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, saving = navigator.connection?.saveData;

  // ── القائمة: شفافة فوق القماش، وبيضاء بعد ما تنزل ──
  const top = $('.top'), solid = () => top.classList.toggle('solid', scrollY > 30); solid(); addEventListener('scroll', solid, { passive: true });

  // ── الأقسام تطلع بهدوء، والجوال اللي صفحته تنزل يشتغل وهو قدامك بس ──
  let hidden = $$('.rise'), due = false;
  const show = () => { due = false; hidden = hidden.filter((x) => { if (x.getBoundingClientRect().top > innerHeight * 0.92) return true; x.classList.add('in'); return false; }); };
  const soon = () => { if (!due && hidden.length) { due = true; requestAnimationFrame(show); } };
  show(); for (const k of ['scroll', 'resize', 'load']) addEventListener(k, soon, { passive: true });
  const pan = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('run', e.isIntersecting)), { threshold: 0.4 });
  $$('.pan').forEach((x) => pan.observe(x));

  // ── المقاطع الصامتة وحركة القماش ──
  const seen = new Set();
  const start = (v) => {
    if (calm || saving || $('dialog[open]')) return;
    if (!v.src) { v.src = v.dataset.src; v.onplaying = () => v.classList.add('live'); }
    v.muted = true; v.play().catch(() => {});
  };
  const watch = new IntersectionObserver((l) => l.forEach((e) => { const v = $('video', e.target); if (e.isIntersecting) { seen.add(v); start(v); } else { seen.delete(v); v.pause(); } }), { threshold: 0.2 });
  // المقطع البعيد ينشال من الذاكرة عشان الجوال ما يثقل، ويرجع إذا قرّبت منه
  const far = new IntersectionObserver((l) => l.forEach((e) => { const v = $('video', e.target); if (!e.isIntersecting && v.src) { v.classList.remove('live'); v.removeAttribute('src'); v.load(); } }), { rootMargin: '120% 0px' });
  const begin = () => {
    $$('video[data-src]').forEach((v) => { watch.observe(v.parentElement); far.observe(v.parentElement); });
    if (!saving) setTimeout(() => $$('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }), 900);   // باقي الصور تجهز قبل ما توصلها
  };
  if (document.readyState === 'complete') begin(); else addEventListener('load', begin);   // بعد ما تكمل الصفحة عشان تفتح بسرعة
  const stopAll = () => seen.forEach((v) => v.pause()), startAll = () => seen.forEach(start);
  // سفاري في وضع توفير الطاقة ما يشغّل شي لحاله، فنشغّل مع أول لمسة أو ضغطة. قبلها تبان الصورة
  for (const k of ['touchend', 'pointerup', 'keydown']) addEventListener(k, startAll, { once: true, passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stopAll() : startAll()));

  // ── النوافذ: القائمة، والمقطع بصوته، وصفحة المتجر كاملة ──
  const open = (d) => { if (!d.open) d.showModal(); root.style.overflow = 'hidden'; stopAll(); };
  $$('dialog').forEach((d) => d.addEventListener('close', () => { root.style.overflow = ''; startAll(); }));
  const menu = $('#menu'), player = $('#player'), data = JSON.parse($('#data')?.textContent || '{}'), clips = data.clips || [];
  const box = $('.stagebox'), name = $('.bar b'), sub = $('.bar span'), steps = $$('[data-step]');
  let now = -1;
  player?.addEventListener('close', () => { box.replaceChildren(); now = -1; if (location.hash.startsWith('#clip-')) history.replaceState(null, '', location.pathname + location.search); });
  const showClip = (i) => {
    const n = clips.length; now = (i + n) % n; const c = clips[now], v = document.createElement('video');
    Object.assign(v, { src: c.video, poster: c.poster, controls: true, playsInline: true, autoplay: true }); v.setAttribute('playsinline', '');
    box.className = 'stagebox'; box.replaceChildren(v); name.textContent = c.title || 'إعلان'; sub.textContent = c.client || ''; steps.forEach((b) => { b.hidden = n < 2; });
    history.replaceState(null, '', `#clip-${c.id}`); open(player); v.play().catch(() => {});
  };
  // الصفحة كاملة: الطول معروف من أول، فالتمرير يوصل لآخر الصفحة حتى والصور تتحمل
  const showPage = (p) => {
    const strip = document.createElement('div'); strip.className = 'strip';
    p.parts.forEach(([src, w, h], i) => { const img = new Image(w, h); img.decoding = 'async'; img.alt = i ? '' : `صفحة ${p.title} كاملة`; img.src = src; strip.append(img); });
    box.className = 'stagebox page'; box.tabIndex = 0; box.replaceChildren(strip); steps.forEach((b) => { b.hidden = true; });
    name.textContent = p.title; sub.textContent = p.type; open(player); box.scrollTop = 0; box.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const at = (s) => e.target.closest(s), clip = at('[data-clip]'), view = at('[data-view]'), step = at('[data-step]');
    if (clip && player && !e.metaKey && !e.ctrlKey) { const i = clips.findIndex((c) => c.id === clip.dataset.clip); if (i >= 0) { e.preventDefault(); showClip(i); } }
    else if (view) showPage(data.views.find((p) => p.id === view.dataset.view));
    else if (step) showClip(now + +step.dataset.step);
    else if (at('[data-menu]')) open(menu);
    else if (at('[data-close]') || at('.menu a')) at('dialog').close();
  });
  player?.addEventListener('keydown', (e) => { if (now < 0 || clips.length < 2 || e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowLeft') showClip(now + 1); if (e.key === 'ArrowRight') showClip(now - 1); });
  const fromHash = () => { const i = clips.findIndex((c) => `#clip-${c.id}` === location.hash); if (player && i >= 0 && i !== now) showClip(i); };
  addEventListener('hashchange', fromHash); fromHash();
})();
