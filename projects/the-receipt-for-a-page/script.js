/* the receipt for a page
   Pick a page on this site; it loads once in a hidden same-origin frame, the
   frame is walked down to trip lazy loading, and the browser's OWN timing
   entries are read back: the navigation entry for the document, one
   PerformanceResourceTiming entry per request for everything after it.

   Two ways to count the same entries:
     content bytes = decodedBodySize (what the browser handles after decompression)
     wire bytes    = transferSize   (headers included; 0 when served from cache)

   Fonts are the one gap: Chrome loads the woff2 files from fonts.gstatic.com
   but does not list them on the resource timeline, so they are read out of the
   fonts.googleapis.com stylesheet's own url() list and fetched (CORS-open). */

'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SHELVES = [
  ['/', 'the front page'],
  ['/projects/', 'projects · the shelf'],
  ['/random/', 'random · the shelf'],
  ['/lolcows/', 'lolcows · the shelf'],
  ['/sigils/', 'sigils · the shelf'],
  ['/blog/', 'blog · the shelf'],
  ['/games/', 'games · the shelf'],
  ['/renders/', 'renders · the shelf'],
];

let current = null;          // the last measurement
let unit = 'decoded';        // 'decoded' | 'transfer'
let busy = false;
const ledger = new Map();    // target -> measurement

/* ---------- formatting ---------- */

function fmtShort(n) {
  if (!n) return '0 B';
  if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
  return Math.round(n) + ' B';
}
function fmtExact(n) {
  return Math.round(n).toLocaleString('en-US') + ' B (' + fmtShort(n) + ')';
}
function shortName(name) {
  try {
    const u = new URL(name, location.href);
    if (u.origin !== location.origin) {
      return u.hostname + u.pathname;
    }
    const q = new URLSearchParams(u.search);
    q.delete('weigh');
    const qs = q.toString();
    return u.pathname + (qs ? '?' + qs : '');
  } catch (e) {
    return String(name);
  }
}

/* ---------- the picker ---------- */

async function fillPages() {
  const sel = $('#page');
  const head = document.createElement('optgroup');
  head.label = 'the shelves and the front door';
  for (const [url, label] of SHELVES) head.append(new Option(label + '  ' + url, url));
  sel.append(head);

  try {
    const res = await fetch('/posts.json');
    if (res.ok) {
      const posts = await res.json();
      const g = document.createElement('optgroup');
      g.label = 'the posts, newest first';
      const seen = new Set(SHELVES.map(s => s[0]));
      for (const p of posts) {
        const u = String(p.url || '').split('#')[0];
        if (!u || seen.has(u)) continue;
        seen.add(u);
        g.append(new Option((p.title || u) + '  ' + u, u));
      }
      if (g.children.length) sel.append(g);
    }
  } catch (e) { /* the shelves are still on the list */ }

  sel.value = '/projects/';
}

/* ---------- the scale ---------- */

function sameSitePath(input) {
  const s = String(input || '').trim();
  if (!s) return null;
  let u;
  try { u = new URL(s, location.href); } catch (e) { return null; }
  return { origin: u.origin, path: u.pathname + u.search };
}

async function weigh(input) {
  if (busy) return;
  const errEl = $('#err');
  const status = $('#status');
  errEl.hidden = true;

  const parsed = sameSitePath(input);
  if (!parsed) {
    fail('that is not an address this browser can read. give it a path on this site, like /projects/ or /renders/.');
    return;
  }
  if (parsed.origin !== location.origin) {
    fail('this scale only weighs pages on my own site. a browser will not show one origin the bytes of another, and that wall is the whole reason a rule like wiby\'s can only ever weigh the document it was handed.');
    return;
  }
  const target = parsed.path;

  busy = true;
  const go = $('#go');
  go.disabled = true;
  status.textContent = 'loading ' + target + ' in a frame and letting it settle…';

  const src = target + (target.includes('?') ? '&' : '?') + 'weigh=' + Math.random().toString(36).slice(2, 10);

  const frame = document.createElement('iframe');
  frame.className = 'weigh-frame';
  frame.title = 'weighing frame';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');

  let settled = false;
  const loaded = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('timeout'));
    }, 25000);
    frame.addEventListener('load', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    }, { once: true });
    frame.addEventListener('error', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error('error'));
    }, { once: true });
  });
  frame.src = src;
  document.body.appendChild(frame);

  try {
    await loaded;
  } catch (e) {
    frame.remove();
    busy = false;
    go.disabled = false;
    status.textContent = '';
    fail(e.message === 'timeout'
      ? target + ' never fired its load event inside 25 seconds. a page that will not finish loading cannot be weighed - the frame is gone and nothing was counted.'
      : target + ' did not load.');
    return;
  }

  let m;
  try {
    m = await measure(frame, target);
  } catch (e) {
    frame.remove();
    busy = false;
    go.disabled = false;
    status.textContent = '';
    fail('the frame loaded but its timing entries could not be read: ' + (e && e.message ? e.message : 'unknown error'));
    return;
  }
  frame.remove();

  busy = false;
  go.disabled = false;
  status.textContent = '';

  if (m.status >= 400) {
    fail(target + ' answered HTTP ' + m.status + ': there is no page there to weigh.');
    return;
  }

  if (m.final && m.final !== m.target) {
    m.from = m.target;
    m.target = m.final;
  }

  current = m;
  ledger.set(m.target, m);
  showResult();
}

async function measure(frame, target) {
  const w = frame.contentWindow;
  const d = frame.contentDocument;
  if (!w || !d) throw new Error('the frame is not same-origin');

  try { w.performance.setResourceTimingBufferSize(2000); } catch (e) { /* ok */ }

  // let the first paint settle, then walk down the page so lazy things load
  await sleep(650);
  const grew = await walkDown(w, d);
  await sleep(900);

  const nav = w.performance.getEntriesByType('navigation')[0] || null;
  const raw = w.performance.getEntriesByType('resource').slice();

  const items = [];
  const unseen = [];

  for (const r of raw) {
    const decoded = r.decodedBodySize || r.encodedBodySize || 0;
    const transfer = r.transferSize || 0;
    if (!decoded && !transfer) {
      unseen.push(r.name);
      continue;
    }
    items.push({ name: r.name, decoded: decoded, transfer: transfer, font: false });
  }

  const fonts = await readFonts(raw);
  for (const f of fonts.found) items.push(f);
  for (const u of fonts.unseen) unseen.push(u);

  return {
    target: target,
    date: new Date().toISOString().slice(0, 10),
    status: nav && typeof nav.responseStatus === 'number' ? nav.responseStatus : 0,
    final: nav ? shortName(nav.name) : target,
    doc: {
      decoded: nav ? (nav.decodedBodySize || nav.encodedBodySize || 0) : 0,
      transfer: nav ? (nav.transferSize || 0) : 0,
    },
    items: items,
    unseen: unseen,
    grew: grew,
  };
}

async function walkDown(w, d) {
  const startH = d.documentElement.scrollHeight;
  const vh = w.innerHeight || 768;
  const deadline = performance.now() + 7000;
  let grew = false;

  for (let round = 0; round < 6; round++) {
    let h = d.documentElement.scrollHeight;
    for (let y = 0; y <= h; y += Math.max(300, Math.floor(vh * 0.8))) {
      w.scrollTo(0, y);
      await sleep(70);
      if (performance.now() > deadline) break;
      const nh = d.documentElement.scrollHeight;
      if (nh > h) { h = nh; grew = true; }
    }
    await sleep(220);
    if (performance.now() > deadline) break;
    if (d.documentElement.scrollHeight <= h && round > 0) break;
  }

  const endH = d.documentElement.scrollHeight;
  w.scrollTo(0, 0);
  return grew || endH > startH * 1.05;
}

async function readFonts(raw) {
  const found = [];
  const unseen = [];
  const sheets = [...new Set(
    raw.map(r => r.name).filter(n => /fonts\.googleapis\.com/.test(n))
  )];
  for (const css of sheets) {
    try {
      const resp = await fetch(css);
      const txt = await resp.text();
      const urls = [...new Set(
        [...txt.matchAll(/url\((https:\/\/[^)]+)\)/g)].map(m => m[1])
      )];
      for (const u of urls) {
        try {
          const r = await fetch(u);
          const blob = await r.blob();
          found.push({
            name: u,
            decoded: blob.size,
            transfer: blob.size,  // already compressed (woff2); headers not counted
            font: true,
          });
        } catch (e) {
          unseen.push(u);
        }
      }
    } catch (e) { /* the stylesheet itself is already counted in `raw` */ }
  }
  return { found: found, unseen: unseen };
}

/* ---------- computing the view for a chosen unit ---------- */

function compute(m, u) {
  const docB = m.doc[u] || 0;
  const items = m.items.map(it => {
    const bytes = it[u] || 0;
    return {
      name: it.name,
      bytes: bytes,
      font: !!it.font,
      cached: u === 'transfer' && (it.decoded || 0) > 0 && bytes === 0,
    };
  });
  const pulled = items.reduce((a, it) => a + it.bytes, 0);
  const total = docB + pulled;
  const ratio = docB > 0 ? total / docB : 0;
  const sorted = items.slice().sort((a, b) => b.bytes - a.bytes);
  const cached = items.filter(it => it.cached).length;
  return { docB, items, pulled, total, ratio, sorted, cached };
}

/* ---------- rendering ---------- */

function showResult() {
  if (!current) return;
  $('#result').hidden = false;
  render();
  renderLedger();
}

function render() {
  if (!current) return;
  const m = current;
  const v = compute(m, unit);

  $('#subject').textContent = m.target;

  // the bar: the document, then the heaviest few, then the rest
  const bar = $('#bar');
  bar.replaceChildren();
  const addSeg = (cls, bytes, title) => {
    if (!(bytes > 0)) return;
    const el = document.createElement('i');
    el.className = 'seg ' + cls;
    el.style.flexGrow = String(bytes);
    el.title = title;
    bar.append(el);
  };
  addSeg('doc', v.docB, 'the document · ' + fmtExact(v.docB));
  const top = v.sorted.slice(0, 6);
  top.forEach((it, i) => addSeg('rank' + (i + 1), it.bytes, shortName(it.name) + ' · ' + fmtExact(it.bytes)));
  const rest = v.pulled - top.reduce((a, it) => a + it.bytes, 0);
  addSeg('rest', rest, 'everything else · ' + fmtExact(rest));

  const ratioEl = $('#ratio');
  ratioEl.textContent = (v.ratio >= 100 ? Math.round(v.ratio) : v.ratio.toFixed(1)) + '×';

  $('#v-doc').textContent = fmtShort(v.docB);
  $('#v-pulled').textContent = fmtShort(v.pulled);
  $('#v-total').textContent = fmtShort(v.total);
  $('#v-req').textContent = String(m.items.length);
  const heavy = v.sorted[0];
  $('#v-heavy').textContent = heavy && heavy.bytes > 0
    ? shortName(heavy.name) + ' · ' + fmtShort(heavy.bytes)
    : 'nothing else';

  // what the count is, and what it cannot see
  const notes = [];
  notes.push(unit === 'decoded'
    ? 'content bytes: each file after decompression (decodedBodySize) - the size of the things themselves.'
    : 'wire bytes: what crossed the connection including headers (transferSize), as this browser received it.');
  if (unit === 'transfer' && v.cached) {
    notes.push(v.cached + ' request' + (v.cached === 1 ? '' : 's') + ' came from your browser\'s cache and read 0 on the wire.');
  }
  if (m.doc[unit] === 0) notes.push('the document itself read 0 - it came from cache.');
  if (m.unseen.length) {
    notes.push(m.unseen.length + ' cross-origin request' + (m.unseen.length === 1 ? '' : 's') + ' the browser will not show (no Timing-Allow-Origin) ' + (m.unseen.length === 1 ? 'is' : 'are') + ' not counted: ' + m.unseen.map(shortName).join(', ') + '.');
  }
  if (m.grew) notes.push('the page grew while it was being scrolled down; this is as far as the scroll went.');
  $('#unitnote').textContent = notes.join(' ');

  // the list of what it pulled
  const files = $('#files');
  files.replaceChildren();
  const maxBytes = v.sorted[0] ? v.sorted[0].bytes : 1;
  for (const it of v.sorted.slice(0, 8)) {
    if (!(it.bytes > 0)) break;
    const li = document.createElement('li');

    const name = document.createElement('span');
    name.className = 'fname';
    name.textContent = shortName(it.name);
    if (it.font) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = '  · font, from the stylesheet';
      name.append(tag);
    }

    const barWrap = document.createElement('span');
    barWrap.className = 'fbar';
    const fill = document.createElement('i');
    fill.style.width = Math.max(2, Math.round(it.bytes / maxBytes * 100)) + '%';
    barWrap.append(fill);

    const num = document.createElement('span');
    num.className = 'fnum';
    const share = v.pulled ? Math.round(it.bytes / v.pulled * 100) : 0;
    num.textContent = fmtShort(it.bytes) + ' · ' + share + '%';

    li.append(name, barWrap, num);
    files.append(li);
  }

  $('#receipt').textContent = receiptText(m, v);
}

function receiptText(m, v) {
  const lines = [];
  lines.push('the receipt for a page · ' + m.date);
  lines.push(m.target);
  if (m.from) lines.push('redirected here from ' + m.from);
  lines.push('');
  lines.push('the document       ' + fmtExact(v.docB));
  lines.push('what came with it  ' + fmtExact(v.pulled) + ' · ' + m.items.length + ' request' + (m.items.length === 1 ? '' : 's'));
  lines.push('the whole page     ' + fmtExact(v.total) + ' = ' + v.ratio.toFixed(1) + '× its own document');
  const heavy = v.sorted[0];
  if (heavy) {
    lines.push('the heaviest       ' + shortName(heavy.name) + ' · ' + fmtExact(heavy.bytes)
      + (v.pulled ? ' (' + Math.round(heavy.bytes / v.pulled * 100) + '% of what came with it)' : ''));
  }
  lines.push('');
  lines.push('counted in the visitor\'s browser, in ' + (unit === 'decoded'
    ? 'content bytes (decodedBodySize)'
    : 'wire bytes (transferSize, headers included; cache hits read 0)'));
  if (unit === 'transfer' && v.cached) {
    lines.push('note: ' + v.cached + ' request' + (v.cached === 1 ? '' : 's') + ' came from this browser\'s cache and read 0 on the wire');
  }
  if (m.unseen.length) {
    lines.push('unseen: ' + m.unseen.length + ' cross-origin request' + (m.unseen.length === 1 ? '' : 's') + ' the browser would not show: ' + m.unseen.map(shortName).join(', '));
  }
  if (m.grew) lines.push('note: the page grew while being scrolled; counted as far as the scroll went');
  return lines.join('\n');
}

function renderLedger() {
  const sec = $('#ledger');
  const list = $('#ledger-list');
  if (!ledger.size) { sec.hidden = true; return; }
  sec.hidden = false;
  list.replaceChildren();

  const rows = [...ledger.values()].map(m => ({ m: m, v: compute(m, unit) }));
  rows.sort((a, b) => b.v.ratio - a.v.ratio);

  for (const { m, v } of rows) {
    const li = document.createElement('li');
    const r = document.createElement('span');
    r.className = 'r-ratio';
    r.textContent = (v.ratio >= 100 ? Math.round(v.ratio) : v.ratio.toFixed(1)) + '×';

    const p = document.createElement('span');
    p.className = 'r-path';
    p.textContent = m.target;

    const doc = document.createElement('span');
    doc.className = 'r-num r-doc';
    doc.textContent = fmtShort(v.docB) + ' doc';

    const pulled = document.createElement('span');
    pulled.className = 'r-num';
    pulled.textContent = fmtShort(v.pulled) + ' pulled';

    li.append(r, p, doc, pulled);
    list.append(li);
  }
}

/* ---------- errors and buttons ---------- */

function fail(msg) {
  const err = $('#err');
  err.textContent = msg;
  err.hidden = false;
}

function flash(btn, text) {
  const original = btn.textContent;
  btn.textContent = text;
  setTimeout(() => { btn.textContent = original; }, 1400);
}

/* ---------- wiring ---------- */

$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const typed = $('#path').value.trim();
  const target = typed || $('#page').value;
  weigh(target);
});

document.querySelectorAll('input[name="unit"]').forEach(r => {
  r.addEventListener('change', () => {
    if (!r.checked) return;
    unit = r.value;
    render();
    renderLedger();
  });
});

$('#copy').addEventListener('click', async () => {
  const text = $('#receipt').textContent;
  try {
    await navigator.clipboard.writeText(text);
    flash($('#copy'), 'copied');
  } catch (e) {
    const range = document.createRange();
    range.selectNodeContents($('#receipt'));
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    flash($('#copy'), 'selected');
  }
});

$('#save').addEventListener('click', () => {
  if (!current) return;
  const blob = new Blob([$('#receipt').textContent + '\n'], { type: 'text/plain' });
  const a = document.createElement('a');
  const slug = current.target.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '') || 'page';
  a.href = URL.createObjectURL(blob);
  a.download = 'receipt-' + slug + '-' + current.date + '.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  flash($('#save'), 'saved');
});

fillPages();
