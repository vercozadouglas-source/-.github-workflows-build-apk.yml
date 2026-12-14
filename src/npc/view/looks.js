// Aparência por NPC (dados), separada do perfil de comportamento (agenda, falas, trocas).
// Hoje o `look` mora no arquivo do NPC (src/npc/data/*.js); este módulo é o ponto único de leitura, com os padrões.
// `rig` escolhe o tipo de corpo: 'boxes' (bonecos de caixas, provisório) ou 'procedural' (corpo arredondado, 11.9a).
// Trocar o visual de um NPC = mudar `look.rig` (ou o resto do look); nada da simulação muda.

const DEFAULTS = { rig: 'boxes', height: 1.7, hat: 'cabelo' };

// Troca de corpo só para testes/depuração (ex.: ver o piloto antes de ele virar padrão). Vale na próxima carga da região.
const OVERRIDE = {};
export function setRigOverride(id, rig) { if (rig) OVERRIDE[id] = rig; else delete OVERRIDE[id]; }

export const lookOf = (profile) => ({ ...DEFAULTS, ...(profile.kind === 'figurante' ? { detail: 'leve' } : {}), ...profile.look, ...(OVERRIDE[profile.id] ? { rig: OVERRIDE[profile.id] } : {}) });
