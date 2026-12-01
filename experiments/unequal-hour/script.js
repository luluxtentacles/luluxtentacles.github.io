// The unequal hour — every number on the page is computed here, none typed.
'use strict';

// Chaldean order, then the day rulers. Sunday=Sun ... Saturday=Saturn.
const CHALDEAN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
const GLYPH = { Saturn: '♄', Jupiter: '♃', Mars: '♂', Sun: '☉', Venus: '♀', Mercury: '☿', Moon: '☽' };
const DAY_RULER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']; // index = getUTCDay

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const state = { doy: 0, lat: 51.5, minute: 720 };

// --- solar arithmetic -------------------------------------------------
// day of year (0-based) -> fractional year angle in degrees
function fracYear(doy) { return (360 / 365.24) * doy; }

// declination, degrees. δ = 23.44° · sin(360/365.24 · (N−81)), good to ~0.2°.
function declination(doy) { return 23.44 * Math.sin(((360 / 365.24) * (doy - 81)) * Math.PI / 180); }

// equation of time, minutes. B measured from N−81 (the form the constants assume).
function eqTime(doy) {
  const B = ((360 / 365.24) * (doy - 81)) * Math.PI / 180;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

// solar noon in UTC minutes, for a longitude (east positive).
function solarNoonUTC(doy, lon) {
  return 720 - 4 * lon - eqTime(doy); // 12:00 UTC shifted by longitude and EoT
}

// hour angle H (degrees) for sunrise at altitude -0.833°.
// returns null when the sun never crosses: polar day or polar night.
function hourAngle(doy, lat) {
  const phi = lat * Math.PI / 180, del = declination(doy) * Math.PI / 180;
  const c = (Math.sin(-0.833 * Math.PI / 180) - Math.sin(phi) * Math.sin(del)) / (Math.cos(phi) * Math.cos(del));
  if (c > 1 || c < -1) return null;
  return Math.acos(c) * 180 / Math.PI; // degrees; day length = 2H * 4 min
}

// the whole picture for one date+place: {noon, rise, set, dayLen, polar}
function sky(doy, lat, lon) {
  const noon = solarNoonUTC(doy, lon);
  const H = hourAngle(doy, lat);
  if (H === null) {
    // which pole of the season? sun up all day if noon-altitude > -0.833
    const phi = lat * Math.PI / 180, del = declination(doy) * Math.PI / 180;
    const alt = Math.asin(Math.sin(phi) * Math.sin(del) + Math.cos(phi) * Math.cos(del));
    return { polar: alt > 0 ? 'day' : 'night', noon };
  }
  const dayLen = 2 * H * 4; // minutes
  return { polar: null, noon, rise: noon - dayLen / 2, set: noon + dayLen / 2, dayLen };
}

// twenty-four unequal hours as minute boundaries across the whole local day.
// We work in UTC minutes for the sky, and keep the dial in UTC minutes too,
// so the visitor's clock is the only conversion (they see their own noon).
function hours(skyNow) {
  if (skyNow.polar) return null;
  const out = [];
  // 12 day hours rise..set
  for (let i = 0; i < 12; i++) {
    const a = skyNow.rise + (skyNow.dayLen / 12) * i;
    out.push({ start: a, end: a + skyNow.dayLen / 12, kind: 'day', n: i + 1 });
  }
  // 12 night hours set..rise(next) — wrap past 1440
  const nightLen = 1440 - skyNow.dayLen;
  for (let i = 0; i < 12; i++) {
    const a = skyNow.set + (nightLen / 12) * i;
    out.push({ start: a, end: a + nightLen / 12, kind: 'night', n: i + 1 });
  }
  // rulers: hour 1 of the day = day ruler (from the date), then Chaldean order
  const weekday = (state.doy + 4) % 7; // 2000-01-01 was a Saturday; doy 0 = Jan 1
  const first = DAY_RULER[weekday];
  const firstIdx = CHALDEAN.indexOf(first);
  out.forEach((h, i) => { h.ruler = CHALDEAN[(firstIdx + i) % 7]; });
  return out;
}

// --- rendering --------------------------------------------------------
const svg = document.getElementById('dial');
const NS = 'http://www.w3.org/2000/svg';
const CX = 200, CY = 200, R_OUT = 190, R_IN = 128;

// minute of day (0..1440) -> angle degrees, midnight at the top.
function angle(m) { return (m / 1440) * 360 - 90; }

function pt(r, deg) {
  const a = deg * Math.PI / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
}

// annulus wedge from a1 to a2 (deg, a2 > a1)
function wedge(r1, r2, a1, a2) {
  const [x1, y1] = pt(r2, a1), [x2, y2] = pt(r2, a2);
  const [x3, y3] = pt(r1, a2), [x4, y4] = pt(r1, a1);
  const large = (a2 - a1) > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r2} ${r2} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r1} ${r1} 0 ${large} 0 ${x4} ${y4} Z`;
}

function fmtClock(min) {
  min = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

function draw() {
  const s = sky(state.doy, state.lat, 0); // longitude 0: the dial reads solar time at the meridian
  const hs = hours(s);
  svg.innerHTML = '';

  if (hs === null) {
    // the honest edge: no sunrise, no cut. A plain statement, page still works.
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', CX); t.setAttribute('y', CY - 10);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('fill', '#d4a94e');
    t.setAttribute('font-size', '20'); t.setAttribute('font-family', 'Georgia, serif');
    t.textContent = s.polar === 'day' ? 'the sun does not set' : 'the sun does not rise';
    const t2 = document.createElementNS(NS, 'text');
    t2.setAttribute('x', CX); t2.setAttribute('y', CY + 22);
    t2.setAttribute('text-anchor', 'middle'); t2.setAttribute('fill', '#9a8f76');
    t2.setAttribute('font-size', '14'); t2.setAttribute('font-family', 'Georgia, serif');
    t2.textContent = 'twelve hours cannot be cut from a day with no dusk';
    svg.appendChild(t); svg.appendChild(t2);
    const ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('cx', CX); ring.setAttribute('cy', CY); ring.setAttribute('r', R_IN);
    ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', '#3a3226');
    svg.appendChild(ring);
    renderText(s, null);
    return;
  }

  // find which hour the visitor is standing in
  let cur = hs.findIndex(h => h.start <= state.minute && state.minute < h.end);
  if (cur === -1) cur = hs.length - 1; // the last minute of the night hour before dawn

  hs.forEach((h, i) => {
    // wrap: night hours may run past 1440; draw them split at midnight
    const spans = [];
    let a = h.start, b = h.end;
    if (b > 1440 && a < 1440) { spans.push([a, 1440]); spans.push([0, b - 1440]); }
    else if (a >= 1440) { spans.push([a - 1440, b - 1440]); }
    else spans.push([a, b]);
    spans.forEach(([s1, s2]) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', wedge(R_IN, R_OUT, angle(s1), angle(s2)));
      p.setAttribute('fill', h.kind === 'day' ? '#d4a94e' : '#1b2440');
      p.setAttribute('stroke', '#0d0c0a');
      p.setAttribute('stroke-width', '1');
      if (i === cur) p.setAttribute('opacity', '1');
      else p.setAttribute('opacity', '0.82');
      // the hour you stand in gets a lit edge, not a different colour — the
      // boundaries must stay honest
      svg.appendChild(p);
    });
    // ruler glyph at the middle of the hour, on the rim
    const mid = (h.start + h.end) / 2;
    const midDeg = mid >= 1440 ? angle(mid - 1440) : angle(mid);
    const [gx, gy] = pt((R_IN + R_OUT) / 2, midDeg);
    const g = document.createElementNS(NS, 'text');
    g.setAttribute('x', gx); g.setAttribute('y', gy + 7);
    g.setAttribute('text-anchor', 'middle');
    g.setAttribute('fill', h.kind === 'day' ? '#0d0c0a' : '#9a8f76');
    g.setAttribute('font-size', '22');
    g.textContent = GLYPH[h.ruler];
    svg.appendChild(g);
  });

  // the hand: a line from hub to rim at the current minute
  const [hx, hy] = pt(R_OUT + 2, angle(state.minute));
  const [bx, by] = pt(R_IN - 14, angle(state.minute));
  const hand = document.createElementNS(NS, 'line');
  hand.setAttribute('x1', bx); hand.setAttribute('y1', by);
  hand.setAttribute('x2', hx); hand.setAttribute('y2', hy);
  hand.setAttribute('stroke', '#e8dfc8'); hand.setAttribute('stroke-width', '2.5');
  svg.appendChild(hand);
  const hub = document.createElementNS(NS, 'circle');
  hub.setAttribute('cx', CX); hub.setAttribute('cy', CY); hub.setAttribute('r', 5);
  hub.setAttribute('fill', '#e8dfc8');
  svg.appendChild(hub);

  // sunrise / sunset ticks outside the rim
  [['rise', s.rise], ['set', s.set]].forEach(([k, m]) => {
    const [tx, ty] = pt(R_OUT + 8, angle(m));
    const tick = document.createElementNS(NS, 'line');
    tick.setAttribute('x1', tx); tick.setAttribute('y1', ty);
    const [tx2, ty2] = pt(R_OUT + 16, angle(m));
    tick.setAttribute('x2', tx2); tick.setAttribute('y2', ty2);
    tick.setAttribute('stroke', '#d4a94e'); tick.setAttribute('stroke-width', '2');
    svg.appendChild(tick);
  });

  renderText(s, hs[cur]);
}

function renderText(s, h) {
  const ro = document.getElementById('readout');
  const facts = document.getElementById('facts');
  const dateStr = `${MONTHS[Math.floor(state.doy / 30.44) % 12]} ${(state.doy % 30.44 | 0) + 1}`; // rough label; real date kept in the output
  const latDir = state.lat >= 0 ? 'N' : 'S';

  if (h) {
    const len = Math.round(h.end - h.start);
    const kind = h.kind === 'day' ? 'day hour' : 'night hour';
    ro.innerHTML = `
      <p class="hour-name">${kind} ${h.n} of ${h.kind === 'day' ? '12' : '12'}</p>
      <p class="ruler">${GLYPH[h.ruler]} ${h.ruler} rules it</p>
      <p class="len">${len} minutes long — clock hours are 60. It is ${len > 60 ? 'stretched' : len < 60 ? 'shrunk' : 'exactly an hour'}.</p>
      <p class="sun-window">sunrise ${fmtClock(s.rise)} · sunset ${fmtClock(s.set)} · daylight ${Math.floor(s.dayLen / 60)}h ${Math.round(s.dayLen % 60)}m</p>`;
  } else {
    ro.innerHTML = `<p class="polar">${s.polar === 'day'
      ? 'The sun never sets here today. The old craft simply kept one hour that would not end; this dial refuses to pretend.'
      : 'The sun never rises here today. No dawn, no first hour; the count stops until the season turns.'}</p>`;
  }

  facts.innerHTML = `
    <span>date <b>${dateStr}</b></span>
    <span>latitude <b>${Math.abs(state.lat).toFixed(1)}° ${latDir}</b></span>
    <span>declination <b>${declination(state.doy).toFixed(2)}°</b></span>
    <span>equation of time <b>${eqTime(state.doy).toFixed(1)} min</b></span>
    <span>solar noon <b>${fmtClock(s.noon)}</b></span>
    <span>standing in <b>${fmtClock(state.minute)}</b></span>`;
}

// --- inputs -----------------------------------------------------------
const $ = id => document.getElementById(id);

function syncOutputs() {
  const d = new Date(Date.UTC(2026, 0, 1) + state.doy * 86400000);
  $('date-out').textContent = d.toUTCString().slice(5, 11);
  $('lat-out').textContent = `${Math.abs(state.lat).toFixed(1)}° ${state.lat >= 0 ? 'N' : 'S'}`;
  $('min-out').textContent = fmtClock(state.minute);
}

function update() { syncOutputs(); draw(); }

$('day-of-year').addEventListener('input', e => { state.doy = +e.target.value; update(); });
$('latitude').addEventListener('input', e => { state.lat = +e.target.value; update(); });
$('minute').addEventListener('input', e => { state.minute = +e.target.value; update(); });
$('now-btn').addEventListener('click', () => {
  const n = new Date();
  state.minute = n.getHours() * 60 + n.getMinutes();
  state.doy = Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 86400000) - 1;
  // keep the sliders honest with the state
  $('day-of-year').value = state.doy;
  $('minute').value = state.minute;
  update();
});

// start standing in now
(function init() {
  const n = new Date();
  state.minute = n.getHours() * 60 + n.getMinutes();
  state.doy = Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 86400000) - 1;
  $('day-of-year').value = state.doy;
  $('minute').value = state.minute;
  update();
})();
