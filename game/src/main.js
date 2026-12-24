// main.js — game loop, camera, interactions, day/weather cycle, save, screenshot scenes.
import { WORLD, LANDMARKS, scatter, mulberry, landmarkById } from './world.js';
import { newState, currentObjective, lightBeacon, discover, sellAll, bagValue, parcelStep, achievements, litCount, allLit } from './quests.js';
import { newPlayer, stepPlayer, mountOrDismount, nearCart } from './player.js';
import { createInput } from './input.js';
import { buildTerrain, drawWorld, drawAtmosphere, drawHud } from './render.js';
import { drawMinimap, drawFullMap } from './minimap.js';
import { initAudio, setWind, sfx } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

buildTerrain();
const items = scatter();
let state = newState();
let player = newPlayer();
let started = false, mapOpen = false, won = false;
let waypoint = null, prompt = null, nearLandmark = null;
let dayT = 0.34, weather = 'wind', weatherTimer = 50;
let cam = { x: player.x - 640, y: player.y - 360 };
let shake = 0, caveCooldown = 0;
const toasts = [], particles = [];

// Villagers, goats and birds give the vale a pulse between landmarks.
const rnd = mulberry(1357);
const CLOAKS = ['#a34a6b', '#4a7a5a', '#7a5aa3', '#b57a3a', '#3a6b8a', '#8a3a3a'];
const npcs = Array.from({ length: 9 }, (_, i) => {
  const home = i < 6 ? landmarkById('village') : landmarkById('market');
  return {
    x: home.x + (rnd() - 0.5) * 330, y: home.y + (rnd() - 0.5) * 240,
    hx: home.x, hy: home.y, tx: home.x, ty: home.y,
    dir: 1, step: rnd() * 6, wait: rnd() * 3,
    cloak: CLOAKS[i % CLOAKS.length], scarf: '#e8e2d4',
  };
});
const goats = Array.from({ length: 7 }, () => ({
  x: 350 + rnd() * 700, y: 900 + rnd() * 900, tx: 0, ty: 0, dir: 1, wait: rnd() * 4,
}));
goats.forEach((gt) => { gt.tx = gt.x; gt.ty = gt.y; });
const birds = Array.from({ length: 8 }, (_, i) => ({
  x: rnd() * WORLD.w, y: 300 + rnd() * 1600, seed: i * 1.7, speed: 55 + rnd() * 45,
}));

function toast(text) {
  toasts.push({ text, life: 4.2 });
  if (toasts.length > 3) toasts.shift();
  status.textContent = text;
}
function burst(x, y, color, n = 26, power = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = power * (0.3 + Math.random() * 0.9);
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      r: 2 + Math.random() * 3.4, color, life: 0.9 + Math.random() * 0.7, maxLife: 1.6,
    });
  }
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem('saltwind-vale-v1', JSON.stringify({
      state, px: player.x, py: player.y, cx: player.cart.x, cy: player.cart.y, dayT,
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  if (shot) return;
  try {
    const raw = localStorage.getItem('saltwind-vale-v1');
    if (!raw) return;
    const data = JSON.parse(raw);
    state = { ...newState(), ...data.state };
    player.x = data.px; player.y = data.py;
    player.cart.x = data.cx; player.cart.y = data.cy;
    dayT = data.dayT ?? dayT;
    if (litCount(state) > 0) { started = true; toast(`Welcome back, Keeper — ${litCount(state)}/7 beacons lit`); }
  } catch { /* corrupted save: fresh start */ }
}
load();

// Screenshot scenes: deterministic staged moments, real rendering of the same code.
function stageShot(name) {
  started = true;
  state.discovered = { village: 1, 'beacon-grass': 1, 'beacon-salt': 1, market: 1, camp: 1, cave: 1 };
  if (name === 'cover') {
    state.lit = { 'beacon-grass': 1, 'beacon-salt': 1 };
    state.bag = { salt: 4, herb: 2, part: 1 }; state.coins = 86;
    player.x = 1240; player.y = 1280; player.riding = true;
    player.cart = { x: 1240, y: 1280, vx: 260, vy: -30, angle: -0.12 };
    player.vx = 260; player.vy = -30; player.dir = 1;
    waypoint = { x: 1980, y: 880 };
    dayT = 0.36; weather = 'wind';
    cam = { x: 760, y: 900 };
  } else if (name === 'village') {
    state.lit = { 'beacon-grass': 1 };
    state.bag = { salt: 6, herb: 3, part: 2 }; state.coins = 54;
    player.x = 660; player.y = 1410; player.dir = -1;
    player.cart.x = 780; player.cart.y = 1470;
    dayT = 0.46; weather = 'clear';
    cam = { x: 180, y: 1030 };
  } else if (name === 'ridge') {
    state.lit = { 'beacon-grass': 1, 'beacon-salt': 1, 'beacon-bridge': 1, 'beacon-ridge': 1 };
    state.bag = { salt: 2, herb: 1, part: 3 }; state.coins = 142;
    player.x = 1580; player.y = 430; player.dir = 1;
    player.cart.x = 1470; player.cart.y = 500; player.cart.angle = 0.5;
    waypoint = { x: 2380, y: 620 };
    dayT = 0.72; weather = 'clear';
    cam = { x: 1120, y: 60 };
  } else if (name === 'map') {
    state.lit = { 'beacon-grass': 1, 'beacon-salt': 1, 'beacon-bridge': 1 };
    state.discovered = Object.fromEntries(LANDMARKS.slice(0, 9).map((l) => [l.id, 1]));
    state.coins = 118;
    player.x = 1520; player.y = 1620;
    mapOpen = true;
    dayT = 0.42; weather = 'clear';
    cam = { x: 900, y: 1260 };
  }
  // Freeze ambient life in a photogenic arrangement.
  npcs.forEach((n, i) => { n.step = i * 1.3; });
  birds.forEach((b, i) => { b.x = cam.x + 180 + i * 130; b.y = cam.y + 260 + (i % 3) * 60; });
}
if (shot) stageShot(shot);

let minimapRect = null, fullMapRect = null, view = { w: 1280, h: 720 };

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  view = { w: innerWidth, h: innerHeight };
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

const input = createInput(canvas, {
  onFirstGesture: () => initAudio(),
  onPress(code) {
    initAudio();
    if (code === 'KeyM') mapOpen = !mapOpen;
    if (code === 'Escape') mapOpen = false;
    if (code === 'KeyF' && !mapOpen) {
      const msg = mountOrDismount(player);
      if (msg) { toast(msg); sfx.sail(); burst(player.x, player.y - 30, '#ffffff', 14, 80); }
    }
    if (code === 'KeyE' && !mapOpen) interact();
    if (code === 'KeyP') photo();
    if (code === 'KeyR' && won) {
      state = newState(); player = newPlayer(); won = false; waypoint = null;
      items.forEach((it) => { it.taken = false; });
      toast('A new dawn over the vale — light them again, Keeper');
    }
  },
  onClick(cx, cy) {
    const rect = mapOpen ? fullMapRect : minimapRect;
    if (rect && cx >= rect.x && cx <= rect.x + rect.w && cy >= rect.y && cy <= rect.y + rect.h) {
      waypoint = {
        x: (cx - rect.x) / rect.w * WORLD.w,
        y: (cy - rect.y) / rect.h * WORLD.h,
      };
      toast('Route set on the map');
      if (mapOpen) mapOpen = false;
      return;
    }
    if (!mapOpen) {
      waypoint = { x: cam.x + cx, y: cam.y + cy };
      burst(waypoint.x, waypoint.y - 10, '#ffe9a8', 10, 60);
    }
  },
});

function photo() {
  if (!nearLandmark) { toast('Stand at a landmark to take a photo (P)'); return; }
  if (state.photos[nearLandmark.id]) { toast(`Already photographed ${nearLandmark.name}`); return; }
  state.photos[nearLandmark.id] = true;
  state.coins += 8;
  sfx.photo();
  toast(`Photo: ${nearLandmark.name}  +8 coins (${Object.keys(state.photos).length} views)`);
  burst(player.x, player.y - 70, '#ffffff', 18, 90);
}

function interact() {
  if (!nearLandmark) return;
  const l = nearLandmark;
  if (l.kind === 'beacon') {
    const res = lightBeacon(state, l.id);
    toast(res.msg);
    if (res.ok) {
      sfx.beacon(); shake = 7;
      burst(l.x, l.y - 130, '#ffb03a', 60, 220);
      burst(l.x, l.y - 130, '#ffe9a8', 40, 150);
      if (waypoint && Math.hypot(waypoint.x - l.x, waypoint.y - l.y) < 80) waypoint = null;
      if (res.done) { won = true; sfx.win(); }
      save();
    }
  } else if (l.kind === 'village' || l.kind === 'market') {
    const earned = sellAll(state);
    const parcel = parcelStep(state, l.id);
    if (earned > 0) { toast(`Sold your goods for ${earned} coins`); sfx.coin(); }
    if (parcel) toast(parcel);
    if (!earned && !parcel) toast(l.id === 'market' ? 'Traders buy salt, herbs and parts — gather and return' : 'The village is warm, fed and gossiping');
    save();
  } else if (l.kind === 'camp') {
    state.rests++; player.stamina = 100;
    dayT = (dayT + 0.16) % 1;
    weather = 'clear';
    toast('You rest by the fire — stamina restored, sky clearing');
    sfx.rest(); save();
  } else if (l.kind === 'cave') {
    if (caveCooldown > 0) { toast('The crystal seams need time to regrow'); return; }
    caveCooldown = 90;
    state.bag.salt += 3;
    toast('You chip +3 salt from the glittering walls');
    sfx.pickup(); burst(l.x, l.y - 60, '#bfe6f2', 30, 140);
  } else if (l.kind === 'lighthouse') {
    photo();
  }
}

function updatePrompt() {
  nearLandmark = null;
  let best = 150;
  for (const l of LANDMARKS) {
    const d = Math.hypot(player.x - l.x, player.y - l.y);
    if (d < best) { best = d; nearLandmark = l; }
  }
  if (nearLandmark) {
    const l = nearLandmark;
    const found = discover(state, l);
    if (found) { toast(found); sfx.discover(); save(); }
    if (l.kind === 'beacon') prompt = state.lit[l.id] ? `${l.name} burns bright · P photo` : `E — Light the ${l.name}`;
    else if (l.kind === 'village' || l.kind === 'market') {
      const v = bagValue(state);
      prompt = state.parcel === 'carrying' && l.id === 'village' ? 'E — Deliver the parcel (+40)'
        : v > 0 ? `E — Sell goods at ${l.name} (+${v} coins)`
        : l.id === 'market' && state.parcel === 'none' ? 'E — Take the parcel for Windmill Village'
        : `${l.name} · ${l.blurb}`;
    } else if (l.kind === 'camp') prompt = 'E — Rest at the Wayfarer Camp';
    else if (l.kind === 'cave') prompt = 'E — Chip salt crystals (+3 salt)';
    else prompt = `${l.name} · P photo`;
  } else if (nearCart(player)) prompt = 'F — Ride the sail-cart';
  else prompt = null;
}

function update(dt, t) {
  const inp = input.poll();
  if (!started && (inp.x || inp.y)) { started = true; initAudio(); }
  if (mapOpen) return;
  const speed = stepPlayer(player, inp, dt);
  state.distance += speed * dt / 10;
  if (waypoint && Math.hypot(player.x - waypoint.x, player.y - waypoint.y) < 46) {
    waypoint = null; toast('You reached your route marker');
  }
  // Harvest by walking over glinting things.
  for (const it of items) {
    if (it.taken || !['herb', 'saltpile', 'part'].includes(it.kind)) continue;
    if (Math.abs(it.x - player.x) < 44 && Math.abs(it.y - player.y) < 44) {
      it.taken = true;
      const good = it.kind === 'herb' ? 'herb' : it.kind === 'saltpile' ? 'salt' : 'part';
      state.bag[good]++;
      toast(`+1 ${good} (bag value ${bagValue(state)} coins)`);
      sfx.pickup();
      burst(it.x, it.y - 14, good === 'herb' ? '#7ed957' : good === 'salt' ? '#ffffff' : '#ffd95e', 12, 80);
    }
  }
  updatePrompt();
  // Ambient life.
  for (const n of npcs) {
    n.wait -= dt;
    const d = Math.hypot(n.tx - n.x, n.ty - n.y);
    if (d < 12) {
      if (n.wait <= 0) {
        n.tx = n.hx + (Math.random() - 0.5) * 360;
        n.ty = n.hy + (Math.random() - 0.5) * 260;
        n.wait = 1 + Math.random() * 3;
      }
    } else {
      n.x += (n.tx - n.x) / d * 62 * dt;
      n.y += (n.ty - n.y) / d * 62 * dt;
      n.dir = Math.sign(n.tx - n.x) || 1;
      n.step += dt * 7;
    }
  }
  for (const gt of goats) {
    gt.wait -= dt;
    const d = Math.hypot(gt.tx - gt.x, gt.ty - gt.y);
    if (d < 14) {
      if (gt.wait <= 0) { gt.tx = gt.x + (Math.random() - 0.5) * 300; gt.ty = gt.y + (Math.random() - 0.5) * 220; gt.wait = 2 + Math.random() * 4; }
    } else {
      gt.x += (gt.tx - gt.x) / d * 44 * dt;
      gt.y += (gt.ty - gt.y) / d * 44 * dt;
      gt.dir = Math.sign(gt.tx - gt.x) || 1;
    }
  }
  for (const b of birds) {
    b.x += b.speed * dt;
    if (b.x > WORLD.w + 80) { b.x = -80; b.y = 300 + Math.random() * 1600; }
  }
  // Dust and spray trail behind a fast cart.
  if (player.riding && speed > 150 && Math.random() < 0.7) {
    particles.push({
      x: player.x - Math.cos(player.cart.angle) * 46, y: player.y - Math.sin(player.cart.angle) * 46,
      vx: -player.vx * 0.12, vy: -30 - Math.random() * 30,
      r: 3 + Math.random() * 4, color: '#e8dcc0', life: 0.7, maxLife: 0.7,
    });
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = toasts.length - 1; i >= 0; i--) {
    toasts[i].life -= dt;
    if (toasts[i].life <= 0) toasts.splice(i, 1);
  }
  // Day and weather turn slowly; the vale never sits still.
  dayT = (dayT + dt / 420) % 1;
  weatherTimer -= dt;
  if (weatherTimer <= 0) {
    weatherTimer = 55 + Math.random() * 60;
    weather = ['clear', 'wind', 'wind', 'rain'][Math.floor(Math.random() * 4)];
    toast(weather === 'rain' ? 'Rain sweeps the vale' : weather === 'wind' ? 'The salt wind rises — carts fly' : 'The sky clears over the vale');
  }
  caveCooldown = Math.max(0, caveCooldown - dt);
  setWind((player.riding ? speed / 430 : 0.15) + (weather === 'wind' ? 0.35 : weather === 'rain' ? 0.2 : 0));
  // Camera: smooth follow with lookahead so the distance stays framed.
  const look = player.riding ? 0.55 : 0.32;
  const tx = player.x + player.vx * look - view.w / 2;
  const ty = player.y + player.vy * look - view.h / 2 - 30;
  const k = 1 - Math.exp(-3.2 * dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = Math.max(0, Math.min(WORLD.w - view.w, cam.x));
  cam.y = Math.max(0, Math.min(WORLD.h - view.h, cam.y));
  shake = Math.max(0, shake - dt * 22);
}

function draw(t) {
  const objective = currentObjective(state, player.x, player.y);
  const game = { player, state, items, npcs, goats, birds, particles, waypoint, objective, weather, dayT, toasts, prompt: mapOpen ? null : prompt, started };
  const sx = shake ? (Math.random() - 0.5) * shake : 0;
  const sy = shake ? (Math.random() - 0.5) * shake : 0;
  drawWorld(g, view, { x: cam.x + sx, y: cam.y + sy }, game, t);
  drawAtmosphere(g, view, dayT, weather, t);
  drawHud(g, view, game, t);
  minimapRect = drawMinimap(g, view, game, t);
  if (mapOpen) fullMapRect = drawFullMap(g, view, game, t);
  if (won && allLit(state)) {
    g.fillStyle = 'rgba(14,24,32,0.45)'; g.fillRect(0, 0, view.w, view.h);
    g.textAlign = 'center';
    g.fillStyle = '#ffe9a8'; g.font = '900 52px system-ui, sans-serif';
    g.fillText('ALL SEVEN BEACONS BURN', view.w / 2, view.h / 2 - 70);
    g.fillStyle = '#ffffff'; g.font = '600 21px system-ui, sans-serif';
    const mins = Math.max(1, Math.round((Date.now() - state.startedAt) / 60000));
    g.fillText(`The vale is lit end to end · ${state.coins} coins · ${Math.round(state.distance)}m crossed · ${mins} min`, view.w / 2, view.h / 2 - 24);
    g.fillStyle = '#cfe3ee'; g.font = '500 18px system-ui, sans-serif';
    g.fillText(`Honours: ${achievements(state).join(' · ') || 'Keeper of the Vale'}`, view.w / 2, view.h / 2 + 14, view.w - 160);
    g.fillStyle = '#ffd95e'; g.font = '800 20px system-ui, sans-serif';
    g.fillText('Keep roaming, trading and discovering — or press R for a new dawn', view.w / 2, view.h / 2 + 58);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    updatePrompt();
    draw(12.34); // frozen golden moment, identical every frame
  } else {
    update(dt, now / 1000);
    draw(now / 1000);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(save, 15000);
