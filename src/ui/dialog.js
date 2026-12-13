// Diálogo simples em tela cheia (dormir, desmaio). Pausa o jogo enquanto aberto.
export function createDialog(root) {
  const title = root.querySelector('h2'), text = root.querySelector('p'), btn = root.querySelector('button');
  return {
    get open() { return !root.hidden; },
    show({ title: t, text: x, button = null, wait = 0 }) {
      title.textContent = t; text.textContent = x || '';
      root.hidden = false;
      btn.hidden = !button;
      if (button) btn.textContent = button;
      return new Promise((res) => {
        if (!button) { setTimeout(res, wait); return; }
        btn.onclick = () => { root.hidden = true; res(); };
      });
    },
    close() { root.hidden = true; },
  };
}
