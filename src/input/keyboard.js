// Teclado (teste no computador): WASD/setas, Shift corre.
export function initKeyboard(actions) {
  const down = new Set();
  const update = () => {
    const k = (c) => down.has(c);
    actions.keyMove.x = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
    actions.keyMove.y = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    actions.keyMove.run = k('ShiftLeft') || k('ShiftRight');
  };
  window.addEventListener('keydown', (e) => { down.add(e.code); update(); });
  window.addEventListener('keyup', (e) => { down.delete(e.code); update(); });
  window.addEventListener('blur', () => { down.clear(); update(); });
}
