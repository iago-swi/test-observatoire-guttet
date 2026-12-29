/* Guttet Observatory: the inner pages (equipment, nights, access). Shared by fr/, de/ and en/.
   Each block below starts only if the page carries its elements. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const DICT = window.GUTTET_I18N || {};
  const LANG = ['en', 'fr', 'de'].find((l) => root.lang.toLowerCase().startsWith(l)) || 'en';
  const LOCALE = { en: 'en-GB', fr: 'fr-CH', de: 'de-CH' };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const t = (key, vars) => {
    let s = (DICT[LANG] && DICT[LANG][key]) ?? (DICT.en && DICT.en[key]) ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) { /* private mode */ } },
    drop(k) { try { sessionStorage.removeItem(k); } catch (_) { /* private mode */ } },
  };
  /* numbers the Swiss way: a decimal comma in French and German */
  const num = (v, digits = 1) => {
    const s = v.toFixed(digits);
    return LANG === 'en' ? s : s.replace('.', ',');
  };

  /* ---------- The photograph sinks into the night as the page scrolls ---------- */
  const backdrop = document.querySelector('.backdrop');
  if (backdrop) {
    let queued = false;
    const paint = () => {
      queued = false;
      backdrop.style.setProperty('--k', clamp(scrollY / (innerHeight * 0.85)).toFixed(3));
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('resize', paint);
    paint();
  }

  /* ---------- Language field: same behaviour as on the home page ---------- */
  const langBox = $('lang');
  if (langBox) {
    const STAR_ANGLE = { fr: 0, de: 120, en: 240 };
    const setTurn = (deg, still) => { langBox.classList.toggle('is-still', still); langBox.style.setProperty('--turn', deg + 'deg'); };
    const goal = -STAR_ANGLE[LANG];
    const cameFrom = session.get('guttet-from');
    session.drop('guttet-from');
    if (cameFrom && cameFrom !== LANG && cameFrom in STAR_ANGLE && !reduced()) {
      const start = -STAR_ANGLE[cameFrom];
      setTurn(start, true);
      const end = goal + 360 * Math.round((start - goal) / 360);
      requestAnimationFrame(() => requestAnimationFrame(() => setTurn(end, false)));
    } else {
      setTurn(goal, true);
    }
    langBox.addEventListener('click', (e) => {
      const a = e.target.closest('.lang-star');
      if (!a) return;
      if (a.hasAttribute('aria-current')) { e.preventDefault(); return; }
      try { localStorage.setItem('guttet-lang', a.dataset.lang); } catch (_) { /* private mode */ }
      session.set('guttet-from', LANG);
      if (root.classList.contains('redlight')) session.set('guttet-red', '1');
    });
  }
  if (session.get('guttet-red')) { session.drop('guttet-red'); root.classList.add('redlight'); }

  /* =====================================================================
     Nights: the next six public nights with the real Moon and darkness time
     ===================================================================== */
  const nightList = $('night-list');
  if (nightList) {
    const LAT = 46.3246, LON = 7.6704;        // Lätzi Tolu, Guttet
    const rad = Math.PI / 180;
    const julian = (date) => date.getTime() / 86400000 + 2440587.5;

    /* Moon: illuminated fraction and whether it is waxing (main terms of the lunar theory). */
    const moon = (date) => {
      const d = julian(date) - 2451545.0;
      const Ms = (357.5291 + 0.98560028 * d) * rad;
      const sunLon = 280.4665 + 0.98564736 * d + 1.915 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms);
      const Mm = (134.963 + 13.064993 * d) * rad;
      const F = (93.272 + 13.22935 * d) * rad;
      const D = (297.85 + 12.190749 * d) * rad;
      const lon = 218.316 + 13.176396 * d + 6.289 * Math.sin(Mm) + 1.274 * Math.sin(2 * D - Mm) +
        0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * Mm) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F);
      const lat = 5.128 * Math.sin(F);
      const diff = (((lon - sunLon) % 360) + 360) % 360;
      const elong = Math.acos(Math.cos(lat * rad) * Math.cos(diff * rad));
      return { lit: (1 - Math.cos(elong)) / 2, waxing: diff < 180 };
    };
    /* Evening moment when the Sun reaches a given altitude (-18 degrees = astronomical dusk). */
    const sunBelow = (y, m, d, altDeg) => {
      const n = Math.round(julian(new Date(Date.UTC(y, m, d, 12))) - 2451545.0) + 0.0008;
      const js = n - LON / 360;
      const Mdeg = (357.5291 + 0.98560028 * js) % 360;
      const Mr = Mdeg * rad;
      const C = 1.9148 * Math.sin(Mr) + 0.02 * Math.sin(2 * Mr) + 0.0003 * Math.sin(3 * Mr);
      const lam = ((Mdeg + C + 180 + 102.9372) % 360) * rad;
      const transit = 2451545.0 + js + 0.0053 * Math.sin(Mr) - 0.0069 * Math.sin(2 * lam);
      const sinDec = Math.sin(lam) * Math.sin(23.4397 * rad);
      const cosDec = Math.cos(Math.asin(sinDec));
      const cosW = (Math.sin(altDeg * rad) - Math.sin(LAT * rad) * sinDec) / (Math.cos(LAT * rad) * cosDec);
      if (cosW < -1 || cosW > 1) return null;
      return new Date((transit + Math.acos(cosW) / rad / 360 - 2440587.5) * 86400000);
    };
    const moonSvg = (lit, waxing) => {
      const r = 10, k = clamp(lit, 0.001, 0.999);
      const rx = (r * Math.abs(1 - 2 * k)).toFixed(2);
      const path = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${k < 0.5 ? 0 : 1} 0 ${-r}Z`;
      return `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle class="moon-dark" r="10"/>` +
        `<path class="moon-lit" d="${path}"${waxing ? '' : ' transform="scale(-1 1)"'}/></svg>`;
    };
    const moonName = (m) => {
      const p = Math.round(m.lit * 100);
      if (p <= 3) return t('moon.new');
      if (p >= 97) return t('moon.full');
      if (p >= 45 && p <= 55) return t(m.waxing ? 'moon.first' : 'moon.last');
      return t('moon.' + (m.waxing ? 'wax' : 'wan') + (p < 45 ? 'Cres' : 'Gib'), { p });
    };
    const fmtDay = (date, inSentence) => {
      let s = new Intl.DateTimeFormat(LOCALE[LANG], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Zurich' }).format(date);
      if (LANG === 'fr') {
        s = s.replace(/\b1 (?=\p{L})/u, '1er ');
        if (!inSentence) s = s.charAt(0).toUpperCase() + s.slice(1);
      }
      return s;
    };
    const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Zurich' });
    const fmtTime = (date) => {
      const parts = clock.formatToParts(date);
      const hh = parts.find((x) => x.type === 'hour').value, mm = parts.find((x) => x.type === 'minute').value;
      if (LANG === 'fr') return `${parseInt(hh, 10)}\u00a0h\u00a0${mm}`;
      if (LANG === 'de') return `${hh}.${mm}\u00a0Uhr`;
      return `${hh}:${mm}`;
    };

    const nights = [];
    {
      const now = new Date();
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
      while (nights.length < 6) {
        if (day.getDay() === 5 || day.getDay() === 6) {
          const dusk = sunBelow(day.getFullYear(), day.getMonth(), day.getDate(), -18)
            || sunBelow(day.getFullYear(), day.getMonth(), day.getDate(), -12);
          nights.push({ date: new Date(day), dusk, moon: moon(dusk || day) });
        }
        day.setDate(day.getDate() + 1);
      }
    }

    const SEAT = 28;
    const state = { pick: parseInt(session.get('guttet-night') || '0', 10) || 0, seats: 2, sent: null };
    const form = $('night-form'), error = $('night-error'), done = $('night-done');

    nightList.insertAdjacentHTML('beforeend', nights.map((n, i) =>
      `<label class="night-row"><input type="radio" name="night" value="${i}"${i === state.pick ? ' checked' : ''}>` +
      moonSvg(n.moon.lit, n.moon.waxing) +
      `<span class="night-date"><i class="star-mark"></i>${fmtDay(n.date)}</span>` +
      `<span class="night-sky"><b>${moonName(n.moon)}${n.dusk ? ', ' + t('night.darkFrom', { t: fmtTime(n.dusk) }) : ''}</b>` +
      `${t(n.moon.lit < 0.35 ? 'night.darkSky' : 'night.brightMoon')}</span></label>`).join(''));

    const paint = () => {
      const n = nights[state.pick];
      $('seats-out').textContent = state.seats;
      $('sum-night').innerHTML =
        `<li><span>${fmtDay(n.date)}</span><span></span></li>` +
        `<li><span>${moonName(n.moon)}</span><span></span></li>` +
        (n.dusk ? `<li><span>${t('sum.dark')}</span><span>${fmtTime(n.dusk)}</span></li>` : '') +
        `<li><span>${state.seats === 1 ? t('night.seat1') : t('night.seatN', { n: state.seats })}</span><span>CHF ${state.seats * SEAT}</span></li>`;
      $('night-total').textContent = `CHF ${state.seats * SEAT}`;
      done.hidden = !state.sent;
      if (state.sent) {
        done.textContent = t('night.done', {
          seats: state.sent.seats === 1 ? t('night.seat1') : t('night.seatN', { n: state.sent.seats }),
          date: fmtDay(nights[state.sent.pick].date, true),
          total: state.sent.seats * SEAT,
          email: state.sent.email,
        });
      }
    };
    nightList.addEventListener('change', (e) => {
      state.pick = parseInt(e.target.value, 10) || 0; state.sent = null;
      session.set('guttet-night', String(state.pick));
      paint();
    });
    document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
      state.seats = clamp(state.seats + parseInt(b.dataset.step, 10), 1, 8); state.sent = null; paint();
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('night-name').value.trim(), email = $('night-email').value.trim();
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        error.textContent = t(!name ? 'night.errName' : 'night.errEmail');
        error.hidden = false;
        (!name ? $('night-name') : $('night-email')).focus();
        return;
      }
      error.hidden = true;
      state.sent = { seats: state.seats, pick: state.pick, email };
      paint();
    });
    paint();
  }

  /* =====================================================================
     Equipment: build a rig from the shelf
     ===================================================================== */
  const shelf = $('shelf');
  const GEAR = window.GUTTET_GEAR;
  if (shelf && GEAR) {
    const items = {};
    GEAR.groups.forEach((g) => g.items.forEach((it) => { items[it.id] = { ...it, group: g.id, pick: g.pick }; }));
    const tripod = items[GEAR.tripod];

    const saved = (() => { try { return JSON.parse(session.get('guttet-rig') || 'null'); } catch (_) { return null; } })();
    const rig = { mount: null, scope: null, camera: null, extra: [], mode: 'night', hours: GEAR.minHours, sent: false, ...(saved || {}) };
    rig.extra = new Set(rig.extra);

    // photographs appear only for the items that have one (see GEAR.photos)
    (GEAR.photos || []).forEach((id) => {
      const fiche = shelf.querySelector(`.fiche[data-item="${id}"]`);
      const fig = fiche && fiche.querySelector('.fiche-photo');
      if (!fig) return;
      const img = fig.querySelector('img');
      img.src = img.dataset.src;
      fig.hidden = false;
      fiche.classList.add('has-photo');
    });

    const lines = () => {
      const out = [];
      if (rig.mount) { out.push(items[rig.mount]); out.push(tripod); }
      if (rig.scope) out.push(items[rig.scope]);
      if (rig.camera) out.push(items[rig.camera]);
      rig.extra.forEach((id) => out.push(items[id]));
      return out;
    };
    const notes = () => {
      const n = [];
      const { mount, scope, camera } = rig;
      if (!mount && (scope || camera)) n.push('needMount');
      if (mount) n.push('tripod');
      if (mount === 'am3' && scope === 'mak180') n.push('am3mak180');
      if (mount === 'am3' && scope === 'c8') n.push('am3c8');
      if (camera === 'c585') n.push('air');
      if (camera === 'c585' && scope && scope !== 'cat51') n.push('airScope');
      if (camera === 'c678' && scope === 'cat51') n.push('c678cat');
      if (camera === 'c678' && !rig.extra.has('asiair')) n.push('noAsiair');
      if (rig.extra.has('guide') && camera !== 'c585') n.push('guide');
      return n.map((k) => t('note.' + k));
    };

    /* What the chosen camera frames through the chosen telescope, drawn to scale. */
    const framing = () => {
      const box = $('framing');
      const s = rig.scope && items[rig.scope], c = rig.camera && items[rig.camera];
      if (!s || !c) { box.hidden = true; return; }
      const fovW = 3437.75 * c.sensorW / s.focal, fovH = 3437.75 * c.sensorH / s.focal;   // arc minutes
      const scale = 206.265 * c.pixel / s.focal;                                             // arc seconds per pixel
      const W = 160, H = 90, px = W / fovW;                                                  // drawing units per arc minute
      const ang = (m) => (m >= 60 ? `${num(m / 60)}°` : `${num(m)}′`);
      let art = '';
      const moonR = 15.5 * px;
      if (fovW >= 120) {
        // wide field: the Moon is small, the Andromeda galaxy (178 x 63 arc minutes) nearly fills the frame
        art += `<ellipse class="f-galaxy" cx="${W * 0.56}" cy="${H * 0.5}" rx="${(89 * px).toFixed(1)}" ry="${(31.5 * px).toFixed(1)}" transform="rotate(-24 ${W * 0.56} ${H * 0.5})"/>`;
        art += `<text x="${W * 0.56}" y="${H * 0.5 + 2}" text-anchor="middle">${t('fov.m31')}</text>`;
        art += `<circle class="f-moon" cx="${(moonR + 7).toFixed(1)}" cy="${(H - moonR - 7).toFixed(1)}" r="${moonR.toFixed(1)}"/>`;
        art += `<text x="${(moonR * 2 + 11).toFixed(1)}" y="${H - 8}">${t('fov.moon')}</text>`;
      } else {
        // long focal length: the Moon overflows the frame, a planet is a small disc
        // only the Moon's limb crosses the lower part of the frame
        art += `<circle class="f-moon" cx="${(W * 0.34).toFixed(1)}" cy="${(H * 0.56 + moonR).toFixed(1)}" r="${moonR.toFixed(1)}"/>`;
        art += `<text x="6" y="${H - 6}">${t('fov.moon')}</text>`;
        const jr = Math.max(1.2, (45 / 60) * px / 2);
        art += `<circle class="f-planet" cx="${W * 0.76}" cy="${H * 0.34}" r="${jr.toFixed(1)}"/>`;
        art += `<text x="${W * 0.76}" y="${(H * 0.34 + jr + 8).toFixed(1)}" text-anchor="middle">${t('fov.jupiter')}</text>`;
      }
      $('framing-art').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('fov.title')}"><clipPath id="fclip"><rect width="${W}" height="${H}"/></clipPath><g clip-path="url(#fclip)">${art}</g></svg>`;
      const fitsMoon = fovH >= 33;
      $('framing-text').innerHTML = `<b>${t('fov.field', { w: ang(fovW), h: ang(fovH) })}, ${t('fov.scale', { s: num(scale, scale < 1 ? 2 : 1) })}</b>` +
        (fovW >= 120 ? t('fov.wide') : `${t(fitsMoon ? 'fov.moonIn' : 'fov.moonOut')} ${t('fov.jupiterPx', { n: Math.round(45 / scale) })}`);
      box.hidden = false;
    };

    const paint = () => {
      const air = rig.camera === 'c585';            // the Air brings its own controller and guider
      if (air) { rig.extra.delete('asiair'); rig.extra.delete('guide'); }

      shelf.querySelectorAll('.fiche').forEach((f) => {
        const it = items[f.dataset.item];
        const on = Boolean(it.pick === 'many' ? rig.extra.has(it.id) : rig[it.group] === it.id || (it.auto && rig.mount));
        f.classList.toggle('is-on', on);
        const b = f.querySelector('.fiche-pick');
        if (b) {
          b.setAttribute('aria-pressed', String(on));
          b.textContent = t(on ? 'rig.remove' : 'rig.add');
          b.classList.toggle('btn-solid', !on);
          b.classList.toggle('btn-line', on);
          b.disabled = it.pick === 'many' && air;
        }
      });
      document.querySelectorAll('.kit').forEach((b) => {
        const s = GEAR.kits.find((k) => k.id === b.dataset.kit).set;
        const same = s.mount === rig.mount && s.scope === rig.scope && s.camera === rig.camera &&
          s.extra.length === rig.extra.size && s.extra.every((x) => rig.extra.has(x));
        b.setAttribute('aria-pressed', String(same));
      });

      const ls = lines();
      let night = ls.reduce((sum, it) => sum + it.price, 0);
      const rows = ls.map((it) => `<li><span>${it.id === tripod.id ? t('rig.tripod') : it.name}</span><span>CHF ${it.price}</span></li>`);
      if (rig.mount && rig.scope && rig.camera) {
        night -= tripod.price;
        rows.push(`<li class="is-credit"><span>${t('rig.credit')}</span><span>- CHF ${tripod.price}</span></li>`);
      }
      $('rig-lines').innerHTML = rows.length ? rows.join('') : `<li class="is-empty">${t('rig.empty')}</li>`;
      $('rig-notes').innerHTML = notes().map((n) => `<li>${n}</li>`).join('');
      framing();

      const hourly = Math.round(night * GEAR.hourShare);
      const total = rig.mode === 'night' ? night : Math.min(night, hourly * rig.hours);
      $('rig-total').textContent = `CHF ${total}`;
      $('rig-hours').hidden = rig.mode !== 'hour';
      $('hours-out').textContent = rig.hours;
      document.querySelectorAll('.seg').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === rig.mode)));
      $('rig-terms').textContent = rig.mode === 'night' ? t('rig.termsNight') : t('rig.termsHour', { h: hourly, min: GEAR.minHours });
      $('rig-request').disabled = !ls.length;
      const done = $('rig-done');
      done.hidden = !rig.sent;
      if (rig.sent) done.textContent = t('rig.done', { n: ls.length, total: `CHF ${total}` });

      session.set('guttet-rig', JSON.stringify({ ...rig, extra: [...rig.extra], sent: false }));
    };

    shelf.addEventListener('click', (e) => {
      const b = e.target.closest('.fiche-pick');
      if (!b) return;
      const it = items[b.closest('.fiche').dataset.item];
      if (it.pick === 'many') { if (rig.extra.has(it.id)) rig.extra.delete(it.id); else rig.extra.add(it.id); }
      else rig[it.group] = rig[it.group] === it.id ? null : it.id;
      rig.sent = false;
      paint();
    });
    document.querySelectorAll('.kit').forEach((b) => b.addEventListener('click', () => {
      const s = GEAR.kits.find((k) => k.id === b.dataset.kit).set;
      rig.mount = s.mount; rig.scope = s.scope; rig.camera = s.camera; rig.extra = new Set(s.extra); rig.sent = false;
      paint();
    }));
    document.querySelectorAll('.seg').forEach((b) => b.addEventListener('click', () => { rig.mode = b.dataset.mode; rig.sent = false; paint(); }));
    document.querySelectorAll('[data-hstep]').forEach((b) => b.addEventListener('click', () => {
      rig.hours = clamp(rig.hours + parseInt(b.dataset.hstep, 10), GEAR.minHours, 8); rig.sent = false; paint();
    }));
    $('rig-request').addEventListener('click', () => { rig.sent = true; paint(); });
    paint();
  }
})();
