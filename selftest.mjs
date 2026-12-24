// selftest.mjs — headless logic checks: world, quests, movement. Run: node selftest.mjs
import assert from 'node:assert';
import { WORLD, LANDMARKS, BEACONS, biomeAt, scatter, elevation } from './game/src/world.js';
import { newState, currentObjective, lightBeacon, sellAll, parcelStep, allLit, achievements } from './game/src/quests.js';
import { newPlayer, stepPlayer, mountOrDismount } from './game/src/player.js';

// World shape: seven beacons, twelve landmarks, all five biomes present.
assert.equal(BEACONS.length, 7, 'seven beacons');
assert.equal(LANDMARKS.length, 12, 'twelve landmarks');
for (const l of LANDMARKS) {
  assert.ok(l.x > 0 && l.x < WORLD.w && l.y > 0 && l.y < WORLD.h, `${l.id} inside world`);
}
const biomes = new Set();
for (let x = 60; x < WORLD.w; x += 90) for (let y = 60; y < WORLD.h; y += 90) biomes.add(biomeAt(x, y));
for (const b of ['grass', 'salt', 'pine', 'lake', 'ridge']) assert.ok(biomes.has(b), `biome ${b} exists`);
assert.ok(elevation(1650, 200) > elevation(1650, 1500), 'ridge is higher than the vale floor');

// Scatter is deterministic and plentiful.
const a = scatter(), b = scatter();
assert.equal(a.length, b.length, 'scatter deterministic count');
assert.equal(a[10].x, b[10].x, 'scatter deterministic positions');
assert.ok(a.length > 900, `rich scatter (${a.length})`);
assert.ok(a.some((i) => i.kind === 'house') && a.some((i) => i.kind === 'stall'), 'village + market placed');
assert.ok(a.filter((i) => ['herb', 'saltpile', 'part'].includes(i.kind)).length > 60, 'harvestables exist');

// Quest flow: objective points at nearest beacon, lighting all seven wins.
const s = newState();
const obj = currentObjective(s, 700, 1420);
assert.ok(obj.title.includes('0/7'), 'objective shows progress');
assert.ok(BEACONS.some((bb) => bb.id === obj.id), 'objective targets a beacon');
for (const beacon of BEACONS) {
  const res = lightBeacon(s, beacon.id);
  assert.ok(res.ok && res.reward > 0, `lit ${beacon.id}`);
}
assert.ok(allLit(s), 'all lit wins');
assert.ok(achievements(s).includes('Keeper of the Vale'), 'win honour granted');
assert.equal(lightBeacon(s, BEACONS[0].id).ok, false, 'no double-lighting');

// Trade and parcel errand pay out.
const s2 = newState();
s2.bag = { salt: 5, herb: 2, part: 1 };
assert.equal(sellAll(s2), 5 * 6 + 2 * 9 + 14, 'sellAll pays list prices');
assert.ok(parcelStep(s2, 'market').includes('Parcel taken'), 'parcel pickup');
assert.ok(currentObjective(s2, 0, 0).title.includes('parcel'), 'parcel overrides objective');
assert.ok(parcelStep(s2, 'village').includes('+40'), 'parcel delivery pays');

// Movement: walker accelerates, sprint drains stamina, cart outruns feet on salt.
const p = newPlayer();
for (let i = 0; i < 120; i++) stepPlayer(p, { x: 1, y: 0, sprint: false }, 1 / 60);
assert.ok(p.x > 900, `walker crossed ground (${Math.round(p.x)})`);
const p2 = newPlayer();
for (let i = 0; i < 180; i++) stepPlayer(p2, { x: 1, y: 0, sprint: true }, 1 / 60);
assert.ok(p2.stamina < 60, `sprint drains stamina (${Math.round(p2.stamina)})`);
const p3 = newPlayer();
p3.x = 1300; p3.y = 1200; p3.cart.x = 1330; p3.cart.y = 1210;
assert.ok(mountOrDismount(p3).includes('Sail up'), 'mount cart');
let cartSpeed = 0;
for (let i = 0; i < 300; i++) cartSpeed = stepPlayer(p3, { x: 1, y: 0, sprint: true }, 1 / 60);
assert.ok(cartSpeed > 300, `cart flies on salt (${Math.round(cartSpeed)} px/s)`);
assert.ok(mountOrDismount(p3).includes('hop off'), 'dismount cart');

console.log('SELFTEST PASS — world, quests, trade, parcel, movement all verified');
