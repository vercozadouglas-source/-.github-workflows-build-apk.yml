// Fábricas dos figurantes (11.6): preenchem o que é comum e deixam em cada arquivo só o que é da pessoa.
//  falante(): conversa curta com 4 opções (src/npc/figurante.js).
//  passante(): transeunte; "Falar com" mostra UMA fala num aviso e fecha (sem painel, sem opções).
//  animal(): cachorro/gato; não fala, não bloqueia o caminho, não é alvo de conversa.

const LINES = {
  respCumprimento: { amigo: ['Boa pra você também!'], neutro: ['Boa.'], desconfiado: ['Hum.'] },
  ofendido: { amigo: ['Pensei que a gente se entendia.'], neutro: ['Tá bom. Segue teu caminho.'], desconfiado: ['Era o que eu esperava.'] },
  tchau: ['Se cuida.', 'Vai com Deus.'],
  lembraOfensa: ['Ontem você foi grosso comigo. Eu não esqueci.'],
  lembraAjuda: ['Olha quem voltou! Eu lembro de quem trata a gente bem.'],
  notaEstado: {
    sede: 'Tá com a boca seca. Procura um bebedouro.',
    fome: 'Cara de fome, hein. Vale pedir um pão por aí.',
    energia: 'Tá morto de cansaço. Senta um pouco.',
  },
};

export const falante = (p) => ({ kind: 'figurante', trust0: 0, mult: {}, ...p, lines: { ...LINES, ...p.lines } });
export const passante = (p) => ({ kind: 'figurante', talk: 'balao', trust0: 0, mult: {}, ...p, lines: { chuva: [], horario: [], ...p.lines } });
export const animal = (p) => ({ kind: 'animal', gender: 'm', trust0: 0, mult: {}, speed: 1.25, ...p, look: { rig: 'animal', ...p.look }, lines: {} });

/** Agenda de quem só aparece em algumas janelas do dia. Fora delas fica ESCONDIDO (fora da cena) no nó em que a última janela o deixou:
 *  `inicio` = onde começa o dia; `depois` (na janela) = onde fica escondido depois dela (travessia: entra por uma ponta e some pela outra).
 *  Quem termina o dia onde começou não anda escondido... nem visível à meia-noite. */
export function dia(inicio, lista) {
  const ord = [...lista].sort((a, b) => a.from - b.from), out = [];
  let t = 0, cur = inicio;
  for (const j of ord) {
    if (j.from > t) out.push({ from: t, to: j.from, spot: cur, hidden: true, act: 'em casa' });
    const { depois, ...w } = j;
    out.push({ pose: 'em_pe', ...w }); cur = depois ?? cur; t = j.to;
  }
  if (t < 24) out.push({ from: t, to: 24, spot: cur, hidden: true, act: 'em casa' });
  return out;
}
