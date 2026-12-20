/* the screen switch: colour -> 16 grey -> 4 grey -> 1 bit.
   The filters live in the svg at the top of the page; this only picks one. */
(function () {
  var screen = document.getElementById('screen');
  var flush = document.getElementById('flush');
  var note = document.getElementById('mode-note');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.mode'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NOTES = {
    colour: 'this page on the screen it was drawn for: colour and light.',
    '16': 'sixteen greys: a modern e-ink panel. no colour, all the words.',
    '4': 'four greys: the older readers. the links, the layout and the drawing hold.',
    '1': 'two tones and a dither. nothing on this page is told apart by a colour.'
  };

  var FILTER = {
    colour: '',
    '16': 'url(#eink16)',
    '4': 'url(#eink4)',
    '1': 'url(#eink1)'
  };

  function flash() {
    flush.classList.add('on');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { flush.classList.remove('on'); });
    });
  }

  function setMode(mode, quiet) {
    if (!NOTES.hasOwnProperty(mode)) return;
    document.body.setAttribute('data-mode', mode);
    screen.style.filter = FILTER[mode];
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false');
    });
    note.textContent = NOTES[mode];
    try { localStorage.setItem('eink-mode', mode); } catch (e) {}
    if (!quiet && mode !== 'colour' && !reduce) flash();
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); });
  });

  var saved = null;
  try { saved = localStorage.getItem('eink-mode'); } catch (e) {}
  if (saved && NOTES.hasOwnProperty(saved) && saved !== 'colour') setMode(saved, true);
})();
