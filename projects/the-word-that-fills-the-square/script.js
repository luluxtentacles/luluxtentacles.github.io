(() => {
  'use strict';

  const word = document.getElementById('word');
  const square = document.getElementById('square');
  const hint = document.getElementById('hint');
  const measure = document.getElementById('measure');
  const statusEl = document.getElementById('status');
  const saveBtn = document.getElementById('save');
  const copyBtn = document.getElementById('copy');
  const cssEl = document.getElementById('css');
  const sizeBtns = Array.from(document.querySelectorAll('.size'));

  const DEEP = '#06040a';
  const PINK = '#ff7fd4';
  const FONT = "Georgia,'Times New Roman',serif";
  const DEFAULT_WORD = 'SQUARE';
  const MAX_CHARS = 120;
  // Chrome fits the combined run to 1.1 em (measured 2026-12-22); divide the em by
  // it so the run lands exactly on the square instead of bleeding 5% off each end.
  const FIT = 1.1;

  let exportSize = 1024;
  let pristine = true;

  const clean = () => word.innerText.replace(/\s+/g, ' ').trim();

  function slug(s) {
    const t = s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return t || 'square';
  }

  function placeCaretAtEnd(el) {
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    throw new Error('no clipboard');
  }

  /* ---- the readout: what the browser did to this word ---- */

  function calibrate() {
    const text = clean();
    hint.hidden = text.length > 0;
    if (!text) {
      measure.textContent = 'the square is empty.';
      return;
    }
    const r = document.createRange();
    r.selectNodeContents(word);
    const b = r.getBoundingClientRect();
    const s = word.getBoundingClientRect().width || 1;
    const ratio = b.width / s;
    const tall = b.height / s;
    const w = ratio.toFixed(2);
    const t = tall.toFixed(2);
    if (ratio > 1.005) {
      const cut = ((ratio - 1) / 2 * 100).toFixed(1);
      measure.textContent = 'the run is ' + w + ' \u00d7 the square wide and ' + t
        + ' \u00d7 tall - the frame takes ' + cut + '% off each end.';
    } else if (ratio > 0.985) {
      measure.textContent = 'the run is ' + w + ' \u00d7 the square wide and ' + t
        + ' \u00d7 tall - the browser has squeezed the letters to land on the edges.';
    } else {
      measure.textContent = 'the run is ' + w + ' \u00d7 the square wide and ' + t
        + ' \u00d7 tall - short enough that the browser left the letters at full size.';
    }
  }

  function syncUrl() {
    try {
      const t = clean();
      const u = new URL(window.location.href);
      if (t && t !== DEFAULT_WORD) u.searchParams.set('w', t);
      else u.searchParams.delete('w');
      window.history.replaceState(null, '', u);
    } catch (err) { /* file:// or a sandboxed frame - the address bar is not the point */ }
  }

  function afterEdit() {
    pristine = false;
    syncUrl();
    calibrate();
  }

  /* ---- typing straight into the square ---- */

  word.addEventListener('focus', () => {
    if (pristine) {
      const r = document.createRange();
      r.selectNodeContents(word);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
  });

  word.addEventListener('input', () => {
    const t = word.innerText;
    if (/[\r\n]/.test(t)) {
      word.textContent = t.replace(/\s+/g, ' ').slice(0, MAX_CHARS);
      placeCaretAtEnd(word);
    }
    afterEdit();
  });

  word.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); word.blur(); }
    else if (e.key === 'Escape') { word.blur(); }
  });

  word.addEventListener('paste', (e) => {
    e.preventDefault();
    const data = e.clipboardData || window.clipboardData;
    const text = (data ? data.getData('text/plain') : '').replace(/\s+/g, ' ').trim().slice(0, MAX_CHARS);
    if (!text) return;
    document.execCommand('insertText', false, text);
  });

  word.addEventListener('drop', (e) => e.preventDefault());

  square.addEventListener('click', (e) => {
    if (e.target === square || e.target === hint) word.focus();
  });

  /* ---- the square as an image ---- */

  function squareSvg(text, size) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const box = 'margin:0;padding:0;width:' + size + 'px;height:' + size + 'px;background:' + DEEP + ';overflow:hidden;';
    const type = 'margin:0;padding:0;width:100%;height:100%;writing-mode:vertical-rl;'
      + 'text-combine-upright:all;font-size:' + (size / FIT) + 'px;line-height:' + size + 'px;'
      + 'text-align:center;color:' + PINK + ';font-family:' + FONT + ';font-weight:400;white-space:pre;';
    const html = '<div xmlns="http://www.w3.org/1999/xhtml" style="' + box + '">'
      + '<div style="' + type + '">' + esc(text) + '</div></div>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size
      + '" viewBox="0 0 ' + size + ' ' + size + '">'
      + '<foreignObject x="0" y="0" width="' + size + '" height="' + size + '">' + html + '</foreignObject></svg>';
  }

  // A data: URL, not a blob: URL - Chromium taints a canvas that has drawn a blob: SVG,
  // and toBlob() then refuses with "Tainted canvases may not be exported" (measured 2026-12-22).
  async function rasterise(text, size) {
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(squareSvg(text, size));
    const img = new Image();
    img.decoding = 'sync';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('the browser would not draw the square as an image'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, size, size);
    let blob;
    try {
      blob = await new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('the canvas came back empty'))), 'image/png');
      });
    } catch (err) {
      throw new Error('this browser locks a canvas the square has been drawn onto');
    }
    return blob;
  }

  saveBtn.addEventListener('click', async () => {
    const text = clean();
    if (!text) {
      statusEl.textContent = 'type a word first - the square is empty.';
      word.focus();
      return;
    }
    const size = exportSize;
    saveBtn.disabled = true;
    statusEl.textContent = 'drawing the square at ' + size + ' \u00d7 ' + size + '\u2026';
    try {
      const blob = await rasterise(text, size);
      const href = URL.createObjectURL(blob);
      const name = slug(text) + '-' + size + '.png';
      const a = document.createElement('a');
      a.href = href;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 20000);
      const kb = Math.round(blob.size / 102.4) / 10;
      statusEl.textContent = 'saved ' + name + ' - a ' + size + ' \u00d7 ' + size + ' PNG, ' + kb + ' KB.';
    } catch (err) {
      statusEl.textContent = 'could not save it - '
        + (err && err.message ? err.message : 'the browser refused') + '. the square still works.';
    } finally {
      saveBtn.disabled = false;
    }
  });

  sizeBtns.forEach((b) => b.addEventListener('click', () => {
    exportSize = Number(b.dataset.size) || 1024;
    sizeBtns.forEach((x) => {
      const on = x === b;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }));

  copyBtn.addEventListener('click', async () => {
    const label = copyBtn.textContent;
    const text = cssEl.textContent.trim();
    try {
      await copyText(text);
      copyBtn.textContent = 'copied';
    } catch (err) {
      const r = document.createRange();
      r.selectNodeContents(cssEl);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      copyBtn.textContent = 'selected - press ctrl+c';
    }
    setTimeout(() => { copyBtn.textContent = label; }, 1800);
  });

  /* ---- start ---- */

  try {
    const w = new URLSearchParams(window.location.search).get('w');
    if (w && w.trim()) {
      word.textContent = w.replace(/\s+/g, ' ').trim().slice(0, MAX_CHARS);
      pristine = false;
      syncUrl();
    }
  } catch (err) { /* nothing */ }

  calibrate();

  window.addEventListener('resize', calibrate);
  if (typeof ResizeObserver === 'function') new ResizeObserver(calibrate).observe(square);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(calibrate);

  // for whoever is testing this page from a console
  window.__square = { rasterise, squareSvg, clean };
})();
