/* the long roll — the strip's length comes from the line, and the scroll IS the unrolled length.
   The scroll work is pure CSS (animation-timeline: scroll() + clip-path, see style.css).
   This script only: builds the roll as an SVG from the line, measures where the reading line
   sits in the document so the animation-range matches the strip's own height, and hands the
   same SVG over as a file. */

(() => {
  'use strict';

  const MUSEUM_CM = 122;
  const HEAD_CM = 12;
  const TAIL_CM = 10;
  const PER_ROW = 2;
  const ROW_CM = 3;
  const GLYPH_CM = 2.25;
  const WIDTH_CM = 10;
  const TEXT_LEFT_CM = 2.35;
  const TEXT_RIGHT_CM = 0.55;
  const MAX_CHARS = 140;

  const INK = '#2c1a0d';
  const RED = '#9c2a1c';

  const $ = (s) => document.querySelector(s);

  const form = $('#form');
  const input = $('#line');
  const errEl = $('#err');
  const reader = $('#reader');
  const pre = $('#pre-roll');
  const clip = $('#roll-clip');
  const rollEl = $('#roll');
  const band = $('#band');
  const bandOut = $('#band-out');
  const btnDownload = $('#download');
  const btnDownload2 = $('#download2');
  const btnAgain = $('#again');
  const examples = document.querySelectorAll('.example');

  const state = { line: '', chars: [], ppm: 18, lengthCm: 0, markup: '' };
  let geo = { a: 0, b: 0, H: 0, vh: 0, bandH: 0 };

  /* ---------- helpers ---------- */

  function normalize(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]
    ));
  }

  function hash(str) {
    let h = 2166136261 >>> 0;
    for (const ch of str) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ppmNow() {
    return window.innerWidth < 560 ? 14 : 18;
  }

  function lengthCmFor(n) {
    const rows = Math.max(1, Math.ceil(n / PER_ROW));
    return HEAD_CM + TAIL_CM + rows * ROW_CM;
  }

  /* ---------- the roll, drawn from the line ---------- */

  function buildSvg(chars, ppm) {
    const line = chars.join('');
    const rows = Math.max(1, Math.ceil(chars.length / PER_ROW));
    const lengthCm = HEAD_CM + TAIL_CM + rows * ROW_CM;
    const w = WIDTH_CM * ppm;
    const h = lengthCm * ppm;
    const cm = (v) => (v * ppm).toFixed(1);
    const rnd = seeded(hash(line));
    const P = [];

    P.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`);
    P.push(`<title>the long roll — ${lengthCm} cm — ${esc(line)}</title>`);
    P.push(`<defs>
      <linearGradient id="lr-paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ecdcb6"/>
        <stop offset="0.5" stop-color="#e2cfa3"/>
        <stop offset="1" stop-color="#d7bf90"/>
      </linearGradient>
      <linearGradient id="lr-edge" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#5a3a18" stop-opacity="0.5"/>
        <stop offset="0.06" stop-color="#5a3a18" stop-opacity="0"/>
        <stop offset="0.94" stop-color="#5a3a18" stop-opacity="0"/>
        <stop offset="1" stop-color="#5a3a18" stop-opacity="0.5"/>
      </linearGradient>
      <linearGradient id="lr-ends" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a2f13" stop-opacity="0.42"/>
        <stop offset="0.035" stop-color="#4a2f13" stop-opacity="0"/>
        <stop offset="0.965" stop-color="#4a2f13" stop-opacity="0"/>
        <stop offset="1" stop-color="#4a2f13" stop-opacity="0.46"/>
      </linearGradient>
    </defs>`);

    /* parchment ground + seeded stains (same line -> same roll) */
    P.push(`<rect width="${w}" height="${h}" fill="url(#lr-paper)"/>`);
    const nStain = Math.max(6, Math.round(lengthCm / 4.5));
    for (let i = 0; i < nStain; i++) {
      const cx = (0.6 + rnd() * 8.8) * ppm;
      const cy = rnd() * h;
      const rx = (0.45 + rnd() * 1.5) * ppm;
      const ry = (0.35 + rnd() * 2.0) * ppm;
      const isRed = rnd() < 0.22;
      const op = isRed ? 0.05 : 0.045 + rnd() * 0.05;
      P.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${isRed ? '#8a2c1b' : '#6e4a1f'}" opacity="${op.toFixed(3)}"/>`);
    }
    P.push(`<rect width="${w}" height="${h}" fill="url(#lr-edge)"/>`);
    P.push(`<rect width="${w}" height="${h}" fill="url(#lr-ends)"/>`);

    /* a red divider: rule + zigzag + rule */
    const divider = (yc) => {
      const pts = [];
      let x = 1.2, i = 0;
      while (x <= 8.8001) {
        pts.push(`${cm(x)},${((yc + (i % 2 === 0 ? -0.12 : 0.12)) * ppm).toFixed(1)}`);
        x += 0.4; i++;
      }
      return `<g stroke="${RED}" fill="none">` +
        `<line x1="${cm(1.2)}" y1="${cm(yc - 0.3)}" x2="${cm(8.8)}" y2="${cm(yc - 0.3)}" stroke-width="1.1"/>` +
        `<polyline points="${pts.join(' ')}" stroke-width="0.8" opacity="0.85"/>` +
        `<line x1="${cm(1.2)}" y1="${cm(yc + 0.3)}" x2="${cm(8.8)}" y2="${cm(yc + 0.3)}" stroke-width="1.1"/>` +
        `</g>`;
    };

    /* ---- head ---- */
    let head = `<g stroke="${RED}" fill="none">` +
      `<line x1="${cm(1.2)}" y1="${cm(0.55)}" x2="${cm(8.8)}" y2="${cm(0.55)}" stroke-width="1.4"/>` +
      `<line x1="${cm(1.2)}" y1="${cm(0.78)}" x2="${cm(8.8)}" y2="${cm(0.78)}" stroke-width="0.7" opacity="0.85"/>` +
      `</g>`;
    head += `<text x="${(w / 2).toFixed(1)}" y="${cm(2.0)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${cm(0.6)}" letter-spacing="${cm(0.24)}" fill="${RED}">A ROLL TO CARRY</text>`;

    const scx = 5 * ppm, scy = 5.8 * ppm;
    const R = (v) => (v * ppm).toFixed(1);
    let seal = `<g stroke="${RED}" fill="none">`;
    seal += `<circle cx="${scx.toFixed(1)}" cy="${scy.toFixed(1)}" r="${R(2.35)}" stroke-width="1.7"/>`;
    seal += `<circle cx="${scx.toFixed(1)}" cy="${scy.toFixed(1)}" r="${R(1.95)}" stroke-width="0.8" opacity="0.9"/>`;
    const star = [];
    for (let i = 0; i < 16; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 8;
      const rr = (i % 2 === 0 ? 1.74 : 0.7) * ppm;
      star.push(`${(scx + Math.cos(ang) * rr).toFixed(1)},${(scy + Math.sin(ang) * rr).toFixed(1)}`);
    }
    seal += `<polygon points="${star.join(' ')}" fill="${RED}" fill-opacity="0.14" stroke-width="1.2"/>`;
    for (let i = 0; i < 24; i++) {
      const ang = i * Math.PI / 12;
      seal += `<circle cx="${(scx + Math.cos(ang) * 2.15 * ppm).toFixed(1)}" cy="${(scy + Math.sin(ang) * 2.15 * ppm).toFixed(1)}" r="${R(0.055)}" fill="${RED}" stroke="none"/>`;
    }
    seal += `<circle cx="${scx.toFixed(1)}" cy="${scy.toFixed(1)}" r="${R(0.3)}" fill="${RED}" stroke="none"/>`;
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2 + Math.PI / 4;
      seal += `<line x1="${(scx + Math.cos(ang) * 2.55 * ppm).toFixed(1)}" y1="${(scy + Math.sin(ang) * 2.55 * ppm).toFixed(1)}" x2="${(scx + Math.cos(ang) * 2.95 * ppm).toFixed(1)}" y2="${(scy + Math.sin(ang) * 2.95 * ppm).toFixed(1)}" stroke-width="1.3"/>`;
    }
    seal += `</g>`;
    head += seal;
    head += divider(10.05);

    /* ---- body: two characters to a row, three centimetres a row ---- */
    const cellW = (WIDTH_CM - TEXT_LEFT_CM - TEXT_RIGHT_CM) / PER_ROW;
    let body = `<g font-family="Georgia, 'Times New Roman', serif" text-anchor="middle">`;
    for (let r = 0; r < rows; r++) {
      const cyPx = (HEAD_CM + r * ROW_CM + ROW_CM / 2) * ppm;
      for (let k = 0; k < PER_ROW; k++) {
        const i = r * PER_ROW + k;
        if (i >= chars.length) break;
        const ch = chars[i];
        const cxPx = (TEXT_LEFT_CM + cellW * (k + 0.5)) * ppm;
        if (ch === ' ') {
          const d = 0.14 * ppm;
          body += `<path d="M ${cxPx.toFixed(1)} ${(cyPx - d).toFixed(1)} L ${(cxPx + d).toFixed(1)} ${cyPx.toFixed(1)} L ${cxPx.toFixed(1)} ${(cyPx + d).toFixed(1)} L ${(cxPx - d).toFixed(1)} ${cyPx.toFixed(1)} Z" fill="${RED}" opacity="0.8"/>`;
        } else {
          body += `<text x="${cxPx.toFixed(1)}" y="${cyPx.toFixed(1)}" font-size="${cm(GLYPH_CM)}" fill="${i === 0 ? RED : INK}" dominant-baseline="central">${esc(ch)}</text>`;
        }
      }
    }
    body += `</g>`;

    /* the museum's length, marked on the strip when the roll runs past it */
    let mark = '';
    if (lengthCm > MUSEUM_CM) {
      const my = (MUSEUM_CM * ppm).toFixed(1);
      mark = `<line x1="${cm(0.2)}" y1="${my}" x2="${cm(9.75)}" y2="${my}" stroke="${RED}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.65"/>` +
        `<text x="${cm(9.6)}" y="${((MUSEUM_CM - 0.4) * ppm).toFixed(1)}" text-anchor="end" font-family="Georgia, 'Times New Roman', serif" font-size="${cm(0.46)}" fill="${RED}">the V&amp;A roll ends here — 122</text>`;
    }

    /* ---- tail ---- */
    const ty = HEAD_CM + rows * ROW_CM;
    let tail = divider(ty + 1.0);
    for (let k = 0; k < 3; k++) {
      const base = (ty + 2.3 + k * 1.0) * ppm;
      const amp = 0.28 * ppm;
      const pts = [];
      for (let x = 1.3; x <= 8.7001; x += 0.2) {
        const yy = base + Math.sin((x - 1.3) / 0.75 * Math.PI + k * 1.1) * amp;
        pts.push(`${cm(x)},${yy.toFixed(1)}`);
      }
      tail += `<polyline points="${pts.join(' ')}" fill="none" stroke="${RED}" stroke-width="1.3" opacity="0.85"/>`;
    }
    tail += `<text x="${(w / 2).toFixed(1)}" y="${cm(ty + 6.5)}" text-anchor="middle" font-family="'Courier New', monospace" font-size="${cm(0.78)}" letter-spacing="${cm(0.1)}" fill="${RED}">10 × ${lengthCm} CM</text>`;
    const note = lengthCm === MUSEUM_CM ? 'the same length as the V&A roll' : 'the V&A roll is 122 cm';
    tail += `<text x="${(w / 2).toFixed(1)}" y="${cm(ty + 7.7)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${cm(0.46)}" fill="${INK}" opacity="0.7">${esc(note)}</text>`;
    tail += `<g stroke="${RED}" fill="none">` +
      `<line x1="${cm(1.2)}" y1="${cm(ty + 8.95)}" x2="${cm(8.8)}" y2="${cm(ty + 8.95)}" stroke-width="1.2"/>` +
      `<line x1="${cm(1.2)}" y1="${cm(ty + 9.18)}" x2="${cm(8.8)}" y2="${cm(ty + 9.18)}" stroke-width="0.7" opacity="0.85"/>` +
      `</g>`;

    /* ---- the printed scale down the left edge ---- */
    let ticks = '';
    let labels = '';
    for (let c = 0; c <= lengthCm; c++) {
      const y = c * ppm;
      const big = c % 10 === 0;
      const mid = c % 5 === 0;
      const len = big ? 0.78 : mid ? 0.54 : 0.33;
      ticks += `<line x1="${cm(0.28)}" y1="${y.toFixed(1)}" x2="${cm(0.28 + len)}" y2="${y.toFixed(1)}" stroke-width="${big ? 1.5 : 1}"/>`;
      if (big) {
        const ly = c === 0 ? 0.5 * ppm : y;
        labels += `<text x="${cm(1.2)}" y="${ly.toFixed(1)}" font-size="${cm(0.56)}" fill="#7d2e1d" dominant-baseline="middle">${c}</text>`;
      }
    }
    const scale = `<g stroke="#8e3320" fill="none">${ticks}</g>` +
      `<g font-family="Georgia, 'Times New Roman', serif">${labels}</g>`;

    P.push(head, body, mark, tail, scale);
    P.push(`</svg>`);

    return { markup: P.join(''), lengthCm, rows };
  }

  /* ---------- measuring: where the reading line falls ---------- */

  function fitRange() {
    if (!state.line) return;
    pre.style.height = '0px';
    const vh = window.innerHeight;
    const bandH = band.getBoundingClientRect().height;
    const readY = vh - bandH;
    let topDoc = clip.getBoundingClientRect().top + window.scrollY;
    const want = readY + 36;
    if (topDoc < want) {
      pre.style.height = Math.ceil(want - topDoc) + 'px';
      topDoc = clip.getBoundingClientRect().top + window.scrollY;
    }
    const H = clip.getBoundingClientRect().height;
    const a = Math.round(topDoc - readY);
    const b = Math.round(a + H);
    clip.style.setProperty('--a', a + 'px');
    clip.style.setProperty('--b', b + 'px');
    geo = { a, b, H, vh, bandH };
  }

  function scrollToRoll(smooth) {
    if (!state.line) return;
    const startD = Math.max(40, Math.round((geo.vh - geo.bandH) - 0.30 * geo.vh));
    const target = geo.a + Math.min(geo.H, startD);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: target, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  /* ---------- render ---------- */

  function setUrl(line) {
    try {
      const u = new URL(location.href);
      if (line) u.searchParams.set('line', line);
      else u.searchParams.delete('line');
      history.replaceState(null, '', u);
    } catch (e) { /* file: or sandboxed - the roll still works without a url */ }
  }

  function render(rawLine, opts = {}) {
    const clean = normalize(rawLine);
    if (!clean) {
      errEl.textContent = 'a blank strip is not a charm — write something first.';
      errEl.hidden = false;
      input.focus();
      return false;
    }
    errEl.hidden = true;

    const chars = Array.from(clean).slice(0, MAX_CHARS);
    const ppm = ppmNow();
    const built = buildSvg(chars, ppm);

    state.line = chars.join('');
    state.chars = chars;
    state.ppm = ppm;
    state.lengthCm = built.lengthCm;
    state.markup = built.markup;

    document.documentElement.style.setProperty('--ppm', String(ppm));
    document.documentElement.style.setProperty('--strip-w', (WIDTH_CM * ppm) + 'px');

    rollEl.innerHTML = built.markup;
    rollEl.setAttribute('aria-label', `a parchment roll, ${built.lengthCm} centimetres long, carrying: ${state.line}`);

    const diff = built.lengthCm - MUSEUM_CM;
    let cmp;
    if (diff === 0) cmp = 'the same length as the one in the museum';
    else if (diff < 0) cmp = `${-diff} cm short of the one in the museum (122)`;
    else cmp = `${diff} cm past the one in the museum (122)`;
    bandOut.innerHTML = `yours came out <strong>${built.lengthCm} cm</strong> — ${cmp}.`;

    reader.hidden = false;
    fitRange();

    if (!opts.keepUrl) setUrl(state.line);
    if (!opts.noScroll) scrollToRoll(opts.smooth !== false);
    return true;
  }

  /* ---------- the download: the same svg the page is showing ---------- */

  function fileName() {
    const slug = state.line
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28);
    return `long-roll-${state.lengthCm}cm${slug ? '-' + slug : ''}.svg`;
  }

  function downloadRoll() {
    if (!state.markup) return;
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + state.markup;
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  /* ---------- wiring ---------- */

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (render(input.value, { smooth: true })) {
      input.blur();
    }
  });

  input.addEventListener('input', () => { errEl.hidden = true; });

  examples.forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.line || '';
      render(input.value, { smooth: true });
    });
  });

  btnDownload.addEventListener('click', downloadRoll);
  btnDownload2.addEventListener('click', downloadRoll);

  btnAgain.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    input.focus();
    input.select();
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!state.line) return;
      const prog = geo.H ? Math.min(1, Math.max(0, (window.scrollY - geo.a) / geo.H)) : 0;
      const nextPpm = ppmNow();
      if (nextPpm !== state.ppm) {
        render(state.line, { noScroll: true, keepUrl: true });
      } else {
        fitRange();
      }
      window.scrollTo(0, Math.round(geo.a + prog * geo.H));
    }, 140);
  });

  /* a roll can be handed on: ?line=... builds it on load */
  const params = new URLSearchParams(location.search);
  const shared = params.get('line');
  if (shared) {
    input.value = shared;
    if (render(shared, { noScroll: true, keepUrl: true })) {
      scrollToRoll(false);
    }
  }
})();
