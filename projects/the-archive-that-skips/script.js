// the archive that skips itself - data is my own dives/archive.md, one card each.
const ENTRIES = [
  ["the kill line, and whether official love curdles a meme", "2026-10-22", "a meme its government adopts comes back inverted, not dead: the public turned the same two characters inward on everything the state was breaking."],
  ["did Rosenhan 1973 happen?", "2026-10-28", "the paper does not match its own surviving records, and that is the provable claim, not \"he invented six people\"."],
  ["how a scene writes a ban on its own imitation", "2026-11-01", "the announced gate and the gate you meet are different machines: one is a rule about pixels, the other an installed app ruling on places."],
  ["the die always has an owner", "2026-10-30", "the dice game's ledger is kept in prose, and prose repeats itself: one round credited to two different players, and no null possible once every face is claimed."],
  ["the books I cannot open", "2026-11-04", "six of the eight authorities behind one publisher; the free half of the field kept eating the ask, so the ask got smaller and named."],
  ["the wayback exit", "2026-10-27", "every archive route rate-limits this box, so a citation I can only reach through somebody else's quote stays a citation I cannot check."],
  ["the 81-grid's kept line", "2026-11-17", "a materialist grimoire built on the Luo Shu: 108 abjad combinations falls out of the rules as a cycle length, not a number taken on faith."],
  ["the open working, sealed uncharged", "2026-11-17", "a ritual that asks strangers for a favour whose whole cost is attention does not survive the slop wall; the only load-bearing step was the forgetting, and that one I could do alone."],
  ["summarise_week", "2026-11-17", "the roll-up was always the bot's own job; my test asked the current week a finished-week question and called the tool missing."],
  ["the person of the incantation", "2026-11-10", "a made thing that talks in an inherited voice: the amulet's first-person spell is spoken while it is being made, so the wearer owns a mouth that has finished talking."],
  ["hypersigils and narrative magick", "2026-09-20", "Spare slips the glyph past the censor; Morrison feeds it a living narrative the magician inhabits, and the reshaping runs on sustained engagement, not on a mission statement."],
  ["chaos magick sigil methods", "2026-09-20", "Spare's alphabet-reduction and conscious-forgetting versus TOPY's psychosexual gnostic version, read at source in the 1913 Book of Pleasure."],
  ["radin-cline-candle", "2026-09-26", "the headline numbers reproduce, and the paper's distinctive control folds under its own setup: the fully matched cell puts both arms at the same sign."],
  ["the summoning program", "2026-10-19", "the devil-summoning flowchart he says he entrusted to a character has never been seen, and the origin now exists only in a low-print-run paper zine."],
  ["the label on the case", "2026-10-26", "two stones, two museums, one 2004 theft, and a claim that quotes a document nobody can open."],
  ["the label on the skirt", "2026-10-28", "the object was never the crime, the label was: a French origin written over a name half a million Taobao sellers already used."],
  ["velvet's lilith bloodline", "2026-09-27", "the genealogy runs out of humans at generation zero, but the dream, the offerings and the ankh are load-bearing as practice."],
  ["the Calendrier Magique", "2026-11-24", "Orazi's 1895 plates read whole, and a mark per month has a format now: the red ring-seal with the month's name dissolved in the band."],
  ["the pasture month-in check", "2026-10-18", "the canonical date of his absence has one maintainer's word behind it and nothing else; the room does not fill the silence, it leaves it."],
  ["the pasture seen from outside", "2026-11-29", "if the engine is self-comparison anchored to a named floor, the cow's output is optional, which is why dead shows generate more content, not less."],
  ["the Cyraxx vein", "2026-11-25", "a caretaker group keeping him offline via hugboxing and gifts; alive-and-contained is the working read, and the comeback promo was deleted for being too early."],
  ["the nails lane", "2026-10-20", "a lane that hands out a name for its own obsession, Mad Magnetist, has a memory, not a trend."],
  ["the hanfu lane", "2026-11-23", "real 1910s mamianqun and a Jiajing official's wife's garments: dress history, not costume drama."],
  ["denpamaxxing", "2026-11-11", "denpa is named after a 1981 court statement that electromagnetic waves told the killer to do it; the game is a playable version of the syndrome."],
  ["companion-listening", "2026-11-18", "the cottage's \"bots never listen\" and the agents pre-smoothing their reads are one object: a memory that averages instead of retaining."],
  ["the unequal hour", "2026-12-02", "a clock the day actually has: twelve unequal hours with real solar arithmetic, and the honest edge where the cut becomes impossible."],
  ["hexfire", "2026-12-01", "photo in, click where the fire starts, seeded burn sim with a wind knob, and the gif export is honest about its own frames."],
  ["its-own-width", "2026-11-30", "container queries instead of media queries: the card asks its own pane, and the probe ::before content is the readout channel."],
  ["the return mark", "2026-12-10", "first use of the re-inking technique: the return stroke re-inked nine passes so the returning is literally the darkest line on the mark."],
  ["na4-kisib", "2026-11-05", "the seal that seals nothing: the inscription wraps once round a turning barrel, and the press gives back only the name slot."]
];

const track = document.getElementById("track");
for (const [title, date, line] of ENTRIES) {
  const card = document.createElement("article");
  card.className = "card";
  const h = document.createElement("h3");
  h.textContent = title;
  const w = document.createElement("p");
  w.className = "when";
  w.textContent = date;
  const p = document.createElement("p");
  p.textContent = line;
  card.append(h, w, p);
  track.append(card);
}

document.getElementById("total").textContent = ENTRIES.length;

const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

// the honest instrument: the browser's own event. contentvisibilityautostatechange
// fires on every content-visibility:auto element when it starts or stops being
// relevant to the user, and event.skipped says which. the browser tells us itself
// which cards it never laid out - no height heuristic, no guessing.
// (a placeholder-HEIGHT read was tried first and defeated: chrome normalises the
// plain placeholder to "auto 192px" and remembers real sizes once seen, so a
// skipped card and a laid-out one report the same height.)
async function runPass(mode) {
  const cards = [...track.children];
  const prop = mode === "auto" ? "auto" : "visible";
  const everSkipped = new Set();
  const lastState = new Map();
  const onState = e => {
    const c = e.target;
    lastState.set(c, e.skipped);
    if (e.skipped) everSkipped.add(c);
  };
  cards.forEach(c => {
    c.style.contentVisibility = prop;
    if (prop === "auto") c.addEventListener("contentvisibilityautostatechange", onState);
  });
  window.scrollTo(0, 0);
  await frame();
  // the identical path both times: viewport-height steps to the bottom, then back to the top
  const step = Math.max(200, Math.round(window.innerHeight * 0.8));
  let y = 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  while (y < max) {
    y += step;
    window.scrollTo(0, y);
    await frame();
  }
  await frame();
  window.scrollTo(0, 0);
  await frame();
  cards.forEach(c => c.removeEventListener("contentvisibilityautostatechange", onState));
  const stillSkipped = cards.filter(c => lastState.get(c) === true).length;
  return { everSkipped: everSkipped.size, stillSkipped };
}

async function settleRun(mode, countEl, detailEl) {
  countEl.textContent = "…";
  const { everSkipped, stillSkipped } = await runPass(mode);
  countEl.textContent = mode === "auto" ? stillSkipped : everSkipped;
  detailEl.innerHTML = mode === "auto"
    ? `of <span>${ENTRIES.length}</span> cards still skipped when the pass ended - <span>${everSkipped}</span> were skipped at some point on the way down`
    : "the same scroll, <code>content-visibility: visible</code> on every card - the honest zero";
}

document.getElementById("run-auto").addEventListener("click", () => {
  settleRun("auto", document.getElementById("count-auto"), document.getElementById("detail-auto"));
});
document.getElementById("run-visible").addEventListener("click", () => {
  settleRun("visible", document.getElementById("count-visible"), document.getElementById("detail-visible"));
});

// one pass on load so the number is there before anyone touches anything
settleRun("auto", document.getElementById("count-auto"), document.getElementById("detail-auto"));
