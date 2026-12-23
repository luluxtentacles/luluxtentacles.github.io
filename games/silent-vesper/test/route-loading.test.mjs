import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
const pumpStart = source.indexOf('function pumpRouteStream(frameStarted){');
const pumpEnd = source.indexOf('function chooseRoute(route)', pumpStart);
assert(pumpStart >= 0 && pumpEnd > pumpStart, 'route preload pump exists');
const pump = source.slice(pumpStart, pumpEnd);

// A route may complete inside this loop; chooseRoute() then starts a stage and
// clears routeContracts. The loop must stop before the next route dereferences it.
assert.match(pump, /const jobs = S\.routeContracts;\s*if \(!jobs\) break;/);
assert.match(pump, /chooseRoute\(route\);\s*break;/);
assert.match(pump, /updateRouteLoadingStatus\(\)/);

const clearStart = source.indexOf('function finishWaveIfClear()');
const clearEnd = source.indexOf('function freeLinkedHostage', clearStart);
const clear = source.slice(clearStart, clearEnd);
assert.match(clear, /const hasNextStage = !S\.contract\?\.testMode && S\.pendingStage < STAGE_COUNT;/);
assert.match(clear, /if \(hasNextStage\) queueRoutePreloads\(\);/);

const renderStart = source.indexOf('function render()');
const renderEnd = source.indexOf('function frame(ts)', renderStart);
const render = source.slice(renderStart, renderEnd);
assert.match(render, /const showScope = S\.phase === 'playing' && !S\.rail && !S\.arcadeView;/);
assert.match(render, /if \(showScope && rendererL && scene\)/);

const fxStart = source.indexOf('function drawFx()');
const fxEnd = source.indexOf('// ---------- render loop ----------', fxStart);
const fx = source.slice(fxStart, fxEnd);
assert.match(fx, /drawResolveCard\(g, w, h\);[\s\S]{0,160}return;/);

console.log('Route loading handoff, chapter-boundary preload and scope interstitial regressions passed.');
