/* ==========================================================================
   VeeKay Design · project pages
   The first picture of each page turns into ASCII and back, with its own transition.
   ========================================================================== */
(() => {
  'use strict';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONO = '"JetBrains Mono", ui-monospace, "Cascadia Mono", Consolas, monospace';
  const GLYPHS = '!<>-_\\/[]{}=+*^?#%&$@';
  const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const BG = '#0b0d12';
  const pick = (s) => s[(Math.random() * s.length) | 0];

  const revIO = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); revIO.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });

  /* ---- hero: the first picture turns into ASCII and back ---------------------
     Every project has its own transition (data-fx on the hero figure). Each one is
     just an "order" for the character cells: a cell flips when the transition's
     progress passes its order value, and the cells right at the front are drawn hot. */
  const hashN = (x, y) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hashN(xi, yi), b = hashN(xi + 1, yi), c = hashN(xi, yi + 1), d = hashN(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  // (u, v) = cell centre 0..1, (x, y) = cell, (W, H) = picture size in px
  const FX = {
    // Yonex: a scanline sweeps down the court
    scan: { order: (u, v) => v },
    // Tempo: ripples out from the centre, like a stop on a transit map
    ripple: { order: (u, v, x, y, W, H) => Math.hypot((u - 0.5) * W, (v - 0.5) * H), back: true },
    // Kunihiko Morinaga: 8-bit pixel blocks
    pixels: { order: (u, v, x, y) => hashN(x >> 3, y >> 2), edge: 0.06 },
    // Delta Air Lines: a diagonal sweep, like a wing passing
    diagonal: { order: (u, v) => u * 0.65 + v * 0.35 },
    // Metal Rhapsody: columns rain down at different speeds
    rain: { order: (u, v, x) => v * 0.55 + hashN(x, 7) * 0.45, edge: 0.05 },
    // Solving Problems: organic noise, like paper being folded
    noise: { order: (u, v, x, y) => vnoise(x / 16, y / 7) * 0.8 + hashN(x, y) * 0.2, edge: 0.05 },
    // Nordic Runes: a clock sweep around the centre, like a rune wheel
    clock: { order: (u, v, x, y, W, H) => (Math.atan2((v - 0.5) * H, (u - 0.5) * W) / (2 * Math.PI) + 1.25) % 1, back: true },
    // Constructivism: diagonal stripes sweeping in opposite directions
    stripes: { order: (u, v) => { const b = Math.floor((u + v) * 4); const s = (u - v + 1) / 2; return b % 2 ? s : 1 - s; } },
    // Alegria DeLaVida: drives in from the left with a slanted front
    slide: { order: (u, v) => u * 0.82 + (1 - v) * 0.18 },
    // Sabon: typed in, line by line, like a specimen page
    type: { order: (u, v) => (Math.floor(v * 9) + u) / 9, edge: 0.012, time: 1.7 },
    // DIA: kinetic shutters, bands running in alternate directions
    shutters: { order: (u, v) => { const b = Math.floor(v * 9); return b % 2 ? u : 1 - u; } },
    // Album Covers: a square pulse from the centre, like a speaker
    pulse: { order: (u, v, x, y, W, H) => Math.max(Math.abs(u - 0.5) * W, Math.abs(v - 0.5) * H), back: true },
  };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /** the picture as coloured ASCII on an offscreen canvas, cropped like the <img>
      (object-fit: cover, anchored at focus fx, fy) */
  function renderAscii(img, w, h, size, fx = 0.5, fy = 0.5) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `400 ${size}px ${MONO}`;
    const cw = ctx.measureText('MMMMMMMMMM').width / 10, chh = size * 1.18;
    // the grid runs edge to edge: round up, so the last row and column run past the frame and
    // get cut off by it, instead of leaving thin strips of the photo showing at the edges
    const cols = Math.max(1, Math.ceil(w / cw)), rows = Math.max(1, Math.ceil(h / chh));
    const ox = 0, oy = 0;
    const sm = document.createElement('canvas');
    sm.width = cols; sm.height = rows;
    const g = sm.getContext('2d', { willReadFrequently: true });
    const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    g.fillStyle = '#000'; g.fillRect(0, 0, cols, rows);
    g.setTransform(1 / cw, 0, 0, 1 / chh, 0, 0);   // one sample per cell, at the cell's real size
    g.drawImage(img, (w - img.naturalWidth * sc) * fx, (h - img.naturalHeight * sc) * fy, img.naturalWidth * sc, img.naturalHeight * sc);
    const d = g.getImageData(0, 0, cols, rows).data; // throws on file:// (callers fall back)
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'top';
    const buckets = new Map();
    for (let i = 0; i < cols * rows; i++) {
      const R = d[i * 4], G = d[i * 4 + 1], B = d[i * 4 + 2];
      const L = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
      if (L < 0.06) continue;
      const mx = Math.max(R, G, B, 1), t = 255 * (0.45 + 0.55 * L);
      const q = (u) => Math.min(15, Math.round(((u * t) / mx) / 17));
      const key = q(R) * 256 + q(G) * 16 + q(B);
      let list = buckets.get(key);
      if (!list) buckets.set(key, (list = []));
      list.push(i, RAMP[Math.min(RAMP.length - 1, Math.round(L * (RAMP.length - 1)))]);
    }
    for (const [key, list] of buckets) {
      ctx.fillStyle = `rgb(${(key >> 8) * 17},${((key >> 4) & 15) * 17},${(key & 15) * 17})`;
      for (let k = 0; k < list.length; k += 2) {
        const i = list[k];
        ctx.fillText(list[k + 1], ox + (i % cols) * cw, oy + ((i / cols) | 0) * chh + (chh - size) / 2);
      }
    }
    return { canvas: cv, cols, rows, cw, chh, ox, oy, size };
  }

  function heroFx(fig) {
    const img = fig.querySelector('img'), cv = fig.querySelector('.fig-ascii');
    const fx = FX[fig.dataset.fx] || FX.scan;
    const run = () => {
      if (REDUCED) return;
      const r = cv.getBoundingClientRect(), w = r.width, h = r.height;
      if (!w || !h) return;
      let A;
      const [ffx, ffy] = (fig.dataset.focus || '0.5 0.5').split(' ').map(Number);
      try { A = renderAscii(img, w, h, Math.max(6, Math.min(8.5, w / 170)), ffx, ffy); } catch (e) { return; }
      const { cols, rows, cw, chh, ox, oy, size } = A;
      // order of every cell, normalised to 0..1
      const ord = new Float32Array(cols * rows);
      let lo = Infinity, hi = -Infinity;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const o = fx.order((x + 0.5) / cols, (y + 0.5) / rows, x, y, w, h);
        ord[y * cols + x] = o;
        if (o < lo) lo = o;
        if (o > hi) hi = o;
      }
      for (let i = 0; i < ord.length; i++) ord[i] = (ord[i] - lo) / (hi - lo || 1);

      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textBaseline = 'top';
      ctx.font = `400 ${size}px ${MONO}`;
      fig.classList.add('fx-on');

      const E = fx.edge || 0.035, T_IN = fx.time || 1.15, T_HOLD = 0.85, T_OUT = fx.time || 1.15, WAIT = 0.45;
      const start = performance.now();
      const cellX = (x) => ox + x * cw, cellY = (y) => oy + y * chh;

      (function frame(now) {
        const t = (now - start) / 1000;
        let phase, p = 0;
        if (t < WAIT) phase = 'wait';
        else if (t < WAIT + T_IN) { phase = 'in'; p = ease((t - WAIT) / T_IN); }
        else if (t < WAIT + T_IN + T_HOLD) phase = 'hold';
        else if (t < WAIT + T_IN + T_HOLD + T_OUT) { phase = 'out'; p = ease((t - WAIT - T_IN - T_HOLD) / T_OUT); }
        else { fig.classList.remove('fx-on'); fig.classList.add('fx-done'); return; }

        ctx.clearRect(0, 0, w, h);
        if (phase !== 'wait') {
          // the front moves a little past 0..1 so the last cells flip too
          const f = p * (1 + E * 2) - E;
          const front = phase === 'out' && fx.back ? 1 - f : f;
          const isAscii = (o) => phase === 'hold' ? true
            : phase === 'in' ? o < f
            : fx.back ? o < front : o >= f;
          // ASCII cells: copy from the rendered layer, clipped to runs of cells
          const path = new Path2D();
          let any = false;
          for (let y = 0; y < rows; y++) {
            let run = -1;
            for (let x = 0; x <= cols; x++) {
              const on = x < cols && isAscii(ord[y * cols + x]);
              if (on && run < 0) run = x;
              if (!on && run >= 0) { path.rect(cellX(run), cellY(y), (x - run) * cw, chh); run = -1; any = true; }
            }
          }
          if (any) {
            ctx.save();
            ctx.clip(path);
            ctx.drawImage(A.canvas, 0, 0, w, h);
            ctx.restore();
          }
          // the hot front: random glyphs in red, with a few in white
          if (phase === 'in' || phase === 'out') {
            for (let i = 0; i < ord.length; i++) {
              const dlt = phase === 'in' ? f - ord[i] : fx.back ? ord[i] - front : f - ord[i];
              if (dlt < 0 || dlt > E) continue;
              const x = i % cols, y = (i / cols) | 0;
              ctx.fillStyle = BG;
              ctx.fillRect(cellX(x), cellY(y), cw + 0.5, chh + 0.5);
              ctx.fillStyle = Math.random() < 0.18 ? '#ece8e1' : '#e8333a';
              ctx.fillText(pick(GLYPHS), cellX(x), cellY(y) + (chh - size) / 2);
            }
          } else {
            // hold: a slow scanline and a little flicker, so the ASCII feels alive
            const sy = Math.floor(((t - WAIT - T_IN) / T_HOLD) * rows * 1.2);
            for (let k = 0, n = (cols * rows * 0.002) | 0; k < n; k++) {
              const i = (Math.random() * ord.length) | 0;
              ctx.fillStyle = BG;
              ctx.fillRect(cellX(i % cols), cellY((i / cols) | 0), cw + 0.5, chh + 0.5);
              ctx.fillStyle = '#6b7280';
              ctx.fillText(pick(GLYPHS), cellX(i % cols), cellY((i / cols) | 0) + (chh - size) / 2);
            }
            if (sy < rows) {
              ctx.fillStyle = 'rgba(232, 51, 58, 0.35)';
              ctx.fillRect(0, cellY(sy), w, chh);
            }
          }
        }
        requestAnimationFrame(frame);
      })(start);
    };
    if (img.complete && img.naturalWidth) run();
    else img.addEventListener('load', run, { once: true });
  }

  /* ---- text effects --------------------------------------------------------- */
  function scramble(node) {
    if (node._busy || REDUCED) return;
    const final = node.dataset.final || (node.dataset.final = node.textContent);
    node._busy = true;
    let f = 0;
    const iv = setInterval(() => {
      f++;
      let out = '';
      for (let i = 0; i < final.length; i++) out += final[i] === ' ' || i < f / 2 ? final[i] : pick(GLYPHS);
      node.textContent = out;
      if (f / 2 >= final.length) { clearInterval(iv); node.textContent = final; node._busy = false; }
    }, 26);
  }

  function decode(node, dur = 900) {
    if (REDUCED) return;
    const final = node.textContent, start = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - start) / dur), k = Math.floor(p * final.length);
      let out = final.slice(0, k);
      for (let i = k; i < final.length; i++) out += final[i] === ' ' ? ' ' : pick(GLYPHS);
      node.textContent = out;
      if (p < 1) requestAnimationFrame(step); else node.textContent = final;
    })(start);
  }

  /* ---- award marks: the IDA logo drawn in ASCII, like the logo on the home page ---- */
  const awardMark = new Image();
  awardMark.src = '../assets/ida-mark.png?v=6';
  // drawn at its design size (box / shrink), then scaled down, so the smaller mark keeps the same look
  function asciiWord(cv, mark, color, glyph = 2.4, shrink = 0.8) {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height || !mark.naturalWidth) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const w = r.width / shrink, h = r.height / shrink;
    const big = document.createElement('canvas');
    big.width = Math.round(w * dpr); big.height = Math.round(h * dpr);
    const ctx = big.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `400 ${glyph}px ${MONO}`;
    const cw = ctx.measureText('MMMMMMMMMM').width / 10, chh = glyph * 1.08;
    const cols = Math.floor(w / cw), rows = Math.floor(h / chh), S = 4;
    const m = document.createElement('canvas');
    m.width = cols * S; m.height = rows * S;
    const g = m.getContext('2d', { willReadFrequently: true });
    // fit the mark without distorting it (cells are taller than wide)
    const bw = cols * cw, bh = rows * chh;
    const k = Math.min(bw / mark.naturalWidth, bh / mark.naturalHeight);
    const dw = mark.naturalWidth * k, dh = mark.naturalHeight * k;
    g.setTransform(S / cw, 0, 0, S / chh, 0, 0);
    // left-aligned like the label under it; edges snapped onto cell boundaries so the I comes out whole
    g.drawImage(mark, 0, Math.round((bh - dh) / 2 / chh) * chh, dw, dh);
    let d;
    try { d = g.getImageData(0, 0, m.width, m.height).data; } catch (e) { return; }
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    const ox = 0, oy = (h - rows * chh) / 2;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) sum += d[(((y * S + j) * m.width) + x * S + i) * 4 + 3];
      const v = sum / (255 * S * S);
      if (v < 0.5) continue; // solid cells only: clean edges, open gaps inside D and A
      ctx.fillText('#', ox + x * cw, oy + y * chh);
    }
    const out = cv.getContext('2d');
    out.imageSmoothingEnabled = true;
    out.imageSmoothingQuality = 'high';
    out.drawImage(big, 0, 0, cv.width, cv.height);
  }
  const drawAwards = () => $$('.aw-ida[data-word]').forEach((cv) =>
    asciiWord(cv, awardMark, getComputedStyle(cv).color));
  awardMark.onload = drawAwards;
  addEventListener('resize', drawAwards);

  /* ---- init ----------------------------------------------------------------- */
  const start = () => {
    // play each hero's transition once it is properly on screen
    const heroIO = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { heroIO.unobserve(e.target); heroFx(e.target); }
    }, { threshold: 0.3 });
    $$('[data-hero]').forEach((f) => heroIO.observe(f));
    $$('.reveal').forEach((s) => revIO.observe(s));
    $$('[data-decode]').forEach((n) => decode(n));
    drawAwards();
  };
  // wait for the mono font so the ASCII grid measures right
  const fonts = document.fonts
    ? Promise.race([Promise.all([document.fonts.load('100px Anton'), document.fonts.load('12px "JetBrains Mono"')]).catch(() => {}), new Promise((r) => setTimeout(r, 1800))])
    : Promise.resolve();
  fonts.then(start);

  // letters jumbling on hover: off, like on the home page (it was too busy)
  $$('.year').forEach((n) => (n.textContent = new Date().getFullYear()));
})();
