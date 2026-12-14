// Limites de desenho dos figurantes (11.6, decisão D7). Mudam com a qualidade (src/settings/quality.js):
// só os `max` figurantes mais próximos, e só até `dist` metros, são desenhados e animados; os outros continuam na simulação.
export const FIG = { dist: 35, max: 5 };
export function setFigLimits(dist, max) { FIG.dist = dist; FIG.max = max; }
