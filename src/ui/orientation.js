// Tela cheia + trava em paisagem. Só funciona a partir de um toque do usuário,
// e alguns navegadores/iframes recusam: nesse caso segue sem travar (aviso em retrato via CSS).
export async function enterLandscape() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
  } catch (_) { /* recusado */ }
  try {
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (_) { /* recusado */ }
}
