// Input is state, not events: handlers write into held/pressed maps and the
// simulation reads them once per fixed step. `pressed` is consumed by the
// world each step, so a tap is never lost or double-counted.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_BACK = 'back';

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', sweep: 'KeyH',
  projectile: 'KeyJ', super: 'KeyK', dash: 'ShiftLeft',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', kick: 'Period', sweep: 'Slash',
  projectile: 'KeyM', super: 'KeyN', dash: 'ShiftRight',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = ((e.clientX - r.left) / r.width) * 1280;
    mouse.clickY = ((e.clientY - r.top) / r.height) * 720;
    mouse.clicked = true;
  });

  function pad(map) {
    const out = {};
    for (const [name, code] of Object.entries(map)) {
      out[name] = held.has(code);
      out[`${name}Pressed`] = pressed.has(code);
    }
    return out;
  }

  return {
    read() {
      const p1 = pad(P1_KEYS);
      const p2 = pad(P2_KEYS);
      const global = {
        confirm: pressed.has('Enter') || pressed.has('Space'),
        pause: pressed.has('Escape') || pressed.has('KeyP'),
        mute: pressed.has('KeyU'),
        back: pressed.has('Escape'),
        anyKey: pressed.size > 0,
      };
      return { p1, p2, global, mouse };
    },
    consume() {
      pressed.clear();
      mouse.clicked = false;
    },
    // Exposed for the world to test a raw code (e.g. select-screen keys).
    wasPressed(code) { return pressed.has(code); },
    isHeld(code) { return held.has(code); },
  };
}
