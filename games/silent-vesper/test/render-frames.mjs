// Headless frame capture for Silent Vesper transitions.
// Drives test/render-bench.html in headless Edge (SwiftShader WebGL) through
// the DevTools protocol: no game boot, no UI, just the production joined scene.
//
//   node test/render-frames.mjs --seed TTRANS --i 0 --images
//   node test/render-frames.mjs --pairs TTRANS:0,TEXITSTREET:0 --images
//   node test/render-frames.mjs --seed TTRANS --all
//   node test/render-frames.mjs --url http://127.0.0.1:8811/games/silent-vesper/test/render-bench.html
//
// Serve projects/site over HTTP first (python -m http.server 8811) and pass
// --url if the default port differs. Output goes to --out (default: temp dir).
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';

const args = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : fallback;
};
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = flag('url', 'http://127.0.0.1:8811/games/silent-vesper/test/render-bench.html');
const frames = Number(flag('frames', 14));
const warm = flag('warm', '1') !== '0';
const wantImages = !!flag('images', false);
const outDir = resolve(String(flag('out', join(tmpdir(), 'sv-render-frames'))));
const quiet = !!flag('quiet', false);
const pairs = [];
const sawExplicit = args.includes('--pairs') || args.includes('--scenes') || args.includes('--arrivals');
if (flag('pairs')) {
  for (const spec of String(flag('pairs')).split(',')) {
    const [seed, i = '0'] = spec.split(':');
    pairs.push({ seed, i: Number(i) });
  }
} else {
  const seed = String(flag('seed', 'TTRANS'));
  if (flag('all')) {
    // wave count is resolved in-page; index 0..7 clipped by the page.
    for (let i = 0; i < Number(flag('count', 8)); i++) pairs.push({ seed, i });
  } else if (!sawExplicit) {
    pairs.push({ seed, i: Number(flag('i', 0)) });
  }
}

const scenes = [];
if (flag('scenes')) {
  for (const spec of String(flag('scenes')).split(',')) {
    const [seed, i = '0'] = spec.split(':');
    scenes.push({ seed, i: Number(i) });
  }
}
const arrivals = [];
if (flag('arrivals')) {
  for (const spec of String(flag('arrivals')).split(',')) {
    const [seed, i = '0'] = spec.split(':');
    arrivals.push({ seed, i: Number(i) });
  }
}
const pitch = !!flag('pitch', false);
const probeSky = !!flag('probe-sky', false);

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function freePort() {
  return await new Promise((res, rej) => {
    const s = net.createServer();
    s.once('error', rej);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
  });
}
class CDP {
  constructor(wsUrl) {
    this.id = 0; this.pending = new Map(); this.handlers = new Map();
    this.ws = new WebSocket(wsUrl);
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id) {
        const p = this.pending.get(msg.id); this.pending.delete(msg.id);
        if (!p) return;
        if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
      } else if (msg.method) {
        for (const h of this.handlers.get(msg.method) || []) h(msg.params);
      }
    });
  }
  ready() { return new Promise((res, rej) => { this.ws.addEventListener('open', res); this.ws.addEventListener('error', rej); }); }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) { if (!this.handlers.has(method)) this.handlers.set(method, []); this.handlers.get(method).push(fn); }
  async evaluate(expression, awaitPromise = true) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'evaluate failed');
    return r.result?.value;
  }
}

mkdirSync(outDir, { recursive: true });
const profileDir = mkdtempSync(join(tmpdir(), 'sv-edge-'));
const port = await freePort();
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });

let cdp = null;
let failed = 0;
try {
  let version = null;
  for (let tries = 0; tries < 60 && !version; tries++) {
    await sleep(250);
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) version = await r.json(); } catch {}
  }
  if (!version) throw new Error('headless Edge did not open a DevTools endpoint');
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  cdp.on('Runtime.exceptionThrown', (p) => { if (!quiet) console.error('[page error]', p.exceptionDetails?.exception?.description || p.exceptionDetails?.text); });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (quiet) return;
    const text = (p.args || []).map(a => a.value ?? a.description ?? '').join(' ');
    if (/error|warn/i.test(p.type) || /fallback|failed|skip/i.test(text)) console.error(`[page ${p.type}]`, text);
  });
  await cdp.send('Page.navigate', { url });
  let ready = false;
  for (let tries = 0; tries < 80 && !ready; tries++) {
    await sleep(250);
    try { ready = await cdp.evaluate('!!(window.__bench && window.__bench.ready)'); } catch {}
  }
  if (!ready) throw new Error('render bench did not become ready');

  for (const pair of [...pairs.map(p => ({ ...p, mode: 'pair' })), ...scenes.map(s => ({ ...s, mode: 'scene' })), ...arrivals.map(s => ({ ...s, mode: 'arrival' }))]) {
    if (pair.mode === 'arrival') {
      const rep = await cdp.evaluate(`window.__bench.arrival(${JSON.stringify({ seed: pair.seed, i: pair.i, frames: flag('frames', 10), images: wantImages, probeSky })})`);
      if (rep.images) {
        const base = `${pair.seed}-${pair.i}-${pair.i + 1}-arrival`;
        rep.images.forEach((img, n) => {
          writeFileSync(join(outDir, `${base}-${String(n).padStart(2, '0')}.png`), Buffer.from(String(img.data).split(',')[1], 'base64'));
        });
        rep.imageFiles = rep.images.length;
        delete rep.images;
      }
      writeFileSync(join(outDir, `${pair.seed}-${pair.i}-${pair.i + 1}-arrival.json`), JSON.stringify(rep, null, 2));
      if (!rep.ok) { failed++; console.log(`FAIL arrival ${pair.seed} ${pair.i}: ${rep.error}`); continue; }
      console.log(`\nARRIVAL ${pair.seed} ${pair.i}->${pair.i + 1} ${rep.set?.title} / ${rep.set?.sub} [${rep.from.mode}/${rep.from.theme || rep.from.kind} -> ${rep.to.mode}/${rep.to.theme || rep.to.kind}] dur ${rep.set?.dur?.toFixed?.(2)} pts ${rep.set?.points} rolling ${rep.set?.rolling}`);
      for (const f of rep.frames) console.log(`   t ${String(f.t).padEnd(5)} mean ${f.mean.join(',').padEnd(14)} bottom ${f.bottom.join(',').padEnd(14)} calls ${f.calls}${probeSky ? ' sky ' + f.skyPct + '%' : ''}${f.trainZ != null ? ' trainZ ' + f.trainZ : ''}`);
      if (rep.images) console.log(`   frames written: ${rep.imageFiles} -> ${outDir}`);
      continue;
    }
    if (pair.mode === 'scene') {
      const rep = await cdp.evaluate(`window.__bench.scene(${JSON.stringify({ seed: pair.seed, i: pair.i, images: wantImages, pitch, probeSky })})`);
      if (rep.images) {
        const base = `${pair.seed}-${pair.i}-scene`;
        rep.images.forEach((img, n) => {
          writeFileSync(join(outDir, `${base}-${String(n).padStart(2, '0')}.png`), Buffer.from(String(img.data).split(',')[1], 'base64'));
        });
        rep.imageFiles = rep.images.length;
        delete rep.images;
      }
      writeFileSync(join(outDir, `${pair.seed}-${pair.i}-scene.json`), JSON.stringify(rep, null, 2));
      if (!rep.ok) { failed++; console.log(`FAIL scene ${pair.seed} ${pair.i}: ${rep.error}`); continue; }
      console.log(`\nSCENE ${pair.seed} ${pair.i} ${rep.wave.label} [${rep.wave.location}/${rep.wave.kind || '-'}${rep.wave.theme ? ':' + rep.wave.theme : ''}] ${JSON.stringify(rep.sceneInfo)}`);
      for (const v of rep.views) console.log(`   yaw ${String(v.yaw).padEnd(5)} ${String(v.pitch).padEnd(5)} mean ${v.mean.join(',').padEnd(14)} bottom ${v.bottom.join(',').padEnd(14)} calls ${v.calls}${probeSky ? ' sky ' + v.skyPct + '%' : ''}`);
      if (rep.images) console.log(`   views written: ${rep.imageFiles} -> ${outDir}`);
      continue;
    }
    const rec = await cdp.evaluate(`window.__bench.run(${JSON.stringify({ seed: pair.seed, i: pair.i, frames, warm, images: wantImages, probeSky })})`);
    if (rec.images) {
      const base = `${pair.seed}-${pair.i}-${pair.i + 1}`;
      rec.images.forEach((img, n) => {
        const b64 = String(img.data).split(',')[1];
        const name = `${base}-${String(n).padStart(2, '0')}.png`;
        writeFileSync(join(outDir, name), Buffer.from(b64, 'base64'));
      });
      rec.imageFiles = rec.images.length;
      delete rec.images;
    }
    writeFileSync(join(outDir, `${pair.seed}-${pair.i}-${pair.i + 1}.json`), JSON.stringify(rec, null, 2));
    if (!rec.ok) { failed++; console.log(`FAIL ${pair.seed} ${pair.i}->${pair.i + 1} ${rec.kind || ''}: ${rec.error || rec.reason || 'unknown'}`); continue; }
    const w = rec.warm, e = rec.end, a = rec.activation;
    const mads = rec.frames.map(f => f.mad);
    const maxMad = Math.max(...mads.slice(1));
    console.log(`\n${pair.seed} ${pair.i}->${pair.i + 1} ${rec.kind} [${rec.from.mode}/${rec.from.kind || '-'}${rec.from.theme ? ':' + rec.from.theme : ''} -> ${rec.to.mode}/${rec.to.kind || '-'}${rec.to.theme ? ':' + rec.to.theme : ''}]`);
    console.log(`  profile ${rec.profile?.archetype || '?'} gap ${rec.profile?.gap} rise ${rec.profile?.rise} handoffFrac ${rec.profile?.handoffFrac}`);
    console.log(`  warm: ${w.warmed} tex ${w.base.textures}->${w.textures} prog ${w.base.programs}->${w.programs}`);
    console.log(`  rail: tex ->${e.textures} prog ->${e.programs} | lazy tex +${e.lazyTextures} prog +${e.lazyPrograms} | max MAD ${maxMad}`);
    for (const f of rec.frames) {
      console.log(`   k ${String(f.k).padEnd(5)} ${String(f.leg).padEnd(11)} mix ${String(f.p).padEnd(5)} mean ${f.mean.join(',').padEnd(14)} bottom ${f.bottom.join(',').padEnd(14)} mad ${String(f.mad).padEnd(5)} tex ${f.textures} prog ${f.programs} calls ${f.calls}`);
    }
    if (a) console.log(`  doorway@k=${a.k} mix ${a.p}: host->dest MAD ${a.mad} bottom ${a.host.bottom.join(',')} -> ${a.dest.bottom.join(',')} mean ${a.host.mean.join(',')} -> ${a.dest.mean.join(',')} tex +${a.texDelta} prog +${a.progDelta}`);
    if (rec.images) console.log(`  frames written: ${rec.imageFiles} -> ${outDir}`);
  }
} catch (e) {
  failed++;
  console.error('render-frames failed:', e && e.stack || e);
} finally {
  try { cdp?.ws?.close(); } catch {}
  try { edge.kill(); } catch {}
  await sleep(300);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
process.exitCode = failed ? 1 : 0;
