(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // header + menu
  const top = $('.top'), b = $('.burger');
  const hs = () => top.classList.toggle('solid', scrollY > 40); addEventListener('scroll', hs, { passive: true }); hs();
  const menu = o => { b.setAttribute('aria-expanded', o); b.firstElementChild.textContent = o ? 'Close' : 'Menu'; document.documentElement.classList.toggle('menu', o); };
  b.onclick = () => menu(b.getAttribute('aria-expanded') !== 'true');
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  // dialogs
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }));
  // join pop-up: once, never again after it is dismissed
  const jd = $('#join');
  if (jd) {
    let seen = false; try { seen = localStorage.getItem('dav-join'); } catch (e) {}
    const done = () => { try { localStorage.setItem('dav-join', '1'); } catch (e) {} };
    if (!seen) setTimeout(() => { if (!$('dialog[open]')) jd.showModal(); }, 4500);
    jd.addEventListener('close', done); $('.btn', jd).addEventListener('click', done);
  }
  // wipe reveal for the few large pictures
  if (!still) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 }); $$('.wipe,.ribbon').forEach(x => { x.classList.add('wait'); io.observe(x); }); }
  // 3D tilt that follows the pointer
  if (!still && matchMedia('(hover:hover)').matches) $$('[data-tilt]').forEach(t => {
    t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 22 + 'deg'); t.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 18 + 'deg'); });
    t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
  });
  // meet strips
  const st = $$('.strip'); st.forEach(s => ['pointerenter', 'focus'].forEach(k => s.addEventListener(k, () => { st.forEach(o => o.classList.toggle('on', o === s)); })));
  // film reel moves with the scroll
  const reel = $('.reel');
  if (reel && !still) { const f = () => { const r = reel.parentElement.getBoundingClientRect(), p = 1 - (r.top + r.height) / (innerHeight + r.height); if (p > -.1 && p < 1.1) reel.style.transform = `translate3d(${-Math.max(0, Math.min(1, p)) * Math.max(0, reel.scrollWidth - innerWidth)}px,0,0)`; }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); }
  // drawings start when they come into view
  const secs = $$('[data-see]');
  if (still) secs.forEach(x => x.classList.add('see'));
  else { const io = new IntersectionObserver(es => es.forEach(e => { const t = e.target; if (e.isIntersecting) { t.classList.remove('wait'); t.classList.add('see'); t.dispatchEvent(new Event('seen')); } else t.classList.remove('see'); }), { threshold: .18 }); secs.forEach(x => { x.classList.add('wait'); io.observe(x); }); }
  // home: the paper plane follows the path as you scroll
  const jy = $('[data-path]');
  if (jy && !still) {
    const pa = $('.jp1', jy), pl = $('.plane', jy), sv = $('.jp', jy), L = pa.getTotalLength(), stops = $$('.stop', jy);
    const f = () => { const r = sv.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > innerHeight + 200) return; const p = Math.max(0, Math.min(1, (innerHeight * .92 - r.top) / (innerHeight * .62))), a = pa.getPointAtLength(p * L), b = pa.getPointAtLength(Math.min(L, p * L + 2)), c = p > .995 ? pa.getPointAtLength(L - 2) : a;
      pa.style.setProperty('--p', p); pl.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${Math.atan2((p > .995 ? a.y : b.y) - c.y, (p > .995 ? a.x : b.x) - c.x) * 57.3})`); stops.forEach(s => s.classList.toggle('off', a.x < s.dataset.x - 40)); };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  }
  // meets: dress the school for a year. Runs through the years once, then waits for the visitor
  const dr = $('.dress');
  if (dr) {
    const sc = $('.scene', dr), bs = $$('.yrs button', dr); let t = 0, ran = false;
    const set = b => { sc.dataset.y = b.dataset.y; bs.forEach(o => o.setAttribute('aria-pressed', o === b)); $('.dcap b', dr).textContent = b.dataset.n; $('.dcap p', dr).textContent = b.dataset.t; };
    bs.forEach(b => b.onclick = () => { clearInterval(t); ran = true; set(b); });
    if (!still) dr.addEventListener('seen', () => { if (ran) return; ran = true; let i = 0; t = setInterval(() => { if (!dr.classList.contains('see')) return; set(bs[++i]); if (i >= bs.length - 1) clearInterval(t); }, 3600); });
  }
  // committee seats
  const wh = $('.who');
  if (wh) $$('.arc button').forEach(b => b.onclick = () => { $$('.arc button').forEach(o => o.setAttribute('aria-pressed', o === b)); wh.children[0].textContent = b.dataset.r; wh.children[1].textContent = b.dataset.d; wh.children[2].textContent = b.dataset.m; wh.classList.remove('sw'); void wh.offsetWidth; wh.classList.add('sw'); });
  // gallery filter
  const gal = $('#gal');
  if (gal) {
    let c = ''; const y = $('#yr'), ph = $$('.ph', gal), tws = $$('.tw-row button');
    const run = () => { let n = 0; ph.forEach(p => { const ok = (!c || p.dataset.cat === c) && (!y.value || p.dataset.year === y.value); p.hidden = !ok; n += ok; }); $('#cnt').textContent = n + (n === 1 ? ' photo' : ' photos'); $('.none', gal).hidden = n > 0; tws.forEach(b => b.setAttribute('aria-pressed', b.dataset.year === y.value)); };
    const go = () => (document.startViewTransition && !still) ? document.startViewTransition(run) : run();
    $$('.chips button').forEach(k => k.onclick = () => { c = k.dataset.c; $$('.chips button').forEach(o => o.setAttribute('aria-pressed', o === k)); go(); }); y.onchange = go;
    tws.forEach(b => b.onclick = () => { y.value = y.value === b.dataset.year ? '' : b.dataset.year; go(); $('.filters').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });
  }
  // photo viewer
  const lb = $('#lb'), im = $('img', lb), cap = $('figcaption', lb); let list = [], at = 0;
  const show = i => { at = (i + list.length) % list.length; const a = list[at]; im.classList.remove('ok'); im.onload = () => im.classList.add('ok'); im.src = a.href; im.alt = $('img', a).alt; cap.textContent = `${a.dataset.cap} (${at + 1} of ${list.length})`; [1, -1].forEach(d => { new Image().src = list[(at + d + list.length) % list.length].href; }); };
  document.addEventListener('click', e => { const a = e.target.closest('.ph'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); list = $$('.ph:not([hidden])', a.closest('.grid')); lb.showModal(); show(list.indexOf(a)); });
  $('.pv', lb).onclick = () => show(at - 1); $('.nx', lb).onclick = () => show(at + 1);
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let x0 = null; lb.addEventListener('pointerdown', e => { x0 = e.clientX; }); lb.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  // contact form opens the visitor's own mail app or WhatsApp
  const cf = $('#cf');
  if (cf) cf.onsubmit = e => {
    e.preventDefault(); const d = new FormData(cf), t = `${d.get('msg')}\n\n${d.get('name')}${d.get('batch') ? ', batch of ' + d.get('batch') : ''}`, s = $('[role=status]', cf), pk = $('.stamp', cf); pk.classList.remove('hit'); void pk.offsetWidth; pk.classList.add('hit');
    if (cf.dataset.email) { location.href = `mailto:${cf.dataset.email}?subject=${encodeURIComponent('Message from ' + d.get('name'))}&body=${encodeURIComponent(t)}`; s.textContent = 'Your mail app is opening with the message ready to send.'; }
    else if (cf.dataset.wa) { open(`https://wa.me/${cf.dataset.wa}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); s.textContent = 'WhatsApp is opening with the message ready to send.'; }
    else s.textContent = "Messages can't be sent yet. The association's email address will be added here soon.";
  };
})();
