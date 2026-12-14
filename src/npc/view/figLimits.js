// Limites de desenho dos figurantes (11.6, decisão D7). Mudam com a qualidade (src/settings/quality.js):
// só os `max` figurantes mais próximos, e só até `dist` metros, são desenhados e animados; os outros continuam na simulação.
// max = figurantes (gente) desenhados; animalMax = animais desenhados (mais baratos, contam à parte).
export const FIG = { dist: 35, max: 8, animalMax: 3 };
export function setFigLimits(dist, max, animalMax = 3) { FIG.dist = dist; FIG.max = max; FIG.animalMax = animalMax; }
