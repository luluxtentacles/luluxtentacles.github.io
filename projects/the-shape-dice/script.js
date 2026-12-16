/* the shape dice — GLYPHLACE
   ---------------------------------------------------------------------------
   Five dice whose faces are structural marks, not numbers, from entry 034 of
   axayacatl.neocities.org/inventor. A throw lands one face on every die, and
   each face applies one condition to the mark that is ALREADY on the page:

     contour -> thread -> damage -> ink -> lace

   Nothing is replaced wholesale. The word sets the first line (each character
   is 2-3 strokes off a 3x4 lattice, the same character always the same strokes);
   after that every change to the geometry comes out of a face.

   Every throw has a seed. The seed is consumed in a fixed order (5 die rolls,
   then the damage choice, then the lace jitter), so the same word + same seeds
   rebuild the same mark — which is what the record written into the .svg is for.
   --------------------------------------------------------------------------- */

(() => {
'use strict';

const $ = (id) => document.getElementById(id);

/* ============ the five dice ============ */

const DICE = [
  { key: 'contour', label: 'contour', faces: [
    { id: 'capTop',    name: 'cap top',    glyph: '╭─╮' },
    { id: 'cross',     name: 'crossing',   glyph: '╳' },
    { id: 'capBottom', name: 'cap bottom', glyph: '╰─╯' },
    { id: 'roof',      name: 'roof',       glyph: '╱╲' },
    { id: 'spine',     name: 'spine',      glyph: '│' },
    { id: 'loop',      name: 'loop',       glyph: '∞' },
  ]},
  { key: 'thread', label: 'thread', faces: [
    { id: 'h',   name: 'horizontal', glyph: '─' },
    { id: 'v',   name: 'vertical',   glyph: '│' },
    { id: 'bs',  name: 'backslash',  glyph: '╲' },
    { id: 'fs',  name: 'slash',      glyph: '╱' },
    { id: 'x',   name: 'cross',      glyph: '╳' },
    { id: 'dot', name: 'dots',       glyph: '·' },
  ]},
  { key: 'damage', label: 'damage', faces: [
    { id: 'notch',        name: 'NOTCH' },
    { id: 'split',        name: 'SPLIT' },
    { id: 'erasure',      name: 'ERASURE' },
    { id: 'displacement', name: 'DISPLACEMENT' },
    { id: 'duplication',  name: 'DUPLICATION' },
    { id: 'fracture',     name: 'FRACTURE' },
  ]},
  { key: 'ink', label: 'ink', faces: [
    { id: 'outline',      name: 'OUTLINE' },
    { id: 'solid',        name: 'SOLID' },
    { id: 'doubled',      name: 'DOUBLED' },
    { id: 'hollow',       name: 'HOLLOW' },
    { id: 'alternating',  name: 'ALTERNATING' },
    { id: 'disappearing', name: 'DISAPPEARING' },
  ]},
  { key: 'lace', label: 'lace', faces: [
    { id: 'boxed',   name: 'boxed crossing' },
    { id: 'knots',   name: 'double knot' },
    { id: 'lattice', name: 'crossing lattice' },
  ]},
];

/* ============ seeded randomness ============ */

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function rngFrom(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6D2B79F5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============ the starting line: the word, set as a glyph ============ */

const CELL_W = 1;
const CELL_H = 1.4;
const CELL_GAP = 0.26;
const COLS = [0, 0.5, 1];
const ROWS = [0, 0.47, 0.93, CELL_H];

/* Every character gets its own mark out of the same lattice, the same way every
   time — a letterform the dice made up rather than a font. */
function letterStrokes(ch) {
  const rng = rngFrom(hashStr('glyph|' + ch));
  const n = 2 + (rng() < 0.5 ? 0 : 1);
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 24) {
    const kind = Math.floor(rng() * 4);
    let pts = null;
    if (kind === 0) {                       // spine: a column, full or partial height
      const c = COLS[Math.floor(rng() * 3)];
      const a = Math.floor(rng() * 2);
      const b = 2 + Math.floor(rng() * 2);
      pts = [[c, ROWS[a]], [c, ROWS[b]]];
    } else if (kind === 1) {                // bar: a row, one column to another
      const r = ROWS[Math.floor(rng() * 4)];
      const a = Math.floor(rng() * 2);
      const b = a + 1 + Math.floor(rng() * (2 - a));
      pts = [[COLS[a], r], [COLS[b], r]];
    } else if (kind === 2) {                // diagonal between two lattice points
      const ci = Math.floor(rng() * 3);
      const others = COLS.filter((_, i) => i !== ci);
      const c1 = COLS[ci];
      const c2 = others[Math.floor(rng() * 2)];
      const r1 = ROWS[Math.floor(rng() * 2)];
      const r2 = ROWS[2 + Math.floor(rng() * 2)];
      pts = [[c1, r1], [c2, r2]];
    } else {                                // corner: down then across
      const ci = Math.floor(rng() * 3);
      const others = COLS.filter((_, i) => i !== ci);
      const c1 = COLS[ci];
      const c2 = others[Math.floor(rng() * 2)];
      const ri = Math.floor(rng() * 4);
      let rj = Math.floor(rng() * 4);
      if (rj === ri) rj = (ri + 2) % 4;
      pts = [[c1, ROWS[ri]], [c1, ROWS[rj]], [c2, ROWS[rj]]];
    }
    const key = pts.map(p => p[0] + ',' + p[1]).join('|');
    if (out.some(s => s.key === key)) continue;
    out.push({ key, pts });
  }
  return out.map(s => s.pts);
}

function buildGlyph(word) {
  const chars = Array.from(word).filter(c => !/\s/.test(c));
  const strokes = [];
  chars.forEach((ch, i) => {
    const x = i * (CELL_W + CELL_GAP);
    for (const pts of letterStrokes(ch)) {
      strokes.push({ pts: pts.map(([px, py]) => [px + x, py]) });
    }
  });
  return { strokes, ink: 'solid', lace: [] };
}

/* ============ geometry ============ */

function f(v) { return Math.round(v * 100) / 100; }

function pathD(pts) {
  let d = 'M ' + f(pts[0][0]) + ' ' + f(pts[0][1]);
  for (let i = 1; i < pts.length; i++) d += ' L ' + f(pts[i][0]) + ' ' + f(pts[i][1]);
  return d;
}

function bboxOf(strokes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) {
    for (const p of s.pts) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
  }
  if (!isFinite(x0)) return null;
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

function polyLen(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return L;
}

/* the part of a polyline between two fractions of its length */
function slicePoly(pts, t0, t1) {
  const L = polyLen(pts);
  if (L === 0) return [pts[0].slice(), pts[0].slice()];
  const a = L * t0, b = L * t1;
  const out = [];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    const seg = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const s0 = acc, s1 = acc + seg;
    if (seg > 0 && s1 >= a && s0 <= b) {
      const f0 = Math.max(0, (a - s0) / seg);
      const f1 = Math.min(1, (b - s0) / seg);
      if (!out.length) out.push([p[0] + (q[0] - p[0]) * f0, p[1] + (q[1] - p[1]) * f0]);
      out.push([p[0] + (q[0] - p[0]) * f1, p[1] + (q[1] - p[1]) * f1]);
    }
    acc = s1;
  }
  if (out.length < 2) out.push(pts[pts.length - 1].slice());
  return out;
}

function arcPts(cx, cy, r, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/* ============ contour ============ */

function applyContour(st, faceId) {
  const b = bboxOf(st.strokes);
  if (!b) return;
  const add = (pts) => st.strokes.push({ pts });
  const x0 = b.x0 - 0.34, x1 = b.x1 + 0.34;
  const r = 0.3;

  if (faceId === 'capTop') {
    const y = b.y0 - 0.3;
    const pts = [[x0, b.y0 + 0.16], [x0, y + r]];
    pts.push(...arcPts(x0 + r, y + r, r, Math.PI, Math.PI * 1.5));
    pts.push([x1 - r, y]);
    pts.push(...arcPts(x1 - r, y + r, r, Math.PI * 1.5, Math.PI * 2));
    pts.push([x1, b.y0 + 0.16]);
    add(pts);
  } else if (faceId === 'capBottom') {
    const y = b.y1 + 0.3;
    const pts = [[x0, b.y1 - 0.16], [x0, y - r]];
    pts.push(...arcPts(x0 + r, y - r, r, Math.PI, Math.PI * 0.5));
    pts.push([x1 - r, y]);
    pts.push(...arcPts(x1 - r, y - r, r, Math.PI * 0.5, 0));
    pts.push([x1, b.y1 - 0.16]);
    add(pts);
  } else if (faceId === 'cross') {
    add([[b.x0 - 0.12, b.y0 - 0.12], [b.x1 + 0.12, b.y1 + 0.12]]);
    add([[b.x0 - 0.12, b.y1 + 0.12], [b.x1 + 0.12, b.y0 - 0.12]]);
  } else if (faceId === 'roof') {
    add([[x0, b.y0 + 0.05], [b.cx, b.y0 - 0.9], [x1, b.y0 + 0.05]]);
  } else if (faceId === 'spine') {
    add([[b.cx, b.y0 - 0.42], [b.cx, b.y1 + 0.42]]);
  } else if (faceId === 'loop') {
    const a = b.w / 2 + 0.42;
    const vy = b.h + 0.8;
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      pts.push([b.cx + a * Math.cos(t), b.cy + (vy / 2) * Math.sin(2 * t)]);
    }
    add(pts);
  }
}

/* ============ thread ============ */

function applyThread(st, faceId) {
  const b = bboxOf(st.strokes);
  if (!b) return;
  const add = (pts) => st.strokes.push({ pts });
  const ends = [];
  for (const s of st.strokes) ends.push(s.pts[0], s.pts[s.pts.length - 1]);

  if (faceId === 'h') {
    let pL = ends[0], pR = ends[0];
    for (const p of ends) {
      if (p[0] < pL[0]) pL = p;
      if (p[0] > pR[0]) pR = p;
    }
    if (Math.hypot(pR[0] - pL[0], pR[1] - pL[1]) > 0.05) add([pL.slice(), pR.slice()]);
  } else if (faceId === 'v') {
    let pT = ends[0], pB = ends[0];
    for (const p of ends) {
      if (p[1] < pT[1]) pT = p;
      if (p[1] > pB[1]) pB = p;
    }
    if (Math.hypot(pB[0] - pT[0], pB[1] - pT[1]) > 0.05) add([pT.slice(), pB.slice()]);
  } else if (faceId === 'bs') {
    add([[b.x0, b.y0], [b.x1, b.y1]]);
  } else if (faceId === 'fs') {
    add([[b.x0, b.y1], [b.x1, b.y0]]);
  } else if (faceId === 'x') {
    add([[b.x0, b.y0], [b.x1, b.y1]]);
    add([[b.x0, b.y1], [b.x1, b.y0]]);
  } else if (faceId === 'dot') {
    const seen = new Set();
    for (const p of ends) {
      const k = Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100);
      if (seen.has(k)) continue;
      seen.add(k);
      add([[p[0], p[1]], [p[0] + 0.001, p[1]]]);
    }
  }
}

/* ============ damage ============ */

function longestIndex(S) {
  let best = -1, bl = -1;
  for (let i = 0; i < S.length; i++) {
    const l = polyLen(S[i].pts);
    if (l > bl) { bl = l; best = i; }
  }
  return best;
}

function damageOp(faceId, st, rng) {
  const S = st.strokes;
  if (!S.length) return;

  if (faceId === 'notch') {
    const i = longestIndex(S);
    const pts = S[i].pts;
    if (polyLen(pts) < 0.3) return;
    const cut = 0.28 + rng() * 0.14;
    const keep = slicePoly(pts, 0, 1 - cut);
    if (keep.length >= 2) S[i] = { pts: keep };
  } else if (faceId === 'split') {
    const i = longestIndex(S);
    const pts = S[i].pts;
    const L = polyLen(pts);
    if (L < 0.3) return;
    const g = Math.min(0.2 / L, 0.18);
    const a = slicePoly(pts, 0, 0.5 - g / 2);
    const b = slicePoly(pts, 0.5 + g / 2, 1);
    S.splice(i, 1, { pts: a }, { pts: b });
  } else if (faceId === 'erasure') {
    const i = Math.floor(rng() * S.length);
    S.splice(i, 1);
  } else if (faceId === 'displacement') {
    const i = Math.floor(rng() * S.length);
    const dx = (rng() * 2 - 1) * 0.38;
    const dy = (rng() * 2 - 1) * 0.38;
    S[i] = { pts: S[i].pts.map(([x, y]) => [x + dx, y + dy]) };
  } else if (faceId === 'duplication') {
    const i = Math.floor(rng() * S.length);
    const dx = 0.14 + rng() * 0.1;
    const dy = -(0.14 + rng() * 0.1);
    S.push({ pts: S[i].pts.map(([x, y]) => [x + dx, y + dy]) });
  } else if (faceId === 'fracture') {
    const next = [];
    for (const s of S) {
      const L = polyLen(s.pts);
      if (L < 0.4) { next.push(s); continue; }
      for (let k = 0; k < 3; k++) {
        const t0 = k / 3 + 0.035;
        const t1 = (k + 1) / 3 - 0.035;
        const piece = slicePoly(s.pts, t0, t1);
        const jx = (rng() * 2 - 1) * 0.06;
        const jy = (rng() * 2 - 1) * 0.06;
        next.push({ pts: piece.map(([x, y]) => [x + jx, y + jy]) });
      }
    }
    st.strokes = next;
  }
}

/* ============ one throw ============ */

function applyThrow(st, seed) {
  const rng = rngFrom(seed);

  // the five dice, in a fixed order: the seed is consumed dice first, then the
  // damage choice, then the lace jitter — same order on replay, every time.
  const faces = {};
  for (const die of DICE) faces[die.key] = Math.floor(rng() * die.faces.length);

  applyContour(st, DICE[0].faces[faces.contour].id);
  applyThread(st, DICE[1].faces[faces.thread].id);
  damageOp(DICE[2].faces[faces.damage].id, st, rng);
  st.ink = DICE[3].faces[faces.ink].id;

  const b = bboxOf(st.strokes) || { x0: 0, y0: 0, x1: 2, y1: 2.8 };
  st.lace.push({ face: DICE[4].faces[faces.lace].id, box: { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 } });

  return { seed, faces };
}

/* ============ drawing ============ */

const INK = '#f2e7d0';
const BG = '#0a0810';
const ROSE = '#d98bbd';

function inkMarkup(d, ink) {
  switch (ink) {
    case 'outline':
      return `<path d="${d}" stroke="${INK}" stroke-width="0.16"/><path d="${d}" stroke="${BG}" stroke-width="0.072"/>`;
    case 'doubled':
      return `<path d="${d}" stroke="${INK}" stroke-width="0.075"/><path d="${d}" stroke="${INK}" stroke-width="0.075" transform="translate(0.06 0.06)"/>`;
    case 'hollow':
      return `<path d="${d}" stroke="${BG}" stroke-width="0.30"/><path d="${d}" stroke="${INK}" stroke-width="0.20"/><path d="${d}" stroke="${BG}" stroke-width="0.096"/>`;
    case 'alternating':
      return `<path d="${d}" stroke="${INK}" stroke-width="0.09" stroke-dasharray="0.17 0.11"/>`;
    case 'disappearing':
      return `<path d="${d}" stroke="${INK}" stroke-width="0.09" stroke-dasharray="0.05 0.18" opacity="0.62"/>`;
    default:
      return `<path d="${d}" stroke="${INK}" stroke-width="0.09"/>`;
  }
}

function roundRectPath(x, y, w, h, r) {
  return `M ${f(x + r)} ${f(y)} L ${f(x + w - r)} ${f(y)} Q ${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)} ` +
    `L ${f(x + w)} ${f(y + h - r)} Q ${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)} ` +
    `L ${f(x + r)} ${f(y + h)} Q ${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)} ` +
    `L ${f(x)} ${f(y + r)} Q ${f(x)} ${f(y)} ${f(x + r)} ${f(y)} Z`;
}

function linePath(x1, y1, x2, y2) {
  return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)}`;
}

function laceMarkup(l) {
  const b = l.box;
  const w = b.x1 - b.x0, h = b.y1 - b.y0;
  const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
  let paths = [];
  if (l.face === 'boxed') {
    paths.push(roundRectPath(b.x0 - 0.38, b.y0 - 0.38, w + 0.76, h + 0.76, 0.24));
    paths.push(linePath(b.x0 - 0.1, b.y0 - 0.1, b.x1 + 0.1, b.y1 + 0.1));
    paths.push(linePath(b.x0 - 0.1, b.y1 + 0.1, b.x1 + 0.1, b.y0 - 0.1));
  } else if (l.face === 'knots') {
    const s = 0.55;
    const y = b.y0 - 0.62;
    paths.push(roundRectPath(b.x0 - 0.3, y, s, s, 0.14));
    paths.push(roundRectPath(b.x1 + 0.3 - s, y, s, s, 0.14));
    paths.push(linePath(b.x0 - 0.3 + s, y + s, b.x1 + 0.3 - s, b.y0 + 0.18));
    paths.push(linePath(b.x0 - 0.3 + s, b.y0 + 0.18, b.x1 + 0.3 - s, y + s));
  } else {
    paths.push(linePath(b.x0 - 0.38, b.y0 - 0.38, b.x1 + 0.38, b.y1 + 0.38));
    paths.push(linePath(b.x0 - 0.38, b.y1 + 0.38, b.x1 + 0.38, b.y0 - 0.38));
    paths.push(`M ${f(b.x0 - 0.38)} ${f(my)} L ${f(mx)} ${f(b.y0 - 0.38)} L ${f(b.x1 + 0.38)} ${f(my)} L ${f(mx)} ${f(b.y1 + 0.38)} Z`);
  }
  return paths.map(d => `<path d="${d}" stroke-width="0.04" opacity="0.55"/>`).join('');
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function faceName(di, idx) { return DICE[di].faces[idx].name; }

function recordText(word, recs) {
  const parts = recs.map((r, i) => {
    const fc = r.faces;
    return `throw ${i + 1} seed ${r.seed}: contour ${faceName(0, fc.contour)}; thread ${faceName(1, fc.thread)}; ` +
      `damage ${faceName(2, fc.damage)}; ink ${faceName(3, fc.ink)}; lace ${faceName(4, fc.lace)}`;
  });
  const n = recs.length;
  return `word "${word}" - ${n} throw${n === 1 ? '' : 's'} - ` + parts.join(' | ');
}

function buildSVG(st, recs, word) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y) => {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  };
  for (const s of st.strokes) for (const p of s.pts) add(p[0], p[1]);
  for (const l of st.lace) {
    add(l.box.x0 - 0.45, l.box.y0 - 0.72);
    add(l.box.x1 + 0.45, l.box.y1 + 0.45);
  }
  if (!isFinite(x0)) { x0 = 0; y0 = 0; x1 = 3; y1 = 3; }

  const pad = 0.7;
  let vx = x0 - pad, vy = y0 - pad;
  let vw = (x1 - x0) + pad * 2, vh = (y1 - y0) + pad * 2;
  if (vw < 5.4) { vx -= (5.4 - vw) / 2; vw = 5.4; }
  if (vh < 5.4) { vy -= (5.4 - vh) / 2; vh = 5.4; }

  const desc = recordText(word, recs);
  const meta = JSON.stringify({
    word,
    throws: recs.map(r => ({
      seed: r.seed,
      contour: faceName(0, r.faces.contour),
      thread: faceName(1, r.faces.thread),
      damage: faceName(2, r.faces.damage),
      ink: faceName(3, r.faces.ink),
      lace: faceName(4, r.faces.lace),
    })),
  });

  let body = `<rect x="${f(vx)}" y="${f(vy)}" width="${f(vw)}" height="${f(vh)}" fill="${BG}"/>`;

  if (st.lace.length) {
    body += `<g fill="none" stroke="${ROSE}" stroke-linecap="round" stroke-linejoin="round">`;
    for (const l of st.lace) body += laceMarkup(l);
    body += `</g>`;
  }

  body += `<g fill="none" stroke-linecap="round" stroke-linejoin="round">`;
  for (const s of st.strokes) body += inkMarkup(pathD(s.pts), st.ink);
  body += `</g>`;

  const label = `a mark made from the word ${word} and ${recs.length} throw${recs.length === 1 ? '' : 's'} of the shape dice`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(vx)} ${f(vy)} ${f(vw)} ${f(vh)}" role="img" aria-label="${esc(label)}">` +
    `<title>${esc(word)} — shape dice</title>` +
    `<desc>${esc(desc)}</desc>` +
    `<metadata>${esc(meta)}</metadata>` +
    body + `</svg>`;
}

/* ============ the page ============ */

const form = $('form');
const wordInput = $('word');
const errEl = $('err');
const board = $('board');
const mark = $('mark');
const tray = $('tray');
const btnThrow = $('throw');
const btnDownload = $('download');
const btnDownload2 = $('download2');
const btnReset = $('reset');
const btnAgain = $('again');
const recordEl = $('record');
const examples = Array.from(document.querySelectorAll('.example'));

const state = { word: '', glyph: null, throws: [] };

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function buildTray() {
  tray.innerHTML = '';
  for (const die of DICE) {
    const card = document.createElement('div');
    card.className = 'die';
    card.innerHTML = `<span class="die-label">${die.label}</span>` +
      `<span class="die-face">—</span>` +
      `<span class="die-name"></span>`;
    tray.appendChild(card);
  }
}

function setDie(di, faceObj) {
  const card = tray.children[di];
  if (!card) return;
  const faceEl = card.querySelector('.die-face');
  const nameEl = card.querySelector('.die-name');
  if (!faceObj) {
    faceEl.textContent = '—';
    faceEl.classList.remove('word');
    nameEl.textContent = '';
    return;
  }
  if (faceObj.glyph) {
    faceEl.textContent = faceObj.glyph;
    faceEl.classList.remove('word');
    nameEl.textContent = faceObj.name;
  } else {
    faceEl.textContent = faceObj.name;
    faceEl.classList.add('word');
    nameEl.textContent = '';
  }
}

function setDiceFromRecord(rec) {
  DICE.forEach((die, di) => setDie(di, die.faces[rec.faces[die.key]]));
}

function faceDisplay(di, idx) {
  const fo = DICE[di].faces[idx];
  return fo.glyph || fo.name;
}

function drawRecord() {
  recordEl.innerHTML = '';
  state.throws.forEach((r, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="t-n">throw ${String(i + 1).padStart(2, '0')}</span>` +
      `<span class="t-seed">seed ${r.seed}</span>` +
      DICE.map((die, di) => `<span class="t-face"><em>${die.label}</em> ${esc(faceDisplay(di, r.faces[die.key]))}</span>`).join('');
    recordEl.appendChild(li);
  });
}

function setUrl() {
  const u = new URL(location.href);
  if (!state.word) {
    u.search = '';
  } else {
    u.searchParams.set('w', state.word);
    u.searchParams.set('t', state.throws.map(r => r.seed).join('.'));
  }
  history.replaceState(null, '', u);
}

function draw() {
  mark.innerHTML = buildSVG(state.glyph, state.throws, state.word);
  drawRecord();
  setUrl();
}

function lay(word, opts = {}) {
  const clean = word.trim().replace(/\s+/g, ' ');
  const chars = Array.from(clean).filter(c => !/\s/.test(c));
  if (!chars.length) {
    errEl.textContent = 'the dice need a line to work on — type a word first.';
    errEl.hidden = false;
    return false;
  }
  errEl.hidden = true;
  state.word = clean;
  state.glyph = buildGlyph(clean);
  state.throws = [];
  board.hidden = false;
  buildTray();
  draw();
  if (!opts.silent) {
    const top = board.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top, behavior: reduceMotion() ? 'auto' : 'smooth' });
  }
  return true;
}

function rollTo(rec, done) {
  const finalFaces = DICE.map((die, di) => die.faces[rec.faces[die.key]]);
  if (reduceMotion()) {
    finalFaces.forEach((fo, di) => setDie(di, fo));
    done();
    return;
  }
  let step = 0;
  const total = 7;
  const timer = setInterval(() => {
    step++;
    if (step >= total) {
      clearInterval(timer);
      finalFaces.forEach((fo, di) => setDie(di, fo));
      done();
      return;
    }
    DICE.forEach((die, di) => setDie(di, die.faces[Math.floor(Math.random() * die.faces.length)]));
  }, 66);
}

function doThrow() {
  if (!state.glyph || btnThrow.disabled) return;
  btnThrow.disabled = true;
  const seed = Math.floor(Math.random() * 900000) + 100000;
  const rec = applyThrow(state.glyph, seed);
  state.throws.push(rec);
  rollTo(rec, () => {
    draw();
    btnThrow.disabled = false;
    btnThrow.focus();
  });
}

function fileName() {
  const slug = state.word
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'mark';
  const n = state.throws.length;
  return `shape-dice-${slug}-${n}throw${n === 1 ? '' : 's'}.svg`;
}

function download() {
  if (!state.glyph) return;
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + buildSVG(state.glyph, state.throws, state.word);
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

function backToTop() {
  window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  wordInput.focus();
  wordInput.select();
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  lay(wordInput.value);
});

wordInput.addEventListener('input', () => { errEl.hidden = true; });

examples.forEach((btn) => {
  btn.addEventListener('click', () => {
    wordInput.value = btn.dataset.word || '';
    lay(wordInput.value);
  });
});

btnThrow.addEventListener('click', doThrow);
btnDownload.addEventListener('click', download);
btnDownload2.addEventListener('click', download);
btnReset.addEventListener('click', backToTop);
btnAgain.addEventListener('click', backToTop);

/* ---------- a mark can arrive by link: ?w=word&t=seed.seed ---------- */

(function boot() {
  buildTray();
  const params = new URLSearchParams(location.search);
  const w = params.get('w');
  if (!w) return;
  wordInput.value = w;
  if (!lay(w, { silent: true })) return;
  const t = params.get('t') || '';
  const seeds = t.split('.')
    .map(s => Number(s))
    .filter(n => Number.isInteger(n) && n > 0)
    .slice(0, 48);
  if (!seeds.length) return;
  for (const seed of seeds) state.throws.push(applyThrow(state.glyph, seed));
  setDiceFromRecord(state.throws[state.throws.length - 1]);
  draw();
})();

})();
