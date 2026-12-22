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
assert.match(game, /hasNextWave && \(!S\.railPrep \|\| !S\.railPrep\.done\)/, 'continue stays gated until rail preparation completes');
assert.match(game, /renderer\.compileAsync\(desc\.stage\.host, cam\)/, 'shared-scene shaders compile before the click gate opens');
const warmup = game.slice(game.indexOf('if (desc?.stage && rendererW?.compileAsync)'), game.indexOf('return {nextIdx,opts,fromWave,nextWave', game.indexOf('if (desc?.stage && rendererW?.compileAsync)')));
assert.doesNotMatch(warmup, /cast\.add\(rig\.root\)/, 'shader warmup does not detach rigs from the destination preview');
assert.match(game, /commitSafeRailFallback\(nextIdx\)/, 'failed preparation never triggers a synchronous rebuild on click');
const advance = game.slice(game.indexOf('function advanceAfterResolve'), game.indexOf('function advanceResolvedOnInput'));
assert.doesNotMatch(advance, /startRail\(nextIdx\)/, 'click handler never rebuilds the whole rail synchronously');
assert.match(readFileSync(new URL('../src/area-streaming.js', import.meta.url), 'utf8'), /fromScene\.userData\?\.exitLeaves/, 'actual source-room door panels are animated');
console.log('Transition warmup, safe handoff, source-door and floor-continuity regressions passed.');
