import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
register('./real-three-loader.mjs', import.meta.url);
const {makeTestContract, testScenarioForSeed} = await import('../src/contracts.js');
const {transferKind} = await import('../src/mission-transit.js');

assert.equal(testScenarioForSeed('TTRANS'), 'TTRANS');
const c = makeTestContract('TTRANS', 'a');
assert.equal(c.gallery, true, 'gallery contract flag');
assert.ok(c.waves.length >= 12, `expected a broad tour, got ${c.waves.length} areas`);
assert.ok(c.waves.every(w => w.chars.length === 0), 'gallery waves have no live combatants');
assert.ok(c.waves.every(w => !w.bomb && !w.hostageCount), 'gallery waves do not gate on props or hostages');
const kinds = new Set();
for (let i = 0; i + 1 < c.waves.length; i++) kinds.add(transferKind(c.waves[i], c.waves[i + 1]));
for (const need of ['doorway', 'exit-side-street', 'building-entry', 'stairs-up', 'stairs-down', 'garage-exit', 'arrival-building', 'roof-walk', 'roof-heli', 'linked-roof-landing']) {
  assert.ok(kinds.has(need), `gallery is missing transition kind ${need}`);
}

const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
assert.match(src, /if \(S\.contract\?\.gallery\) \{[\s\S]{0,420}S\.road\.idx < lastStop[\s\S]{0,240}waveT/);
assert.match(src, /galleryHold \+= dt;[\s\S]{0,500}beginRun\(S\.seedStr, 0\)/);
assert.match(src, /if \(contract\.gallery\) \{[\s\S]{0,260}beginRun\(S\.seedStr, stageIndex, contract\)/);
assert.match(src, /function galleryHudLine\(\)/);
assert.match(src, /ui\.scenarioLine\.hidden = !gallery/);
assert.match(src, /function previewStage|function syncStageSelect/); // keep startup path intact
const bench = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
assert.match(bench, /data-test-seed="TTRANS"/, 'gallery is a test-bench button');

console.log(`Transition gallery: ${c.waves.length} looping areas covering ${kinds.size} transition kinds passed.`);
