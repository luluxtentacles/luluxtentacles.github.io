import assert from 'node:assert/strict';
import {firePlan} from './src/fire-stairs.js';
import {metroLine} from './src/metro-line.js';
// Roof and tower access rides the lift now: firePlan only builds one storey
// (up to 3.4 m). Anything taller is rejected by the stair builder.
for (const rise of [2.55, 3.06]) {
  const {route, parts, gap} = firePlan(rise);
  assert.deepEqual(route.at(-1), {x: 0, y: rise, z: gap});
  assert(route.some((p, i) => i && p.z < route[i - 1].z && p.y !== route[i - 1].y));
  for (let i = 1; i < route.length; i++) for (let t = 0; t < 1; t += .025) {
    const at = k => route[i - 1][k] * (1 - t) + route[i][k] * t;
    const x = at('x'), y = at('y'), z = at('z');
    const under = parts.filter(([w, h, d, X, Y, Z]) => Math.abs(x - X) <= w / 2 + .001 && Math.abs(z - Z) <= d / 2 + .001);
    if (z > .041 && z < gap - .041) assert(under.some(([w, h, d, X, Y, Z, id]) => id === 'floor' && Math.abs(Y + h / 2 - y) < .2), JSON.stringify({rise, x, y, z}));
    assert(!under.some(([w, h, d, X, Y]) => Y + h / 2 > y + .25 && Y - h / 2 < y + 2.05), JSON.stringify({rise, x, y, z}));
  }
}
for (const rise of [5.2, 6.12, 14.8, 30.6, 46].flatMap(y => [y, -y])) {
  assert.throws(() => firePlan(rise), 'long stairs are retired; taller climbs use the lift');
}
for (const seed of [1, 2]) {
  const {scenes, rooms} = metroLine(seed), {cam, look, seatSide} = scenes[0];
  assert.equal(Math.sign(cam.x), seatSide);
  assert(Math.abs(cam.x - seatSide * 1.72) < .8);
  assert(rooms[0].portal.threshold.z >= cam.z && cam.z > look.z);
  assert(rooms[0].portal.threshold.z + 1 < rooms[0].z1);
}
console.log('One-storey fire stairs (2 routes), lift-only taller climbs, and both train seat choices passed');
