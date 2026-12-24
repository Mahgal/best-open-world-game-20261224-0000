// player.js — walker and sail-cart movement with weight: acceleration, friction, stamina, inertia.
import { WORLD, biomeAt } from './world.js';

export function newPlayer() {
  return {
    x: 700, y: 1420, vx: 0, vy: 0, dir: 1, step: 0,
    stamina: 100, riding: false,
    cart: { x: 760, y: 1460, vx: 0, vy: 0, angle: -0.4 },
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Terrain slows the walker (lake wading, ridge scrambling); the cart loves the salt flat.
function terrainFactor(x, y, riding) {
  const b = biomeAt(x, y);
  if (riding) return b === 'salt' ? 1.25 : b === 'grass' ? 0.95 : b === 'lake' ? 0.25 : b === 'ridge' ? 0.4 : 0.75;
  return b === 'lake' ? 0.45 : b === 'ridge' ? 0.7 : b === 'salt' ? 1.05 : 1;
}

export function stepPlayer(p, input, dt) {
  const mag = Math.hypot(input.x, input.y) || 1;
  const ix = input.x / mag, iy = input.y / mag;
  const moving = input.x !== 0 || input.y !== 0;
  if (p.riding) {
    const c = p.cart;
    // Sail-cart: thrust along its nose, steering turns the nose, momentum carries it wide.
    if (moving) {
      const want = Math.atan2(iy, ix);
      let d = want - c.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      c.angle += clamp(d, -2.4 * dt, 2.4 * dt);
      const thrust = 340 * terrainFactor(c.x, c.y, true) * (input.sprint ? 1.45 : 1);
      c.vx += Math.cos(c.angle) * thrust * dt;
      c.vy += Math.sin(c.angle) * thrust * dt;
    }
    const drag = Math.exp(-0.55 * dt);
    c.vx *= drag; c.vy *= drag;
    const sp = Math.hypot(c.vx, c.vy), max = 430;
    if (sp > max) { c.vx *= max / sp; c.vy *= max / sp; }
    c.x = clamp(c.x + c.vx * dt, 40, WORLD.w - 40);
    c.y = clamp(c.y + c.vy * dt, 40, WORLD.h - 40);
    p.x = c.x; p.y = c.y; p.vx = c.vx; p.vy = c.vy;
    if (Math.abs(c.vx) > 8) p.dir = Math.sign(c.vx);
    p.stamina = clamp(p.stamina + 9 * dt, 0, 100);
    return sp;
  }
  const sprinting = input.sprint && moving && p.stamina > 1;
  const accel = (sprinting ? 980 : 640) * terrainFactor(p.x, p.y, false);
  if (moving) { p.vx += ix * accel * dt; p.vy += iy * accel * dt; }
  const friction = Math.exp(-(moving ? 2.2 : 6.5) * dt);
  p.vx *= friction; p.vy *= friction;
  const sp = Math.hypot(p.vx, p.vy), max = sprinting ? 335 : 218;
  if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
  p.x = clamp(p.x + p.vx * dt, 30, WORLD.w - 30);
  p.y = clamp(p.y + p.vy * dt, 30, WORLD.h - 30);
  if (Math.abs(p.vx) > 8) p.dir = Math.sign(p.vx);
  p.step += sp * dt * 0.055;
  p.stamina = clamp(p.stamina + (sprinting ? -26 : 15) * dt, 0, 100);
  return sp;
}

export function mountOrDismount(p) {
  if (p.riding) {
    p.riding = false;
    p.x = p.cart.x + 34; p.y = p.cart.y + 10; p.vx = 0; p.vy = 0;
    return 'You hop off the sail-cart.';
  }
  if (Math.hypot(p.x - p.cart.x, p.y - p.cart.y) < 95) {
    p.riding = true;
    return 'Sail up! The cart catches the vale wind — Shift for a gust.';
  }
  return null;
}
export const nearCart = (p) => !p.riding && Math.hypot(p.x - p.cart.x, p.y - p.cart.y) < 95;
