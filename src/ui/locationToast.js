// Nome do lugar aparece discretamente ao entrar em um setor e some sozinho.
export function createLocationToast(el) {
  let t = 0;
  return {
    show(text) {
      el.textContent = text;
      el.classList.add('on');
      clearTimeout(t);
      t = setTimeout(() => el.classList.remove('on'), 2600);
    },
  };
}
