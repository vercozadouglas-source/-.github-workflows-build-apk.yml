// Estado de ações abstrato: toque e teclado escrevem aqui; o jogador só lê daqui.
export function createActions() {
  return {
    moveX: 0,     // -1 esquerda .. +1 direita
    moveY: 0,     // -1 trás .. +1 frente
    run: false,
    lookDX: 0,    // radianos acumulados desde o último frame (consumidos pelo jogador)
    lookDY: 0,
    // fontes separadas, combinadas em combineMove()
    touchMove: { x: 0, y: 0, run: false },
    keyMove: { x: 0, y: 0, run: false },
  };
}

export function combineMove(a) {
  let x = a.touchMove.x + a.keyMove.x;
  let y = a.touchMove.y + a.keyMove.y;
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  a.moveX = x; a.moveY = y;
  a.run = a.touchMove.run || a.keyMove.run;
}
