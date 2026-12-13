// Diálogo em tela cheia (dormir, desmaio, confirmações). Pausa o jogo enquanto aberto.
// show() resolve true no botão principal e false em "cancelar".
export function createDialog(root) {
  const title = root.querySelector('h2'), text = root.querySelector('p');
  const ok = root.querySelector('.ok'), cancel = root.querySelector('.cancel');
  return {
    get open() { return !root.hidden; },
    show({ title: t, text: x, button = null, cancel: c = null, danger = false, wait = 0 }) {
      title.textContent = t; text.textContent = x || '';
      root.hidden = false;
      ok.hidden = !button; cancel.hidden = !c;
      ok.classList.toggle('danger', danger);
      if (button) ok.textContent = button;
      if (c) cancel.textContent = c;
      return new Promise((res) => {
        if (!button) { setTimeout(res, wait, true); return; }
        ok.onclick = () => { root.hidden = true; res(true); };
        cancel.onclick = () => { root.hidden = true; res(false); };
      });
    },
    close() { root.hidden = true; },
  };
}
