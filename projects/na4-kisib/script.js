/* the seal that is never pressed - experiment no.8
   one line of text wrapped around a clay cylinder, laid out by glyph width so
   nothing is stretched: the turn is just cosine. several lines of it, so the
   construction is also the point - you can never read the whole inscription at
   once, because half of it is always round the back.

   the press is the OTHER half of that fact. a hand lays the drum on the clay
   and rolls it; what transfers is the writing that was facing the clay when it
   went down, in the order the drum holds it. turn the name round the back
   first and it does not come off - there is a gap in the strip where a name
   would have been, because nothing touched there. the size of the object comes
   off the drum, never off the length of anybody's name. */

(() => {
    'use strict';

    const cv = document.getElementById('seal');
    if (!cv) return;
    const ctx = cv.getContext('2d');

    const slabCv = document.getElementById('slab');
    const sctx = slabCv ? slabCv.getContext('2d') : null;

    const slotsBox = document.getElementById('slots');
    const pressBtn = document.getElementById('press');
    const verdictEl = document.getElementById('verdict');

    const TAU = Math.PI * 2;
    const MAX_RINGS = 6;
    const SLAB_ROWS = 3;
    const HEAD_ON = 0.17;   // cos(theta) below this is round the back, and did not touch

    /* the incantation is Hulbazizi 18 as it stands on the Nineveh 1 amulet,
       translated in Bacskay & Niederreiter (JMC 40, 2022), with the name slot
       live. the male determinative is the superscript m. */
    const BEFORE = 'Incantation: Sirius is his name, who utters the battle cry in battle, who shows the way, who brings everything to perfection. He is the divine mace, raised from the furious weapons. Do not approach, do not come near ';
    const AFTER = '! Attacker, attacker, do not come near!';

    /* det is the male determinative - one wedge, written in transliteration as
       a raised m - and on the blank ones it is the only thing in the slot. */
    const SLOTS = {
        name:    { det: true, text: 'Šamaš-killanni, son of his god' },
        formula: { det: true, text: 'So-and-so, son of So-and-so' },
        blank:   { det: true, text: '' }
    };

    const SLOT_NAME = {
        name: 'a real name',
        formula: 'so-and-so, son of so-and-so',
        blank: 'the space left empty'
    };

    const VERDICTS = {
        name: 'no figure came off it, no frieze, nothing a seal would give you. what came off is the subject of the sentence: a man, named, with his god.',
        formula: 'the space fills with so-and-so, son of so-and-so, the placeholder of the ritual texts standing where a name belongs. somebody made this in numbers and did not stop to ask who would wear it.',
        blank: 'one wedge, the male determinative, and then nothing. the spell protects a gap. two of the eighteen published amulets were found exactly like this.'
    };

    /* one state, and every drawing is a function of it */
    const state = {
        slot: 'name',
        rot: 0,
        presses: [],                    // { slot, rot, marks[] } - the clay, in order
        drag: null,
        ready: false,
        reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    };

    let lines = [];
    let fontSize = 15;
    let R = 180;
    let W = 0, H = 0, cx = 0;

    /* ---------- text into lines ---------- */

    function buildChars(key) {
        const s = SLOTS[key];
        const out = [];
        const push = (str, slot, det) => {
            for (const ch of str) out.push({ ch, slot: !!slot, det: !!det });
        };
        push(BEFORE, false, false);
        if (s.det) push('m', true, true);
        push(s.text, true, false);
        push(AFTER, false, false);
        return out;
    }

    const mainFont = s => `${s}px Georgia, "Iowan Old Style", "Times New Roman", serif`;
    const detFont = s => `italic ${Math.max(6, s * 0.66)}px Georgia, "Times New Roman", serif`;

    /* one line's worth of glyphs, measured in advance. the drum's radius is
       NOT derived from this any more - the measuring is still needed so the
       rings break between words and nothing is stretched horizontally. */
    function measure(key, size) {
        ctx.font = `${size}px Georgia, "Iowan Old Style", "Times New Roman", serif`;

        const chars = buildChars(key);
        const words = [];
        let word = [];
        for (const c of chars) {
            word.push(c);
            if (c.ch === ' ') { words.push(word); word = []; }
        }
        if (word.length) words.push(word);

        let total = 0;
        for (const w of words) {
            let wd = 0;
            for (const c of w) {
                ctx.font = c.det ? detFont(size) : mainFont(size);
                c.w = Math.max(ctx.measureText(c.ch).width, 0.55);
                wd += c.w;
            }
            w.width = wd;
            total += wd;
        }
        return { words, total };
    }

    function layout(words, targetWidth) {
        const groups = [];
        let group = [], acc = 0;
        for (const w of words) {
            if (acc > 0 && acc + w.width > targetWidth) {
                groups.push(group);
                group = [];
                acc = 0;
            }
            group.push(w);
            acc += w.width;
        }
        if (group.length) groups.push(group);

        return groups.map(g => {
            let x = 0;
            const cs = [];
            for (const w of g) {
                for (const c of w) {
                    cs.push({ ch: c.ch, slot: c.slot, det: c.det, pos: x + c.w / 2 });
                    x += c.w;
                }
            }
            return { chars: cs, width: x, y: 0 };
        });
    }

    /* split into exactly n rings, each as full as it can be without spilling
       into n+1. a plain greedy pass leaves a stub line of three words, and a
       stub ring on a cylinder looks like a mistake rather than an inscription */
    function balanced(words, total, n) {
        let lo = total / (n + 1), hi = total;
        let best = layout(words, hi);
        for (let i = 0; i < 26; i++) {
            const t = (lo + hi) / 2;
            const g = layout(words, t);
            if (g.length > n) {
                lo = t;
            } else {
                best = g;
                hi = t;
            }
        }
        return best;
    }

    /* the object is one size. the radius comes off the canvas box and nothing
       else, so switching the owner slot never resizes the amulet - the writing
       is what adapts, and the ring count follows from the drum. */
    function fit() {
        const top = H * 0.20, bot = H * 0.80;
        const bodyH = bot - top;

        R = Math.max(56, Math.min(W * 0.30, 250));

        let size = Math.max(9, Math.min(20, R * 0.115));
        let m = measure(state.slot, size);
        let n = Math.max(2, Math.ceil(m.total / (TAU * R)));

        while (n > MAX_RINGS && size > 8) {
            size -= 0.5;
            m = measure(state.slot, size);
            n = Math.max(2, Math.ceil(m.total / (TAU * R)));
        }

        n = Math.max(2, Math.min(n, MAX_RINGS));
        fontSize = size;
        lines = balanced(m.words, m.total, n);

        const gap = bodyH / (lines.length + 1);
        lines.forEach((l, i) => { l.y = top + gap * (i + 1); });
    }

    /* ---------- drawing the drum ---------- */

    let grain = null;

    function makeGrain() {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 96;
        const g = tile.getContext('2d');
        const img = g.createImageData(96, 96);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = 104 + Math.random() * 52;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        grain = ctx.createPattern(tile, 'repeat');
    }

    function barrel() {
        const top = H * 0.20, bot = H * 0.80;
        const ry = Math.max(9, Math.min(24, R * 0.14));

        ctx.beginPath();
        ctx.ellipse(cx, bot, R, ry, 0, 0, TAU);
        ctx.fillStyle = '#452c1d';
        ctx.fill();

        /* fired clay, not metal and not a lamp: a wide soft falloff with the
           light off to the left, no specular spike, then grain over the top */
        const body = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
        body.addColorStop(0.00, '#4e3527');
        body.addColorStop(0.14, '#7d5a44');
        body.addColorStop(0.36, '#ae8769');
        body.addColorStop(0.52, '#bf9776');
        body.addColorStop(0.70, '#a87f61');
        body.addColorStop(0.90, '#775640');
        body.addColorStop(1.00, '#452e22');
        ctx.fillStyle = body;
        ctx.fillRect(cx - R, top, R * 2, bot - top);

        if (grain) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx - R, top, R * 2, bot - top);
            ctx.clip();
            ctx.globalCompositeOperation = 'overlay';
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = grain;
            ctx.fillRect(cx - R, top, R * 2, bot - top);
            ctx.restore();
        }

        /* the lid and the base bite the light off at each end */
        const ends = ctx.createLinearGradient(0, top, 0, bot);
        ends.addColorStop(0.00, 'rgba(40, 24, 16, 0.45)');
        ends.addColorStop(0.10, 'rgba(40, 24, 16, 0)');
        ends.addColorStop(0.90, 'rgba(40, 24, 16, 0)');
        ends.addColorStop(1.00, 'rgba(30, 18, 12, 0.55)');
        ctx.fillStyle = ends;
        ctx.fillRect(cx - R, top, R * 2, bot - top);

        ctx.beginPath();
        ctx.moveTo(cx, 6);
        ctx.lineTo(cx, top);
        ctx.strokeStyle = 'rgba(214, 190, 165, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(cx, top, R, ry, 0, 0, TAU);
        const lid = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
        lid.addColorStop(0.00, '#5c3d2a');
        lid.addColorStop(0.38, '#e3bf9d');
        lid.addColorStop(0.72, '#b98a67');
        lid.addColorStop(1.00, '#4d3222');
        ctx.fillStyle = lid;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(cx, top, Math.max(4.5, R * 0.05), Math.max(2.6, ry * 0.40), 0, 0, TAU);
        ctx.fillStyle = '#170f09';
        ctx.fill();
    }

    function inscription() {
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - R, H * 0.20, R * 2, H * 0.60);
        ctx.clip();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(255, 231, 208, 0.32)';
        ctx.shadowOffsetY = 1;

        const circumference = TAU * R;

        for (const line of lines) {
            for (const c of line.chars) {
                /* a drum's inscription wraps its circumference once; what is
                   left over would print over the seam, so it is not written */
                if (c.pos >= circumference) continue;
                const theta = c.pos / R + state.rot;
                const co = Math.cos(theta);
                if (co <= HEAD_ON) continue;
                const x = cx + R * Math.sin(theta);

                ctx.save();
                ctx.translate(x, line.y - (c.det ? fontSize * 0.30 : 0));
                ctx.scale(co, 1);
                ctx.globalAlpha = Math.min(1, 0.05 + Math.pow(co, 0.7) * 1.1);
                ctx.fillStyle = c.slot ? '#8a2708' : '#3f2716';
                ctx.font = c.det ? detFont(fontSize) : mainFont(fontSize);
                ctx.fillText(c.ch, 0, 0);
                ctx.restore();
            }
        }
        ctx.restore();
        ctx.shadowColor = 'transparent';
        ctx.shadowOffsetY = 0;
        ctx.globalAlpha = 1;
    }

    function paintDrum() {
        ctx.clearRect(0, 0, W, H);
        cx = W / 2;
        barrel();
        inscription();
    }

    let pending = false;
    function requestDraw() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; paintDrum(); });
    }

    /* ---------- the impression: pure, no canvas, no clock ----------
       `chars` are the drum's measured glyphs for the slot, each with `pos` (its
       distance along the circumference). at a given drum angle a glyph either
       faced the clay or it did not; nothing else decides what is on the strip.
       so this can be tested by reading it, and the page cannot lie about it. */
    function stripFor(chars, rotAtPress, radius) {
        const marks = [];
        for (const c of chars) {
            const theta = c.pos / radius + rotAtPress;
            marks.push({
                ch: c.ch,
                det: !!c.det,
                slot: !!c.slot,
                pos: c.pos,
                seen: Math.cos(theta) > HEAD_ON
            });
        }
        return marks;
    }

    function slotChars() {
        const out = [];
        for (const line of lines) for (const c of line.chars) out.push(c);
        return out;
    }

    /* ---------- drawing the clay ---------- */

    function paintSlab() {
        if (!sctx) return;
        const w = slabCv.width, h = slabCv.height;
        sctx.clearRect(0, 0, w, h);

        const clay = sctx.createLinearGradient(0, 0, 0, h);
        clay.addColorStop(0, '#b9a08a');
        clay.addColorStop(0.55, '#a68a72');
        clay.addColorStop(1, '#8d735e');
        sctx.fillStyle = clay;
        sctx.fillRect(0, 0, w, h);

        /* wet clay, rolled flat: a few thumb-marks so it reads as material */
        sctx.globalAlpha = 0.10;
        for (let i = 0; i < 26; i++) {
            const gx = Math.random() * w, gy = Math.random() * h;
            sctx.beginPath();
            sctx.ellipse(gx, gy, 14 + Math.random() * 26, 4 + Math.random() * 7, Math.random() * 3, 0, TAU);
            sctx.fillStyle = i % 2 ? '#6b5340' : '#d8c4ae';
            sctx.fill();
        }
        sctx.globalAlpha = 1;

        if (!state.presses.length) {
            sctx.fillStyle = '#7a6450';
            sctx.font = 'italic 20px Georgia, "Times New Roman", serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText('unpressed clay', w / 2, h / 2);
            return;
        }

        const rowH = h / SLAB_ROWS;
        const padX = 34;

        state.presses.forEach((press, i) => {
            const y0 = i * rowH;

            /* the band the drum was laid on */
            sctx.fillStyle = 'rgba(60, 42, 28, 0.10)';
            sctx.fillRect(padX - 10, y0 + 6, w - (padX - 10) * 2, rowH - 12);

            const circumference = TAU * R;
            const bandW = w - padX * 2;

            sctx.save();
            sctx.beginPath();
            sctx.rect(padX - 10, y0 + 6, w - (padX - 10) * 2, rowH - 12);
            sctx.clip();

            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';

            for (const m of press.marks) {
                if (!m.seen) continue;          // round the back: it never touched
                if (m.pos >= circumference) continue;
                const x = padX + (m.pos / circumference) * bandW;
                const size = Math.min(17, rowH * 0.30);

                /* pressed INTO the clay: dark core, light wall under it */
                sctx.font = m.det ? detFont(size) : mainFont(size);
                sctx.fillStyle = 'rgba(255, 246, 234, 0.34)';
                sctx.fillText(m.ch, x + 1.1, y0 + rowH / 2 + 1.1);
                sctx.fillStyle = m.slot ? 'rgba(84, 30, 12, 0.72)' : 'rgba(74, 50, 32, 0.66)';
                sctx.fillText(m.ch, x, y0 + rowH / 2);
            }

            /* the seam: where the drum met itself, and where the rest of the
               inscription is still facing the other way */
            sctx.strokeStyle = 'rgba(70, 48, 32, 0.35)';
            sctx.lineWidth = 1;
            sctx.beginPath();
            sctx.moveTo(padX, y0 + 10);
            sctx.lineTo(padX, y0 + rowH - 10);
            sctx.stroke();

            sctx.restore();

            /* which one this is, in the clay's margin */
            sctx.fillStyle = 'rgba(58, 40, 26, 0.55)';
            sctx.font = '13px "DejaVu Sans Mono", monospace';
            sctx.textAlign = 'left';
            sctx.textBaseline = 'middle';
            sctx.fillText(String(i + 1), 10, y0 + rowH / 2);
        });
    }

    /* ---------- size ---------- */

    function resize() {
        const rect = cv.getBoundingClientRect();
        if (!rect.width) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = rect.width;
        H = rect.height;
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx = W / 2;
        if (!grain) makeGrain();
        fit();
        paintDrum();
        paintSlab();
    }

    /* ---------- turning it ---------- */

    cv.tabIndex = 0;

    cv.addEventListener('pointerdown', e => {
        state.drag = { x: e.clientX, id: e.pointerId };
        cv.setPointerCapture(e.pointerId);
        cv.focus();
    });
    cv.addEventListener('pointermove', e => {
        if (!state.drag) return;
        state.rot = (state.rot + (e.clientX - state.drag.x) / R) % TAU;
        state.drag.x = e.clientX;
        requestDraw();
    });
    const release = () => { state.drag = null; };
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', release);
    cv.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { state.rot = (state.rot - 0.15) % TAU; e.preventDefault(); requestDraw(); }
        if (e.key === 'ArrowRight') { state.rot = (state.rot + 0.15) % TAU; e.preventDefault(); requestDraw(); }
    });

    /* ---------- the slot ---------- */

    function setSlot(key) {
        if (!SLOTS[key] || key === state.slot) return;
        state.slot = key;
        for (const b of slotsBox.querySelectorAll('button')) {
            b.setAttribute('aria-pressed', String(b.dataset.slot === key));
        }
        fit();
        paintDrum();
        /* the clay does not change its mind. it is holding whatever it took. */
        if (state.presses.length) {
            const last = state.presses[state.presses.length - 1];
            if (last.slot !== key) {
                verdictEl.textContent = 'the clay is still holding the last one, with the name it had then. the slot has moved on since; pressing again makes a second one.';
            }
        }
    }

    slotsBox.addEventListener('click', e => {
        const b = e.target.closest('button[data-slot]');
        if (b) setSlot(b.dataset.slot);
    });

    /* ---------- pressing it ---------- */

    pressBtn.addEventListener('click', () => {
        if (!state.ready) return;
        if (state.presses.length >= SLAB_ROWS) return;

        state.presses.push({
            slot: state.slot,
            rot: state.rot,
            marks: stripFor(slotChars(), state.rot, R)
        });

        paintSlab();
        verdictEl.textContent = VERDICTS[state.slot];

        if (state.presses.length >= SLAB_ROWS) {
            pressBtn.disabled = true;
            pressBtn.textContent = 'the clay is full';
            verdictEl.textContent += ' three impressions, and the slab has no room left for a fourth.';
        } else {
            pressBtn.textContent = 'press it again';
        }
    });

    /* ---------- go ---------- */

    let rt = null;
    window.addEventListener('resize', () => {
        window.clearTimeout(rt);
        rt = window.setTimeout(resize, 160);
    });

    resize();
    state.ready = true;
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => { fit(); paintDrum(); });
    }
})();
