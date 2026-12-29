/* Guttet Observatory: the scroll-driven stage of the home page. Shared by fr/, de/ and en/.
   The stage is a pure function of scroll progress p (0..1), so it is fully reversible. */
(() => {
  'use strict';

  const qs = new URLSearchParams(location.search);
  const SHOT = qs.get('screenshot') === '1';
  const FORCE_RM = qs.get('reducedMotion') === '1';
  const mqRM = matchMedia('(prefers-reduced-motion: reduce)');
  const mqCoarse = matchMedia('(pointer: coarse)');
  const reduced = () => FORCE_RM || mqRM.matches;

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const stage = $('stage');
  const loader = $('stage-loader');
  const chrome = $('chrome');
  const title = $('h-cover');
  const foot = $('site-foot');

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  /* ---------- Timeline ---------- */
  const T1 = [0.10, 0.18];   // stone wall rises past the lens: cover -> dusk
  const T2 = [0.34, 0.42];   // door pier tracks across: dusk -> dome
  const T3 = [0.56, 0.68];   // out through the slit, then tilt down to the terrace
  const T4 = [0.82, 0.925];  // tilt up, the stars fade into dawn, pull back
  const ZOOM_END = 0.635;

  /* ---------- Layers ---------- */
  const layers = {};
  document.querySelectorAll('.layer').forEach((el) => { layers[el.id] = { el, on: false, used: false, blur: 0, o: 1 }; });
  const groups = {};
  document.querySelectorAll('.grp').forEach((el) => { groups[el.id] = { el, focus: parseFloat(el.dataset.focus || '0.5'), shift: 0, clip: '' }; });

  let M = { vw: 1, vh: 1, fw: 1, fh: 1, vx0: 0, vx1: 1, vy0: 0, vy1: 1 };
  function measure() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const fw = Math.max(vw, (vh * 16) / 9), fh = (fw * 9) / 16;
    const slackX = (fw - vw) / 2, slackY = (fh - vh) / 2;
    M = { vw, vh, fw, fh, vx0: slackX / fw, vx1: 1 - slackX / fw, vy0: slackY / fh, vy1: 1 - slackY / fh };
    root.style.setProperty('--fw', fw + 'px');
    root.style.setProperty('--fh', fh + 'px');
    for (const g of Object.values(groups)) {
      // on narrow screens, pan each scene so its subject stays in view
      const px = clamp((0.5 - g.focus) * fw, -slackX, slackX);
      g.shift = px / fw;
      g.el.style.setProperty('--shift', px.toFixed(1) + 'px');
    }
  }

  /* ---------- Pointer parallax (fine pointers only) ---------- */
  const ptr = { tx: 0, ty: 0, x: 0, y: 0 };
  const PAR = 0.011;
  const pointerOn = () => !SHOT && !reduced() && !mqCoarse.matches;
  addEventListener('pointermove', (e) => {
    if (!pointerOn() || e.pointerType === 'touch') return;
    ptr.tx = (e.clientX / innerWidth - 0.5) * 2;
    ptr.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  /* Place one layer. x/y are fractions of the frame; returns the pointer offset it applied. */
  function put(id, { x = 0, y = 0, s = 1, r = 0, o = 1, blur = 0, depth = 0 } = {}) {
    const L = layers[id];
    L.used = true;
    const dx = -ptr.x * depth * PAR, dy = -ptr.y * depth * PAR * 0.6;
    if (!L.on) { L.on = true; L.el.style.visibility = 'visible'; L.el.style.willChange = 'transform'; }
    L.el.style.transform =
      `translate3d(${((x + dx) * M.fw).toFixed(2)}px, ${((y + dy) * M.fh).toFixed(2)}px, 0)` +
      (r ? ` rotate(${r.toFixed(3)}deg)` : '') + ` scale(${s.toFixed(4)})`;
    if (o !== L.o) { L.o = o; L.el.style.opacity = o >= 0.999 ? '' : o.toFixed(3); }
    const b = blur < 0.15 ? 0 : Math.round(blur * 10) / 10;
    if (b !== L.blur) { L.blur = b; L.el.style.filter = b ? `blur(${b}px)` : 'none'; }
    return { dx, dy };
  }
  function sweep() {
    for (const L of Object.values(layers)) {
      if (!L.used && L.on) {
        L.on = false; L.blur = 0;
        L.el.style.visibility = 'hidden';
        L.el.style.willChange = 'auto';
        L.el.style.filter = 'none';
      }
      L.used = false;
    }
  }
  function clip(gid, value) {
    const g = groups[gid];
    if (g.clip !== value) { g.clip = value; g.el.style.clipPath = value || 'none'; }
  }

  /* ---------- Copy ---------- */
  const beats = [1, 2, 3, 4, 5].map((n) => ({ el: $('beat-' + n), on: null }));
  function beat(i, o, dy) {
    const b = beats[i];
    const on = o > 0.004;
    if (on !== b.on) {
      b.on = on;
      b.el.style.visibility = on ? 'visible' : 'hidden';
      b.el.inert = !on;
    }
    if (on) {
      b.el.style.opacity = o.toFixed(3);
      b.el.style.transform = `translate3d(0, calc(var(--cy, 0px) + ${dy.toFixed(1)}px), 0)`;
    }
  }
  function windowed(p, a, b, c, d) {
    const i = smooth(seg(p, a, b)), o = smooth(seg(p, c, d));
    return { o: Math.min(i, 1 - o), dy: (1 - i) * 26 - o * 26 };
  }

  /* ---------- The stage as a function of p ---------- */
  function render(p) {
    const rm = reduced() ? 0.3 : 1;      // calmer drift when motion is reduced
    const visH = M.vy1 - M.vy0;

    /* Scene 1: cover */
    if (p < T1[1]) {
      const t = seg(p, 0, T1[1]);
      put('s1-scene', { s: 1.10, y: lerp(0.014, -0.016, t) * rm, depth: 0.25 });
      put('s1-mid', { s: 1.14, y: lerp(0.058, 0.016, t), depth: 0.6 });

      // The dry-stone wall rests along the bottom edge, then rises past the lens (one way, bottom to top).
      const e = ease(seg(p, T1[0], T1[1]));
      const sw = 1.22;
      const topRest = M.vy0 + lerp(0.915, 0.875, seg(p, 0, T1[0])) * visH;
      const tyRest = topRest - (0.5 + (0.368 - 0.5) * sw);
      const tyExit = (M.vy0 - 0.06) - (0.5 + (0.668 - 0.5) * sw);
      const ty = lerp(tyRest, tyExit, e);
      const { dy } = put('s1-near', { s: sw, y: ty, depth: e > 0 ? 0 : 1, blur: lerp(1.1, 0, seg(e, 0, 0.25)) });
      const spine = 0.5 + (0.56 - 0.5) * sw + ty + dy;   // a row where the wall is solid stone
      if (p >= T1[0]) clip('g-s2', `inset(${(clamp(spine, 0, 1) * 100).toFixed(3)}% 0 0 0)`);
    } else {
      clip('g-s2', '');
    }
    {
      const t = seg(p, 0, 0.12);
      const o = 1 - smooth(seg(p, 0.035, 0.105));
      title.style.opacity = o.toFixed(3);
      title.style.visibility = o > 0.004 ? 'visible' : 'hidden';
      title.style.transform = `translate3d(${(-ptr.x * 0.4 * PAR * M.fw).toFixed(1)}px, ${(-t * 0.15 * M.vh * (reduced() ? 0.4 : 1)).toFixed(1)}px, 0) scale(${(1 + 0.04 * t).toFixed(4)})`;
      beat(0, 1 - smooth(seg(p, 0.02, 0.08)), -seg(p, 0, 0.08) * 30);
    }

    /* Scene 2: dusk over the valley */
    let pierSpine = null, pierRight = null;
    if (p >= T2[0] && p < T2[1]) {
      const e = ease(seg(p, T2[0], T2[1]));
      const sp = 1.5;
      const tx0 = (M.vx1 + 0.03) - (0.5 + (0.313 - 0.5) * sp);
      const tx1 = (M.vx0 - 0.03) - (0.5 + (0.687 - 0.5) * sp);
      const tx = lerp(tx0, tx1, e);
      put('t2-wipe', { s: sp, x: tx });
      pierSpine = 0.5 + (0.43 - 0.5) * sp + tx;   // solid timber, just behind the log ends
      pierRight = 0.5 + (0.687 - 0.5) * sp + tx;
    }
    if (p >= T1[0] && p < T2[1]) {
      const t = seg(p, T1[0], T2[1]);
      put('s2-scene', { s: 1.12, x: lerp(0.02, -0.02, t) * rm, y: lerp(0.008, -0.008, t) * rm, depth: 0.25 });
      // the granary is covered first by the pier; drop it as soon as the dome has taken its place
      const midLeft = 0.42 + groups['g-s2'].shift;
      if (pierSpine === null || pierSpine > midLeft) {
        put('s2-mid', { s: 1.0, x: lerp(0.075, 0.03, t), y: lerp(0.215, 0.185, t), depth: 0.6 });
      }
      put('s2-near', { s: 1.15, x: lerp(-0.02, -0.085, t), y: lerp(-0.02, -0.048, t), depth: 1, blur: 1.2 });
    }

    /* Scene 3: inside the dome (the sky plate carries on into scene 4) */
    const skyOn = p >= T2[0] && p < 0.895;
    if (skyOn) {
      const g3 = groups['g-s3'];
      if (pierSpine !== null) clip('g-s3', `inset(0 0 0 ${(clamp(pierSpine - g3.shift, 0, 1) * 100).toFixed(3)}%)`);
      else clip('g-s3', '');

      const z = easeIn(seg(p, T3[0], ZOOM_END));
      const d = easeOut(seg(p, 0.625, T3[1]));
      const t4 = seg(p, T3[1], T4[0]);
      const u = ease(seg(p, T4[0], 0.868));
      put('sky', {
        s: lerp(1.12, 1.26, z),
        r: lerp(-1.3, 1.7, seg(p, T2[0], 0.895)) * rm,
        y: -0.03 * d - 0.014 * t4 + 0.034 * u,
        depth: 0.2,
      });

      if (p < 0.612) {
        const t3 = seg(p, T2[0], T3[0]);
        const teleRight = 0.74 + g3.shift;
        if (pierRight === null || pierRight < teleRight) {
          const zt = easeIn(seg(p, T3[0], 0.612));
          put('s3-mid', {
            s: lerp(1.04, 1.09, t3) * (1 + 1.0 * zt),
            x: lerp(0.012, -0.012, t3) * rm - 0.24 * zt,
            y: 0.016 + 1.78 * zt,
            depth: 0.7 * (1 - zt),
            blur: 3 * zt,
          });
        }
      }
      if (p < ZOOM_END) {
        const t3 = seg(p, T2[0], T3[0]);
        const s0 = lerp(1.10, 1.16, t3);
        put('s3-near', {
          s: s0 * Math.pow(6.8 / s0, z),          // push in at a steady rate until the slit clears the frame
          x: (0.5 - 0.5975) * z,
          y: (0.5 - 0.38) * z,
          depth: 0.45 * (1 - z),
          blur: 1.8 * z,
        });
      }
    } else {
      clip('g-s3', '');
    }

    /* Scene 4: the terrace rises into view as the camera tilts down */
    if (p >= 0.625 && p < 0.868) {
      const d = easeOut(seg(p, 0.625, T3[1]));
      const t4 = seg(p, T3[1], T4[0]);
      const u = easeIn(seg(p, T4[0], 0.866));
      put('s4-mid', { s: 1.10, y: lerp(0.72, 0.036, d) - 0.018 * t4 + 0.86 * u, depth: 0.6 });
      put('s4-near', { s: 1.0, x: -0.085 - 0.03 * t4, y: lerp(1.05, 0.135, d) - 0.035 * t4 + 1.1 * u, depth: 1, blur: 1.6 });
    }

    /* Scene 5: the stars fade into first light, then the camera pulls back */
    if (p >= 0.85) {
      const o = smooth(seg(p, 0.85, 0.892));
      const b = ease(seg(p, 0.878, T4[1]));
      const rest = seg(p, T4[1], 1);
      put('s5-scene', { s: 2.3 * Math.pow(1.12 / 2.3, b), y: -0.03 * b - 0.008 * rest * rm, o, depth: 0.25 * b });
      if (p >= 0.886) {
        const m = easeOut(seg(p, 0.886, 0.93));
        put('s5-mid', { s: 1.0, x: 0.03, y: lerp(0.8, 0.07, m) - 0.02 * rest, depth: 0.6 });
        const n = easeOut(seg(p, 0.892, 0.936));
        put('s5-near', { s: 1.0, x: -0.065 - 0.02 * rest, y: lerp(0.95, 0.17, n) - 0.025 * rest, depth: 1, blur: 1.2 });
      }
    }

    sweep();

    /* Copy and chrome */
    let w;
    w = windowed(p, 0.186, 0.212, 0.305, 0.332); beat(1, w.o, w.dy);
    w = windowed(p, 0.428, 0.452, 0.528, 0.552); beat(2, w.o, w.dy);
    w = windowed(p, 0.688, 0.712, 0.79, 0.815); beat(3, w.o, w.dy);
    {
      const i = smooth(seg(p, 0.93, 0.955)); beat(4, i, (1 - i) * 26);
      const f = smooth(seg(p, 0.955, 0.985));
      foot.style.opacity = f.toFixed(3);
      foot.style.visibility = f > 0.004 ? 'visible' : 'hidden';
    }
    chrome.classList.toggle('is-hidden', p < 0.012);
    chrome.inert = p < 0.012;
  }

  /* ---------- Scroll loop ---------- */
  let target = 0, cur = 0, dirty = true;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  function readScroll() { target = clamp(scrollY / maxScroll()); }
  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', () => { measure(); readScroll(); dirty = true; });
  mqRM.addEventListener?.('change', () => { dirty = true; });

  function frame() {
    const live = !SHOT && !reduced();
    const before = cur;
    cur = live ? cur + (target - cur) * 0.16 : target;
    if (Math.abs(target - cur) < 0.00005) cur = target;
    let moved = cur !== before;
    if (pointerOn()) {
      const px = ptr.x, py = ptr.y;
      ptr.x += (ptr.tx - ptr.x) * 0.07; ptr.y += (ptr.ty - ptr.y) * 0.07;
      if (Math.abs(ptr.x - px) > 0.0004 || Math.abs(ptr.y - py) > 0.0004) moved = true;
    } else if (ptr.x || ptr.y) { ptr.x = ptr.y = ptr.tx = ptr.ty = 0; moved = true; }
    if (moved || dirty) { dirty = false; render(cur); }
    requestAnimationFrame(frame);
  }

  /* ---------- Boot ---------- */
  const loaded = (img) => img.complete && img.naturalWidth > 0;
  function whenLoaded(imgs, timeout) {
    return new Promise((resolve) => {
      let left = imgs.filter((i) => !loaded(i)).length;
      if (!left) return resolve();
      const done = () => { if (--left <= 0) resolve(); };
      imgs.forEach((img) => {
        if (loaded(img)) return;
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
      if (timeout) setTimeout(resolve, timeout);
    });
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  measure();
  const startP = qs.has('p') ? clamp(parseFloat(qs.get('p')) || 0) : null;
  if (startP !== null) {
    scrollTo(0, startP * maxScroll());
    target = cur = startP;
  } else {
    readScroll(); cur = target;
  }
  render(cur);

  const visibleImgs = () => Object.values(layers).filter((L) => L.on).map((L) => L.el);
  const hideLoader = () => {
    if (SHOT) { loader.style.display = 'none'; return; }
    loader.classList.add('is-done');
    setTimeout(() => { loader.style.display = 'none'; }, 800);
  };
  whenLoaded(visibleImgs(), SHOT ? 20000 : 9000).then(async () => {
    hideLoader();
    if (SHOT) {
      try { await document.fonts.ready; } catch (_) { /* fonts are optional for readiness */ }
      measure(); render(cur);
      requestAnimationFrame(() => requestAnimationFrame(() => { document.body.id = 'screenshot-ready'; }));
      return;
    }
    // warm-decode the scenes that are still off screen, one at a time
    const rest = Object.values(layers).filter((L) => !L.on).map((L) => L.el);
    for (const img of rest) { try { await img.decode(); } catch (_) { /* a failed decode just loads later */ } }
  });
  requestAnimationFrame(frame);

  /* ---------- Language: each language has its own page, and <html lang> says which one this is ---------- */
  const DICT = window.GUTTET_I18N;
  const LANG = ['en', 'fr', 'de'].find((l) => root.lang.toLowerCase().startsWith(l)) || 'en';
  const t = (key) => (DICT[LANG] && DICT[LANG][key]) ?? DICT.en[key] ?? key;
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) { /* private mode */ } },
    drop(k) { try { sessionStorage.removeItem(k); } catch (_) { /* private mode */ } },
  };

  /* ---------- Back to the top, and the red light ---------- */
  document.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: parseFloat(a.dataset.jump) * maxScroll(), behavior: reduced() ? 'auto' : 'smooth' });
  }));

  const redBtn = $('red-toggle');
  const paintRed = () => {
    const on = root.classList.contains('redlight');
    redBtn.setAttribute('aria-pressed', String(on));
    redBtn.textContent = t(on ? 'red.off' : 'red.on');
  };
  redBtn.addEventListener('click', () => { root.classList.toggle('redlight'); paintRed(); });

  /* ---------- Language switcher: three links to the sister pages.
     The scroll position travels with the click, and on arrival the field starts
     where it was and turns the new language's star under the index mark. ---------- */
  const langBox = $('lang');
  const STAR_ANGLE = { fr: 0, de: 120, en: 240 };
  const setTurn = (deg, still) => {
    langBox.classList.toggle('is-still', still);
    langBox.style.setProperty('--turn', deg + 'deg');
  };
  const goal = -STAR_ANGLE[LANG];
  const cameFrom = session.get('guttet-from');
  session.drop('guttet-from');
  if (cameFrom && cameFrom !== LANG && cameFrom in STAR_ANGLE && !reduced() && !SHOT) {
    const start = -STAR_ANGLE[cameFrom];
    setTurn(start, true);
    const end = goal + 360 * Math.round((start - goal) / 360);     // the shorter way round
    requestAnimationFrame(() => requestAnimationFrame(() => setTurn(end, false)));
    // the ?p= that carried the scroll position has done its job
    if (qs.has('p')) history.replaceState(null, '', location.pathname);
  } else {
    setTurn(goal, true);
  }
  if (session.get('guttet-red')) { session.drop('guttet-red'); root.classList.add('redlight'); }
  paintRed();

  langBox.addEventListener('click', (e) => {
    const a = e.target.closest('.lang-star');
    if (!a) return;
    e.preventDefault();
    if (a.hasAttribute('aria-current')) return;
    try { localStorage.setItem('guttet-lang', a.dataset.lang); } catch (_) { /* private mode: the entry page asks the browser again */ }
    session.set('guttet-from', LANG);
    if (root.classList.contains('redlight')) session.set('guttet-red', '1');
    location.href = `${a.getAttribute('href')}?p=${cur.toFixed(4)}`;
  });
})();
