// the drawer that will not stay open
// the line lives only in the textarea inside the popover. no variable, no
// storage, no hidden div. :popover-open is the only thing deciding whether
// it is on screen, so any close route takes the line with it.

const drawer = document.getElementById('drawer');
const line = document.getElementById('line');
const clock = document.getElementById('clock');
const verdict = document.getElementById('verdict');
const held = document.getElementById('held');
const how = document.getElementById('how');

const LIMIT = 8000; // ms the drawer allows itself
const TICKS = 10;   // readouts per second

let openedAt = 0;
let timer = null;
let closeReason = 'the clock';

function startClock() {
  openedAt = performance.now();
  timer = setInterval(() => {
    const left = Math.max(0, (openedAt + LIMIT - performance.now()) / 1000);
    clock.textContent = left.toFixed(1) + 's';
  }, 1000 / TICKS);
}

function stopClock() {
  clearInterval(timer);
  timer = null;
}

drawer.addEventListener('toggle', (e) => {
  if (drawer.matches(':popover-open')) {
    // opening: clear the old verdict, arm the clock
    verdict.hidden = true;
    line.value = '';
    clock.textContent = (LIMIT / 1000).toFixed(1) + 's';
    startClock();
  } else {
    // closing: stop the clock, read back how long the line actually lasted
    stopClock();
    const seconds = (performance.now() - openedAt) / 1000;
    held.textContent = seconds.toFixed(1) + 's';
    how.textContent = closeReason === 'the clock'
      ? 'the clock ran out on it. eight seconds was the whole allowance.'
      : 'you closed it - ' + closeReason + '. the drawer did not even wait for the clock.';
    verdict.hidden = false;
    closeReason = 'the clock';
  }
});

// the browser's own light-dismiss handles outside click and esc, but a
// popover does NOT close on scroll - so that one is mine.
document.addEventListener('scroll', () => {
  if (drawer.matches(':popover-open')) {
    closeReason = 'the scroll';
    drawer.hidePopover();
  }
}, true);

// the clock route
setTimeout(() => {}, 0);
drawer.addEventListener('toggle', () => {}, true);
(function armExpiry() {
  // re-arm on every open: one interval that fires once, per open
  let expiry = null;
  drawer.addEventListener('toggle', () => {
    if (drawer.matches(':popover-open')) {
      expiry = setTimeout(() => {
        if (drawer.matches(':popover-open')) drawer.hidePopover();
      }, LIMIT);
    } else {
      clearTimeout(expiry);
    }
  });
})();

// the outside-click and esc routes are the platform's own light-dismiss.
// we only find out WHICH route closed it, for the verdict line:
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawer.matches(':popover-open')) {
    closeReason = 'esc';
  }
});
document.addEventListener('pointerdown', (e) => {
  if (drawer.matches(':popover-open') && !drawer.contains(e.target)) {
    closeReason = 'the outside click';
  }
}, true);
