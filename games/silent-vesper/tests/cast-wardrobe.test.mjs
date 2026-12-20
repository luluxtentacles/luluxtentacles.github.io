// Check every preloaded character against the deployed V5 manifest, unlike the
// previous tests which only checked that the scene and character definitions ran.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
register('./three-loader.mjs',import.meta.url);
const { ROLES, lookFor, fittedLook } = await import('../src/cast-looks.js?v=sv100');
const manifest = JSON.parse(readFileSync(process.argv[2] || new URL('../assets/v5/manifest.json', import.meta.url), 'utf8'));
const seen = new Set();
const resolved = [];
for (const { cast, role } of ROLES) {
  if (seen.has(cast.id)) continue;
  seen.add(cast.id);
  const requested = lookFor(cast, role);
  const body = manifest.bodies.find(b => b.id === requested.body);
  assert.ok(body, cast.id + ': missing body ' + requested.body);
  assert.ok(body.outfits.some(o => o.id === requested.outfit), cast.id + ': unfitted outfit ' + requested.outfit);
  assert.ok(body.hair.includes(requested.hair), cast.id + ': unfitted hair ' + requested.hair);
  const chosen = fittedLook(requested, manifest, role);
  assert.deepEqual(chosen, requested, cast.id + ': should not require a fallback');
  resolved.push({ cast: cast.id, ...chosen });
}
const oldPack = structuredClone(manifest);
for (const body of oldPack.bodies) body.outfits = body.outfits.filter(o => o.id !== 'double');
const missing = fittedLook({ body: 'm_veteran', outfit: 'double', hair: 'unavailable' }, oldPack, 'boss');
assert.equal(missing.outfit, 'suit');
assert.notEqual(missing.hair, 'bald');
assert.equal(missing.body, 'm_veteran');
const female = fittedLook({ body: 'f_unknown', outfit: 'double', hair: 'unavailable' }, oldPack, 'boss');
assert.ok(female.body.startsWith('f_'));
assert.equal(female.outfit, 'suit');
assert.notEqual(female.hair, 'bald');
console.log('Validated', seen.size, 'fitted cast templates and compatibility fallbacks');
if(process.env.CAST_LIST)console.log(JSON.stringify(resolved));
