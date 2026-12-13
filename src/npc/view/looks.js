// Aparência por NPC (dados), separada do perfil de comportamento (agenda, falas, trocas).
// Hoje o `look` mora no arquivo do NPC (src/npc/data/*.js); este módulo é o ponto único de leitura, com os padrões.
// `rig` escolhe o tipo de corpo: 'boxes' (bonecos de caixas, provisório) ou 'procedural' (corpo arredondado, 11.9a).
// Trocar o visual de um NPC = mudar `look.rig` (ou o resto do look); nada da simulação muda.

const DEFAULTS = { rig: 'boxes', height: 1.7, hat: 'cabelo' };

export const lookOf = (profile) => ({ ...DEFAULTS, ...profile.look });
