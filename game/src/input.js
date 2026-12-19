// Keyboard and mouse input, gathered into one plain object per frame.
// Keys: arrows / WASD fly, W/S and Shift/Ctrl are throttle (W/S also pitch on
// the arrow layout — the in-game card lists the full set), G gear, F flaps,
// B brake, Space mail drop, V view, P pause, M mute, Enter start/advance.

export function createInput(canvas) {
  const keys = new Set();
  const edges = { toggleGear: false, cycleFlaps: false, drop: false, toggleView: false, togglePause: false, toggleMute: false, confirm: false };
  let mouse = { x: 0.5, y: 0.5, down: false, active: false };

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyG') edges.toggleGear = true;
      if (e.code === 'KeyF') edges.cycleFlaps = true;
      if (e.code === 'Space') edges.drop = true;
      if (e.code === 'KeyV') edges.toggleView = true;
      if (e.code === 'KeyP') edges.togglePause = true;
      if (e.code === 'KeyM') edges.toggleMute = true;
      if (e.code === 'Enter') edges.confirm = true;
    }
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse = { ...mouse, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, active: true };
  });
  canvas.addEventListener('pointerdown', () => { mouse.down = true; edges.confirm = true; });
  addEventListener('pointerup', () => { mouse.down = false; });

  /** Read (and consume the edge-triggered half of) the current input. */
  function read() {
    const roll = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
    let throttleDelta = 0;
    if (keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight')) throttleDelta += 1;
    if (keys.has('KeyS') || keys.has('ControlLeft') || keys.has('ControlRight')) throttleDelta -= 1;
    let out = { roll, pitch, throttleDelta, brake: keys.has('KeyB'), ...edges };
    if (mouse.active && !keys.size) {
      // Gentle pointer flying: steer toward the pointer, hold to climb power.
      out.roll = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.2));
      out.pitch = Math.max(-1, Math.min(1, (0.5 - mouse.y) * 1.6));
      if (mouse.down) out.throttleDelta = 0.4;
    }
    for (const k of Object.keys(edges)) edges[k] = false;
    return out;
  }
  return { read };
}
