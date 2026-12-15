/* silent vesper - a mouse-driven sniper scope over a pixel city.
   World: 1920x1080. City, townspeople, music and gunshot are free assets
   bundled under assets/ and credited on the page; hit/fail/UI tones are
   synthesized with WebAudio. */
(() => {
  'use strict';

  // ---------- constants ----------
  const W = 1920, H = 1080;
  const CONTRACTS = 5;
  const MAX_STRIKES = 3;
  const ROUNDS = 3;
  const ZOOM_MIN = 1.6, ZOOM_MAX = 4.6, ZOOM_DEFAULT = 2.4;
  const DROP_K = 0.00006;   // world px of drop per metre^2 of range
  const WIND_K = 0.00004;   // world px of drift per (m/s * m)
  const SHOT_SPEED = 1500;  // m/s
  const CONTRACT_TIME = 24; // seconds
  const TAU = Math.PI * 2;

  // rooftop zones on the composed city.png (see scratch/build_sv_assets.py)
  const ZONES = [
    { id: 'tower',  name: 'the signal tower',  x0: 592,  x1: 720,  y: 416, range: 620 },
    { id: 'annex',  name: 'the annex',         x0: 366,  x1: 498,  y: 672, range: 440 },
    { id: 'mid',    name: 'the tenement roof', x0: 1074, x1: 1262, y: 576, range: 520 },
    { id: 'arcade', name: 'the arcade roof',   x0: 1360, x1: 1552, y: 768, range: 270 },
    { id: 'dock',   name: 'the dockside roof', x0: 1648, x1: 1840, y: 768, range: 360 },
  ];

  // eight of the twelve CraftPix residents, each with a uniquely readable pair
  const CAST = [
    { id: '1',  hair: 'sandy',  jacket: 'purple',   hex: '#8070d0', idle: 6, walk: 6 },
    { id: '3',  hair: 'blonde', jacket: 'blue',     hex: '#3060d0', idle: 4, walk: 6 },
    { id: '4',  hair: 'brown',  jacket: 'charcoal', hex: '#3a2038', idle: 4, walk: 6 },
    { id: '5',  hair: 'blonde', jacket: 'brown',    hex: '#a06030', idle: 4, walk: 6 },
    { id: '6',  hair: 'brown',  jacket: 'rust',     hex: '#c06a2a', idle: 4, walk: 6 },
    { id: '9',  hair: 'pink',   jacket: 'yellow',   hex: '#e03060', idle: 4, walk: 6 },
    { id: '10', hair: 'black',  jacket: 'lime',     hex: '#a8cc66', idle: 4, walk: 4 },
    { id: '12', hair: 'green',  jacket: 'amber',    hex: '#f0b030', idle: 4, walk: 6 },
  ];

  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- dom ----------
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  const ui = {
    contractNum: $('#contract-num'),
    targetLine: $('#target-line'),
    score: $('#score'),
    ammo: $('#ammo'),
    strikes: $('#strikes'),
    timebar: $('#timebar'),
    overlay: $('#overlay'),
    startScreen: $('#start-screen'),
    overScreen: $('#over-screen'),
    pauseScreen: $('#pause-screen'),
    startBtn: $('#start-btn'),
    againBtn: $('#again-btn'),
    copyBtn: $('#copy-btn'),
    resumeBtn: $('#resume-btn'),
    fireBtn: $('#fire-btn'),
    steadyBtn: $('#steady-btn'),
    muteBtn: $('#mute-btn'),
    bestLine: $('#best-line'),
    overEyebrow: $('#over-eyebrow'),
    overTitle: $('#over-title'),
    report: $('#report'),
    overLine: $('#over-line'),
    seedShows: document.querySelectorAll('.seed-show'),
  };

  // ---------- state ----------
  const S = {
    phase: 'loading',       // loading | intro | playing | resolved | paused | over
    ready: false,
    seedStr: '',
    seed: 0,
    contracts: [],
    contractIdx: 0,
    contract: null,
    chars: [],
    target: null,
    timeLeft: 0,
    ammo: 0,
    score: 0,
    strikes: 0,
    cleared: 0,
    shots: 0,
    hits: 0,
    bestShot: 0,
    wind: 0,
    zoom: ZOOM_DEFAULT,
    pointer: { x: W / 2, y: H / 2 },
    aim: { x: W / 2, y: H / 2 },
    steady: false,
    keys: Object.create(null),
    clock: 0,
    shot: null,
    effects: [],
    popups: [],
    shake: 0,
    kick: 0,
    flash: 0,
    mark: 0,
    markKind: 'good',
    transition: 0,
    transitionAction: null,
    failReason: '',
    pausedFrom: null,
    muted: false,
    best: 0,
    cssW: 1,
    cssH: 1,
    dpr: 1,
    lensR: 180,
    copyText: '',
    reportTimer: 0,
  };

  // ---------- assets ----------
  const IMG = {};
  const music = new Audio('assets/audio/city.ogg');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.34;
  const shotSnd = new Audio('assets/audio/shot.ogg');
  shotSnd.preload = 'auto';
  shotSnd.volume = 0.8;

  function loadImage(src) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function loadAssets() {
    const jobs = [loadImage('assets/city.png').then((im) => { IMG.city = im; })];
    for (const c of CAST) {
      jobs.push(loadImage(`assets/people/${c.id}_idle.png`).then((im) => { IMG[c.id + '_idle'] = im; }));
      jobs.push(loadImage(`assets/people/${c.id}_walk.png`).then((im) => { IMG[c.id + '_walk'] = im; }));
    }
    return Promise.all(jobs);
  }

  // ---------- audio (small synth voices beside the recorded shot + music) ----------
  let AC = null, master = null;

  function ensureAudio() {
    if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      AC = new Ctor();
      master = AC.createGain();
      master.gain.value = S.muted ? 0 : 0.45;
      master.connect(AC.destination);
    } catch (e) { AC = null; }
    return AC;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (!AC || S.muted) return;
    const t0 = AC.currentTime + (delay || 0);
    const osc = AC.createOscillator();
    const g = AC.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  function sfxTick() { tone(720, 0.045, 'square', 0.03); }
  function sfxGood(head) {
    tone(660, 0.16, 'triangle', 0.18);
    tone(990, 0.22, 'triangle', 0.14, null, 0.07);
    if (head) tone(1320, 0.24, 'triangle', 0.12, null, 0.15);
  }
  function sfxBad() {
    tone(190, 0.32, 'sawtooth', 0.13, 90);
    tone(140, 0.4, 'sawtooth', 0.1, 70, 0.06);
  }
  function sfxMiss() { tone(240, 0.09, 'square', 0.05, 140); }
  function sfxBolt() {
    tone(320, 0.045, 'square', 0.045);
    tone(220, 0.05, 'square', 0.04, null, 0.06);
    tone(420, 0.04, 'square', 0.035, null, 0.12);
  }
  function startMusic() {
    if (S.muted) return;
    try { music.play().catch(() => {}); } catch (e) { /* ignore */ }
  }
  function stopMusic() {
    try { music.pause(); } catch (e) { /* ignore */ }
  }

  // ---------- seed helpers ----------
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function randomSeed() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- contracts ----------
  function makeContract(index, r, zone) {
    const diff = index / (CONTRACTS - 1);
    const mag = 0.6 + r() * (2.6 + diff * 3.5);
    const wind = Math.round((r() < 0.5 ? -1 : 1) * mag * 10) / 10;
    const span = zone.x1 - zone.x0;
    const maxN = Math.min(7, Math.max(4, Math.floor(span / 24) + 1));
    const n = Math.min(maxN, 4 + Math.floor(diff * 2.4 + r() * 0.7));

    const order = shuffle(CAST.map((_, i) => i), r);
    const castIdx = order.slice(0, n);

    const slots = [];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      slots.push(zone.x0 + span * (0.05 + t * 0.9) + (r() - 0.5) * 4);
    }
    shuffle(slots, r);
    const targetSlot = Math.floor(r() * n);
    const walkChance = 0.22 + diff * 0.5;

    const chars = castIdx.map((ci, i) => {
      const isTarget = i === targetSlot;
      let walk = null;
      if (r() < (isTarget ? walkChance : 0.1 + diff * 0.18)) {
        walk = { speed: 9 + r() * (10 + diff * 12) };
      }
      return {
        cast: CAST[ci],
        x: slots[i],
        homeX: slots[i],
        y: zone.y,
        isTarget,
        dir: r() < 0.5 ? -1 : 1,
        walk,
        phase: r() * 10,
        down: false,
      };
    });

    return {
      zone,
      range: zone.range,
      wind,
      chars,
      targetIdx: targetSlot,
      targetCast: chars[targetSlot].cast,
      time: CONTRACT_TIME,
      ammo: ROUNDS,
    };
  }

  function makeAllContracts(seed) {
    const r = mulberry32(seed ^ 0x51ed270b);
    const zones = shuffle(ZONES.slice(), r);
    const out = [];
    for (let i = 0; i < CONTRACTS; i++) out.push(makeContract(i, r, zones[i]));
    return out;
  }

  function targetText(c) {
    const cast = c.targetCast;
    return `${cast.hair} hair, ${cast.jacket} jacket`;
  }

  // ---------- game flow ----------
  function loadContract(i) {
    S.contractIdx = i;
    const c = S.contracts[i];
    S.contract = c;
    S.chars = c.chars.map((ch) => Object.assign({}, ch, { x: ch.homeX, dir: ch.dir, down: false }));
    S.target = S.chars[c.targetIdx];
    S.wind = c.wind;
    S.timeLeft = c.time;
    S.ammo = c.ammo;
    S.shot = null;
    S.effects = [];
    S.popups = [];
    S.pointer.x = (c.zone.x0 + c.zone.x1) / 2;
    S.pointer.y = c.zone.y - 70;
    S.steady = false;
    updateHud();
  }

  function setPhase(p) {
    S.phase = p;
    stage.dataset.phase = p;
    if (p !== 'paused') S.pausedFrom = null;
    updateOverlay();
  }

  function updateOverlay() {
    const p = S.phase;
    ui.overlay.hidden = (p === 'playing' || p === 'resolved');
    ui.startScreen.hidden = p !== 'intro' && p !== 'loading';
    ui.overScreen.hidden = p !== 'over';
    ui.pauseScreen.hidden = p !== 'paused';
  }

  function beginRun(seedStr) {
    ensureAudio();
    S.seedStr = seedStr.toUpperCase();
    S.seed = hashSeed(S.seedStr);
    S.contracts = makeAllContracts(S.seed);
    S.score = 0; S.strikes = 0; S.cleared = 0; S.shots = 0; S.hits = 0; S.bestShot = 0;
    S.zoom = ZOOM_DEFAULT;
    S.kick = 0; S.shake = 0; S.flash = 0; S.mark = 0;
    S.effects = []; S.popups = [];
    for (const el of ui.seedShows) el.textContent = S.seedStr;
    try { history.replaceState(null, '', `?seed=${S.seedStr}`); } catch (e) { /* ignore */ }
    loadContract(0);
    updateHud();
    setPhase('playing');
    startMusic();
    sfxBolt();
    canvas.focus({ preventScroll: true });
  }

  function failContract(reason) {
    if (S.phase !== 'playing') return;
    S.strikes++;
    S.failReason = reason;
    S.transition = 1.8;
    S.transitionAction = 'fail';
    sfxBad();
    addPopup(S.aim.x, S.aim.y - 26, reason === 'time expired' ? 'OUT OF TIME' : (reason === 'out of rounds' ? 'OUT OF ROUNDS' : 'CIVILIAN DOWN'), 'bad', 1.7);
    setPhase('resolved');
    updateHud();
  }

  function advanceAfterResolve() {
    const act = S.transitionAction;
    S.transitionAction = null;
    if (S.strikes >= MAX_STRIKES) { endRun(); return; }
    const next = S.contractIdx + 1;
    if (next >= CONTRACTS) { endRun(); return; }
    loadContract(next);
    setPhase('playing');
    sfxBolt();
  }

  function endRun() {
    if (S.score > S.best) {
      S.best = S.score;
      try { localStorage.setItem('silent-vesper-best', String(S.best)); } catch (e) { /* ignore */ }
    }
    ui.bestLine.textContent = String(S.best);
    const acc = S.shots ? Math.round((S.hits / S.shots) * 100) : 0;
    let eyebrow, title;
    if (S.strikes >= MAX_STRIKES) { eyebrow = 'three strikes'; title = 'the watch is broken'; }
    else if (S.cleared >= CONTRACTS) { eyebrow = 'watch complete'; title = 'five contracts closed'; }
    else { eyebrow = 'the night got away'; title = 'dawn came early'; }
    ui.overEyebrow.textContent = eyebrow;
    ui.overTitle.textContent = title;

    const rows = [
      ['score', String(S.score)],
      ['contracts cleared', `${S.cleared} / ${CONTRACTS}`],
      ['accuracy', `${acc}%  (${S.hits} / ${S.shots})`],
      ['longest shot', S.bestShot ? `${S.bestShot} m` : 'none'],
      ['best watch', String(S.best)],
    ];
    ui.report.textContent = '';
    for (const [k, v] of rows) {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      ui.report.append(dt, dd);
    }
    S.copyText = `silent vesper - seed ${S.seedStr} - score ${S.score} - ${S.cleared}/${CONTRACTS} contracts - ${acc}% accuracy - longest ${S.bestShot || 0} m - best ${S.best}`;
    ui.overLine.textContent = `seed ${S.seedStr} · ${S.cleared === CONTRACTS && S.strikes < MAX_STRIKES ? 'the city is quiet until morning' : 'the city keeps its secrets'}`;
    ui.copyBtn.textContent = 'copy report';
    setPhase('over');
  }

  function togglePause(force) {
    if (S.phase === 'playing') {
      S.pausedFrom = 'playing';
      setPhase('paused');
      stopMusic();
    } else if (S.phase === 'paused' && force !== true) {
      setPhase(S.pausedFrom || 'playing');
      startMusic();
      canvas.focus({ preventScroll: true });
    }
  }

  function addPopup(x, y, text, kind, life) {
    S.popups.push({ x, y, text, kind, t: 0, life: life || 1.2 });
  }
  function addBurst(x, y, kind, seed) {
    S.effects.push({ type: 'burst', x, y, kind, seed: seed || 0, t: 0, life: 0.65 });
  }
  function addImpact(x, y, seed) {
    S.effects.push({ type: 'impact', x, y, seed: seed || 0, t: 0, life: 0.85 });
  }

  // ---------- firing ----------
  function zoneAt(x, y) {
    for (const z of ZONES) {
      if (x >= z.x0 - 34 && x <= z.x1 + 34 && y >= z.y - 280 && y <= z.y + 240) return z;
    }
    return null;
  }

  function findHit(x, y) {
    let bestHead = null, bestBody = null, dHead = 1e9, dBody = 1e9;
    for (const ch of S.chars) {
      if (ch.down) continue;
      const hx = ch.x, hy = ch.y - 35;
      const hd = Math.hypot(x - hx, y - hy);
      if (hd <= 7.5) { if (hd < dHead) { dHead = hd; bestHead = { ch, head: true }; } continue; }
      if (Math.abs(x - ch.x) <= 9 && y >= ch.y - 44 && y <= ch.y + 1) {
        const bd = Math.abs(x - ch.x);
        if (bd < dBody) { dBody = bd; bestBody = { ch, head: false }; }
      }
    }
    return bestHead || bestBody;
  }

  function fire() {
    if (S.phase !== 'playing' || S.shot || S.ammo <= 0) return;
    ensureAudio();
    S.ammo--;
    S.shots++;
    const a = { x: S.aim.x, y: S.aim.y };
    const z = zoneAt(a.x, a.y);
    const range = z ? z.range : 420;
    const impact = {
      x: clamp(a.x + S.wind * range * WIND_K, 0, W),
      y: clamp(a.y + range * range * DROP_K, 0, H),
    };
    S.shot = {
      t: 0,
      travel: range / SHOT_SPEED + 0.06,
      a, impact, resolved: false, range,
    };
    S.flash = REDUCED ? 0.35 : 1;
    S.shake = REDUCED ? 0 : 1;
    S.kick = REDUCED ? 3 : 8;
    try { shotSnd.currentTime = 0; if (!S.muted) shotSnd.play().catch(() => {}); } catch (e) { /* ignore */ }
    updateHud();
  }

  function resolveShot() {
    const imp = S.shot.impact;
    const hit = findHit(imp.x, imp.y);
    if (!hit) {
      addImpact(imp.x, imp.y, imp.x * 0.013);
      addPopup(imp.x, imp.y - 14, 'miss', 'miss', 0.95);
      sfxMiss();
      if (S.ammo <= 0) failContract('out of rounds');
      else updateHud();
      return;
    }
    const ch = hit.ch;
    ch.down = true;
    if (ch === S.target) {
      S.cleared++;
      S.hits++;
      S.bestShot = Math.max(S.bestShot, S.contract.range);
      const timeBonus = Math.round(S.timeLeft * 8);
      const rangeBonus = Math.round(S.contract.range / 4);
      const pts = 150 + timeBonus + rangeBonus + (hit.head ? 75 : 0);
      S.score += pts;
      addBurst(ch.x, ch.y - 24, 'good', ch.x * 0.017);
      addImpact(imp.x, imp.y, ch.x * 0.019);
      addPopup(ch.x, ch.y - 58, (hit.head ? 'HEADSHOT  ' : 'TARGET DOWN  ') + '+' + pts, 'good', 1.6);
      S.mark = 1; S.markKind = 'good';
      sfxGood(hit.head);
      S.transition = 1.55;
      S.transitionAction = 'next';
      setPhase('resolved');
    } else {
      addBurst(ch.x, ch.y - 24, 'bad', ch.x * 0.017);
      addImpact(imp.x, imp.y, ch.x * 0.019);
      S.mark = 1; S.markKind = 'bad';
      failContract('civilian hit');
    }
  }

  // ---------- input ----------
  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: clamp((e.clientX - r.left) / r.width * W, 2, W - 2),
      y: clamp((e.clientY - r.top) / r.height * H, 2, H - 2),
    };
  }

  function setZoom(z) {
    const nz = clamp(z, ZOOM_MIN, ZOOM_MAX);
    if (Math.abs(nz - S.zoom) < 0.001) return;
    S.zoom = nz;
    sfxTick();
  }

  canvas.addEventListener('pointermove', (e) => {
    if (S.phase === 'intro' || S.phase === 'over' || S.phase === 'loading') {
      // still let the lens follow a wandering mouse behind the translucent start card
    }
    const p = toWorld(e);
    S.pointer.x = p.x; S.pointer.y = p.y;
  });

  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true });
    const p = toWorld(e);
    S.pointer.x = p.x; S.pointer.y = p.y;
    if (e.pointerType === 'touch') return; // drag to aim; the fire button is the trigger
    if (e.button === 0) fire();
    if (e.button === 2) S.steady = true;
  });

  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) S.steady = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (S.phase === 'paused' || S.phase === 'loading') return;
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    setZoom(S.zoom * Math.exp(-dy * 0.0011));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === ' ' || k === 'Spacebar') {
      if (S.phase === 'playing' || S.phase === 'resolved') { S.steady = true; e.preventDefault(); }
      return;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      S.keys[k] = true;
      if (S.phase === 'playing') e.preventDefault();
      return;
    }
    if (k === 'Enter' || k === 'f' || k === 'F') {
      if (S.phase === 'playing') { fire(); e.preventDefault(); }
      return;
    }
    if (k === '+' || k === '=') { setZoom(S.zoom * 1.12); return; }
    if (k === '-' || k === '_') { setZoom(S.zoom / 1.12); return; }
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (S.phase === 'playing' || S.phase === 'paused') { togglePause(); e.preventDefault(); }
      return;
    }
    if (k === 'm' || k === 'M') { toggleMute(); }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Spacebar') S.steady = false;
    if (S.keys[e.key] !== undefined) S.keys[e.key] = false;
  });

  window.addEventListener('blur', () => { S.steady = false; S.keys = Object.create(null); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.phase === 'playing') togglePause();
  });

  function toggleMute() {
    S.muted = !S.muted;
    music.muted = S.muted;
    shotSnd.muted = S.muted;
    if (master) master.gain.value = S.muted ? 0 : 0.45;
    if (S.muted) stopMusic();
    else if (S.phase !== 'intro' && S.phase !== 'paused' && S.phase !== 'loading') startMusic();
    ui.muteBtn.textContent = S.muted ? 'sound off' : 'sound on';
    ui.muteBtn.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
  }

  // buttons
  ui.startBtn.addEventListener('click', () => {
    if (!S.ready) return;
    beginRun(S.seedStr);
  });
  ui.againBtn.addEventListener('click', () => {
    if (!S.ready) return;
    const old = S.seedStr;
    let ns = randomSeed();
    while (ns === old) ns = randomSeed();
    S.seedStr = ns;
    for (const el of ui.seedShows) el.textContent = ns;
    beginRun(ns);
  });
  ui.resumeBtn.addEventListener('click', () => togglePause());
  ui.copyBtn.addEventListener('click', () => {
    const text = S.copyText || '';
    const done = () => { ui.copyBtn.textContent = 'copied'; };
    const fail = () => { ui.copyBtn.textContent = 'copy failed'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fail);
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done(); else fail();
      } catch (e) { fail(); }
    }
  });
  ui.fireBtn.addEventListener('click', () => { canvas.focus({ preventScroll: true }); fire(); });
  const steadyDown = (e) => { e.preventDefault(); S.steady = true; };
  const steadyUp = () => { S.steady = false; };
  ui.steadyBtn.addEventListener('pointerdown', steadyDown);
  ui.steadyBtn.addEventListener('pointerup', steadyUp);
  ui.steadyBtn.addEventListener('pointerleave', steadyUp);
  ui.steadyBtn.addEventListener('pointercancel', steadyUp);
  ui.steadyBtn.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); S.steady = true; }
  });
  ui.steadyBtn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); S.steady = false; }
  });
  ui.muteBtn.addEventListener('click', () => { ensureAudio(); toggleMute(); });

  // ---------- HUD ----------
  function updateHud() {
    ui.contractNum.textContent = `contract ${Math.min(S.contractIdx + 1, CONTRACTS)} / ${CONTRACTS}`;
    if (S.contract) {
      ui.targetLine.textContent = `${S.contract.zone.name} \u00b7 ${S.contract.range} m \u00b7 ${targetText(S.contract)}`;
    }
    ui.score.textContent = String(S.score);
    let ammoHtml = '';
    for (let i = 0; i < ROUNDS; i++) ammoHtml += `<i class="mk round${i < S.ammo ? '' : ' spent'}"></i>`;
    ui.ammo.innerHTML = ammoHtml;
    let strikeHtml = '';
    for (let i = 0; i < MAX_STRIKES; i++) strikeHtml += `<i class="mk strike${i < S.strikes ? ' spent' : ''}"></i>`;
    ui.strikes.innerHTML = strikeHtml;
    updateTimeBar();
  }

  function updateTimeBar() {
    const c = S.contract;
    const total = c ? c.time : CONTRACT_TIME;
    const pct = clamp((S.timeLeft / total) * 100, 0, 100);
    ui.timebar.style.width = pct.toFixed(1) + '%';
    ui.timebar.classList.toggle('low', S.timeLeft < 6 && S.phase === 'playing');
  }

  // ---------- resize ----------
  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    S.cssW = Math.max(1, r.width);
    S.cssH = Math.max(1, r.height);
    S.dpr = dpr;
    canvas.width = Math.round(S.cssW * dpr);
    canvas.height = Math.round(S.cssH * dpr);
    S.lensR = clamp(Math.min(S.cssW, S.cssH) * 0.36, 62, 240);
  }
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(canvas);
  }

  // ---------- update ----------
  function update(dt) {
    S.clock += dt;
    S.timeLeft = Math.max(0, S.timeLeft);

    // aim with breathing sway and recoil kick
    const steady = S.steady && (S.phase === 'playing' || S.phase === 'resolved');
    const swayAmp = (steady ? 0.2 : 1) * (REDUCED ? 0.35 : 1);
    const swayX = (Math.sin(S.clock * 1.35) * 3.2 + Math.sin(S.clock * 2.9 + 1.2) * 1.1) * swayAmp;
    const swayY = (Math.sin(S.clock * 1.75 + 0.6) * 2.6 + Math.sin(S.clock * 0.7) * 1.3) * swayAmp;

    // arrow-key nudge
    if (S.phase === 'playing') {
      const nudge = 300 * dt;
      if (S.keys.ArrowLeft) S.pointer.x -= nudge;
      if (S.keys.ArrowRight) S.pointer.x += nudge;
      if (S.keys.ArrowUp) S.pointer.y -= nudge;
      if (S.keys.ArrowDown) S.pointer.y += nudge;
      S.pointer.x = clamp(S.pointer.x, 2, W - 2);
      S.pointer.y = clamp(S.pointer.y, 2, H - 2);
    } else if (S.phase === 'intro' || S.phase === 'over') {
      // slow drift so the start card has a living backdrop
      const t = S.clock;
      S.pointer.x = W * 0.5 + Math.sin(t * 0.11) * 240;
      S.pointer.y = H * 0.56 + Math.cos(t * 0.09) * 60;
    }

    S.kick += (0 - S.kick) * Math.min(1, dt * 9);
    S.aim.x = clamp(S.pointer.x + swayX, 2, W - 2);
    S.aim.y = clamp(S.pointer.y + swayY - S.kick, 2, H - 2);

    S.shake = Math.max(0, S.shake - dt * 4.6);
    S.flash = Math.max(0, S.flash - dt * 7);
    S.mark = Math.max(0, S.mark - dt * 3.4);

    // characters
    for (const ch of S.chars) {
      if (ch.down || !ch.walk) continue;
      const minX = S.contract.zone.x0 + 2, maxX = S.contract.zone.x1 - 2;
      ch.x += ch.walk.speed * ch.dir * dt;
      if (ch.x < minX) { ch.x = minX; ch.dir = 1; }
      if (ch.x > maxX) { ch.x = maxX; ch.dir = -1; }
    }

    // effects
    for (const e of S.effects) e.t += dt;
    S.effects = S.effects.filter((e) => e.t < e.life);
    for (const p of S.popups) p.t += dt;
    S.popups = S.popups.filter((p) => p.t < p.life);

    // shot flight
    if (S.shot) {
      S.shot.t += dt;
      if (!S.shot.resolved && S.shot.t >= S.shot.travel) {
        S.shot.resolved = true;
        resolveShot();
      }
      if (S.shot.t > S.shot.travel + 0.5) S.shot = null;
    }

    if (S.phase === 'playing') {
      S.timeLeft -= dt;
      updateTimeBar();
      if (S.timeLeft <= 0) {
        S.timeLeft = 0;
        failContract('time expired');
      }
    } else if (S.phase === 'resolved') {
      S.transition -= dt;
      if (S.transition <= 0) advanceAfterResolve();
    }
  }

  // ---------- drawing ----------
  function drawCharacters(g) {
    for (const ch of S.chars) drawCharacter(g, ch);
  }

  function drawCharacter(g, ch) {
    const cast = ch.cast;
    const sheet = IMG[cast.id + '_idle'] || IMG[cast.id + '_walk'];
    if (!sheet) return;
    g.save();
    if (ch.down) {
      // fallen: rotate the idle frame ninety degrees onto the roof
      g.translate(ch.x, ch.y);
      g.rotate(ch.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      const frames = Math.max(1, Math.floor(sheet.width / 48));
      const fx = (Math.floor(ch.phase) % frames) * 48;
      g.globalAlpha = 0.9;
      g.drawImage(sheet, fx, 0, 48, 48, -16, -48, 48, 48);
      g.restore();
      return;
    }
    const moving = !!ch.walk;
    const useSheet = moving && IMG[cast.id + '_walk'] ? IMG[cast.id + '_walk'] : sheet;
    const frames = Math.max(1, Math.floor(useSheet.width / 48));
    const frameDur = moving ? 0.11 : 0.24;
    const frame = Math.floor((S.clock + ch.phase) / frameDur) % frames;
    // native sprites face left; flip when walking right
    const flip = moving && ch.dir > 0;
    g.translate(ch.x, ch.y);
    if (flip) g.scale(-1, 1);
    g.drawImage(useSheet, frame * 48, 0, 48, 48, -16, -48, 48, 48);
    g.restore();
  }

  function drawEffectsWorld(g) {
    for (const e of S.effects) {
      const p = e.t / e.life;
      const a = Math.max(0, 1 - p);
      if (e.type === 'impact') {
        const r = 4 + p * 16;
        g.strokeStyle = `rgba(240,224,180,${a * 0.75})`;
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(e.x, e.y, r, 0, TAU); g.stroke();
        g.fillStyle = `rgba(232,220,190,${a * 0.6})`;
        for (let i = 0; i < 6; i++) {
          const ang = i * 1.05 + e.seed;
          const d = 3 + p * (10 + i * 2);
          g.beginPath(); g.arc(e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * 0.6, 1.2, 0, TAU); g.fill();
        }
        g.strokeStyle = `rgba(255,120,90,${a * 0.8})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(e.x - 4, e.y - 4); g.lineTo(e.x + 4, e.y + 4);
        g.moveTo(e.x + 4, e.y - 4); g.lineTo(e.x - 4, e.y + 4);
        g.stroke();
      } else if (e.type === 'burst') {
        const rgb = e.kind === 'good' ? '255,150,90' : '210,70,70';
        g.fillStyle = `rgba(${rgb},${a * 0.85})`;
        for (let i = 0; i < 9; i++) {
          const ang = i * 0.7 + e.seed;
          const d = 2 + p * (14 + (i % 3) * 5);
          g.beginPath();
          g.arc(e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * 0.7 - p * 8, Math.max(0.2, 1.6 * (1 - p)), 0, TAU);
          g.fill();
        }
      }
    }
  }

  function drawReticle(g, lx, ly, R) {
    const k = S.zoom * (S.cssW / W); // css px per world px inside the lens
    const step = 8 * k;              // one holdover tick = 8 world px
    const col = 'rgba(238,230,198,0.9)';
    const dim = 'rgba(238,230,198,0.55)';
    g.save();
    g.translate(lx, ly);
    // fine hairlines with a small centre gap
    g.strokeStyle = dim; g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-R, 0); g.lineTo(-4, 0);
    g.moveTo(4, 0); g.lineTo(R, 0);
    g.moveTo(0, -R); g.lineTo(0, -4);
    g.moveTo(0, 4); g.lineTo(0, R);
    g.stroke();
    // thick duplex posts
    g.strokeStyle = col; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-R, 0); g.lineTo(-R * 0.6, 0);
    g.moveTo(R * 0.6, 0); g.lineTo(R, 0);
    g.moveTo(0, R * 0.6); g.lineTo(0, R);
    g.stroke();
    // holdover dots below and beside the centre, every 8 world px
    g.fillStyle = dim;
    for (let i = 1; i <= 14; i++) {
      const d = step * i;
      if (d > R * 0.56) break;
      g.beginPath();
      g.arc(0, d, Math.max(1.2, 1.7), 0, TAU);
      g.fill();
      if (d <= R * 0.4) {
        g.beginPath();
        g.arc(d, 0, 1.4, 0, TAU);
        g.arc(-d, 0, 1.4, 0, TAU);
        g.fill();
      }
    }
    // centre dot
    g.fillStyle = 'rgba(255,122,90,0.95)';
    g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fill();
    g.restore();
  }

  function drawTracer(g, sx, sy) {
    const s = S.shot;
    if (!s) return;
    const p = clamp(s.t / s.travel, 0, 1);
    const x0 = S.cssW * 0.87, y0 = S.cssH * 1.03;
    const x1 = s.impact.x * sx, y1 = s.impact.y * sy;
    const cx = x0 + (x1 - x0) * p, cy = y0 + (y1 - y0) * p;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const grad = g.createLinearGradient(x0, y0, cx, cy);
    grad.addColorStop(0, 'rgba(255,220,150,0)');
    grad.addColorStop(0.7, 'rgba(255,220,150,0.35)');
    grad.addColorStop(1, 'rgba(255,240,200,0.9)');
    g.strokeStyle = grad; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(cx, cy); g.stroke();
    g.restore();
  }

  function drawPopups(g, sx, sy) {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const p of S.popups) {
      const k = p.t / p.life;
      const a = clamp(1 - k * k, 0, 1);
      const px = clamp(p.x * sx, 70, S.cssW - 70);
      const py = clamp(p.y * sy - k * 22, 30, S.cssH - 20);
      const size = p.kind === 'good' ? 16 : 13;
      g.font = `700 ${size}px ui-monospace, "Courier New", monospace`;
      g.fillStyle = p.kind === 'good' ? `rgba(160,236,186,${a})` : (p.kind === 'bad' ? `rgba(255,122,122,${a})` : `rgba(232,224,196,${a})`);
      g.shadowColor = 'rgba(0,0,0,0.9)';
      g.shadowBlur = 6;
      g.fillText(p.text, px, py);
    }
    g.restore();
  }

  function drawScopeHud(g) {
    const z = zoneAt(S.aim.x, S.aim.y);
    const range = z ? z.range : null;
    const arrow = S.wind >= 0 ? '\u2192' : '\u2190';
    const lines = [
      `RNG ${range ? range + ' m' : '---'}`,
      `WIND ${Math.abs(S.wind).toFixed(1)} m/s ${arrow}`,
      `ZOOM ${S.zoom.toFixed(1)}x`,
    ];
    g.save();
    g.font = '600 12px ui-monospace, "Courier New", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(0,0,0,0.92)';
    g.shadowBlur = 5;
    const x = 16;
    let y = S.cssH - 14 - (lines.length - 1) * 16;
    for (const line of lines) {
      g.fillStyle = 'rgba(236,229,205,0.86)';
      g.fillText(line, x, y);
      y += 16;
    }
    g.restore();
  }

  function render() {
    const cssW = S.cssW, cssH = S.cssH;
    const sx = cssW / W, sy = cssH / H;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.imageSmoothingEnabled = false;

    // screen shake
    let shx = 0, shy = 0;
    if (S.shake > 0 && !REDUCED) {
      const a = S.shake * 6;
      shx = Math.sin(S.clock * 90) * a * 0.5;
      shy = Math.cos(S.clock * 77) * a * 0.4;
    }
    ctx.save();
    ctx.translate(shx, shy);

    const city = IMG.city;
    // 1x scene
    if (city) {
      ctx.drawImage(city, 0, 0, W, H, 0, 0, cssW, cssH);
    } else {
      ctx.fillStyle = '#070a18';
      ctx.fillRect(0, 0, cssW, cssH);
    }
    ctx.save();
    ctx.scale(sx, sy);
    drawCharacters(ctx);
    drawEffectsWorld(ctx);
    ctx.restore();

    // the scope lens
    const lx = S.aim.x * sx;
    const ly = S.aim.y * sy;
    const R = S.lensR;

    // darken outside the lens
    ctx.save();
    ctx.beginPath();
    ctx.rect(-20, -20, cssW + 40, cssH + 40);
    ctx.arc(lx, ly, R, 0, TAU, true);
    ctx.fillStyle = 'rgba(3,5,11,0.76)';
    ctx.fill('evenodd');
    ctx.restore();

    // soft shadow ring around the tube
    const ring = ctx.createRadialGradient(lx, ly, R * 0.94, lx, ly, R * 1.16);
    ring.addColorStop(0, 'rgba(0,0,0,0)');
    ring.addColorStop(0.5, 'rgba(0,0,0,0.48)');
    ring.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ring;
    ctx.beginPath(); ctx.arc(lx, ly, R * 1.16, 0, TAU); ctx.fill();

    // magnified view inside the lens
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, R, 0, TAU); ctx.clip();
    ctx.fillStyle = '#04070e';
    ctx.fillRect(lx - R, ly - R, R * 2, R * 2);
    ctx.translate(lx, ly);
    const k = S.zoom * sx;
    ctx.scale(k, k);
    ctx.translate(-S.aim.x, -S.aim.y);
    if (city) ctx.drawImage(city, 0, 0, W, H);
    drawCharacters(ctx);
    drawEffectsWorld(ctx);
    ctx.restore();

    // glass shading + reticle, clipped to the lens
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, R, 0, TAU); ctx.clip();
    const vg = ctx.createRadialGradient(lx, ly, R * 0.52, lx, ly, R);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.82, 'rgba(0,0,0,0.18)');
    vg.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vg;
    ctx.fillRect(lx - R, ly - R, R * 2, R * 2);
    ctx.fillStyle = 'rgba(110,150,190,0.035)';
    ctx.fillRect(lx - R, ly - R, R * 2, R * 2);
    drawReticle(ctx, lx, ly, R);
    // hit / fail marker at the lens centre
    if (S.mark > 0) {
      const a = S.mark;
      ctx.strokeStyle = S.markKind === 'good' ? `rgba(160,236,186,${a})` : `rgba(255,122,122,${a})`;
      ctx.lineWidth = 2.5;
      const d = 11;
      ctx.beginPath();
      ctx.moveTo(lx - d, ly - d); ctx.lineTo(lx - d * 0.45, ly - d * 0.45);
      ctx.moveTo(lx + d, ly - d); ctx.lineTo(lx + d * 0.45, ly - d * 0.45);
      ctx.moveTo(lx - d, ly + d); ctx.lineTo(lx - d * 0.45, ly + d * 0.45);
      ctx.moveTo(lx + d, ly + d); ctx.lineTo(lx + d * 0.45, ly + d * 0.45);
      ctx.stroke();
    }
    ctx.restore();

    // lens rim
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(2,3,6,0.95)';
    ctx.beginPath(); ctx.arc(lx, ly, R + 3, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(150,170,200,0.42)';
    ctx.beginPath(); ctx.arc(lx, ly, R + 0.6, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.arc(lx, ly, R - 3, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();

    // tracer + popups in screen space
    drawTracer(ctx, sx, sy);
    drawPopups(ctx, sx, sy);

    if (S.flash > 0) {
      ctx.fillStyle = `rgba(255,220,170,${S.flash * 0.15})`;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    ctx.restore(); // shake

    drawScopeHud(ctx);
  }

  // ---------- boot + loop ----------
  let lastTs = 0;
  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    if (S.phase !== 'paused' && S.phase !== 'loading') update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    let seedStr = '';
    try {
      const params = new URLSearchParams(location.search);
      seedStr = (params.get('seed') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    } catch (e) { /* ignore */ }
    if (!seedStr) seedStr = randomSeed();
    S.seedStr = seedStr;
    S.seed = hashSeed(seedStr);
    for (const el of ui.seedShows) el.textContent = seedStr;
    try { S.best = Number(localStorage.getItem('silent-vesper-best') || 0) || 0; } catch (e) { S.best = 0; }
    ui.bestLine.textContent = String(S.best);

    S.contracts = makeAllContracts(S.seed);
    loadContract(0);
    setPhase('loading');
    ui.startBtn.disabled = true;
    ui.startBtn.textContent = 'loading the city...';
    resize();

    loadAssets().then(() => {
      S.ready = true;
      ui.startBtn.disabled = false;
      ui.startBtn.textContent = 'begin the watch';
      // the intro scene: first contract's crowd idle on their roof, scope drifting
      S.contractIdx = 0;
      loadContract(0);
      setPhase('intro');
      requestAnimationFrame(frame);
    });
  }

  init();
})();
