/* =========================================================
   THERMOGAS plus – hlavný skript
   Všetko, čo sa bude meniť, je v CONFIG nižšie.
   ========================================================= */
(function () {
'use strict';

const CONFIG = {
  founded: new Date(1999, 10, 16),          // 16. 11. 1999 – dátum vzniku firmy (OR SR)
  phone: '+421948267442',
  phoneLabel: '0948 267 442',
  email: 'thermogas@thermogas.sk',
  // ⚠️ OTVÁRACIE HODINY – OVERIŤ S KLIENTOM (na starom webe nie sú uvedené)
  // 0 = nedeľa, 1 = pondelok … 6 = sobota. null = zatvorené.
  hours: { 1: ['07:30', '15:30'], 2: ['07:30', '15:30'], 3: ['07:30', '15:30'], 4: ['07:30', '15:30'], 5: ['07:30', '14:00'], 6: null, 0: null },
  // Veľká fotka do úvodu. Ak súbor existuje, zobrazí sa a termovízia sa z nej "zoskenuje".
  heroPhoto: 'img/hero.jpg',
  // Kam posielať dopyty (napr. n8n webhook alebo Formspree). Prázdne = otvorí sa e-mail.
  webhook: '',
  splashOncePerSession: true
};

/* ---------- pomocné ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nf = new Intl.NumberFormat('sk-SK');
const nf1 = new Intl.NumberFormat('sk-SK', { maximumFractionDigits: 1 });
const nfT = new Intl.NumberFormat('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = id => `<svg><use href="#i-${id}"/></svg>`;
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
};

/* ---------- roky na trhu ---------- */
const now0 = new Date();
let years = now0.getFullYear() - CONFIG.founded.getFullYear();
if (now0 < new Date(now0.getFullYear(), CONFIG.founded.getMonth(), CONFIG.founded.getDate())) years--;
const daysOn = Math.floor((new Date(now0.getFullYear(), now0.getMonth(), now0.getDate()) - CONFIG.founded) / 864e5);
$$('[data-years]').forEach(el => { el.textContent = years; });
$$('[data-year]').forEach(el => { el.textContent = now0.getFullYear(); });
$('#daysOn').textContent = nf.format(daysOn);

/* =========================================================
   SPLASH
   ========================================================= */
const splash = $('#splash');
const body = document.body;
let splashDone;
const afterSplash = new Promise(r => { splashDone = r; });
if (reduced || (CONFIG.splashOncePerSession && ss.get('tg_splash'))) {
  splash.classList.add('skip'); splashDone();
} else {
  body.classList.add('pre', 'lock');
  const end = () => {
    if (splash.classList.contains('out')) return;
    splash.classList.add('out'); body.classList.remove('pre', 'lock');
    ss.set('tg_splash', '1'); splashDone();
    setTimeout(() => splash.classList.add('skip'), 800);
  };
  splash.addEventListener('click', end);
  setTimeout(end, 2100);
}

/* =========================================================
   OTVÁRACIE HODINY + SVIATKY (živý stav)
   ========================================================= */
const DAYS = ['Nedeľa', 'Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota'];
const DAYS_IN = ['v nedeľu', 'v pondelok', 'v utorok', 'v stredu', 'vo štvrtok', 'v piatok', 'v sobotu'];
const FIXED_HOLIDAYS = {
  '01-01': 'Deň vzniku SR', '01-06': 'Zjavenie Pána', '05-01': 'Sviatok práce', '05-08': 'Deň víťazstva nad fašizmom',
  '07-05': 'Sviatok sv. Cyrila a Metoda', '08-29': 'Výročie SNP', '09-15': 'Sedembolestná Panna Mária',
  '11-01': 'Sviatok všetkých svätých', '12-24': 'Štedrý deň', '12-25': '1. sviatok vianočný', '12-26': '2. sviatok vianočný'
};
// Sviatky, ktoré v danom roku nie sú dňom pracovného pokoja (konsolidácia)
const NOT_OFF = { 2026: ['05-08', '09-15'] };
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const pad = n => String(n).padStart(2, '0');
function holiday(d) {
  const key = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  if (FIXED_HOLIDAYS[key] && !(NOT_OFF[d.getFullYear()] || []).includes(key)) return FIXED_HOLIDAYS[key];
  const e = easter(d.getFullYear());
  const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - e) / 864e5);
  if (diff === -2) return 'Veľký piatok';
  if (diff === 1) return 'Veľkonočný pondelok';
  return null;
}
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const hm = s => s.replace(/^0/, '');
function hoursFor(d) { return holiday(d) ? null : CONFIG.hours[d.getDay()] || null; }
function dur(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} h${m ? ' ' + m + ' min' : ''}` : `${m} min`;
}
function nextOpen(from) {
  for (let i = 1; i <= 14; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const h = hoursFor(d);
    if (h) return { d, h, i };
  }
  return null;
}
function getStatus(now = new Date()) {
  const h = hoursFor(now), hol = holiday(now), cur = now.getHours() * 60 + now.getMinutes();
  if (h) {
    const o = toMin(h[0]), c = toMin(h[1]);
    if (cur >= o && cur < c) {
      const left = c - cur;
      return left <= 60
        ? { cls: 'is-soon', short: `Zatvárame o ${dur(left)}`, big: 'Ešte máme otvorené', sub: `Zatvárame o ${hm(h[1])} – stihnete nám zavolať.`, open: true }
        : { cls: 'is-open', short: `Otvorené do ${hm(h[1])}`, big: 'Práve máme otvorené', sub: `Dnes do ${hm(h[1])}. Zavolajte, radi poradíme.`, open: true };
    }
    if (cur < o) {
      return { cls: 'is-closed', short: `Otvárame o ${hm(h[0])}`, big: 'Teraz máme zatvorené', sub: `Otvárame dnes o ${hm(h[0])} (o ${dur(o - cur)}).`, open: false, next: `dnes o ${hm(h[0])}` };
    }
  }
  const n = nextOpen(now);
  const when = !n ? '' : n.i === 1 ? `zajtra o ${hm(n.h[0])}` : `${DAYS_IN[n.d.getDay()]} o ${hm(n.h[0])}`;
  return {
    cls: 'is-closed', short: n ? `Zatvorené · ${when}` : 'Zatvorené',
    big: hol ? `Dnes je sviatok – ${hol}` : 'Teraz máme zatvorené',
    sub: n ? `Otvárame ${when}. Dopyt nám môžete poslať aj teraz.` : '',
    open: false, next: when
  };
}
function renderStatus() {
  const s = getStatus();
  $$('[data-status]').forEach(el => {
    el.className = 'status ' + s.cls;
    el.querySelector('span').textContent = s.short;
  });
  $$('[data-status-big]').forEach(el => {
    el.className = 'c-status ' + s.cls;
    el.querySelector('b').textContent = s.big;
    el.querySelector('span').textContent = s.sub;
  });
  // tabuľka hodín – týždeň od pondelka, s dnešným dňom
  const today = new Date(), mon = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  let rows = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    const hol = holiday(d), h = CONFIG.hours[d.getDay()];
    const val = hol ? `zatvorené (${hol})` : h ? `${hm(h[0])} – ${hm(h[1])}` : 'zatvorené';
    rows += `<tr class="${d.getDay() === today.getDay() ? 'today' : ''}"><td>${DAYS[d.getDay()]}</td><td>${esc(val)}</td></tr>`;
  }
  $('#hours').innerHTML = rows;
}
renderStatus();
setInterval(renderStatus, 30000);

/* =========================================================
   SEZÓNNY BANNER (mení sa automaticky podľa dátumu)
   ========================================================= */
(function season() {
  const d = new Date(), m = d.getMonth() + 1, el = $('#season'), tx = $('#seasonText');
  // Vykurovacie obdobie na Slovensku: 1. 9. – 31. 5.
  const y0 = m >= 9 ? d.getFullYear() : d.getFullYear() - 1;
  const start = new Date(y0, 8, 1), end = new Date(y0 + 1, 4, 31);
  const day = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 864e5) + 1;
  const total = Math.round((end - start) / 864e5) + 1;
  let text, href = '#dopyt', prefill = null;
  if (d.getMonth() === CONFIG.founded.getMonth() && d.getDate() === CONFIG.founded.getDate()) {
    text = `Dnes oslavujeme ${years} rokov. Ďakujeme za vašu dôveru!`; href = '#o-nas';
  } else if (m === 9 || m === 10) {
    text = `Deň ${day} vykurovacieho obdobia · objednajte servis kotla včas`; prefill = 'Servis / porucha';
  } else if (m >= 11 || m <= 2) {
    text = `Deň ${day} z ${total} vykurovacieho obdobia · kotol nekúri? Zavolajte nám`; href = 'tel:' + CONFIG.phone;
  } else if (m <= 5) {
    text = 'Koniec sezóny je ideálny čas naplánovať výmenu kotla'; prefill = 'Výmena kotla';
  } else {
    text = 'Leto je najlepší čas na podlahové kúrenie, solár či tepelné čerpadlo'; prefill = 'Solár / tepelné čerpadlo';
  }
  tx.textContent = text; el.href = href;
  if (prefill) el.dataset.prefill = prefill;
})();

/* =========================================================
   TERMOVÍZIA – paleta a polia
   ========================================================= */
const LUT = (() => {
  const stops = [[0, '#05030f'], [.14, '#1b0a4a'], [.3, '#561381'], [.46, '#ad2a5c'], [.6, '#e4502b'], [.74, '#f78d1e'], [.88, '#ffd453'], [1, '#fffbe8']]
    .map(([p, c]) => [p, parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255; let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const a = stops[k], b = stops[k + 1], f = (t - a[0]) / (b[0] - a[0]);
    for (let j = 0; j < 3; j++) out[i * 3 + j] = a[j + 1] + (b[j + 1] - a[j + 1]) * f;
  }
  return out;
})();
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

/* Hero: termovízny obraz radiátora so stúpajúcim teplom */
function heroField(nx, ny, t, g) {
  let v = .1 + .05 * Math.sin(nx * 3 + t * .2) * Math.sin(ny * 4 - t * .15);
  v += .1 * smooth(.82, 1, ny);                                   // teplá podlaha
  v -= .06 * smooth(.45, 0, nx) * smooth(.5, 0, ny);              // chladnejšie okno vľavo hore
  const { x0, x1, y0, y1 } = g, w = x1 - x0, hgt = y1 - y0;
  const inX = smooth(x0 - .01, x0 + .006, nx) * smooth(x1 + .01, x1 - .006, nx);
  const inY = smooth(y0 - .01, y0 + .008, ny) * smooth(y1 + .01, y1 - .008, ny);
  const s = inX * inY;
  if (s > 0) {
    const rib = .5 + .5 * Math.cos(((nx - x0) / w) * 13 * 6.2832);
    v = Math.max(v, s * (.6 + .27 * Math.pow(rib, .7) + .1 * (1 - (ny - y0) / hgt) + .02 * Math.sin(t * 2 + nx * 30)));
  }
  // žiara okolo radiátora
  const dx = Math.max(x0 - nx, 0, nx - x1), dy = Math.max(y0 - ny, 0, ny - y1);
  v += .22 * Math.exp(-(dx * dx + dy * dy) / .004) * (1 - s);
  // stúpajúce teplo
  const up = y0 - ny;
  if (up > -.02) {
    const cx = (x0 + x1) / 2 + .045 * Math.sin(ny * 9 - t * 1.2) + .022 * Math.sin(ny * 19 + t * 2.3);
    const hw = (w / 2) * (.85 + Math.max(up, 0) * 1.5);
    const d = Math.abs(nx - cx) / hw;
    const tur = .62 + .22 * Math.sin(nx * 22 + ny * 15 - t * 3) * Math.sin(ny * 11 + t * 1.7);
    v += Math.exp(-d * d * d * d * 1.3) * Math.exp(-Math.max(up, 0) * 2.4) * tur * .58 * smooth(-.02, .02, up) * (1 - s);
  }
  return clamp(v, 0, 1);
}

/* Karty realizácií: rôzne motívy podľa kategórie */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function cardField(cat, seed) {
  const r = rng(seed), blobs = Array.from({ length: 4 }, () => [r(), r() * .8 + .1, .006 + r() * .02, .25 + r() * .35]);
  const off = r();
  return (nx, ny) => {
    let v = .12 + .05 * Math.sin(nx * 5 + off * 9) * Math.cos(ny * 4);
    for (const [bx, by, br, bp] of blobs) v += bp * Math.exp(-((nx - bx) ** 2 + (ny - by) ** 2) / br);
    if (cat === 'prum') {          // infražiariče pod stropom haly sálajú dole
      for (let i = 0; i < 4; i++) {
        const cx = .15 + i * .233 + off * .05, d = Math.abs(nx - cx);
        if (ny > .12 && ny < .2 && d < .07) v = Math.max(v, .9);
        if (ny >= .2) v += .35 * Math.exp(-(d * d) / (.004 + (ny - .2) * .03)) * (1 - ny);
      }
      v += .15 * smooth(.85, 1, ny);
    } else if (cat === 'byt') {    // radiátor pod oknom
      const inR = nx > .25 && nx < .75 && ny > .55 && ny < .8;
      if (inR) v = Math.max(v, .7 + .22 * (.5 + .5 * Math.cos((nx - .25) / .5 * 10 * 6.283)));
      if (ny < .55) v += .4 * Math.exp(-((nx - .5) ** 2) / (.03 + (.55 - ny) * .05)) * (1 - (.55 - ny) * 1.4);
      if (nx > .3 && nx < .7 && ny > .1 && ny < .42) v -= .12;
    } else if (cat === 'obch') {   // rozvody potrubí
      for (let i = 0; i < 3; i++) { const py = .25 + i * .25 + off * .03; v += .55 * Math.exp(-((ny - py) ** 2) / .0012); }
      v += .4 * Math.exp(-((nx - .8) ** 2) / .002) * smooth(.15, .25, ny);
    } else {                       // budova – teplé okná
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const wx = .18 + i * .21, wy = .22 + j * .24;
        if (Math.abs(nx - wx) < .06 && Math.abs(ny - wy) < .07) v += .38;
      }
    }
    return clamp(v, 0, 1);
  };
}
function paint(canvas, f, w, h) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    const i = (f(x / (w - 1), y / (h - 1)) * 255) | 0;
    d[p] = LUT[i * 3]; d[p + 1] = LUT[i * 3 + 1]; d[p + 2] = LUT[i * 3 + 2]; d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/* =========================================================
   HERO – živá termovízia + meranie teploty
   ========================================================= */
(function hero() {
  const hero = $('#hero'), cv = $('#thermal'), ctx = cv.getContext('2d'), hud = $('#hud'), hudT = $('#hudT');
  let W = 0, H = 0, cw = 0, ch = 0, img, geo, running = false, last = 0, t = 0;
  let px = null, py = null, idle = 0;
  function layout() {
    const r = hero.getBoundingClientRect(); W = r.width; H = r.height;
    cw = W < 700 ? 120 : 200; ch = Math.max(60, Math.round(cw * H / W));
    cv.width = cw; cv.height = ch; img = ctx.createImageData(cw, ch);
    geo = W / H > 1.05 ? { x0: .6, x1: .88, y0: .5, y1: .78 } : { x0: .14, x1: .86, y0: .72, y1: .88 };
    if (reduced) frame(0);
  }
  function frame(ts) {
    t = ts / 1000;
    const d = img.data;
    for (let y = 0, p = 0; y < ch; y++) {
      const ny = y / (ch - 1);
      for (let x = 0; x < cw; x++, p += 4) {
        const i = (heroField(x / (cw - 1), ny, t, geo) * 255) | 0;
        d[p] = LUT[i * 3]; d[p + 1] = LUT[i * 3 + 1]; d[p + 2] = LUT[i * 3 + 2]; d[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // HUD: kurzor alebo automatické "skenovanie"
    let hx = px, hy = py;
    if (hx === null || ts - idle > 3500) {
      const cx = (geo.x0 + geo.x1) / 2, cy = geo.y0 - .08;
      hx = (cx + Math.sin(t * .45) * (geo.x1 - geo.x0) * .55) * W;
      hy = (cy + Math.sin(t * .7) * .14) * H;
    }
    const v = heroField(hx / W, hy / H, t, geo);
    hud.style.setProperty('--hx', hx + 'px'); hud.style.setProperty('--hy', hy + 'px');
    hudT.textContent = nfT.format(14 + v * 58) + ' °C';
    hero.style.setProperty('--mx', hx + 'px'); hero.style.setProperty('--my', hy + 'px');
  }
  function loop(ts) {
    if (!running) return;
    if (ts - last > 33) { last = ts; frame(ts); }
    requestAnimationFrame(loop);
  }
  function setRun(on) {
    if (reduced) return;
    if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false;
  }
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; idle = performance.now();
  });
  hero.addEventListener('pointerleave', () => { px = py = null; });
  const ro = new ResizeObserver(layout); ro.observe(hero);
  layout();
  const io = new IntersectionObserver(([en]) => setRun(en.isIntersecting && !document.hidden));
  io.observe(hero);
  document.addEventListener('visibilitychange', () => setRun(!document.hidden && hero.getBoundingClientRect().bottom > 0));
  if (reduced) frame(4000);

  // Voliteľná veľká fotka – termovízia sa z nej "zoskenuje", ostane len lupa pod kurzorom
  if (CONFIG.heroPhoto) {
    const im = new Image();
    im.onload = () => {
      const ph = $('#heroPhoto'); ph.src = CONFIG.heroPhoto; ph.hidden = false;
      hero.classList.add('has-photo');
      afterSplash.then(() => {
        if (reduced) { hero.style.setProperty('--rev', '-10%'); return; }
        const t0 = performance.now(), D = 2600;
        const step = ts => {
          const k = clamp((ts - t0) / D, 0, 1), e = 1 - Math.pow(1 - k, 3);
          hero.style.setProperty('--rev', (100 - e * 110) + '%');
          if (k < 1) requestAnimationFrame(step);
        };
        setTimeout(() => requestAnimationFrame(step), 700);
      });
    };
    im.src = CONFIG.heroPhoto;
  }
})();

/* =========================================================
   HLAVIČKA, MENU, PROGRESS, MOBILNÁ LIŠTA
   ========================================================= */
const hdr = $('#hdr'), nav = $('#nav'), burger = $('#burger'), prog = $('#progress'), mbar = $('.mbar'), heroEl = $('#hero');
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  hdr.classList.toggle('solid', y > 40 || nav.classList.contains('open'));
  prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  mbar.classList.toggle('show', y > heroEl.offsetHeight * .6);
  stepsProgress();
}
burger.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); onScroll();
});
nav.addEventListener('click', e => {
  if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); onScroll(); }
});
const navIO = new IntersectionObserver(ens => ens.forEach(en => {
  if (en.isIntersecting) $$('.nav a').forEach(a => a.classList.toggle('act', a.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['sluzby', 'nastroje', 'realizacie', 'o-nas', 'kontakt'].forEach(id => navIO.observe(document.getElementById(id)));

/* ---------- reveal + počítadlá ---------- */
const revIO = new IntersectionObserver(ens => ens.forEach(en => {
  if (!en.isIntersecting) return;
  const el = en.target, sib = [...el.parentElement.children].filter(c => c.hasAttribute('data-r'));
  el.style.transitionDelay = Math.min(sib.indexOf(el), 6) * 80 + 'ms';
  el.classList.add('in'); revIO.unobserve(el);
  $$('[data-count]', el).forEach(countUp);
}), { threshold: .12 });
$$('[data-r]').forEach(el => revIO.observe(el));
function countUp(el) {
  const target = el.hasAttribute('data-years') ? years : Number(el.dataset.count);
  if (reduced || !target) { el.textContent = nf.format(target); return; }
  const t0 = performance.now(), D = 1600;
  const step = ts => {
    const k = clamp((ts - t0) / D, 0, 1), e = 1 - Math.pow(1 - k, 4);
    el.textContent = nf.format(Math.round(target * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- klienti (marquee) ---------- */
const CLIENTS = ['Hornbach', 'U.S. Steel Košice', 'Ústavný súd SR', 'Areál SPP Veľké Kapušany', 'T-Com', 'Cassovar Business Centrum',
  'Glunz & Jensen', 'Jonckheere', 'SES Tlmače', 'Omnipolis Bratislava', 'H-MOK Mosting', 'MTH Remont'];
$('#clients').innerHTML = [...CLIENTS, ...CLIENTS].map((c, i) => `<span${i >= CLIENTS.length ? ' aria-hidden="true"' : ''}>${esc(c)}</span>`).join('');

/* =========================================================
   SLUŽBY
   ========================================================= */
const SERVICES = {
  home: [
    ['radiator', 'Ústredné kúrenie pre rodinné domy', 'Návrh, rozvody, radiátory aj regulácia na kľúč – aby dom vyhrial rovnomerne a s nízkou spotrebou.', ['návrh', 'montáž', 'regulácia']],
    ['boiler', 'Výmena kotla a plynofikácia', 'Starý kotol vymeníme za úsporný kondenzačný. Plynofikujeme dom vrátane prípojky.', ['Viessmann', 'Vaillant', 'Junkers']],
    ['floor', 'Podlahové kúrenie', 'Príjemné teplo bez radiátorov. Ideálne pre novostavby, rekonštrukcie aj tepelné čerpadlá.', ['novostavby', 'rekonštrukcie']],
    ['sun', 'Solárne systémy', 'Ohrev teplej vody a bazéna zo slnka, zapojený do vášho existujúceho kúrenia.', ['teplá voda', 'bazén']],
    ['pump', 'Tepelné čerpadlá', 'Kúrenie bez plynu so švédskymi čerpadlami NIBE, navrhnuté presne na váš dom.', ['NIBE', 'podlahovka']],
    ['pipe', 'Plyn, voda a kanalizácia', 'Plynové, vodovodné a kanalizačné prípojky aj vnútorné rozvody v jednej zákazke.', ['prípojky', 'rozvody']]
  ],
  biz: [
    ['infra', 'Infražiariče pre haly a kostoly', 'Sálavé plynové vykurovanie dielní, výrobných hál, skladov aj kostolov. Hreje ľudí a podlahu, nie vzduch pod strechou.', ['GH 7,5 – 36,4 kW', 'haly', 'kostoly']],
    ['factory', 'Kotolne a výmenníkové stanice', 'Kotolne od desiatok kilowattov po megawatty vrátane hydraulických výpočtov a kompletných rozvodov.', ['hydraulika', 'až 1,5 MW+']],
    ['audit', 'Tepelný audit a termostatizácia', 'Zistíme, kde budova stráca teplo, a navrhneme termostatizáciu a vyregulovanie celej sústavy.', ['tepelné straty', 'vyregulovanie']],
    ['snow', 'Rozvody vodného chladenia', 'Montáž rozvodov chladenia pre administratívne a technologické objekty.', ['chladenie', 'technológie']],
    ['bolt', 'Hydranty a elektroinštalácie', 'Požiarne hydranty, prípojky a elektroinštalácie ako súčasť jednej ucelenej dodávky.', ['hydranty', 'elektro']],
    ['wrench', 'Revízie, rekonštrukcie a servis', 'Revízie, pravidelný servis a rekonštrukcie existujúcich vykurovacích systémov.', ['revízie', 'servis']]
  ]
};
function renderServices(aud) {
  $('#svcGrid').innerHTML = SERVICES[aud].map(([ic, t, d, tags], i) => `
    <article class="svc" style="animation-delay:${i * 60}ms">
      <div class="svc-ic">${icon(ic)}</div>
      <h3>${t}</h3><p>${d}</p>
      <ul>${tags.map(x => `<li>${x}</li>`).join('')}</ul>
    </article>`).join('');
}
renderServices('home');
$$('.seg button').forEach(b => b.addEventListener('click', () => {
  $$('.seg button').forEach(x => x.setAttribute('aria-selected', x === b));
  $('.seg').dataset.on = b.dataset.aud; renderServices(b.dataset.aud);
}));

/* ---------- postup – plniaca sa "teplá" linka ---------- */
const stepsEl = $('#steps'), stepLis = $$('#steps li');
function stepsProgress() {
  const r = stepsEl.getBoundingClientRect();
  const p = clamp((innerHeight * .7 - r.top) / (r.height + innerHeight * .1), 0, 1);
  stepsEl.style.setProperty('--p', p.toFixed(3));
  stepLis.forEach((li, i) => li.classList.toggle('hot', p * stepLis.length > i + .15));
}

/* =========================================================
   KALKULAČKY
   ========================================================= */
$$('.tabs button').forEach(b => b.addEventListener('click', () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  $$('.tool').forEach(p => { p.hidden = p.id !== b.dataset.tab; });
}));

// 1) Úspora pri výmene kotla
const NEW_EFF = .97;
function calcBoiler() {
  const cost = +$('#bCost').value, old = +$('#bOld').value, price = clamp(+$('#bPrice').value || .065, .01, 1);
  const k = Math.max(0, 1 - old / NEW_EFF), save = cost * k;
  $('#bCostO').textContent = nf.format(cost) + ' €';
  $('#bSave').textContent = nf.format(Math.round(save / 10) * 10);
  $('#bPct').textContent = nf1.format(k * 100) + ' %';
  $('#b10').textContent = nf.format(Math.round(save * 10 / 50) * 50) + ' €';
  $('#bCo2').textContent = nf.format(Math.round(cost / price * k * .2 / 10) * 10) + ' kg';
  $('#bBar').style.width = clamp(k / .3 * 100, 4, 100) + '%';
}
['bCost', 'bOld', 'bPrice'].forEach(id => $('#' + id).addEventListener('input', calcBoiler));
calcBoiler();

// 2) Výkon pre halu
let hIns = .6, hT = 15;
function chipGroup(id, cb) {
  $$('#' + id + ' button').forEach(b => b.addEventListener('click', () => {
    $$('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b)); cb(+b.dataset.v); calcHall();
  }));
}
chipGroup('hIns', v => { hIns = v; });
chipGroup('hT', v => { hT = v; });
function calcHall() {
  const L = clamp(+$('#hL').value || 0, 0, 1000), Wd = clamp(+$('#hW').value || 0, 0, 1000), Hh = clamp(+$('#hH').value || 0, 0, 60);
  const V = L * Wd * Hh, air = V * hIns * (hT + 13) / 1000, ir = air * .75;
  $('#hVol').textContent = nf.format(Math.round(V)) + ' m³';
  $('#hAir').textContent = nf.format(Math.round(air)) + ' kW';
  $('#hIR').textContent = nf.format(Math.round(ir));
  $('#hPcs').textContent = (ir > 0 ? Math.ceil(ir / 36.4) : 0) + ' ks';
}
['hL', 'hW', 'hH'].forEach(id => $('#' + id).addEventListener('input', calcHall));
calcHall();

// 3) Servisný pripomienkovač
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sLast = $('#sLast');
const dflt = new Date(); dflt.setMonth(dflt.getMonth() - 10);
sLast.value = iso(dflt); sLast.max = iso(new Date());
function calcService() {
  const [y, m, d] = (sLast.value || iso(dflt)).split('-').map(Number);
  const next = new Date(y + 1, m - 1, d), today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((next - today) / 864e5);
  $('#sNext').textContent = next.toLocaleDateString('sk-SK', { day: 'numeric', month: 'long', year: 'numeric' });
  const st = $('#sState');
  if (diff < 0) { st.className = 'svc-state late'; st.textContent = `Servis je po termíne o ${nf.format(-diff)} dní`; }
  else if (diff <= 60) { st.className = 'svc-state soon'; st.textContent = `Blíži sa – zostáva ${diff} dní`; }
  else { st.className = 'svc-state ok'; st.textContent = `V poriadku – ešte ${nf.format(diff)} dní`; }
  const ymd = x => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}`;
  const when = diff < 0 ? new Date(today.getTime() + 7 * 864e5) : next;
  const to = new Date(when.getTime() + 864e5);
  $('#sCal').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent('Servis kotla – THERMOGAS plus')
    + '&dates=' + ymd(when) + '/' + ymd(to)
    + '&details=' + encodeURIComponent('Objednajte servis kotla: ' + CONFIG.phoneLabel + ' · ' + CONFIG.email);
}
sLast.addEventListener('input', calcService);
calcService();

/* =========================================================
   REALIZÁCIE
   ========================================================= */
const CATS = { prum: 'Priemysel a energetika', obch: 'Obchod a administratíva', ver: 'Verejné budovy', byt: 'Bytové a rodinné domy' };
// img: voliteľná fotka (napr. 'img/ref/hornbach.jpg'). Ak chýba, zobrazí sa termovízna grafika.
const REFS = [
  { t: 'Kompresorová stanica', place: 'Areál SPP, Veľké Kapušany', cat: 'prum', kw: 1574, d: 'Vykurovanie kompresorovej stanice s výkonom 1 574 kW – najväčšia zákazka v našich referenciách.' },
  { t: 'Rozvody vodného chladenia', place: 'Omnipolis, Bratislava', cat: 'obch', kw: 780.52, d: 'Montáž rozvodu vodného chladenia s výkonom 780,52 kW pre administratívny komplex.' },
  { t: 'MTH Remont', place: 'Košice', cat: 'prum', kw: 720, d: 'Sálavé vykurovanie infražiaričmi s celkovým výkonom 720 kW.' },
  { t: 'Hornbach', place: 'Košice', cat: 'obch', kw: 670, img: 'img/ref/hornbach.jpg', d: 'Obchodný dom s plochou približne 22 000 m². Kotolňa 670 kW s kompletnými rozvodmi, rozvody pre teplovzdušné jednotky a radiátorové vykurovanie administratívnej časti.' },
  { t: 'Dostavba rušňového depa', place: 'Košice', cat: 'prum', kw: 600, d: 'Vykurovanie pri dostavbe rušňového depa s výkonom 600 kW.' },
  { t: 'Jonckheere', place: 'belgický výrobca', cat: 'prum', kw: 320, d: 'Kotolňa s výkonom 320 kW pre výrobný závod belgickej spoločnosti.' },
  { t: 'Obytný súbor Klimkovičova', place: 'Košice', cat: 'byt', kw: 240, d: 'Realizácia ústredného kúrenia s kotolňou 2 × 120 kW.' },
  { t: 'T-Com', place: 'modernizácia kotolne', cat: 'obch', kw: 120, d: 'Výmena olejových kotlov za moderné plynové kotly 2 × 60 kW.' },
  { t: 'H-MOK Mosting', place: 'Jazerná 4, Košice', cat: 'prum', kw: null, big: '120 × 18 m', d: 'Infravykurovanie výrobnej haly s rozmermi 120 × 18 × 10 m.' },
  { t: 'Ústavný súd SR', place: 'Košice', cat: 'ver', kw: null, big: '3 budovy', d: 'Vykurovanie troch budov Ústavného súdu Slovenskej republiky.' },
  { t: 'Požiarna zbrojnica', place: 'Areál SPP, Veľké Kapušany', cat: 'ver', kw: null, d: 'Realizácia pre požiarnu zbrojnicu v areáli SPP.' },
  { t: 'U.S. Steel Košice', place: 'Košice', cat: 'prum', kw: null, d: 'Realizácia v areáli najväčšieho hutníckeho podniku na Slovensku.' },
  { t: 'Glunz & Jensen', place: 'Prešov', cat: 'prum', kw: null, d: 'Realizácia pre výrobný závod dánskej spoločnosti.' },
  { t: 'SES Tlmače', place: 'Tlmače', cat: 'prum', kw: null, d: 'Realizácia pre strojársky podnik SES Tlmače.' },
  { t: 'Cassovar Business Centrum', place: 'Košice', cat: 'obch', kw: null, d: 'Realizácia pre administratívne centrum Cassovar.' },
  { t: 'Bytové domy', place: 'Vranov nad Topľou', cat: 'byt', kw: null, d: 'Montáž vykurovania v bytových domoch.' },
  { t: 'Slnečné kolektory', place: 'ohrev vody a bazéna', cat: 'byt', kw: null, d: 'Montáž slnečných kolektorov na ohrev teplej vody a bazéna.' }
];
REFS.forEach((r, i) => { r.id = i; r.seed = 1000 + i * 7919; });
let refCat = 'all', refAll = false;
function renderFilters() {
  const count = c => c === 'all' ? REFS.length : REFS.filter(r => r.cat === c).length;
  $('#refFilters').innerHTML = [['all', 'Všetky'], ...Object.entries(CATS)].map(([k, l]) =>
    `<button type="button" data-cat="${k}" class="${k === refCat ? 'on' : ''}">${l} <b>${count(k)}</b></button>`).join('');
}
const kwFmt = r => r.kw ? (r.kw >= 1000 ? nf1.format(r.kw / 1000) + '<small>MW</small>' : nf.format(Math.round(r.kw)) + '<small>kW</small>') : (r.big ? esc(r.big) : '');
function mediaFor(holder, r, w, h) {
  const cv = document.createElement('canvas');
  paint(cv, cardField(r.cat, r.seed), w, h); holder.prepend(cv);
  if (r.img) { const im = new Image(); im.alt = r.t; im.onload = () => { holder.prepend(im); cv.remove(); }; im.src = r.img; }
}
function renderRefs() {
  const full = REFS.filter(r => refCat === 'all' || r.cat === refCat);
  const lim = innerWidth < 600 ? 4 : 9;
  const list = refAll ? full : full.slice(0, lim);
  const more = $('#refAll'); more.hidden = full.length <= lim || refAll;
  more.textContent = `Zobraziť všetky realizácie (${full.length})`;
  const grid = $('#refGrid');
  grid.innerHTML = list.map((r, i) => `
    <button type="button" class="ref" data-id="${r.id}" style="animation-delay:${Math.min(i, 8) * 50}ms">
      <div class="ref-img"><span class="ref-kw">${kwFmt(r)}</span></div>
      <div class="ref-b"><span class="tag">${CATS[r.cat]}</span><h3>${esc(r.t)}</h3><p>${esc(r.place)}</p>
      <span class="ref-more">Detail realizácie ${icon('arrow')}</span></div>
    </button>`).join('');
  $$('.ref', grid).forEach(el => mediaFor(el.querySelector('.ref-img'), REFS[el.dataset.id], 96, 60));
}
$('#refFilters').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  refCat = b.dataset.cat; refAll = false; renderFilters(); renderRefs();
$('#refAll').addEventListener('click', () => { refAll = true; renderRefs(); });
});
renderFilters(); renderRefs();
$('#refAll').addEventListener('click', () => { refAll = true; renderRefs(); });

/* ---------- modal ---------- */
const modal = $('#modal');
let lastFocus = null;
$('#refGrid').addEventListener('click', e => {
  const b = e.target.closest('.ref'); if (!b) return;
  const r = REFS[b.dataset.id]; lastFocus = b;
  $('#mCat').textContent = CATS[r.cat]; $('#mTitle').textContent = r.t;
  $('#mPlace').textContent = r.place + (r.kw ? ` · ${nf.format(r.kw)} kW` : '');
  $('#mDesc').textContent = r.d;
  const mi = $('#mImg'); mi.innerHTML = ''; mediaFor(mi, r, 160, 80);
  modal.hidden = false; body.classList.add('lock'); $('.modal-x').focus();
});
function closeModal() { if (modal.hidden) return; modal.hidden = true; body.classList.remove('lock'); if (lastFocus) lastFocus.focus({ preventScroll: true }); }
modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* =========================================================
   ZNAČKY + FAQ
   ========================================================= */
const BRANDS = [
  ['boiler', 'Kotly', ['Viessmann', 'Vaillant', 'Ferroli', 'Junkers', 'Hoval']],
  ['pump', 'Tepelné čerpadlá', ['NIBE']],
  ['sun', 'Solárne systémy', ['Vaillant', 'Viessmann', 'Herz']],
  ['clock', 'Regulácia a termostatizácia', ['Herz', 'Honeywell']],
  ['radiator', 'Radiátory', ['USS']],
  ['infra', 'Infražiariče', ['GH']],
  ['flame', 'Sporáky a plynové kachle', ['Mora']]
];
$('#brands').innerHTML = BRANDS.map(([ic, c, n]) => `
  <div class="brand" data-r><div class="brand-cat">${icon(ic)}${c}</div><div class="brand-names">${n.map(x => `<span>${x}</span>`).join('')}</div></div>`).join('');
$$('#brands [data-r]').forEach(el => revIO.observe(el));

const FAQ = [
  ['Robíte aj návrh, alebo iba montáž?', 'Robíme celú dodávku – návrh a výpočty, dodávku techniky, montáž, revízie aj rekonštrukcie. Nemusíte koordinovať viacero firiem.'],
  ['Pracujete aj pre firmy a verejné inštitúcie?', 'Áno. Medzi našimi zákazníkmi sú Hornbach, U.S. Steel Košice, Ústavný súd SR či zahraničné výrobné firmy. Robíme kotolne aj vykurovanie hál.'],
  ['Kde pôsobíte?', 'Sídlime v Košiciach a väčšinu zákaziek robíme na východnom Slovensku. Väčšie projekty sme realizovali aj v Bratislave či Tlmačoch.'],
  ['Aké značky montujete?', 'Kotly Viessmann, Vaillant, Ferroli, Junkers a Hoval, tepelné čerpadlá NIBE, reguláciu Herz a Honeywell, radiátory USS a infražiariče GH.'],
  ['Je výpočet v kalkulačke záväzný?', 'Nie, ide o orientačný odhad. Presný výkon a cenu vám navrhneme po obhliadke a výpočte tepelných strát.'],
  ['Viete zistiť, prečo je náš dom drahý na kúrenie?', 'Áno – robíme tepelný audit, kontrolu tepelných strát a termostatizáciu. Často pomôže už správne vyregulovanie sústavy.']
];
$('#faqList').innerHTML = FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('');

/* =========================================================
   DOPYT – sprievodca v 3 krokoch
   ========================================================= */
const OPTS = {
  need: [['boiler', 'Výmena kotla'], ['radiator', 'Nové kúrenie'], ['floor', 'Podlahové kúrenie'], ['sun', 'Solár / tepelné čerpadlo'],
    ['infra', 'Vykurovanie haly'], ['wrench', 'Servis / porucha'], ['pipe', 'Prípojky a rozvody'], ['plus', 'Iné']],
  obj: [['home', 'Rodinný dom'], ['radiator', 'Byt'], ['building', 'Bytový dom'], ['factory', 'Hala / výroba'], ['boiler', 'Kancelárie / obchod'], ['plus', 'Iné']]
};
const multi = { need: true, obj: false };
$$('.opt-grid').forEach(g => {
  const name = g.dataset.name;
  g.innerHTML = OPTS[name].map(([ic, l]) => `<button type="button" class="opt" aria-pressed="false" data-v="${l}">${icon(ic)}${l}</button>`).join('');
  g.addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    if (!multi[name]) $$('.opt', g).forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true' || !multi[name]);
    err('');
  });
});
const picked = name => $$(`.opt-grid[data-name=${name}] .opt[aria-pressed=true]`).map(b => b.dataset.v);
const wz = $('#wz'), pages = $$('.wz-p', wz), dots = $$('.wz-steps i'), back = $('#wzBack'), next = $('#wzNext');
let step = 1;
function err(m) { $('#wzErr').textContent = m; }
function go(n) {
  step = n;
  pages.forEach(p => p.classList.toggle('on', +p.dataset.step === n));
  dots.forEach((d, i) => d.classList.toggle('on', i < n));
  back.hidden = n === 1 || n === 4; next.hidden = n === 4;
  next.innerHTML = n === 3 ? `Odoslať dopyt ${icon('arrow')}` : `Pokračovať ${icon('arrow')}`;
  err('');
}
back.addEventListener('click', () => go(step - 1));
wz.addEventListener('submit', async e => {
  e.preventDefault();
  const f = wz.elements;
  if (step === 1) { if (!picked('need').length) return err('Vyberte aspoň jednu možnosť.'); return go(2); }
  if (step === 2) { if (!picked('obj').length) return err('Vyberte typ objektu.'); return go(3); }
  if (step === 3) {
    if (!f.name.value.trim()) { f.name.focus(); return err('Napíšte prosím svoje meno.'); }
    if (f.phone.value.replace(/\D/g, '').length < 9) { f.phone.focus(); return err('Skontrolujte telefónne číslo.'); }
    if (f.email.value && !/^\S+@\S+\.\S+$/.test(f.email.value)) { f.email.focus(); return err('Skontrolujte e-mail.'); }
    if (!f.gdpr.checked) return err('Potrebujeme váš súhlas so spracovaním údajov.');
    const data = {
      potreba: picked('need').join(', '), objekt: picked('obj')[0], obec: f.city.value.trim(), plocha: f.area.value.trim(),
      meno: f.name.value.trim(), telefon: f.phone.value.trim(), email: f.email.value.trim(), poznamka: f.note.value.trim(),
      odoslane: new Date().toLocaleString('sk-SK')
    };
    const txt = [`Potrebujem: ${data.potreba}`, `Objekt: ${data.objekt}${data.obec ? ', ' + data.obec : ''}${data.plocha ? ', ' + data.plocha + ' m²' : ''}`,
      `Meno: ${data.meno}`, `Telefón: ${data.telefon}`, data.email && `E-mail: ${data.email}`, data.poznamka && `Poznámka: ${data.poznamka}`].filter(Boolean).join('\n');
    $('#wzSum').textContent = txt;
    const mail = $('#wzMail');
    mail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Dopyt z webu – ' + data.potreba)}&body=${encodeURIComponent(txt)}`;
    const s = getStatus();
    $('#wzWhen').textContent = s.open
      ? 'Kancelária je práve otvorená – ozveme sa vám čo najskôr.'
      : `Kancelária je teraz zatvorená, otvárame ${s.next || 'v najbližší pracovný deň'}. Ozveme sa vám hneď potom.`;
    if (CONFIG.webhook) {
      try {
        const res = await fetch(CONFIG.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (res.ok) { mail.hidden = true; $('.wz-done h4').textContent = 'Ďakujeme, dopyt sme prijali'; }
      } catch (x) { /* ostane možnosť odoslať e-mailom */ }
    }
    go(4);
  }
});
$('#wzCopy').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText($('#wzSum').textContent); e.target.textContent = 'Skopírované ✓'; }
  catch (x) { e.target.textContent = 'Označte text a skopírujte'; }
});
// Predvyplnenie z kalkulačiek a sezónneho bannera
document.addEventListener('click', e => {
  const a = e.target.closest('[data-prefill]'); if (!a) return;
  const v = a.dataset.prefill;
  const b = $(`.opt-grid[data-name=need] .opt[data-v="${v}"]`);
  if (b) { if (step === 4) { wz.reset(); $$('.opt', wz).forEach(x => x.setAttribute('aria-pressed', 'false')); } b.setAttribute('aria-pressed', 'true'); go(1); }
});

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();
})();
