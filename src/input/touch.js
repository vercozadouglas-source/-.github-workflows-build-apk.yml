// Controles por toque (Pointer Events, multitoque).
// Metade esquerda: joystick dinâmico (aparece onde o dedo toca). Metade direita: arrastar para olhar.
// Mouse: arrastar em qualquer lugar olha (para testar no computador).

const RADIUS = 60;          // px CSS, raio útil do joystick
const DEADZONE = 0.12;
const RUN_AT = 0.9;         // fração do raio a partir da qual corre

export function initTouch(el, actions, settings, ui) {
  let movePointer = null;   // { id, ox, oy }
  const lookPointers = new Map(); // id -> { x, y }

  const sens = () => 0.0045 * settings.lookSensitivity; // rad por px CSS

  function setStick(px, py, kx, ky) {
    ui.stick.hidden = false;
    ui.stick.style.left = px + 'px';
    ui.stick.style.top = py + 'px';
    ui.knob.style.transform = `translate(${kx}px, ${ky}px)`;
  }

  function onDown(e) {
    e.preventDefault();
    if (e.pointerType !== 'mouse' && e.clientX < window.innerWidth * 0.5 && !movePointer) {
      movePointer = { id: e.pointerId, ox: e.clientX, oy: e.clientY };
      setStick(e.clientX, e.clientY, 0, 0);
      document.body.classList.add('moving');
    } else {
      lookPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignorado */ }
  }

  function onMove(e) {
    if (movePointer && e.pointerId === movePointer.id) {
      let dx = e.clientX - movePointer.ox, dy = e.clientY - movePointer.oy;
      const d = Math.hypot(dx, dy);
      if (d > RADIUS) { dx *= RADIUS / d; dy *= RADIUS / d; }
      const m = Math.min(d, RADIUS) / RADIUS;
      const k = m < DEADZONE ? 0 : (m - DEADZONE) / (1 - DEADZONE) / (m || 1);
      actions.touchMove.x = (dx / RADIUS) * k;
      actions.touchMove.y = (-dy / RADIUS) * k;
      actions.touchMove.run = m >= RUN_AT;
      ui.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      return;
    }
    const lp = lookPointers.get(e.pointerId);
    if (lp) {
      actions.lookDX += (e.clientX - lp.x) * sens();
      actions.lookDY += (e.clientY - lp.y) * sens();
      lp.x = e.clientX; lp.y = e.clientY;
    }
  }

  function onUp(e) {
    if (movePointer && e.pointerId === movePointer.id) {
      movePointer = null;
      actions.touchMove.x = actions.touchMove.y = 0;
      actions.touchMove.run = false;
      ui.stick.hidden = true;
      document.body.classList.remove('moving');
    }
    lookPointers.delete(e.pointerId);
  }

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('lostpointercapture', onUp);
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  // Ao perder o foco (notificação, troca de app), solta tudo para o personagem não andar sozinho.
  window.addEventListener('blur', () => {
    if (movePointer) onUp({ pointerId: movePointer.id });
    lookPointers.clear();
  });
}
