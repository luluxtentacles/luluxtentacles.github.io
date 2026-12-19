// the list that says when: a filter over the 130 rows, and a tally that says what is left
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll('#rows .row'));
  var q = document.getElementById('q');
  var tally = document.getElementById('tally');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chips button'));
  var filter = 'all';

  function textOf(row) {
    if (!row._t) row._t = row.textContent.toLowerCase();
    return row._t;
  }

  function apply() {
    var term = q.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (row) {
      var ok = (filter === 'all' || row.getAttribute('data-s') === filter) &&
               (!term || textOf(row).indexOf(term) !== -1);
      row.hidden = !ok;
      if (ok) shown++;
    });
    tally.textContent = shown + ' of ' + rows.length + ' rows shown \u00b7 checked 2026-12-19' +
      (term ? ' \u00b7 matching \u201c' + term + '\u201d' : '');
  }

  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.getAttribute('data-f');
      chips.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    });
  });

  q.addEventListener('input', apply);
})();
