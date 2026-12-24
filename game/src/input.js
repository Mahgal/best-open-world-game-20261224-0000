// input.js — keyboard, mouse waypoint clicks and a touch joystick, one shared input state.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const state = { x: 0, y: 0, sprint: false, joy: null, joyId: null };
  const press = (code) => hooks.onPress && hooks.onPress(code);

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) press(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    hooks.onFirstGesture && hooks.onFirstGesture();
    if (e.pointerType === 'touch') {
      const r = canvas.getBoundingClientRect();
      state.joy = { ox: e.clientX - r.left, oy: e.clientY - r.top, dx: 0, dy: 0 };
      state.joyId = e.pointerId;
    } else if (hooks.onClick) {
      hooks.onClick(e.clientX, e.clientY);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state.joy && e.pointerId === state.joyId) {
      const r = canvas.getBoundingClientRect();
      state.joy.dx = (e.clientX - r.left) - state.joy.ox;
      state.joy.dy = (e.clientY - r.top) - state.joy.oy;
    }
  });
  const endTouch = (e) => { if (e.pointerId === state.joyId) { state.joy = null; state.joyId = null; } };
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', endTouch);

  function poll() {
    let x = 0, y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (state.joy) {
      const m = Math.hypot(state.joy.dx, state.joy.dy);
      if (m > 14) { x = state.joy.dx / m; y = state.joy.dy / m; }
    }
    state.x = x; state.y = y;
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') ||
      (state.joy ? Math.hypot(state.joy.dx, state.joy.dy) > 86 : false);
    return state;
  }
  return { poll, state };
}
