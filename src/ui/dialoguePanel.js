// Painel de conversa: retrato, nome, como a pessoa está com você, fala e opções.
const MOOD = {
  f: { desconfiado: 'Desconfiada', neutro: 'Reservada', amigo: 'Amiga' },
  m: { desconfiado: 'Desconfiado', neutro: 'Reservado', amigo: 'Amigo' },
};

export function createDialoguePanel(root, onChoose) {
  const img = root.querySelector('img'), name = root.querySelector('.who b'), mood = root.querySelector('.who small');
  const note = root.querySelector('.note'), line = root.querySelector('.line'), opts = root.querySelector('.opts');

  opts.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && !b.disabled) onChoose(b.dataset.id);
  });

  return {
    get open() { return !root.hidden; },
    show(profile, view) {
      img.hidden = !profile.portrait;   // figurante (11.6): conversa curta, sem retrato
      if (profile.portrait && img.getAttribute('src') !== profile.portrait) { img.src = profile.portrait; img.alt = 'Retrato de ' + profile.name; }
      name.textContent = profile.name;
      mood.textContent = view.mood ? MOOD[profile.gender || 'f'][view.mood] : '';
      mood.dataset.mood = view.mood || '';
      note.textContent = view.note || '';
      note.hidden = !view.note;
      line.textContent = view.line ? `“${view.line}”` : '';
      line.hidden = !view.line;
      opts.replaceChildren(...view.options.map((o) => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.id = o.id; b.textContent = o.label; b.disabled = !!o.disabled;
        if (o.id === 'grosso') b.className = 'rude';
        if (o.mission) b.className = 'mission';
        return b;
      }));
      root.hidden = false;
    },
    close() { root.hidden = true; },
  };
}
