// minimap.js — corner minimap plus the full-screen vale map; both draw the real terrain.
import { WORLD, LANDMARKS, ROADS, landmarkById } from './world.js';
import { terrainCanvas } from './render.js';

const TAU = Math.PI * 2;

function drawMapInto(g, x, y, w, h, game, t, full) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, full ? 18 : 12); g.clip();
  g.drawImage(terrainCanvas(), x, y, w, h);
  g.strokeStyle = 'rgba(255,250,230,0.75)'; g.lineWidth = full ? 3 : 1.6;
  g.setLineDash([7, 6]); g.lineDashOffset = -t * 30;
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    g.beginPath(); g.moveTo(x + A.x * sx, y + A.y * sy); g.lineTo(x + B.x * sx, y + B.y * sy); g.stroke();
  }
  g.setLineDash([]);
  // Route to the objective.
  const { player, objective, waypoint, state } = game;
  const goal = waypoint || objective;
  g.strokeStyle = '#ffd95e'; g.lineWidth = full ? 4 : 2.4;
  g.setLineDash([9, 7]); g.lineDashOffset = -t * 40;
  g.beginPath(); g.moveTo(x + player.x * sx, y + player.y * sy);
  g.lineTo(x + goal.x * sx, y + goal.y * sy); g.stroke();
  g.setLineDash([]);
  for (const l of LANDMARKS) {
    const lx = x + l.x * sx, ly = y + l.y * sy;
    const known = state.discovered[l.id] || full;
    if (l.kind === 'beacon') {
      g.fillStyle = state.lit[l.id] ? '#ffb03a' : '#5a6672';
      g.beginPath(); g.arc(lx, ly, full ? 10 : 5.5, 0, TAU); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      if (state.lit[l.id]) {
        g.fillStyle = 'rgba(255,176,58,0.35)';
        g.beginPath(); g.arc(lx, ly, (full ? 24 : 13) + Math.sin(t * 4 + l.x) * 3, 0, TAU); g.fill();
      }
    } else {
      g.fillStyle = known ? '#ffffff' : 'rgba(255,255,255,0.45)';
      g.beginPath(); g.arc(lx, ly, full ? 6.5 : 3.6, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(20,30,38,0.8)'; g.lineWidth = 1.6; g.stroke();
    }
    if (full) {
      g.font = '700 16px system-ui, sans-serif'; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = 'rgba(18,30,38,0.75)';
      g.strokeText(l.name, lx, ly - 16);
      g.fillStyle = '#ffffff'; g.fillText(l.name, lx, ly - 16);
    }
  }
  // Player arrow.
  const px = x + player.x * sx, py = y + player.y * sy;
  g.fillStyle = '#2e9ee8';
  g.beginPath(); g.arc(px, py, full ? 10 : 6, 0, TAU); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(255,233,168,0.6)'; g.lineWidth = 2;
  g.beginPath(); g.roundRect(x, y, w, h, full ? 18 : 12); g.stroke();
}

export function drawMinimap(g, view, game, t) {
  const w = 252, h = Math.round(w * WORLD.h / WORLD.w);
  const x = view.w - w - 16, y = 14;
  g.fillStyle = 'rgba(18,30,38,0.82)';
  g.beginPath(); g.roundRect(x - 8, y - 8, w + 16, h + 38, 14); g.fill();
  g.strokeStyle = 'rgba(255,233,168,0.45)'; g.lineWidth = 1.6; g.stroke();
  drawMapInto(g, x, y, w, h, game, t, false);
  g.fillStyle = '#ffe9a8'; g.font = '700 13.5px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('THE VALE · M for map', x, y + h + 22);
  g.textAlign = 'right'; g.fillStyle = '#ffb03a';
  g.fillText(`◆ ${Object.keys(game.state.lit).length}/7 lit`, x + w, y + h + 22);
  return { x, y, w, h };
}

export function drawFullMap(g, view, game, t) {
  g.fillStyle = 'rgba(10,18,26,0.72)'; g.fillRect(0, 0, view.w, view.h);
  const w = Math.min(view.w - 120, (view.h - 150) * WORLD.w / WORLD.h);
  const h = w * WORLD.h / WORLD.w;
  const x = (view.w - w) / 2, y = (view.h - h) / 2 - 18;
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8'; g.font = '900 34px system-ui, sans-serif';
  g.fillText('MAP OF THE SALTWIND VALE', view.w / 2, y - 24);
  drawMapInto(g, x, y, w, h, game, t, true);
  g.fillStyle = '#ffffff'; g.font = '600 16.5px system-ui, sans-serif';
  g.fillText('Gold route = your road to the objective · click the map to set a waypoint · M / Esc to close',
    view.w / 2, y + h + 36);
  return { x, y, w, h };
}
