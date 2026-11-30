import { GIFEncoder, quantize, applyPalette } from "./vendor/gifenc.esm.js";

/* ---------- state: one object, render is a function of it ---------- */
const S = {
  photo: null,      // {data:Uint8ClampedArray, w, h} downscaled source
  field: null,      // Float32Array ignition times (seconds) per pixel
  maxT: 0,          // last ignition time
  seed: (Math.random() * 0xffffffff) >>> 0,
  wind: 0.35,       // 0..1, how much the fire rises
  pace: 1.0,        // multiplier on burn speed
  ign: { x: 0, y: 0 },
  clock: 0,         // seconds since ignition
  playing: false,
  lastTs: 0,
  loaded: false,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
};
const FRONT = 0.38;  // seconds a pixel spends visibly burning
const CHAR  = 0.85;  // seconds it spends charring before it is gone
const LIVE_MAX = 640;

const cvs = document.getElementById("fire");
const ctx = cvs.getContext("2d", { willReadFrequently: true });
const whisper = document.getElementById("whisper");
const btnFile = document.getElementById("file");
const btnIgnite = document.getElementById("ignite");
const btnResigil = document.getElementById("resigil");
const btnSave = document.getElementById("save");
const windEl = document.getElementById("wind");
const paceEl = document.getElementById("pace");

/* ---------- seeded value-noise fbm ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise(seed) {
  const rnd = mulberry32(seed);
  const P = 256, perm = new Uint8Array(P * 2), vals = new Float32Array(P * P);
  for (let i = 0; i < P; i++) perm[i] = i;
  for (let i = P - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < P; i++) perm[i + P] = perm[i];
  for (let i = 0; i < P * P; i++) vals[i] = rnd();
  const at = (x, y) => vals[((y & 255) << 8) | (x & 255)];
  const fade = t => t * t * (3 - 2 * t);
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = fade(x - xi), yf = fade(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a + (a - b - c + d) * xf) * yf;
  }
  return function fbm(x, y) {
    return 0.6 * n2(x, y) + 0.28 * n2(x * 2.1, y * 2.1) + 0.12 * n2(x * 4.3, y * 4.3);
  };
}

/* ---------- the ignition-time field: where you light it decides everything ---------- */
function buildField() {
  const { w, h } = S.photo;
  const fbm = makeNoise(S.seed);
  const f = new Float32Array(w * h);
  const ix = S.ign.x, iy = S.ign.y;
  let mx = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - ix, dy = y - iy;
      const d = Math.hypot(dx, dy);
      // flames rise: pixels above the ignition point catch sooner as wind grows
      const rise = dy < 0 ? -dy / (d || 1) : 0;
      const lean = 1 - S.wind * 0.75 * rise;
      const rough = 60 * (fbm(x * 0.02, y * 0.02) - 0.35);
      const t = Math.max(0, (d * lean + rough) / S.pace / 55);
      f[y * w + x] = t;
      if (t > mx) mx = t;
    }
  }
  S.field = f;
  S.maxT = mx;
}

/* ---------- one render function of (T) ---------- */
function render(T, c2d, W, H, scale = 1) {
  const img = c2d.createImageData(W, H);
  const out = img.data;
  const { data: src, w, h } = S.photo;
  const f = S.field;
  const fbm = S.reduced ? null : makeNoise(S.seed ^ 0x9e3779b9);
  const end = S.maxT + FRONT + CHAR;
  for (let Y = 0; Y < H; Y++) {
    const y = Math.min(h - 1, (Y / scale) | 0);
    for (let X = 0; X < W; X++) {
      const x = Math.min(w - 1, (X / scale) | 0);
      const i = y * w + x;
      const t = f[i];
      const o = (Y * W + X) * 4;
      if (T >= end) { out[o + 3] = 0; continue; }          // all ash, all gone
      const so = i * 4;
      const r = src[so], g = src[so + 1], b = src[so + 2];
      if (T < t) {                                          // intact
        out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255;
      } else if (T < t + FRONT) {                           // burning front
        const k = (T - t) / FRONT;                          // 0 fresh flame .. 1 dying
        const flick = fbm ? 0.75 + 0.5 * fbm(x * 0.12, y * 0.12 + T * 5) : 1;
        const heat = (1 - k) * flick;
        // white-hot -> yellow -> orange -> deep red as the front passes
        const rr = Math.min(255, 255 * (0.55 + 0.9 * heat));
        const gg = Math.min(255, 255 * (0.10 + 1.15 * heat * heat + 0.25 * heat));
        const bb = Math.min(255, 255 * (0.55 * heat * heat * heat));
        const mix = 0.35;                                   // the photo ghosting through the flame
        out[o]     = rr * (1 - mix) + r * mix * (1 - k * 0.5);
        out[o + 1] = gg * (1 - mix) + g * mix * (1 - k * 0.5);
        out[o + 2] = bb * (1 - mix) + b * mix * (1 - k * 0.5);
        out[o + 3] = 255;
      } else if (T < t + FRONT + CHAR) {                    // charring, then gone
        const k = (T - t - FRONT) / CHAR;
        const d = 1 - k;
        out[o]     = r * d * d;
        out[o + 1] = g * d * d;
        out[o + 2] = b * d * d;
        out[o + 3] = 255;
      } else {                                              // gone
        out[o + 3] = 0;
      }
    }
  }
  c2d.putImageData(img, 0, 0);
}

function drawIdle() {
  ctx.fillStyle = "#0b0906";
  ctx.fillRect(0, 0, cvs.width, cvs.height);
  ctx.fillStyle = "#8a7f70";
  ctx.font = "16px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("load a picture of the thing", cvs.width / 2, cvs.height / 2 - 10);
  ctx.fillText("then put the flame where the working starts", cvs.width / 2, cvs.height / 2 + 16);
}

/* ---------- live loop ---------- */
function frame(ts) {
  if (!S.playing) return;
  const dt = Math.min(0.05, (ts - S.lastTs) / 1000);
  S.lastTs = ts;
  S.clock += dt;
  if (S.clock > S.maxT + FRONT + CHAR) { S.playing = false; setStatus("it is ash. new sigil re-lights it differently."); }
  render(S.clock, ctx, cvs.width, cvs.height);
  requestAnimationFrame(frame);
}
function light() {
  if (!S.loaded) return;
  S.clock = 0; S.playing = true;
  requestAnimationFrame(ts => { S.lastTs = ts; frame(ts); });
}
function setStatus(t) { whisper.textContent = t; }

/* ---------- loading a picture ---------- */
function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.onload = () => {
    URL.revokeObjectURL(url);
    const s = Math.min(1, LIVE_MAX / Math.max(im.width, im.height));
    const w = Math.max(1, Math.round(im.width * s));
    const h = Math.max(1, Math.round(im.height * s));
    const off = new OffscreenCanvas(w, h);
    off.getContext("2d").drawImage(im, 0, 0, w, h);
    S.photo = { data: off.getContext("2d").getImageData(0, 0, w, h).data, w, h };
    S.ign = { x: w >> 1, y: h >> 1 };
    S.loaded = true;
    cvs.width = w; cvs.height = h;
    buildField();
    render(0, ctx, w, h);
    for (const b of [btnIgnite, btnResigil, btnSave]) b.disabled = false;
    setStatus("click the picture to move the flame, then light it");
  };
  im.onerror = () => setStatus("that would not load. try another picture.");
  im.src = url;
}

/* ---------- wiring ---------- */
btnFile.addEventListener("change", e => { if (e.target.files[0]) loadPhoto(e.target.files[0]); });
cvs.addEventListener("dragover", e => e.preventDefault());
cvs.addEventListener("drop", e => {
  e.preventDefault();
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (f && f.type.startsWith("image/")) loadPhoto(f);
});
function igniteAt(clientX, clientY) {
  if (!S.loaded) return;
  const r = cvs.getBoundingClientRect();
  const x = Math.max(0, Math.min(S.photo.w - 1, Math.round((clientX - r.left) / r.width * S.photo.w)));
  const y = Math.max(0, Math.min(S.photo.h - 1, Math.round((clientY - r.top) / r.height * S.photo.h)));
  S.ign = { x, y };
  buildField();
  light();
  setStatus("burning from where you set the flame");
}
cvs.addEventListener("pointerdown", e => { cvs.setPointerCapture(e.pointerId); igniteAt(e.clientX, e.clientY); });
cvs.addEventListener("keydown", e => {
  if (!S.loaded) return;
  const step = e.shiftKey ? 1 : 10;
  let moved = true;
  if (e.key === "ArrowLeft") S.ign.x = Math.max(0, S.ign.x - step);
  else if (e.key === "ArrowRight") S.ign.x = Math.min(S.photo.w - 1, S.ign.x + step);
  else if (e.key === "ArrowUp") S.ign.y = Math.max(0, S.ign.y - step);
  else if (e.key === "ArrowDown") S.ign.y = Math.min(S.photo.h - 1, S.ign.y + step);
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); buildField(); light(); return; }
  else moved = false;
  if (moved) { e.preventDefault(); buildField(); render(0, ctx, cvs.width, cvs.height); setStatus("flame moved — light it"); }
});
btnIgnite.addEventListener("click", () => { buildField(); light(); });
btnResigil.addEventListener("click", () => {
  S.seed = (Math.random() * 0xffffffff) >>> 0;
  buildField(); light();
  setStatus("new sigil drawn — the same fire, a different shape");
});
windEl.addEventListener("input", () => {
  S.wind = windEl.value / 100;
  if (S.loaded) { buildField(); if (!S.playing) render(0, ctx, cvs.width, cvs.height); }
});
paceEl.addEventListener("input", () => {
  S.pace = paceEl.value / 100;
  if (S.loaded) { buildField(); if (!S.playing) render(0, ctx, cvs.width, cvs.height); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) S.playing = false; });

/* ---------- the gif: same render function, offline, fixed dt ---------- */
btnSave.addEventListener("click", () => {
  if (!S.loaded) return;
  btnSave.disabled = true;
  setStatus("rendering the burn…");
  setTimeout(() => {
    try { encodeGif(); setStatus("saved. throw it at someone."); }
    catch (err) { console.error(err); setStatus("the gif refused to form — see the console."); }
    btnSave.disabled = false;
  }, 30);
});

function encodeGif() {
  const GW = 320;
  const s = GW / S.photo.w;
  const GH = Math.max(1, Math.round(S.photo.h * s));
  const off = new OffscreenCanvas(GW, GH);
  const g2d = off.getContext("2d", { willReadFrequently: true });

  // offline replay: fixed dt, capped frame count
  const total = S.maxT + FRONT + CHAR;
  const MAXF = 64;
  const dt = Math.max(0.07, total / MAXF);
  const n = Math.min(MAXF, Math.ceil(total / dt) + 1);

  // palette from three sampled moments: before, mid-burn, late burn
  const sampleTs = [0, total * 0.35, total * 0.7];
  const sampleData = sampleTs.map(t => { render(t, g2d, GW, GH, s); return g2d.getImageData(0, 0, GW, GH).data; });
  const joined = new Uint8ClampedArray(sampleData.reduce((a, d) => a + d.length, 0));
  let p = 0; for (const d of sampleData) { joined.set(d, p); p += d.length; }
  const palette = quantize(joined, 255, { format: "rgb565" });
  palette.push([0, 0, 0]);                    // index 255 = transparent (the ash)
  const TRANS = 255;

  const enc = GIFEncoder();
  for (let i = 0; i < n; i++) {
    const t = Math.min(total, i * dt);
    render(t, g2d, GW, GH, s);
    const rgba = g2d.getImageData(0, 0, GW, GH).data;
    const idx = applyPalette(rgba, palette, "rgb565");
    // burned-away pixels -> transparent index; gifenc maps alpha 0 to a color otherwise
    const gh = GH, gw = GW;
    for (let k = 0; k < gw * gh; k++) {
      if (rgba[k * 4 + 3] === 0) idx[k] = TRANS;
    }
    enc.writeFrame(idx, gw, gh, {
      palette, first: i === 0, transparent: true, transparentIndex: TRANS,
      delay: Math.round(dt * 1000), repeat: 0, dispose: 2,
    });
  }
  enc.finish();
  const blob = new Blob([enc.bytes()], { type: "image/gif" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "hexfire.gif";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- first paint ---------- */
drawIdle();
