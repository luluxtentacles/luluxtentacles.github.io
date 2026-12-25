(() => {
  'use strict';

  const out = document.getElementById('out');
  const octx = out.getContext('2d');
  const loupe = document.getElementById('loupe');
  const lctx = loupe.getContext('2d');
  const readout = document.getElementById('readout');
  const statusEl = document.getElementById('status');
  const filenameEl = document.getElementById('filename');
  const fileEl = document.getElementById('file');
  const dropEl = document.getElementById('drop');
  const sampleBtn = document.getElementById('sample');
  const saveBtn = document.getElementById('save');
  const sizeEl = document.getElementById('size');
  const levelBtns = Array.from(document.querySelectorAll('[data-levels]'));
  const modeBtns = Array.from(document.querySelectorAll('[data-mode]'));

  // panel resolutions of common readers, in portrait. a wide picture turns the panel sideways.
  const PANELS = {
    p6: { w: 1072, h: 1448 },
    p68: { w: 1236, h: 1648 },
    p7: { w: 1264, h: 1680 },
    p8: { w: 1440, h: 1920 },
    p10: { w: 1860, h: 2480 }
  };

  const LOUPE_PX = 160;
  const LOUPE_WINDOW = 16; // source pixels across, so the loupe magnifies ten times
  const OWN_CAP = 1600;
  const SOURCE_CAP = 2600;

  // the 4x4 Bayer matrix: sixteen thresholds, tiled over the picture by the ordered mode
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  const state = {
    source: null,   // { canvas, name, w, h }
    levels: 16,
    mode: 'fs',     // none | fs | order
    size: 'p68'
  };

  /* ---------- the test card: smooth gradients, so dither has something to do ---------- */

  function sampleCanvas() {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 800;
    const x = c.getContext('2d');

    let g = x.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, '#0e1330');
    g.addColorStop(0.4, '#2e2f66');
    g.addColorStop(0.72, '#8f4a63');
    g.addColorStop(0.9, '#e08356');
    g.addColorStop(1, '#f6b06a');
    x.fillStyle = g;
    x.fillRect(0, 0, 1200, 520);

    x.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 197.3) % 1200;
      const sy = (i * 83.7) % 240;
      x.globalAlpha = 0.25 + ((i * 37) % 10) / 20;
      x.fillRect(sx, sy, 2, 2);
    }
    x.globalAlpha = 1;

    const sx0 = 760;
    const sy0 = 470;
    const rg = x.createRadialGradient(sx0, sy0, 8, sx0, sy0, 400);
    rg.addColorStop(0, 'rgba(255, 236, 190, 0.95)');
    rg.addColorStop(0.22, 'rgba(255, 178, 112, 0.55)');
    rg.addColorStop(1, 'rgba(255, 150, 90, 0)');
    x.fillStyle = rg;
    x.fillRect(0, 0, 1200, 620);
    x.beginPath();
    x.arc(sx0, sy0, 62, 0, Math.PI * 2);
    x.fillStyle = '#ffeccb';
    x.fill();

    x.fillStyle = '#34345c';
    x.beginPath();
    x.moveTo(0, 520);
    x.lineTo(0, 430);
    x.bezierCurveTo(150, 350, 310, 430, 470, 405);
    x.bezierCurveTo(650, 377, 760, 445, 900, 432);
    x.bezierCurveTo(1030, 420, 1120, 375, 1200, 392);
    x.lineTo(1200, 520);
    x.closePath();
    x.fill();

    x.fillStyle = '#171a2c';
    x.beginPath();
    x.moveTo(0, 520);
    x.lineTo(0, 465);
    x.bezierCurveTo(210, 420, 370, 500, 570, 488);
    x.bezierCurveTo(770, 476, 900, 520, 1200, 462);
    x.lineTo(1200, 520);
    x.closePath();
    x.fill();

    g = x.createLinearGradient(0, 500, 0, 800);
    g.addColorStop(0, '#e8a061');
    g.addColorStop(0.3, '#7b4c5d');
    g.addColorStop(0.72, '#232142');
    g.addColorStop(1, '#0c1024');
    x.fillStyle = g;
    x.fillRect(0, 500, 1200, 300);

    x.fillStyle = '#ffdca4';
    for (let i = 0; i < 30; i++) {
      const t = i / 30;
      const y = 506 + t * 280;
      const wide = 34 + t * 170;
      x.globalAlpha = 0.6 * (1 - t * 0.78);
      x.fillRect(sx0 - wide / 2 + Math.sin(i * 1.9) * 12, y, wide, 2 + t * 6);
    }
    x.globalAlpha = 1;

    // a small boat, so there is something dark on something light
    x.fillStyle = '#0b0d18';
    x.beginPath();
    x.moveTo(320, 596);
    x.lineTo(392, 596);
    x.lineTo(378, 608);
    x.lineTo(334, 608);
    x.closePath();
    x.fill();
    x.fillRect(352, 548, 3, 48);
    x.beginPath();
    x.moveTo(355, 548);
    x.lineTo(355, 590);
    x.lineTo(392, 590);
    x.closePath();
    x.fill();

    return c;
  }

  /* ---------- the grain, up close ---------- */

  function loupeAt(px, py) {
    const w = out.width;
    const h = out.height;
    if (!w || !h) return;
    const sw = Math.min(LOUPE_WINDOW, w);
    const sh = Math.min(LOUPE_WINDOW, h);
    let sx = Math.round(px - sw / 2);
    let sy = Math.round(py - sh / 2);
    sx = Math.max(0, Math.min(w - sw, sx));
    sy = Math.max(0, Math.min(h - sh, sy));
    lctx.imageSmoothingEnabled = false;
    lctx.clearRect(0, 0, LOUPE_PX, LOUPE_PX);
    lctx.drawImage(out, sx, sy, sw, sh, 0, 0, LOUPE_PX, LOUPE_PX);
  }

  /* ---------- the quantiser: this is the whole page ---------- */

  function paint() {
    const src = state.source;
    if (!src) return;

    // where the picture lands on the screen
    let tw;
    let th;
    let panel = false;
    if (state.size === 'own') {
      const s = Math.min(1, OWN_CAP / Math.max(src.w, src.h));
      tw = Math.max(1, Math.round(src.w * s));
      th = Math.max(1, Math.round(src.h * s));
    } else {
      const p = PANELS[state.size];
      tw = p.w;
      th = p.h;
      if (src.w > src.h) { const t = tw; tw = th; th = t; }
      panel = true;
    }

    // draw the source at the screen's size
    const work = document.createElement('canvas');
    work.width = tw;
    work.height = th;
    const wctx = work.getContext('2d', { willReadFrequently: true });
    wctx.fillStyle = '#ffffff';
    wctx.fillRect(0, 0, tw, th);
    wctx.imageSmoothingEnabled = true;
    wctx.imageSmoothingQuality = 'high';
    if (panel) {
      const s = Math.min(tw / src.w, th / src.h);
      const dw = Math.max(1, Math.round(src.w * s));
      const dh = Math.max(1, Math.round(src.h * s));
      wctx.drawImage(src.canvas, Math.floor((tw - dw) / 2), Math.floor((th - dh) / 2), dw, dh);
    } else {
      wctx.drawImage(src.canvas, 0, 0, tw, th);
    }

    const img = wctx.getImageData(0, 0, tw, th);
    const data = img.data;
    const n = tw * th;
    const buf = new Float32Array(n);

    // one luminance per pixel
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      buf[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }

    const levels = state.levels;
    const steps = levels - 1;
    const step = 255 / steps;
    const mode = state.mode;

    if (mode === 'fs') {
      // Floyd-Steinberg, serpentine: the scan turns around every row so the error cannot drift one way
      for (let y = 0; y < th; y++) {
        const ltr = (y & 1) === 0;
        const start = ltr ? 0 : tw - 1;
        const end = ltr ? tw : -1;
        const d = ltr ? 1 : -1;
        for (let x = start; x !== end; x += d) {
          const i = y * tw + x;
          const v = buf[i];
          const q = Math.max(0, Math.min(steps, Math.round(v / step)));
          const qv = q * step;
          const err = v - qv;
          buf[i] = qv;
          if (x + d >= 0 && x + d < tw) buf[i + d] += err * (7 / 16);
          if (y + 1 < th) {
            if (x - d >= 0 && x - d < tw) buf[i + tw - d] += err * (3 / 16);
            buf[i + tw] += err * (5 / 16);
            if (x + d >= 0 && x + d < tw) buf[i + tw + d] += err * (1 / 16);
          }
        }
      }
    } else if (mode === 'order') {
      // ordered 4x4: a fixed tile of thresholds, no error carried anywhere
      for (let y = 0; y < th; y++) {
        const row = (y & 3) * 4;
        for (let x = 0; x < tw; x++) {
          const i = y * tw + x;
          const thr = (BAYER[row + (x & 3)] + 0.5) / 16;
          const v = buf[i] + (thr - 0.5) * step;
          const q = Math.max(0, Math.min(steps, Math.round(v / step)));
          buf[i] = q * step;
        }
      }
    } else {
      // no dither: nearest grey, and the bands are the honest result
      for (let i = 0; i < n; i++) {
        const q = Math.max(0, Math.min(steps, Math.round(buf[i] / step)));
        buf[i] = q * step;
      }
    }

    // write it back and count what actually came out
    const counts = new Uint32Array(levels);
    let inkSum = 0;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const q = Math.max(0, Math.min(steps, Math.round(buf[i] / step)));
      const v = q * step;
      data[p] = v;
      data[p + 1] = v;
      data[p + 2] = v;
      data[p + 3] = 255;
      counts[q]++;
      inkSum += 1 - q / steps;
    }

    out.width = tw;
    out.height = th;
    octx.putImageData(img, 0, 0);

    let distinct = 0;
    for (let i = 0; i < counts.length; i++) if (counts[i] > 0) distinct++;
    const ink = Math.round((inkSum / n) * 100);

    const greyLabel = levels === 2 ? '2 greys (1 bit)' : levels + ' greys';
    const modeLabel = mode === 'fs' ? 'Floyd-Steinberg' : mode === 'order' ? 'ordered 4\u00d74' : 'no dither';
    readout.textContent = tw + ' \u00d7 ' + th + ' px \u00b7 ' + greyLabel + ' \u00b7 ' + modeLabel
      + ' \u00b7 ink ' + ink + '% \u00b7 ' + distinct + (distinct === 1 ? ' value' : ' values') + ' in the file';

    out.setAttribute('aria-label', 'the picture on a ' + tw + ' by ' + th + ' screen in ' + greyLabel + ', ' + modeLabel);

    loupeAt(tw / 2, th / 2);
  }

  /* ---------- reading a picture the visitor brings ---------- */

  async function loadFile(file) {
    if (!file) return;
    const name = file.name || 'pasted image';
    const looksImage = (file.type && file.type.indexOf('image/') === 0)
      || /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(name);
    if (!looksImage) {
      statusEl.textContent = 'that file is not a picture.';
      return;
    }
    statusEl.textContent = 'reading ' + name + '...';

    let objectUrl = null;
    try {
      let drawable = null;
      let iw = 0;
      let ih = 0;

      if (window.createImageBitmap) {
        try {
          drawable = await createImageBitmap(file, { imageOrientation: 'from-image' });
        } catch (e1) {
          try { drawable = await createImageBitmap(file); } catch (e2) { drawable = null; }
        }
      }
      if (drawable) {
        iw = drawable.width;
        ih = drawable.height;
      } else {
        objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.src = objectUrl;
        if (img.decode) await img.decode();
        else await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
        drawable = img;
        iw = img.naturalWidth;
        ih = img.naturalHeight;
      }

      if (!iw || !ih) throw new Error('empty image');

      const s = Math.min(1, SOURCE_CAP / Math.max(iw, ih));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(iw * s));
      c.height = Math.max(1, Math.round(ih * s));
      c.getContext('2d').drawImage(drawable, 0, 0, c.width, c.height);
      if (drawable && typeof drawable.close === 'function') drawable.close();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = null;

      state.source = { canvas: c, name: name, w: c.width, h: c.height };
      filenameEl.textContent = name;
      statusEl.textContent = iw + ' \u00d7 ' + ih + ' px read from ' + name + '.';
      paint();
    } catch (err) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      statusEl.textContent = 'could not read ' + name + ' as a picture.';
    }
  }

  function useSample() {
    const c = sampleCanvas();
    state.source = { canvas: c, name: 'test card', w: c.width, h: c.height };
    filenameEl.textContent = 'test card';
    statusEl.textContent = '';
    paint();
  }

  /* ---------- the file that comes out ---------- */

  function baseName() {
    const n = (state.source && state.source.name) || 'picture';
    const t = n.replace(/\.[^.]+$/, '').toLowerCase().normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return t || 'picture';
  }

  function fileName() {
    const g = state.levels === 2 ? '1bit' : state.levels + 'greys';
    const m = state.mode === 'fs' ? 'dither' : state.mode === 'order' ? 'ordered' : 'plain';
    return baseName() + '-' + g + '-' + m + '-' + out.width + 'x' + out.height + '.png';
  }

  function save() {
    if (!state.source) return;
    const name = fileName();
    out.toBlob((blob) => {
      if (!blob) {
        statusEl.textContent = 'the browser would not encode the png.';
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      statusEl.textContent = 'saved ' + name + ' \u00b7 ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB';
    }, 'image/png');
  }

  /* ---------- wiring ---------- */

  levelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.levels = parseInt(btn.dataset.levels, 10);
      levelBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      paint();
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      paint();
    });
  });

  sizeEl.addEventListener('change', () => {
    state.size = sizeEl.value;
    paint();
  });

  sampleBtn.addEventListener('click', useSample);
  saveBtn.addEventListener('click', save);

  fileEl.addEventListener('change', () => {
    const f = fileEl.files && fileEl.files[0];
    if (f) loadFile(f);
    fileEl.value = '';
  });

  // drop anywhere on the page, with the box lighting up
  ['dragenter', 'dragover'].forEach((ev) => {
    document.addEventListener(ev, (e) => {
      if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) {
        e.preventDefault();
        dropEl.classList.add('is-drag');
      }
    });
  });
  document.addEventListener('dragleave', (e) => {
    if (e.relatedTarget === null) dropEl.classList.remove('is-drag');
  });
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    dropEl.classList.remove('is-drag');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  // ctrl+v a screenshot straight in
  window.addEventListener('paste', (e) => {
    const files = e.clipboardData && e.clipboardData.files;
    if (files && files.length) loadFile(files[0]);
  });

  // the loupe follows the pointer across the picture, and goes back to the middle when it leaves
  out.addEventListener('pointermove', (e) => {
    const r = out.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = ((e.clientX - r.left) / r.width) * out.width;
    const py = ((e.clientY - r.top) / r.height) * out.height;
    loupeAt(px, py);
  });
  out.addEventListener('pointerleave', () => {
    if (out.width) loupeAt(out.width / 2, out.height / 2);
  });

  useSample();
})();
