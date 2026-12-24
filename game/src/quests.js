// quests.js — main beacon quest, side errands, inventory, trade prices, discovery log.
import { BEACONS, LANDMARKS } from './world.js';

export const PRICES = { salt: 6, herb: 9, part: 14 }; // coins per unit at any trader
export const GOODS = ['salt', 'herb', 'part'];

export function newState() {
  return {
    lit: {}, discovered: {}, coins: 24,
    bag: { salt: 0, herb: 0, part: 0 },
    parcel: 'none', // none -> carrying -> delivered
    photos: {}, rests: 0, trades: 0, distance: 0,
    startedAt: Date.now(),
  };
}

export const litCount = (s) => BEACONS.filter((b) => s.lit[b.id]).length;
export const allLit = (s) => litCount(s) === BEACONS.length;

// The quest the HUD points at: nearest unlit beacon, so route choice is the player's.
export function currentObjective(s, px, py) {
  if (s.parcel === 'carrying') {
    return { title: 'Deliver the parcel', detail: 'Take the market parcel to Windmill Village', x: 620, y: 1320 };
  }
  const open = BEACONS.filter((b) => !s.lit[b.id]);
  if (!open.length) return { title: 'The vale is lit', detail: 'All seven beacons burn — roam free, trade, explore', x: px, y: py };
  open.sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
  const b = open[0];
  return {
    title: `Light the beacons (${litCount(s)}/7)`,
    detail: `Nearest: ${b.name} — any order works, choose your road`,
    x: b.x, y: b.y, id: b.id,
  };
}

export function lightBeacon(s, id) {
  if (s.lit[id]) return { ok: false, msg: 'This beacon already burns bright.' };
  s.lit[id] = true;
  const reward = 18 + litCount(s) * 4;
  s.coins += reward;
  return { ok: true, reward, done: allLit(s), msg: `Beacon lit! +${reward} coins (${litCount(s)}/7)` };
}

export function discover(s, landmark) {
  if (s.discovered[landmark.id]) return null;
  s.discovered[landmark.id] = true;
  s.coins += 5;
  return `Discovered ${landmark.name}  +5 coins`;
}
export const discoveredCount = (s) => LANDMARKS.filter((l) => s.discovered[l.id]).length;

export function sellAll(s) {
  let earned = 0;
  for (const g of GOODS) { earned += s.bag[g] * PRICES[g]; s.bag[g] = 0; }
  if (earned > 0) { s.coins += earned; s.trades++; }
  return earned;
}
export function bagValue(s) { return GOODS.reduce((sum, g) => sum + s.bag[g] * PRICES[g], 0); }

// Parcel errand: pick up at the market, deliver to the village, paid on arrival.
export function parcelStep(s, atId) {
  if (atId === 'market' && s.parcel === 'none') {
    s.parcel = 'carrying';
    return 'Parcel taken: deliver it to Windmill Village (+40 coins)';
  }
  if (atId === 'village' && s.parcel === 'carrying') {
    s.parcel = 'delivered'; s.coins += 40;
    return 'Parcel delivered! +40 coins';
  }
  return null;
}

export function achievements(s) {
  const out = [];
  if (litCount(s) >= 1) out.push('First Flame');
  if (litCount(s) >= 4) out.push('Half the Sky');
  if (allLit(s)) out.push('Keeper of the Vale');
  if (discoveredCount(s) >= 6) out.push('Wayfinder');
  if (discoveredCount(s) >= LANDMARKS.length) out.push('Every Corner');
  if (s.trades >= 3) out.push('Salt Merchant');
  if (s.parcel === 'delivered') out.push('Trusted Courier');
  if (Object.keys(s.photos).length >= 3) out.push('Vale Photographer');
  return out;
}
