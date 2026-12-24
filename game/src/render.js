// render.js — canvas painting of the vale: terrain, structures, people, weather, light, HUD.
import { WORLD, LANDMARKS, ROADS, BIOME_COLORS, biomeAt, elevation, landmarkById, mulberry } from './world.js';
import { PRICES } from './quests.js';

const TAU = Math.PI * 2;
let terrain = null;

// Pre-render the whole vale once (half scale): biome tiles, roads, lake shine, ridge shading.
export function buildTerrain() {
  const S = 0.5, tile = 13;
  terrain = document.createElement('canvas');
  terrain.width = WORLD.w * S; terrain.height = WORLD.h * S;
  const g = terrain.getContext('2d');
  const rnd = mulberry(99);
  for (let y = 0; y < WORLD.h; y += tile) {
    for (let x = 0; x < WORLD.w; x += tile) {
      const b = biomeAt(x + tile / 2, y + tile / 2);
      const colors = BIOME_COLORS[b];
      g.fillStyle = colors[Math.floor(rnd() * colors.length)];
      g.fillRect(x * S - 1, y * S - 1, tile * S + 2, tile * S + 2);
      if (b === 'ridge') { // slope shading so the mountains read as height
        const e = elevation(x, y);
        g.fillStyle = `rgba(255,255,255,${Math.max(0, e - 0.72) * 1.4})`;
        g.fillRect(x * S - 1, y * S - 1, tile * S + 2, tile * S + 2);
      }
      if (b === 'lake' && rnd() < 0.16) {
        g.fillStyle = 'rgba(255,255,255,0.20)';
        g.fillRect(x * S + rnd() * 8, y * S + rnd() * 8, 9, 2);
      }
      if (b === 'salt' && rnd() < 0.07) { // cracked salt polygons
        g.strokeStyle = 'rgba(160,145,110,0.16)'; g.lineWidth = 1;
        g.strokeRect(x * S + 2, y * S + 2, tile * S - 4, tile * S - 4);
      }
    }
  }
  // The pine river runs from the ridge past Stonebridge down to the lake.
  g.lineCap = 'round';
  for (const [w, style] of [[64, '#4789b1'], [46, '#5598bd']]) {
    g.strokeStyle = style; g.lineWidth = w * S;
    g.beginPath();
    g.moveTo(2050 * S, 120 * S);
    g.bezierCurveTo(1920 * S, 560 * S, 2060 * S, 820 * S, 1980 * S, 1080 * S);
    g.bezierCurveTo(1920 * S, 1330 * S, 2180 * S, 1480 * S, 2400 * S, 1620 * S);
    g.stroke();
  }
  // Roads: pale packed-earth ribbons between landmarks.
  g.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    const mx = (A.x + B.x) / 2 + ((A.y - B.y) % 140), my = (A.y + B.y) / 2 + ((B.x - A.x) % 120);
    for (const [w, style] of [[17, 'rgba(196,170,120,0.55)'], [11, 'rgba(222,200,152,0.8)']]) {
      g.strokeStyle = style; g.lineWidth = w * S;
      g.beginPath(); g.moveTo(A.x * S, A.y * S);
      g.quadraticCurveTo(mx * S, my * S, B.x * S, B.y * S); g.stroke();
    }
  }
  return terrain;
}
export const terrainCanvas = () => terrain;

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(30,40,30,0.25)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
}

const ROOFS = ['#b5523c', '#c97b4a', '#8c5a8f', '#4a7a8c'];
const STALLS = ['#d9534f', '#e8a13a', '#4a9e6b', '#5a7fd6', '#c95a9e'];

function drawScatterItem(g, it, t) {
  const { x, y, s } = it;
  if (it.kind === 'pine') {
    shadow(g, x + 6, y + 4, 17 * s, 6 * s);
    g.fillStyle = '#5d4230'; g.fillRect(x - 3 * s, y - 12 * s, 6 * s, 14 * s);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#2f5d3a', '#386e45', '#438252'][i];
      const w = (30 - i * 7) * s, top = y - (26 + i * 17) * s;
      g.beginPath(); g.moveTo(x - w / 2, top + 24 * s); g.lineTo(x + w / 2, top + 24 * s); g.lineTo(x, top); g.closePath(); g.fill();
    }
  } else if (it.kind === 'tuft') {
    g.strokeStyle = '#5d8a3e'; g.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(x + i * 4, y);
      g.quadraticCurveTo(x + i * 5, y - 9 * s, x + i * 7 + Math.sin(t * 2 + x) * 2, y - 15 * s); g.stroke();
    }
  } else if (it.kind === 'crystal') {
    shadow(g, x + 4, y + 3, 13 * s, 5 * s);
    g.fillStyle = '#bfe6f2';
    g.beginPath(); g.moveTo(x - 9 * s, y); g.lineTo(x - 3 * s, y - 30 * s); g.lineTo(x + 3 * s, y); g.closePath(); g.fill();
    g.fillStyle = '#e6f7fc';
    g.beginPath(); g.moveTo(x + 1 * s, y); g.lineTo(x + 8 * s, y - 20 * s); g.lineTo(x + 13 * s, y); g.closePath(); g.fill();
  } else if (it.kind === 'rock') {
    shadow(g, x + 5, y + 4, 18 * s, 6 * s);
    g.fillStyle = '#7e7c8a';
    g.beginPath(); g.moveTo(x - 18 * s, y); g.lineTo(x - 8 * s, y - 20 * s); g.lineTo(x + 6 * s, y - 26 * s);
    g.lineTo(x + 18 * s, y); g.closePath(); g.fill();
    g.fillStyle = '#a5a3b2';
    g.beginPath(); g.moveTo(x - 8 * s, y - 20 * s); g.lineTo(x + 6 * s, y - 26 * s); g.lineTo(x + 8 * s, y - 8 * s); g.closePath(); g.fill();
  } else if (it.kind === 'reed') {
    g.strokeStyle = '#6b8f4e'; g.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(x + i * 5, y);
      g.quadraticCurveTo(x + i * 6, y - 16 * s, x + i * 8 + Math.sin(t * 1.6 + y) * 3, y - 28 * s); g.stroke();
    }
  } else if (it.kind === 'house') {
    shadow(g, x + 8, y + 8, 46, 14);
    g.fillStyle = '#e8dcc4'; g.fillRect(x - 38, y - 34, 76, 42);
    g.fillStyle = ROOFS[it.hue];
    g.beginPath(); g.moveTo(x - 46, y - 32); g.lineTo(x, y - 72); g.lineTo(x + 46, y - 32); g.closePath(); g.fill();
    g.fillStyle = '#6b4a30'; g.fillRect(x - 8, y - 22, 16, 30);
    g.fillStyle = '#ffe9a8'; g.fillRect(x - 30, y - 24, 13, 13); g.fillRect(x + 18, y - 24, 13, 13);
  } else if (it.kind === 'stall') {
    shadow(g, x + 6, y + 6, 40, 12);
    g.fillStyle = '#8a6a45'; g.fillRect(x - 34, y - 16, 68, 24);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#f4ead2' : STALLS[it.hue];
      g.beginPath();
      g.moveTo(x - 40 + i * 13.4, y - 18); g.lineTo(x - 33 + i * 13.4, y - 46);
      g.lineTo(x - 20 + i * 13.4, y - 46); g.lineTo(x - 27 + i * 13.4, y - 18); g.closePath(); g.fill();
    }
    g.fillStyle = '#e8c85a'; g.beginPath(); g.arc(x - 16, y - 8, 7, 0, TAU); g.fill();
    g.fillStyle = '#c95a4a'; g.beginPath(); g.arc(x + 4, y - 8, 7, 0, TAU); g.fill();
    g.fillStyle = '#7ab648'; g.beginPath(); g.arc(x + 22, y - 8, 7, 0, TAU); g.fill();
  }
}

// Harvestables bob and glint so the eye finds them while crossing the world.
function drawHarvest(g, it, t) {
  const bob = Math.sin(t * 3 + it.x * 0.05) * 2.5;
  if (it.kind === 'herb') {
    g.fillStyle = '#57b96b';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.beginPath(); g.ellipse(it.x + Math.cos(a) * 7, it.y - 6 + bob + Math.sin(a) * 4, 7, 4, a, 0, TAU); g.fill();
    }
    g.fillStyle = '#ffd9ec'; g.beginPath(); g.arc(it.x, it.y - 8 + bob, 4, 0, TAU); g.fill();
  } else if (it.kind === 'saltpile') {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(it.x - 15, it.y); g.lineTo(it.x, it.y - 17 + bob * 0.4); g.lineTo(it.x + 15, it.y); g.closePath(); g.fill();
    g.fillStyle = '#cfe8f2'; g.beginPath(); g.arc(it.x + 5, it.y - 9 + bob, 3, 0, TAU); g.fill();
  } else if (it.kind === 'part') {
    g.save(); g.translate(it.x, it.y - 8 + bob); g.rotate(t * 0.8 + it.x);
    g.fillStyle = '#d8a03a';
    for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.fillRect(-3, -13, 6, 8); }
    g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
    g.fillStyle = '#8a6420'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
    g.restore();
  }
}

function drawBeacon(g, l, lit, t) {
  const { x, y } = l;
  if (l.id === 'beacon-wreck') { // ship ribs the beacon was built into
    g.strokeStyle = '#6e4f30'; g.lineWidth = 9; g.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(x + i * 34 - 60, y + 26);
      g.quadraticCurveTo(x + i * 34 - 30, y - 62 - Math.abs(i) * -8, x + i * 34 + 6, y - 92 + Math.abs(i) * 13);
      g.stroke();
    }
    g.strokeStyle = '#8a653c'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(x - 170, y + 30); g.quadraticCurveTo(x, y + 58, x + 180, y + 18); g.stroke();
  }
  if (l.id === 'beacon-bridge') { // stone bridge deck over the pine river
    g.fillStyle = '#9a9484';
    g.beginPath(); g.roundRect(x - 130, y + 34, 260, 34, 10); g.fill();
    g.fillStyle = '#7e7868';
    for (let i = 0; i < 7; i++) g.fillRect(x - 122 + i * 37, y + 40, 26, 22);
    g.fillStyle = '#b3ac99'; g.fillRect(x - 130, y + 28, 260, 9);
  }
  shadow(g, x + 10, y + 6, 34, 11);
  g.fillStyle = '#8d8578';
  g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 12, y - 96); g.lineTo(x + 12, y - 96); g.lineTo(x + 22, y); g.closePath(); g.fill();
  g.fillStyle = '#a39a89';
  g.beginPath(); g.moveTo(x - 12, y - 96); g.lineTo(x, y - 96); g.lineTo(x + 4, y); g.lineTo(x - 22, y); g.closePath(); g.fill();
  g.fillStyle = '#5d5648'; g.fillRect(x - 20, y - 108, 40, 13);
  if (lit) {
    const fl = 1 + Math.sin(t * 9 + x) * 0.14;
    const glow = g.createRadialGradient(x, y - 126, 4, x, y - 126, 130);
    glow.addColorStop(0, 'rgba(255,190,80,0.55)'); glow.addColorStop(1, 'rgba(255,150,50,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y - 126, 130, 0, TAU); g.fill();
    g.fillStyle = '#ff9a3a';
    g.beginPath(); g.moveTo(x - 13, y - 106);
    g.quadraticCurveTo(x - 6, y - 140 * fl, x, y - 152 * fl);
    g.quadraticCurveTo(x + 7, y - 138 * fl, x + 13, y - 106); g.closePath(); g.fill();
    g.fillStyle = '#ffe08a';
    g.beginPath(); g.moveTo(x - 6, y - 106);
    g.quadraticCurveTo(x, y - 132 * fl, x + 6, y - 106); g.closePath(); g.fill();
  } else {
    g.fillStyle = '#4a4438'; g.beginPath(); g.arc(x, y - 112, 9, 0, TAU); g.fill();
    // A soft pillar of light marks unlit beacons from far away — landmarks pull you forward.
    const beam = g.createLinearGradient(x, y - 300, x, y - 100);
    beam.addColorStop(0, 'rgba(255,230,160,0)');
    beam.addColorStop(1, `rgba(255,230,160,${0.20 + Math.sin(t * 2.4 + x) * 0.07})`);
    g.fillStyle = beam; g.fillRect(x - 7, y - 300, 14, 200);
  }
  label(g, l.name, x, y + 26, lit ? '#ffe2a0' : '#ffffff');
}

function label(g, text, x, y, color = '#fff') {
  g.font = '700 15px system-ui, sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 4; g.strokeStyle = 'rgba(20,30,25,0.65)';
  g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
}

function drawLandmark(g, l, state, t) {
  const { x, y } = l;
  if (l.kind === 'beacon') return drawBeacon(g, l, !!state.lit[l.id], t);
  if (l.kind === 'village') {
    // The great windmill, sails turning over the roofs.
    shadow(g, x + 12, y + 8, 40, 13);
    g.fillStyle = '#e3d3ae';
    g.beginPath(); g.moveTo(x - 26, y); g.lineTo(x - 15, y - 150); g.lineTo(x + 15, y - 150); g.lineTo(x + 26, y); g.closePath(); g.fill();
    g.fillStyle = '#b5523c';
    g.beginPath(); g.moveTo(x - 22, y - 148); g.lineTo(x, y - 186); g.lineTo(x + 22, y - 148); g.closePath(); g.fill();
    g.save(); g.translate(x, y - 152); g.rotate(t * 0.45);
    for (let i = 0; i < 4; i++) {
      g.rotate(TAU / 4);
      g.fillStyle = '#f4ead2'; g.fillRect(4, -6, 74, 17);
      g.fillStyle = '#c9b98f'; g.fillRect(4, 6, 74, 5);
    }
    g.restore();
    g.fillStyle = '#6b4a30'; g.beginPath(); g.arc(x, y - 152, 8, 0, TAU); g.fill();
    label(g, l.name, x, y + 178);
  } else if (l.kind === 'lighthouse') {
    shadow(g, x + 12, y + 8, 38, 12);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#e8e2d4' : '#c94a3f';
      const w0 = 30 - i * 3.4, w1 = 30 - (i + 1) * 3.4;
      g.beginPath();
      g.moveTo(x - w0, y - i * 34); g.lineTo(x - w1, y - (i + 1) * 34);
      g.lineTo(x + w1, y - (i + 1) * 34); g.lineTo(x + w0, y - i * 34); g.closePath(); g.fill();
    }
    g.fillStyle = '#3c4652'; g.fillRect(x - 16, y - 196, 32, 26);
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, y - 183, 9, 0, TAU); g.fill();
    g.fillStyle = '#2c343e';
    g.beginPath(); g.moveTo(x - 20, y - 196); g.lineTo(x, y - 222); g.lineTo(x + 20, y - 196); g.closePath(); g.fill();
    const a = t * 0.5;
    const beam = g.createLinearGradient(x, y - 183, x + Math.cos(a) * 420, y - 183 + Math.sin(a) * 90);
    beam.addColorStop(0, 'rgba(255,240,180,0.35)'); beam.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = beam;
    g.beginPath(); g.moveTo(x, y - 183);
    g.lineTo(x + Math.cos(a - 0.09) * 420, y - 183 + Math.sin(a - 0.09) * 90);
    g.lineTo(x + Math.cos(a + 0.09) * 420, y - 183 + Math.sin(a + 0.09) * 90); g.closePath(); g.fill();
    label(g, l.name, x, y + 30);
  } else if (l.kind === 'cave') {
    shadow(g, x + 10, y + 8, 62, 16);
    g.fillStyle = '#6e6a7a';
    g.beginPath(); g.moveTo(x - 78, y); g.quadraticCurveTo(x - 40, y - 104, x, y - 112);
    g.quadraticCurveTo(x + 48, y - 104, x + 78, y); g.closePath(); g.fill();
    g.fillStyle = '#241f30';
    g.beginPath(); g.moveTo(x - 34, y); g.quadraticCurveTo(x - 30, y - 72, x, y - 78);
    g.quadraticCurveTo(x + 30, y - 72, x + 34, y); g.closePath(); g.fill();
    g.fillStyle = '#bfe6f2';
    [[-52, -30], [48, -44], [20, -88]].forEach(([dx, dy]) => {
      g.beginPath(); g.moveTo(x + dx - 7, y + dy + 16); g.lineTo(x + dx, y + dy - 14); g.lineTo(x + dx + 7, y + dy + 16); g.closePath(); g.fill();
    });
    label(g, l.name, x, y + 30);
  } else if (l.kind === 'market') {
    g.fillStyle = '#7a5a38'; g.fillRect(x - 4, y - 118, 8, 118);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + t * 0.15;
      g.strokeStyle = 'rgba(90,70,45,0.8)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y - 114); g.lineTo(x + Math.cos(a) * 128, y - 40 + Math.sin(a) * 26); g.stroke();
      g.fillStyle = STALLS[i % 5];
      const fx = x + Math.cos(a) * 72, fy = y - 80 + Math.sin(a) * 15;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 20, fy + 6); g.lineTo(fx, fy + 13); g.closePath(); g.fill();
    }
    label(g, l.name, x, y + 104);
  } else if (l.kind === 'camp') {
    shadow(g, x + 8, y + 6, 52, 14);
    g.fillStyle = '#c97b4a';
    g.beginPath(); g.moveTo(x - 56, y); g.lineTo(x - 8, y - 66); g.lineTo(x + 40, y); g.closePath(); g.fill();
    g.fillStyle = '#8a4f28';
    g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x - 8, y - 66); g.lineTo(x + 10, y); g.closePath(); g.fill();
    const fl = 1 + Math.sin(t * 11) * 0.18;
    g.fillStyle = '#ff9a3a';
    g.beginPath(); g.moveTo(x + 52, y); g.quadraticCurveTo(x + 60, y - 26 * fl, x + 66, y - 34 * fl);
    g.quadraticCurveTo(x + 74, y - 20 * fl, x + 78, y); g.closePath(); g.fill();
    g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x + 65, y - 8, 6, 0, TAU); g.fill();
    label(g, l.name, x, y + 30);
  }
}

export function drawPerson(g, x, y, dir, step, cloak, scarf, t) {
  const bob = Math.abs(Math.sin(step)) * 3;
  shadow(g, x + 3, y + 3, 15, 5);
  g.strokeStyle = '#3c3a44'; g.lineWidth = 6; g.lineCap = 'round';
  const swing = Math.sin(step) * 9;
  g.beginPath(); g.moveTo(x - 4, y - 16 - bob); g.lineTo(x - 4 + swing, y); g.stroke();
  g.beginPath(); g.moveTo(x + 4, y - 16 - bob); g.lineTo(x + 4 - swing, y); g.stroke();
  g.fillStyle = cloak;
  g.beginPath();
  g.moveTo(x - 13, y - 12 - bob);
  g.quadraticCurveTo(x - 15, y - 44 - bob, x, y - 48 - bob);
  g.quadraticCurveTo(x + 15, y - 44 - bob, x + 13, y - 12 - bob);
  g.quadraticCurveTo(x, y - 6 - bob, x - 13, y - 12 - bob); g.fill();
  g.fillStyle = '#e8b88a'; g.beginPath(); g.arc(x, y - 56 - bob, 10, 0, TAU); g.fill();
  g.fillStyle = '#4a3626';
  g.beginPath(); g.arc(x, y - 59 - bob, 10, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  // Wind-blown scarf — the vale's signature, always streaming behind.
  g.strokeStyle = scarf; g.lineWidth = 6;
  g.beginPath(); g.moveTo(x - dir * 6, y - 48 - bob);
  g.quadraticCurveTo(x - dir * 26, y - 50 - bob + Math.sin(t * 6 + x) * 4,
    x - dir * 42, y - 42 - bob + Math.sin(t * 6 + x + 1) * 6);
  g.stroke();
}

export function drawCart(g, cart, t, speed) {
  const { x, y, angle } = cart;
  g.save(); g.translate(x, y); g.rotate(angle);
  shadow(g, 6, 12, 52, 15);
  g.fillStyle = '#8a5a34'; // hull
  g.beginPath(); g.moveTo(-48, -13); g.quadraticCurveTo(30, -20, 56, 0);
  g.quadraticCurveTo(30, 20, -48, 13); g.quadraticCurveTo(-56, 0, -48, -13); g.fill();
  g.fillStyle = '#a87444'; g.fillRect(-40, -11, 74, 22);
  for (const wy of [-19, 19]) { // wheels
    g.fillStyle = '#4a3626'; g.beginPath(); g.arc(-16, wy, 13, 0, TAU); g.fill();
    g.fillStyle = '#c9a86a'; g.beginPath(); g.arc(-16, wy, 5, 0, TAU); g.fill();
  }
  g.strokeStyle = '#5d4230'; g.lineWidth = 5; // mast
  g.beginPath(); g.moveTo(8, 0); g.lineTo(8, -96); g.stroke();
  const billow = 10 + Math.min(20, speed * 0.05) + Math.sin(t * 5) * 3;
  g.fillStyle = '#fff8e6'; // triangular sail, outlined so it reads against the white salt
  g.beginPath(); g.moveTo(10, -94);
  g.quadraticCurveTo(-18 - billow, -58, -42, -14);
  g.lineTo(10, -10); g.closePath(); g.fill();
  g.strokeStyle = '#b5523c'; g.lineWidth = 3.4; g.stroke();
  g.strokeStyle = 'rgba(181,82,60,0.8)'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(2, -72);
  g.quadraticCurveTo(-14 - billow * 0.5, -50, -24, -22); g.stroke();
  g.fillStyle = '#d9534f'; // pennant
  g.beginPath(); g.moveTo(8, -96); g.lineTo(-26 - Math.sin(t * 7) * 4, -88); g.lineTo(8, -80); g.closePath(); g.fill();
  g.restore();
}

// One frame of the world. cam = top-left in world coords; view = canvas css size.
export function drawWorld(g, view, cam, game, t) {
  const { player, state, items, npcs, goats, birds, particles, waypoint, objective } = game;
  g.drawImage(terrain, cam.x * 0.5, cam.y * 0.5, view.w * 0.5, view.h * 0.5, 0, 0, view.w, view.h);

  // Route: dashed line from player to waypoint/objective, with a pulsing ring at the goal.
  const goal = waypoint || objective;
  if (goal && Math.hypot(goal.x - player.x, goal.y - player.y) > 60) {
    g.save();
    g.strokeStyle = 'rgba(255,244,200,0.9)'; g.lineWidth = 3.5;
    g.setLineDash([12, 10]); g.lineDashOffset = -t * 46;
    g.beginPath();
    g.moveTo(player.x - cam.x, player.y - cam.y - 24);
    g.quadraticCurveTo((player.x + goal.x) / 2 - cam.x, (player.y + goal.y) / 2 - cam.y - 90,
      goal.x - cam.x, goal.y - cam.y - 24);
    g.stroke(); g.restore();
    const pulse = 20 + Math.sin(t * 4) * 6;
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(goal.x - cam.x, goal.y - cam.y, pulse, pulse * 0.4, 0, 0, TAU); g.stroke();
  }

  // Depth-sorted entities so trees overlap roofs overlap people correctly.
  const ents = [];
  for (const it of items) {
    if (it.x > cam.x - 90 && it.x < cam.x + view.w + 90 && it.y > cam.y - 90 && it.y < cam.y + view.h + 130) ents.push(it);
  }
  for (const l of LANDMARKS) {
    if (l.x > cam.x - 260 && l.x < cam.x + view.w + 260 && l.y > cam.y - 160 && l.y < cam.y + view.h + 340) {
      ents.push({ kind: 'landmark', x: l.x, y: l.y, l });
    }
  }
  ents.sort((a, b) => a.y - b.y);
  let playerDrawn = false;
  const drawPlayer = () => {
    const px = player.x - cam.x, py = player.y - cam.y;
    if (player.riding) {
      drawCart(g, { ...player.cart, x: px, y: py }, t, Math.hypot(player.vx, player.vy));
      drawPerson(g, px + 22, py - 2, player.dir, 0, '#2e6b8a', '#e8b13a', t);
    } else {
      drawPerson(g, px, py, player.dir, player.step, '#2e6b8a', '#e8b13a', t);
      const cx = player.cart.x - cam.x, cy = player.cart.y - cam.y;
      if (cx > -120 && cx < view.w + 120 && cy > -160 && cy < view.h + 80) {
        drawCart(g, { ...player.cart, x: cx, y: cy }, t, 0);
        if (Math.hypot(player.x - player.cart.x, player.y - player.cart.y) < 150) {
          label(g, 'Sail-cart · F to ride', cx, cy + 40, '#ffe9a8');
        }
      }
    }
    playerDrawn = true;
  };
  for (const e of ents) {
    if (!playerDrawn && e.y > player.y + 10) drawPlayer();
    g.save(); g.translate(-cam.x, -cam.y);
    if (e.kind === 'landmark') drawLandmark(g, e.l, state, t);
    else if (['herb', 'saltpile', 'part'].includes(e.kind)) { if (!e.taken) drawHarvest(g, e, t); }
    else drawScatterItem(g, e, t);
    g.restore();
  }
  if (!playerDrawn) drawPlayer();

  for (const n of npcs) {
    const x = n.x - cam.x, y = n.y - cam.y;
    if (x < -60 || x > view.w + 60 || y < -80 || y > view.h + 40) continue;
    drawPerson(g, x, y, n.dir, n.step, n.cloak, n.scarf, t);
  }
  for (const gt of goats) {
    const x = gt.x - cam.x, y = gt.y - cam.y;
    if (x < -60 || x > view.w + 60 || y < -60 || y > view.h + 40) continue;
    shadow(g, x + 3, y + 3, 17, 6);
    g.fillStyle = '#e8e0d0';
    g.beginPath(); g.ellipse(x, y - 16, 19, 12, 0, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + gt.dir * 19, y - 26, 8, 0, TAU); g.fill();
    g.strokeStyle = '#b8a888'; g.lineWidth = 3;
    g.beginPath(); g.arc(x + gt.dir * 16, y - 34, 7, Math.PI, TAU); g.stroke();
    g.strokeStyle = '#cbbfa5'; g.lineWidth = 4;
    for (const dx of [-11, 11]) { g.beginPath(); g.moveTo(x + dx, y - 8); g.lineTo(x + dx, y); g.stroke(); }
  }
  // Birds crossing the vale.
  g.strokeStyle = 'rgba(40,50,60,0.8)'; g.lineWidth = 2.6; g.lineCap = 'round';
  for (const b of birds) {
    const x = b.x - cam.x, y = b.y - cam.y - 150 + Math.sin(t + b.seed) * 12;
    if (x < -40 || x > view.w + 40 || y < -40 || y > view.h + 40) continue;
    const flap = Math.sin(t * 9 + b.seed) * 6;
    g.beginPath();
    g.moveTo(x - 13, y - flap); g.quadraticCurveTo(x - 4, y + 3, x, y);
    g.quadraticCurveTo(x + 4, y + 3, x + 13, y - flap); g.stroke();
  }
  for (const p of particles) {
    g.fillStyle = p.color;
    g.globalAlpha = Math.max(0, p.life / p.maxLife);
    g.beginPath(); g.arc(p.x - cam.x, p.y - cam.y, p.r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

// Day/night tint + weather. dayT 0..1 (0.3 = morning); weather: clear | wind | rain.
export function drawAtmosphere(g, view, dayT, weather, t) {
  const sun = Math.sin((dayT - 0.25) * TAU); // -1 midnight .. 1 noon
  if (sun < 0.25) {
    const night = Math.min(0.52, (0.25 - sun) * 0.55);
    g.fillStyle = `rgba(16,24,58,${night})`;
    g.fillRect(0, 0, view.w, view.h);
  }
  if (sun > -0.25 && sun < 0.3) { // dawn/dusk warmth
    g.fillStyle = `rgba(255,140,70,${(0.3 - Math.abs(sun - 0.02)) * 0.28})`;
    g.fillRect(0, 0, view.w, view.h);
  }
  if (weather === 'rain') {
    g.fillStyle = 'rgba(70,90,120,0.16)'; g.fillRect(0, 0, view.w, view.h);
    g.strokeStyle = 'rgba(200,225,255,0.55)'; g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 173 + t * 620) % (view.w + 60)) - 30;
      const y = ((i * 291 + t * 980) % (view.h + 40)) - 20;
      g.moveTo(x, y); g.lineTo(x - 5, y + 17);
    }
    g.stroke();
  } else if (weather === 'wind') {
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = ((i * 317 + t * 760) % (view.w + 240)) - 120;
      const y = (i * 149) % view.h + Math.sin(t * 3 + i) * 14;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 46, y - 9, x + 96, y); g.stroke();
    }
  }
  // Soft vignette for depth.
  const vg = g.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,18,24,0.30)');
  g.fillStyle = vg; g.fillRect(0, 0, view.w, view.h);
}

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(18,30,38,0.82)';
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,233,168,0.45)'; g.lineWidth = 1.6; g.stroke();
}

// HUD: title, quest with distance, coins/bag, stamina, clock, toasts, controls, prompt.
export function drawHud(g, view, game, t) {
  const { state, player, objective, weather, dayT, toasts, prompt, started } = game;
  panel(g, 16, 14, 356, 104);
  g.textAlign = 'left';
  g.fillStyle = '#ffe9a8'; g.font = '800 27px system-ui, sans-serif';
  g.fillText('SALTWIND VALE', 32, 48);
  g.fillStyle = '#ffffff'; g.font = '700 17px system-ui, sans-serif';
  g.fillText(`◆ ${objective.title}`, 32, 76);
  g.fillStyle = '#cfe3ee'; g.font = '500 14.5px system-ui, sans-serif';
  const dist = Math.round(Math.hypot(objective.x - player.x, objective.y - player.y) / 10);
  g.fillText(`${objective.detail} · ${dist}m`, 32, 100, 330);

  panel(g, 16, view.h - 118, 356, 104);
  g.fillStyle = '#ffd95e'; g.font = '800 19px system-ui, sans-serif';
  g.fillText(`◉ ${state.coins} coins`, 32, view.h - 84);
  g.fillStyle = '#ffffff'; g.font = '600 15.5px system-ui, sans-serif';
  g.fillText(`Salt ×${state.bag.salt} (${PRICES.salt}c)   Herbs ×${state.bag.herb} (${PRICES.herb}c)   Parts ×${state.bag.part} (${PRICES.part}c)`, 32, view.h - 58, 330);
  g.fillStyle = '#9fc6da'; g.font = '500 13.5px system-ui, sans-serif';
  const hour = Math.floor(dayT * 24), mins = Math.floor((dayT * 24 - hour) * 60);
  g.fillText(`${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${weather} · ${player.riding ? 'sail-cart' : 'on foot'} · discovered ${Object.keys(state.discovered).length}/12`, 32, view.h - 34);
  // Stamina bar.
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.roundRect(252, view.h - 98, 104, 11, 6); g.fill();
  g.fillStyle = player.stamina > 25 ? '#7ed957' : '#e8574a';
  g.beginPath(); g.roundRect(252, view.h - 98, 104 * player.stamina / 100, 11, 6); g.fill();

  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = '600 14.5px system-ui, sans-serif';
  g.lineWidth = 4; g.strokeStyle = 'rgba(18,30,38,0.7)';
  const controls = 'WASD move · Shift sprint/gust · E interact · F sail-cart · M map · click = set route';
  g.strokeText(controls, view.w / 2, view.h - 16);
  g.fillText(controls, view.w / 2, view.h - 16);

  if (prompt) {
    g.font = '800 19px system-ui, sans-serif';
    const w = g.measureText(prompt).width + 44;
    panel(g, view.w / 2 - w / 2, view.h - 92, w, 42);
    g.fillStyle = '#ffe9a8';
    g.fillText(prompt, view.w / 2, view.h - 64);
  }
  toasts.forEach((toast, i) => {
    const y = 138 + i * 40;
    g.font = '700 17px system-ui, sans-serif';
    const w = g.measureText(toast.text).width + 40;
    g.globalAlpha = Math.min(1, toast.life);
    panel(g, view.w / 2 - w / 2, y, w, 34);
    g.fillStyle = '#ffffff'; g.fillText(toast.text, view.w / 2, y + 23);
    g.globalAlpha = 1;
  });

  if (!started) { // Title card: goal readable in five seconds, gone on first move.
    g.fillStyle = 'rgba(14,24,32,0.45)'; g.fillRect(0, 0, view.w, view.h);
    panel(g, view.w / 2 - 330, view.h / 2 - 168, 660, 336);
    g.fillStyle = '#ffe9a8'; g.font = '900 54px system-ui, sans-serif';
    g.fillText('SALTWIND VALE', view.w / 2, view.h / 2 - 92);
    g.fillStyle = '#ffffff'; g.font = '600 20px system-ui, sans-serif';
    g.fillText('Cross the open vale — grass, salt, pine, lake and ridge —', view.w / 2, view.h / 2 - 44);
    g.fillText('on foot or by sail-cart, and light all seven beacons.', view.w / 2, view.h / 2 - 14);
    g.fillStyle = '#cfe3ee'; g.font = '500 17px system-ui, sans-serif';
    g.fillText('WASD / arrows move · Shift sprint · E interact · F ride the sail-cart', view.w / 2, view.h / 2 + 34);
    g.fillText('M opens the map · click anywhere to set your route · trade salt, herbs, parts', view.w / 2, view.h / 2 + 64);
    g.fillStyle = '#ffd95e'; g.font = '800 21px system-ui, sans-serif';
    g.fillText(`▶  Press WASD to set out${Math.floor(t * 2) % 2 ? '' : ' '}`, view.w / 2, view.h / 2 + 122);
  }
}
