(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, io = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

  // The paper of the page, fibres and grain, is drawn here once. No image for it.
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'), w = c.width = 960, h = c.height = 540, g = c.getContext('2d');
  g.fillStyle = '#F4EDE0'; g.fillRect(0, 0, w, h); g.beginPath();
  for (let i = 0; i < 900; i++) { const a = rnd() * 6.3, l = 14 + rnd() * 46, x = 50 + rnd() * (w - 100), y = 50 + rnd() * (h - 100); g.strokeStyle = rnd() < .6 ? `rgba(255,253,246,${.25 + rnd() * .35})` : `rgba(150,124,88,${.03 + rnd() * .055})`; g.lineWidth = .5 + rnd() * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + rnd() * 9, y + Math.sin(a) * l * .5 + rnd() * 9, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  c.toBlob(b => b && document.documentElement.style.setProperty('--paper', `url(${URL.createObjectURL(b)})`));

  // Copy buttons
  const live = document.body.appendChild(Object.assign(document.createElement('p'), { className: 'sr' })); live.setAttribute('role', 'status');
  $$('.copy').forEach(b => { const label = $('span', b), was = label.textContent; let t;
    b.addEventListener('click', async () => { const text = document.getElementById(b.dataset.copy).textContent.trim(); let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { const a = document.body.appendChild(Object.assign(document.createElement('textarea'), { value: text })); a.style.cssText = 'position:fixed;opacity:0'; a.select(); ok = document.execCommand('copy'); a.remove(); b.focus(); }
      label.textContent = ok ? 'Copied' : 'Select it by hand'; live.textContent = label.textContent; b.classList.toggle('ok', ok); clearTimeout(t); t = setTimeout(() => { label.textContent = was; live.textContent = ''; b.classList.remove('ok'); }, 1800); }); });

  // Paper doors and bars open when you reach them
  const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); see.unobserve(e.target); } }), { threshold: .3 });
  $$('.shoji,.rows li').forEach(e => still ? e.classList.add('seen') : see.observe(e));

  // The slider
  const cmp = $('.cmp');
  if (cmp) { const r = $('input', cmp), set = () => { cmp.style.setProperty('--x', r.value + '%'); r.setAttribute('aria-valuetext', `${Math.round(r.value)}% Astra, ${100 - Math.round(r.value)}% Opus`); }; r.addEventListener('input', set); set();
    const [a, o] = $$('.im img', cmp); let turn = 0;
    const load = (k, s) => { const i = new Image(); i.sizes = '100vw'; i.srcset = `img/${k}-${s}-900.webp 900w, img/${k}-${s}-1600.webp 1600w`; return i.decode().then(() => i, () => i); };
    const btns = $$('.rooms button'); btns.forEach(b => b.addEventListener('click', async () => { const k = b.dataset.room, me = ++turn; btns.forEach(x => x.setAttribute('aria-pressed', x === b)); await Promise.all([load(k, 'a'), load(k, 'o')]); if (me !== turn) return;
      [[a, 'a', 'Astra 6.3'], [o, 'o', 'Opus 5.6']].forEach(([im, s, n]) => { im.srcset = `img/${k}-${s}-900.webp 900w, img/${k}-${s}-1600.webp 1600w`; im.src = `img/${k}-${s}-1600.webp`; im.alt = `${b.textContent} in the ${n} version`; }); })); }

  // The two versions of the prompt
  const tabs = $$('[data-tab]'); tabs.forEach(b => b.addEventListener('click', () => { tabs.forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-for]').forEach(e => { e.hidden = e.dataset.for !== b.dataset.tab; }); const k = $('#prompt .copy'); if (k) k.dataset.copy = 'p-' + b.dataset.tab; }));

  // Where you are in the detail sheet
  const nav = $('.snav'); if (nav) { const links = $$('a', nav), secs = links.map(a => $(a.hash)); const mark = () => { let i = -1; secs.forEach((s, j) => { if (s.getBoundingClientRect().top < innerHeight * .35) i = j; }); links.forEach((a, j) => { const on = j === i; if (on === a.classList.contains('on')) return; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on) { const box = a.parentElement; box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); } }); }; addEventListener('scroll', mark, { passive: true }); mark(); }

  // The opening: frames of the real house, moved by the scroll
  const hero = $('.hero'); if (!hero) return;
  const stage = $('.stage', hero), film = $('.film', hero), cv = $('canvas', film), x = cv.getContext('2d'), left = $('.door.left', hero), enter = $('.enter', hero), hint = $('.hint', hero), narrow = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)');
  let N, dir, F, cur = -1, at = 0, busy = false, run = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(stage.clientWidth * d); cv.height = Math.round(stage.clientHeight * d); cur = -1; };
  const paint = n => { let i = n; while (i >= 0 && !F[i]) i--; if (i < 0) { i = F.findIndex(Boolean); if (i < 0) return; } if (i === cur) return; cur = i; const im = F[i], k = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), W = im.naturalWidth * k, H = im.naturalHeight * k; x.imageSmoothingQuality = 'high'; x.drawImage(im, (cv.width - W) / 2, (cv.height - H) / 2, W, H); };
  const pose = p => { const s = io(clamp((p - .03) / .3)), small = narrow.matches; left.style.transform = s ? `translateX(${-104 * s}%)` : ''; left.style.visibility = s >= 1 ? 'hidden' : '';
    film.style.transform = s >= 1 ? '' : small ? `translateY(${mix(-14, 0, s)}%)` : `translateX(${mix(25.5, 0, s)}%) scale(${mix(.66, 1, s)})`;
    const m = small ? 0 : mix(9, 0, s); film.style.maskImage = m ? `linear-gradient(90deg,transparent,#000 ${m}%,#000 ${100 - m}%,transparent),linear-gradient(transparent,#000 ${m}%,#000 ${100 - m}%,transparent)` : ''; film.style.maskComposite = 'intersect';
    const e = io(clamp((p - .9) / .07)); enter.style.visibility = e ? 'visible' : 'hidden'; enter.style.transform = `translateY(${(1 - e) * 104}%)`; hint.style.opacity = 1 - clamp(p / .04); paint(Math.round(clamp((p - .1) / .8) * (N - 1))); };
  const goal = () => clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight - innerHeight));
  const tick = () => { const t = goal(); at += (t - at) * .16; if (Math.abs(t - at) < .0004) at = t; pose(at); busy = at !== t; if (busy) requestAnimationFrame(tick); };
  const wake = () => { if (!busy && !still) { busy = true; requestAnimationFrame(tick); } };
  const get = i => { const im = new Image(); im.src = `img/${dir}/${String(i).padStart(2, '0')}.webp`; return im.decode().then(() => im); };
  const start = async () => { const me = ++run, small = narrow.matches; dir = small ? 'open-m' : 'open'; N = small ? 37 : 72; F = new Array(N).fill(null); size();
    if (still) { await get(N - 1).then(im => { F[N - 1] = im; }, () => {}); paint(N - 1); if (!small) film.style.transform = 'translateX(25%)'; return; }
    await get(0).then(im => { F[0] = im; }, () => {}); if (me !== run) return; pose(at = goal()); setTimeout(() => { if (me === run) fill(me); }, 400); };
  const fill = async me => { const order = []; for (const s of [8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!order.includes(i)) order.push(i); order.push(N - 1); let k = 1; const one = async () => { while (k < order.length && me === run) { const i = order[k++]; if (!F[i]) await get(i).then(im => { if (me === run) { F[i] = im; cur = -1; wake(); if (!busy) pose(at); } }, () => {}); } }; await Promise.all([one(), one(), one(), one(), one(), one()]); if (me === run) hero.dataset.full = '1'; };
  let last = innerWidth; addEventListener('resize', () => { if (innerWidth === last && narrow.matches) return; last = innerWidth; if ((narrow.matches ? 'open-m' : 'open') !== dir) start(); else { size(); pose(at); } });
  addEventListener('scroll', wake, { passive: true });
  Promise.race([Promise.all([start(), document.fonts.load('800 40px Shippori')]), new Promise(r => setTimeout(r, 1600))]).then(() => requestAnimationFrame(() => stage.classList.add('open')));
})();
