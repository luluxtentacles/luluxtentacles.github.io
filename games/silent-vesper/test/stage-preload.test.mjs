import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
const between = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, `missing slice: ${a} .. ${b}`);
  return src.slice(i, j);
};

const streamStage = between('function* streamStage', 'let stagePreload');
assert.match(streamStage, /for \(let i = 0; i < waves\.length; i\+\+\)/);
assert.match(streamStage, /const work = streamWave\(contract, i, waveJob\);/);
assert.match(streamStage, /job\.progress = \(i \+ Math\.max\(0, Math\.min\(1, waveJob\.progress \|\| 0\)\)\)/);

const pumpStage = between('function pumpStagePreload', 'function queueNextEnvironment');
assert.match(pumpStage, /job\.work = streamStage\(job\.contract, job\)/);
assert.match(pumpStage, /if \(job\.work\.next\(\)\.done\) \{ job\.done = true; job\.progress = 1; break; \}/);
assert.match(pumpStage, /prepareStageLayout\(job\.contract, job\)/);
assert.match(pumpStage, /beginRun\(S\.seedStr, job\.index, job\.contract\)/);

const queueNext = between('function queueNextEnvironment', 'function pumpAreaStream');
assert.match(queueNext, /if \(stagePreloaded\(contract\)\) \{ streamJob=null; return; \}/);
assert.match(queueNext, /releasePreparedOutside\(contract, \[index\]\)/);

const chooseRoute = between('function chooseRoute', 'function resetWave');
assert.match(chooseRoute, /if \(contract\) releasePreparedOutside\(contract\);/);
assert.doesNotMatch(chooseRoute, /releasePreparedOutside\([^)]*,\s*\[0\]\)/);
assert.match(chooseRoute, /prepareStageLayout\(contract, job\); stagePreload = job/);
assert.match(chooseRoute, /startStage\(S\.pendingStage, job\?\.done \? contract : null\)/);

const pumpRoute = between('function pumpRouteStream', 'function chooseRoute');
assert.match(pumpRoute, /job\.work=streamStage\(contract,job\)/);

const beginRun = between('function beginRun', 'function comboMult');
assert.match(beginRun, /releasePreparedOutside\(preparedContract\)/);
assert.match(beginRun, /startStage\(clamp\(startAt \|\| 0, 0, STAGE_COUNT - 1\), preparedContract\)/);

const startSelected = between('function startSelectedStage', 'async function init');
assert.match(startSelected, /stagePreload = \{ index: stageIndex, contract, done: false, progress: 0, work: null \}/);
assert.match(startSelected, /if \(contract\.gallery\) \{[\s\S]*beginRun\(S\.seedStr, stageIndex, contract\)/);
assert.match(startSelected, /makeStageContract\(S\.seed, stageIndex, 'a', S\.difficulty\)/);

const frame = between('function frame(ts)', '// ---------- boot ----------');
assert.match(frame, /if \(S\.phase === 'loading'\) \{\s*pumpStagePreload\(performance\.now\(\)\);/);
assert.match(src, /S\.phase !== 'rail' && S\.phase !== 'loading'\) yield;/, 'stage preload may wait for shader compilation');
assert.match(src, /function startStage\(i, preparedContract = null\)/);
assert.match(src, /planStageLayout\(stageAreaScenes\(contract\), STAGE_AREA_GAP\)/);
assert.match(src, /import \{planStageLayout, applyStageLayout, STAGE_AREA_GAP\} from '\.\/stage-layout\.js/);

console.log('Whole-stage preload, route-stage preload, and zero-build transition fallback checks passed.');
