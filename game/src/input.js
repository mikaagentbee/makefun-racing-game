// Keyboard (and click) input: arrows/WASD to drive, Space to handbrake-drift,
// P pause, R restart, M mute, Enter to start. Also reads a held-keys set so
// the main loop can poll it every frame.
export function createInput() {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, consumed by the loop
  const code = (e) => e.code;
  const onDown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
  };
  const onUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', () => keys.clear());
  return {
    keys,
    wasPressed(c) {
      if (pressed.has(c)) { pressed.delete(c); return true; }
      return false;
    },
    clearPressed() { pressed.clear(); },
    // Normalised driving input for this frame.
    drive() {
      const up = keys.has('ArrowUp') || keys.has('KeyW');
      const down = keys.has('ArrowDown') || keys.has('KeyS');
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      return {
        steer: (left ? -1 : 0) + (right ? 1 : 0),
        throttle: up ? 1 : 0,
        brake: down ? 1 : 0,
        handbrake: keys.has('Space'),
      };
    },
  };
}
