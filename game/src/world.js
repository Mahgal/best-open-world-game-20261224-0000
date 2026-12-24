// world.js — the vale itself: seeded terrain, five biome bands, hand-placed landmarks, roads.
export const WORLD = { w: 3400, h: 2300 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Smooth value-noise field, fixed seed so every visit builds the same vale.
function makeNoise(seed, cells) {
  const rnd = mulberry(seed);
  const grid = Array.from({ length: (cells + 1) * (cells + 1) }, () => rnd());
  return (x, y) => {
    const gx = clamp(x / WORLD.w, 0, 1) * cells, gy = clamp(y / WORLD.h, 0, 1) * cells;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    const fx = gx - ix, fy = gy - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => grid[j * (cells + 1) + i];
    return lerp(lerp(at(ix, iy), at(ix + 1, iy), sx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
  };
}
const noiseA = makeNoise(20261224, 18);
const noiseB = makeNoise(77123, 42);

// Elevation rises to the northern ridge; a lake basin sits in the south-east.
export function elevation(x, y) {
  const ridge = clamp(1 - y / 620, 0, 1) ** 1.6;
  const lakeDip = Math.exp(-(((x - 2650) / 520) ** 2 + ((y - 1720) / 380) ** 2));
  return clamp(ridge * 0.85 + noiseA(x, y) * 0.35 - lakeDip * 0.55, 0, 1);
}

// Biome bands west→east with noisy borders: grassland, salt flat, pine forest, lakeshore, ridge.
export function biomeAt(x, y) {
  const e = elevation(x, y);
  if (e > 0.62) return 'ridge';
  const lakeD = Math.hypot((x - 2650) / 560, (y - 1720) / 400);
  if (lakeD < 0.78) return 'lake';
  if (lakeD < 1.0) return 'shore';
  const warp = (noiseB(x, y) - 0.5) * 420;
  if (x + warp < 980) return 'grass';
  if (x + warp < 1850) return 'salt';
  return 'pine';
}

export const BIOME_COLORS = {
  grass: ['#82b25a', '#86b55e', '#7eaf56'],
  salt: ['#ece4d0', '#efe7d4', '#e9e0ca'],
  pine: ['#527f4e', '#568353', '#4e7b4a'],
  lake: ['#4385ad', '#4789b1', '#3f81a9'],
  shore: ['#dec491', '#e1c795', '#dbc08c'],
  ridge: ['#918e9b', '#95929f', '#8d8a97'],
};

// The seven beacons of the main quest, plus the places between them.
export const LANDMARKS = [
  { id: 'village', name: 'Windmill Village', kind: 'village', x: 620, y: 1320, blurb: 'Market, beds and gossip under the great windmill.' },
  { id: 'beacon-grass', name: 'Meadow Beacon', kind: 'beacon', x: 430, y: 760, blurb: 'First flame of the vale, above the grass sea.' },
  { id: 'beacon-salt', name: 'Saltspire Beacon', kind: 'beacon', x: 1450, y: 1150, blurb: 'A crystal spire that sings when the wind crosses the flat.' },
  { id: 'beacon-bridge', name: 'Stonebridge Beacon', kind: 'beacon', x: 1980, y: 880, blurb: 'Guards the old stone bridge over the pine river.' },
  { id: 'beacon-pine', name: 'Pinewatch Beacon', kind: 'beacon', x: 2380, y: 620, blurb: 'A timber watchtower deep in the pine dark.' },
  { id: 'beacon-lake', name: 'Lakeshore Beacon', kind: 'beacon', x: 2280, y: 1780, blurb: 'Its light doubles on the still lake at dusk.' },
  { id: 'beacon-wreck', name: 'Wreck Beacon', kind: 'beacon', x: 2980, y: 2050, blurb: 'Built into the ribs of a ship that sailed the wrong sea.' },
  { id: 'beacon-ridge', name: 'Ridge Beacon', kind: 'beacon', x: 1650, y: 260, blurb: 'The last flame, on the roof of the vale.' },
  { id: 'lighthouse', name: 'Salt Lighthouse', kind: 'lighthouse', x: 3120, y: 1080, blurb: 'Striped tower sweeping the salt road by night.' },
  { id: 'cave', name: 'Salt Crystal Cave', kind: 'cave', x: 1180, y: 430, blurb: 'Glittering walls; the richest salt in the vale.' },
  { id: 'market', name: 'Crossroads Market', kind: 'market', x: 1520, y: 1620, blurb: 'Traders where the salt road meets the shore path.' },
  { id: 'camp', name: 'Wayfarer Camp', kind: 'camp', x: 880, y: 1880, blurb: 'A fire, a tent, and a kettle that is always on.' },
];
export const BEACONS = LANDMARKS.filter((l) => l.kind === 'beacon');

// Roads the eye (and the route line) can follow between landmarks.
export const ROADS = [
  ['village', 'beacon-grass'], ['village', 'camp'], ['village', 'beacon-salt'],
  ['beacon-salt', 'market'], ['beacon-salt', 'cave'], ['beacon-salt', 'beacon-bridge'],
  ['beacon-bridge', 'beacon-pine'], ['beacon-pine', 'beacon-ridge'], ['cave', 'beacon-ridge'],
  ['market', 'beacon-lake'], ['beacon-lake', 'beacon-wreck'], ['beacon-lake', 'lighthouse'],
  ['lighthouse', 'beacon-pine'], ['camp', 'market'],
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Scattered decoration + harvestables, generated once from the fixed seed.
export function scatter() {
  const rnd = mulberry(424242);
  const items = [];
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    const b = biomeAt(x, y);
    const r = rnd();
    if (b === 'pine' && r < 0.75) items.push({ kind: 'pine', x, y, s: 0.8 + rnd() * 0.7 });
    else if (b === 'grass' && r < 0.42) items.push({ kind: 'tuft', x, y, s: 0.7 + rnd() * 0.6 });
    else if (b === 'grass' && r < 0.48) items.push({ kind: 'herb', x, y, s: 1 });
    else if (b === 'salt' && r < 0.09) items.push({ kind: 'crystal', x, y, s: 0.5 + rnd() * 0.6 });
    else if (b === 'salt' && r < 0.15) items.push({ kind: 'saltpile', x, y, s: 1 });
    else if (b === 'ridge' && r < 0.5) items.push({ kind: 'rock', x, y, s: 0.7 + rnd() * 1.1 });
    else if (b === 'shore' && r < 0.3) items.push({ kind: 'reed', x, y, s: 0.8 + rnd() * 0.5 });
    else if (b === 'pine' && r < 0.82) items.push({ kind: 'part', x, y, s: 1 });
  }
  // Village houses, market stalls and camp props are hand-placed.
  const v = landmarkById('village');
  [[-150, -60], [-60, -130], [90, -110], [170, -20], [-180, 70], [60, 120], [180, 90], [-40, 150]]
    .forEach(([dx, dy], i) => items.push({ kind: 'house', x: v.x + dx, y: v.y + dy, s: 1, hue: i % 4 }));
  const m = landmarkById('market');
  [[-110, -40], [0, -90], [110, -40], [-70, 70], [80, 70]]
    .forEach(([dx, dy], i) => items.push({ kind: 'stall', x: m.x + dx, y: m.y + dy, s: 1, hue: i % 5 }));
  return items;
}
