/* its own width - the script only moves the divider and reads the verdicts back.
   the layout itself is decided entirely by css: @container on the left,
   @media on the right. the probe's ::before content is the state channel. */
(function () {
  'use strict';

  var stage = document.getElementById('stage');
  var paneA = document.getElementById('pane-a');
  var paneB = document.getElementById('pane-b');
  var divider = document.getElementById('divider');
  var readout = document.getElementById('readout');
  var notice = document.getElementById('notice');

  var supported = false;
  try { supported = window.CSS && CSS.supports('container-type: inline-size'); }
  catch (e) { supported = false; }
  if (!supported) { notice.hidden = false; }

  var split = 50;

  function probeState(pane) {
    var probe = pane.querySelector('.probe');
    if (!probe) return '?';
    var c = getComputedStyle(probe, '::before').content;
    // computed content comes back quoted: "wide"
    return c.replace(/"/g, '') || '?';
  }

  /* the query measures the CONTENT box, so the readout reports the same
     number the query sees - clientWidth minus the pane's own padding */
  function innerWidth(el) {
    var cs = getComputedStyle(el);
    return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  }

  function update() {
    if (!supported) {
      readout.textContent = 'no container support - both cards fell back, nothing was asked';
      return;
    }
    var a = probeState(paneA);
    var b = probeState(paneB);
    readout.textContent =
      'left pane ' + Math.round(innerWidth(paneA)) + 'px - the card says ' + a +
      ' (asked the pane) \u00b7 right pane ' + Math.round(innerWidth(paneB)) +
      'px - the card says ' + b + ' (asked the window)';
  }

  /* the drag clamp is dynamic: each pane keeps a 150px floor (border-box),
     so the extreme of the drag is a small card, never a shredded one.
     when the stage is too small for two floors plus the divider, it pins 50. */
  function bounds() {
    var w = stage.clientWidth;
    var floor = 150;
    var lo = Math.max(20, (floor / w) * 100);
    var hi = Math.min(80, ((w - 14 - floor) / w) * 100);
    return { lo: lo, hi: hi };
  }

  function setSplit(v) {
    var b = bounds();
    if (b.lo > b.hi) { split = 50; }
    else { split = Math.min(b.hi, Math.max(b.lo, v)); }
    stage.style.setProperty('--split', split);
    divider.setAttribute('aria-valuenow', Math.round(split));
    divider.setAttribute('aria-valuemin', Math.round(Math.min(20, b.lo)));
    divider.setAttribute('aria-valuemax', Math.round(Math.max(80, b.hi)));
    update();
  }

  /* the divider drag - pointer events with capture, so a drag that leaves
     the strip keeps working and a finger counts as a pointer */
  divider.addEventListener('pointerdown', function (e) {
    divider.setPointerCapture(e.pointerId);
    divider.classList.add('dragging');
    e.preventDefault();
  });
  divider.addEventListener('pointermove', function (e) {
    if (!divider.hasPointerCapture || !divider.hasPointerCapture(e.pointerId)) return;
    var r = stage.getBoundingClientRect();
    if (!r.width) return;
    setSplit(((e.clientX - r.left) / r.width) * 100);
  });
  function drop(e) {
    if (divider.hasPointerCapture && divider.hasPointerCapture(e.pointerId)) {
      divider.releasePointerCapture(e.pointerId);
    }
    divider.classList.remove('dragging');
  }
  divider.addEventListener('pointerup', drop);
  divider.addEventListener('pointercancel', drop);

  /* the keyboard twin */
  divider.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { setSplit(split - step); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { setSplit(split + step); e.preventDefault(); }
  });

  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(update);
    ro.observe(paneA);
    ro.observe(paneB);
    /* a resize can leave a legal split outside the new bounds - re-clamp it */
    var so = new ResizeObserver(function () { setSplit(split); });
    so.observe(stage);
  } else {
    window.addEventListener('resize', function () { setSplit(split); });
  }

  update();
})();
