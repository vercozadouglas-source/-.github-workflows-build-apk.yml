// Câmera em primeira pessoa: segue o estado do jogador (sem alterá-lo).
const EYE = 1.6;          // altura dos olhos (m)
const EYE_SEATED = 1.12;  // sentado
const BOB_AMP = 0.022;    // balanço leve ao andar
const BOB_STRIDE = 1.5;   // metros por ciclo

export function createFpCamera(camera, player) {
  camera.rotation.order = 'YXZ';
  const st = { eyeY: player.pos.y + EYE, bob: 0 };

  return {
    update(dt, settings) {
      const target = player.pos.y + (player.seated ? EYE_SEATED : EYE);
      const diff = target - st.eyeY;
      // Suaviza degraus; quedas grandes acompanham direto.
      st.eyeY = Math.abs(diff) > 0.7 ? target : st.eyeY + diff * (1 - Math.exp(-16 * dt));

      let bobY = 0;
      if (settings.headBob && player.onGround && player.speed > 0.2) {
        st.bob += (player.speed * dt / BOB_STRIDE) * Math.PI * 2;
        bobY = Math.sin(st.bob) * BOB_AMP * Math.min(1, player.speed / 2);
      }
      camera.position.set(player.pos.x, st.eyeY + bobY, player.pos.z);
      camera.rotation.set(player.pitch, player.yaw, 0);
    },
  };
}
