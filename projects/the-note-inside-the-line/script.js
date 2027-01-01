(function () {
  'use strict';

  var source = document.getElementById('source');
  var board = document.getElementById('board');
  var readout = document.getElementById('readout');
  var saved = document.getElementById('saved');

  var SAMPLE = source.value;

  // the five pairs. longer openers first, so a multi-character bracket is never
  // mistaken for a single-character one.
  var PAIRS = [
    { open: '((=', close: '=))', kind: 'note2' },
    { open: '((-', close: '-))', kind: 'note1' },
    { open: '((?', close: '?))', kind: 'mb' },
    { open: '‹', close: '›', kind: 'name' },
    { open: '!!', close: '!!', kind: 'dots' }
  ];

  // ---------- parsing: paired delimiters, no parser ----------

  function parse(src) {
    var nodes = [];
    var i = 0;
    var text = '';

    function flush() {
      if (text) { nodes.push({ t: 'text', v: text }); text = ''; }
    }

    while (i < src.length) {
      var hit = null;
      for (var p = 0; p < PAIRS.length; p++) {
        if (src.startsWith(PAIRS[p].open, i)) { hit = PAIRS[p]; break; }
      }
      if (!hit) { text += src[i]; i++; continue; }

      var from = i + hit.open.length;
      var closeAt = src.indexOf(hit.close, from);
      if (closeAt === -1) {
        // no closer: the opener stands as plain text, it does not swallow the rest
        text += src[i]; i++; continue;
      }

      flush();
      var inner = src.slice(from, closeAt).trim();
      if (inner) nodes.push({ t: 'el', kind: hit.kind, kids: parse(inner) });
      i = closeAt + hit.close.length;
    }
    flush();
    return nodes;
  }

  function textOf(nodes) {
    var s = '';
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.t === 'text') s += n.v.replace(/\n+/g, ' ');
      else s += textOf(n.kids);
    }
    return s;
  }

  // ---------- measuring: canvas measureText on the note's own font ----------

  var mctx = null;
  // letters upright: every glyph stands in its own em box, so a run's length
  // down the column is its character count and nothing else. sideways: the run
  // lies along the column at its natural horizontal advance, so canvas measureText.
  var upright = true;

  function measure(str) {
    if (upright) return str.length;
    if (!mctx) mctx = document.createElement('canvas').getContext('2d');
    var cs = getComputedStyle(board);
    mctx.font = (parseFloat(cs.fontSize) * 0.56) + 'px ' + cs.fontFamily;
    return mctx.measureText(str).width;
  }

  // choose where a double note is cut: as near half its width as measurement says,
  // and at a space when there is one near the middle, so a word is never split.
  function chooseSplit(flat) {
    var plain = '';
    var i, j;
    for (i = 0; i < flat.length; i++) {
      plain += flat[i].text !== undefined ? flat[i].text : textOf(flat[i].node.kids);
    }
    var n = plain.length;
    if (n < 2) return 0;

    // a cut is allowed between any two characters of a text run, or between a
    // text run and an inline mark. never strictly inside an inline mark.
    var validSet = {};
    var acc = 0;
    for (i = 0; i < flat.length; i++) {
      var f = flat[i];
      if (f.text !== undefined) {
        for (j = 1; j < f.text.length; j++) validSet[acc + j] = true;
        acc += f.text.length;
        if (acc < n) validSet[acc] = true;
      } else {
        acc += textOf(f.node.kids).length;
        if (acc < n) validSet[acc] = true;
      }
    }
    var valid = Object.keys(validSet).map(Number).sort(function (a, b) { return a - b; });
    if (!valid.length) return 0;

    var total = measure(plain);

    // binary search for the character position where the prefix crosses half the width
    var lo = 1, hi = n - 1;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (measure(plain.slice(0, mid)) < total / 2) lo = mid + 1; else hi = mid;
    }

    // a word boundary near the middle beats a perfectly balanced cut inside a word
    var WINDOW = 16;
    var bestSpace = 0, bestSpaceScore = Infinity;
    var bestAny = 0, bestAnyScore = Infinity;
    for (i = 0; i < valid.length; i++) {
      var k = valid[i];
      if (Math.abs(k - lo) > WINDOW) continue;
      var a = plain.slice(0, k);
      var b = plain.slice(k);
      var score = Math.abs(measure(a) - measure(b));
      if (score < bestAnyScore) { bestAnyScore = score; bestAny = k; }
      if ((/\s$/.test(a) || /^\s/.test(b)) && score < bestSpaceScore) {
        bestSpaceScore = score;
        bestSpace = k;
      }
    }
    var best = bestSpace || bestAny || valid[0];

    // a space left at the top of the second column would open a gap; push it to
    // the tail of the first instead, where it hangs at the column foot
    while (best < n - 1 && plain.charAt(best) === ' ' && validSet[best + 1]) best++;
    return best;
  }

  function splitFlat(flat, k) {
    var left = [], right = [];
    var acc = 0;
    var done = false;
    for (var i = 0; i < flat.length; i++) {
      var f = flat[i];
      if (done) { right.push(f); continue; }
      var len = f.text !== undefined ? f.text.length : textOf(f.node.kids).length;
      if (acc + len <= k) { left.push(f); acc += len; continue; }
      if (acc >= k) { done = true; right.push(f); continue; }
      if (f.text !== undefined) {
        var cut = k - acc;
        left.push({ text: f.text.slice(0, cut) });
        right.push({ text: f.text.slice(cut) });
        done = true;
      } else {
        left.push(f);
      }
      acc += len;
    }
    return [left, right];
  }

  // ---------- building the sheet ----------

  function makeNode(tag, cls) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }

  function addFlat(parent, f) {
    if (f.text !== undefined) parent.appendChild(document.createTextNode(f.text));
    else buildOne(parent, f.node);
  }

  function buildNote2(kids) {
    var wrap = makeNode('span', 'n2');
    var c1 = makeNode('span', 'c');
    var c2 = makeNode('span', 'c');
    wrap.appendChild(c1);
    wrap.appendChild(c2);

    var flat = [];
    (function collect(nodes) {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.t === 'text') flat.push({ text: n.v.replace(/\n+/g, ' ') });
        else flat.push({ node: n });
      }
    })(kids);

    var k = chooseSplit(flat);
    var i;
    if (!k) {
      for (i = 0; i < flat.length; i++) addFlat(c1, flat[i]);
      wrap.removeChild(c2);
      return wrap;
    }
    var halves = splitFlat(flat, k);
    for (i = 0; i < halves[0].length; i++) addFlat(c1, halves[0][i]);
    for (i = 0; i < halves[1].length; i++) addFlat(c2, halves[1][i]);
    return wrap;
  }

  function buildOne(parent, n) {
    if (n.t === 'text') {
      var parts = n.v.split(/\n+/);
      for (var i = 0; i < parts.length; i++) {
        if (i) parent.appendChild(document.createElement('br'));
        if (parts[i]) parent.appendChild(document.createTextNode(parts[i]));
      }
      return;
    }
    if (n.kind === 'name') {
      var e = makeNode('em', 'nm');
      buildAll(e, n.kids);
      parent.appendChild(e);
    } else if (n.kind === 'note1') {
      var e1 = makeNode('span', 'n1');
      buildAll(e1, n.kids);
      parent.appendChild(e1);
    } else if (n.kind === 'dots') {
      var ed = makeNode('span', 'dots');
      buildAll(ed, n.kids);
      parent.appendChild(ed);
    } else if (n.kind === 'note2') {
      parent.appendChild(buildNote2(n.kids));
    } else if (n.kind === 'mb') {
      // a headnote (眉批): a zero-width anchor stays in the flow at the point it
      // annotates, and the note itself hangs absolutely into the margin to the
      // left, so it is aligned with its column without taking any column width.
      var anchor = makeNode('span', 'mb-a');
      var note = makeNode('span', 'mb');
      buildAll(note, n.kids);
      anchor.appendChild(note);
      parent.appendChild(anchor);
    }
  }

  function buildAll(parent, nodes) {
    for (var i = 0; i < nodes.length; i++) buildOne(parent, nodes[i]);
  }

  function countMarks(nodes, stats) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.t !== 'el') continue;
      stats[n.kind] = (stats[n.kind] || 0) + 1;
      countMarks(n.kids, stats);
    }
  }

  // ---------- render ----------

  var raf = 0;

  function render() {
    var src = source.value.replace(/\r\n?/g, '\n');
    var nodes = parse(src);

    var scroll = board.scrollLeft;
    board.replaceChildren();
    buildAll(board, nodes);
    board.scrollLeft = scroll;

    // a headnote that outruns its column is written smaller, the way a cramped
    // hand writes in a narrow margin. floor at a third size; past that it runs
    // off the page foot, which is the writer's problem, not the sheet's.
    var br = board.getBoundingClientRect();
    var padB = parseFloat(getComputedStyle(board).paddingBottom) || 0;
    var notes = board.querySelectorAll('.mb');
    for (var ni = 0; ni < notes.length; ni++) {
      var fs = 0.56;
      while (notes[ni].getBoundingClientRect().bottom > br.bottom - padB && fs > 0.34) {
        fs -= 0.03;
        notes[ni].style.fontSize = fs + 'em';
      }
    }

    var stats = { note2: 0, note1: 0, name: 0, dots: 0, mb: 0 };
    countMarks(nodes, stats);
    var chars = textOf(nodes).replace(/\s+/g, '').length;

    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (!chars) {
        readout.textContent = 'nothing set yet. write a passage on the left and it is set here, downward, right to left.';
        return;
      }
      var parts = [chars + (chars === 1 ? ' character' : ' characters')];
      if (stats.note2) parts.push(stats.note2 + (stats.note2 === 1 ? ' double note' : ' double notes'));
      if (stats.note1) parts.push(stats.note1 + (stats.note1 === 1 ? ' single note' : ' single notes'));
      if (stats.name) parts.push(stats.name + (stats.name === 1 ? ' name' : ' names'));
      if (stats.dots) parts.push(stats.dots + (stats.dots === 1 ? ' dotted run' : ' dotted runs'));
      if (stats.mb) parts.push(stats.mb + (stats.mb === 1 ? ' headnote' : ' headnotes'));

      var cs = getComputedStyle(board);
      var lh = parseFloat(cs.lineHeight);
      if (lh) {
        var range = document.createRange();
        range.selectNodeContents(board);
        var box = range.getBoundingClientRect();
        var cols = Math.max(1, Math.round(box.width / lh));
        parts.push('the sheet runs about ' + cols + (cols === 1 ? ' column' : ' columns') + ' wide');
      }
      readout.textContent = parts.join(' · ') + '.';
    });
  }

  // ---------- the sideways wheel: deltaY rolls the sheet ----------

  board.addEventListener('wheel', function (ev) {
    if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) return;
    var before = board.scrollLeft;
    board.scrollLeft = before - ev.deltaY;
    if (board.scrollLeft !== before) ev.preventDefault();
  }, { passive: false });

  // ---------- the bracket buttons ----------

  var MARKS = {
    name: ['‹', '›', 'name'],
    note2: ['((= ', ' =))', 'double note'],
    note1: ['((- ', ' -))', 'single note'],
    mb: ['((? ', ' ?))', 'headnote'],
    dots: ['!!', '!!', 'dots']
  };

  var keyButtons = document.querySelectorAll('.keys button');
  for (var kb = 0; kb < keyButtons.length; kb++) {
    keyButtons[kb].addEventListener('click', function () {
      var spec = MARKS[this.getAttribute('data-mark')];
      var s = source.selectionStart;
      var e = source.selectionEnd;
      var sel = source.value.slice(s, e) || spec[2];
      source.setRangeText(spec[0] + sel + spec[1], s, e, 'end');
      source.focus();
      source.setSelectionRange(s + spec[0].length, s + spec[0].length + sel.length);
      render();
    });
  }

  // ---------- the saved page ----------

  var EXPORT_CSS = function () {
    return 'html,body{margin:0;background:#f2ead7;color:#221c14;font-family:Georgia,"Iowan Old Style","Palatino Linotype","Songti SC",SimSun,serif;}' +
    'body{margin:0;padding:24px;box-sizing:border-box;}' +
    '.sheet{writing-mode:vertical-rl;text-orientation:' + (upright ? 'upright' : 'mixed') + ';width:min(100%,960px);margin:0 auto;height:min(80vh,660px);font-size:19px;line-height:1.9;padding:1.3em 1.5em;border:1px solid #cbbd9f;border-radius:4px;background:#f8f1e1;overflow-x:auto;' +
    'background-image:repeating-linear-gradient(to left,transparent 0,transparent calc(1.9em - 1px),rgba(120,96,60,.24) calc(1.9em - 1px),rgba(120,96,60,.24) 1.9em);background-origin:content-box;background-clip:content-box;box-sizing:border-box;}' +
    '.nm{font-style:normal;color:#a23a24;}' +
    '.n1{font-size:.56em;line-height:1.15;color:#4c5344;}' +
    '.n2{display:inline-block;vertical-align:top;font-size:.56em;line-height:1.15;color:#4c5344;}' +
    '.n2 .c{display:block;white-space:nowrap;}' +
    '.mb-a{position:relative;}' +
    '.mb{position:absolute;top:0;height:max-content;text-orientation:mixed;right:calc(100% - .4em);width:1.6em;font-size:.56em;line-height:1.3;color:#4c5344;background:#f8f1e1;}' +
    '.dots{text-emphasis:filled dot;text-emphasis-position:over;-webkit-text-emphasis:filled dot;-webkit-text-emphasis-position:over;}' +
    '@media print{body{padding:0}.sheet{border:none;height:100vh}}';
  }();

  function buildExport() {
    return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>the note inside the line</title>\n' +
      '<!-- 丁未年庚午版 -->\n' +
      '<style>' + EXPORT_CSS + '</style>\n' +
      '</head>\n<body>\n<main class="sheet">' + board.innerHTML + '</main>\n</body>\n</html>\n';
  }

  document.getElementById('save').addEventListener('click', function () {
    if (!board.textContent.trim()) {
      saved.textContent = 'nothing to save yet.';
      return;
    }
    var html = buildExport();
    var scripts = html.split('<script').length - 1;
    var blob = new Blob([html], { type: 'text/html' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'the-note-inside-the-line.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    saved.textContent = 'saved one file, ' + html.length.toLocaleString() + ' bytes, ' + scripts +
      ' scripts in it. the split is baked into the markup.';
  });

  document.getElementById('reset').addEventListener('click', function () {
    source.value = SAMPLE;
    render();
  });

  // ---------- go ----------

  var queued = false;
  source.addEventListener('input', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; render(); });
  });

  window.__noteInsideTheLine = { exportHtml: buildExport, parse: parse };

  render();
})();
