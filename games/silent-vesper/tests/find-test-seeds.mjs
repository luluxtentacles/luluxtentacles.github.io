// Prints fast manual test seeds for the current build - pure Node, no rendering.
// Run: node find-test-seeds.mjs [SEED ...]
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);

const { makeStageContract } = await import('../src/contracts.js?v=sv103');
const { hashSeed } = await import('../src/config.js?v=sv103');
const seeds = process.argv.slice(2).length ? process.argv.slice(2) : ['SV62', 'VESPER', 'NANA', 'TEST1', 'ABC123', 'SEED1'];

for (const seed of seeds) {
  const seedNum = hashSeed(seed);
  const rows = [];
  for (let si = 0; si < 10; si++) {
    const c = makeStageContract(seedNum, si, 'a');
    const waves = c.waves;
    const firstVcop = waves[0].mode === 'vcop';
    const indoorFirst = firstVcop && waves[0].arcadeLayout && waves[0].arcadeLayout.kind === 'rooms';
    const bossWave = waves[3];
    const bossKind = bossWave.mode === 'sniper' ? 'sniper-boss' : 'vcop-boss';
    const roomsBoss = bossWave.mode === 'vcop' && bossWave.arcadeLayout && bossWave.arcadeLayout.kind === 'rooms';
    rows.push({ stage: si + 1, modes: c.modes.join(','), indoorFirst, bossKind, roomsBoss });
  }
  const indoor = rows.find((r) => r.indoorFirst);
  const vcopBoss = rows.find((r) => r.bossKind === 'vcop-boss' && r.roomsBoss) || rows.find((r) => r.bossKind === 'vcop-boss');
  const sniperBoss = rows.find((r) => r.bossKind === 'sniper-boss');
  console.log(`SEED ${seed}`);
  if (indoor) console.log(`  indoor VCOP first area: start stage ${indoor.stage} (${indoor.modes})`);
  if (vcopBoss) console.log(`  VCOP boss finale${vcopBoss.roomsBoss ? ' (indoor rooms)' : ''}: start stage ${vcopBoss.stage} (${vcopBoss.modes})`);
  if (sniperBoss) console.log(`  sniper boss finale: start stage ${sniperBoss.stage} (${sniperBoss.modes})`);
}
