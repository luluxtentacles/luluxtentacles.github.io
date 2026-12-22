import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../src/area-streaming.js', import.meta.url), 'utf8');
const clip = source.slice(source.indexOf('function buildTunnelClip'), source.indexOf('export function createAreaTransition'));
assert.match(clip, /n\.negate\(\);\s*return new THREE\.Plane/);
assert.match(clip, /new THREE\.Vector3\(0, 1, 0\), new THREE\.Vector3\(0, yLow, 0\)/);
assert.match(clip, /new THREE\.Vector3\(0, -1, 0\), new THREE\.Vector3\(0, yHigh, 0\)/);
assert.match(clip, /sourceCap:[\s\S]*axis\.clone\(\)/);
assert.match(clip, /destCap:[\s\S]*axis\.clone\(\)\.negate\(\)/);

const game = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
assert.match(game, /const pending = S\.routePending \? \[S\.routePending\] : \[\]/);
assert.match(game, /CLICK \/ ENTER TO CONTINUE/);
assert.match(game, /S\.phase === 'resolved' && S\.resolveGate && \(k === 'Enter' \|\| space\)/);
assert.match(game, /S\.railPrep && !S\.railPrep\.done/, 'completed rail descriptors must release the continue prompt');
assert.doesNotMatch(game, /S\.railPrep && !\(S\.railPrep\.done && S\.railPrep\.desc === null\)/, 'a successful descriptor must not be treated as still loading');
console.log('Tunnel clipping, selected-route loading, descriptor readiness and ending input regressions passed.');
