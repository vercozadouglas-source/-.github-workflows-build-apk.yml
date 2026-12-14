// Props e fachadas PROVISÓRIOS feitos de caixas. Todos recebem o builder do setor (b).
// Calçadas e pisos ficam em y = 0.15 (S); a rua em y = 0.
export const S = 0.15;

// Caixa relativa a uma fachada. face: '+z' | '-z' | '+x' | '-x' (direção para onde a fachada olha).
// u = posição ao longo da fachada, d = distância para fora da parede.
function onFace(b, mat, face, plane, u0, u1, y0, y1, d0, d1, collide = false) {
  const s = face[0] === '+' ? 1 : -1;
  const a = plane + s * d0, c = plane + s * d1;
  if (face[1] === 'z') b.box(mat, u0, y0, a, u1, y1, c, collide);
  else b.box(mat, a, y0, u0, c, y1, u1, collide);
}

/** Registra a área embaixo de algo preso na fachada (toldo) como coberta (11.2b). */
function coverOnFace(b, face, plane, u0, u1, depth, y) {
  const s = face[0] === '+' ? 1 : -1;
  if (face[1] === 'z') b.cover?.(u0, plane, u1, plane + s * depth, y);
  else b.cover?.(plane, u0, plane + s * depth, u1, y);
}

/**
 * Prédio com fachada detalhada em um dos lados.
 * x0..x1, z0..z1: planta; h: altura; face: lado da rua.
 * opts: { y0, shop, awning, door, floorH, winEvery, base }
 */
export function building(b, mat, x0, z0, x1, z1, h, face, opts = {}) {
  const y0 = opts.y0 ?? 0;
  b.box(mat, x0, y0, z0, x1, y0 + h, z1);
  const alongX = face[1] === 'z';
  const plane = face === '+z' ? Math.max(z0, z1) : face === '-z' ? Math.min(z0, z1)
              : face === '+x' ? Math.max(x0, x1) : Math.min(x0, x1);
  const u0 = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const u1 = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  const w = u1 - u0;
  const fh = opts.floorH ?? 3.2;
  const every = opts.winEvery ?? 3.2;
  const n = Math.max(1, Math.floor((w - 1) / every));
  const step = w / n;

  // Térreo: loja (porta de aço + porta) ou só porta
  const mid = u0 + w / 2;
  if (opts.shop) {
    onFace(b, 'metal', face, plane, mid - 2.2, mid + 1.0, y0 + S, y0 + 2.8, 0, 0.06);
    onFace(b, 'dark', face, plane, mid + 1.4, mid + 2.5, y0 + S, y0 + 2.3, 0, 0.05);
    if (opts.awning) {
      onFace(b, opts.awning, face, plane, mid - 3, mid + 3, y0 + 2.95, y0 + 3.08, 0, 1.6);
      coverOnFace(b, face, plane, mid - 3, mid + 3, 1.6, y0 + 2.95);
    }
  } else if (opts.door !== false) {
    onFace(b, 'dark', face, plane, mid - 0.6, mid + 0.6, y0 + S, y0 + 2.4, 0, 0.05);
  }
  // Andares: janelas com moldura e sacada simples a cada duas janelas
  for (let fy = y0 + fh; fy + 2 < y0 + h; fy += fh) {
    for (let i = 0; i < n; i++) {
      const c = u0 + step * (i + 0.5);
      onFace(b, 'frame', face, plane, c - 0.68, c + 0.68, fy + 0.65, fy + 2.35, 0, 0.04);
      onFace(b, litWindow(c, fy, plane) ? 'glassLit' : 'glass', face, plane, c - 0.55, c + 0.55, fy + 0.75, fy + 2.25, 0.04, 0.07);
      if (i % 2 === 0 && h > 6) onFace(b, 'iron', face, plane, c - 0.8, c + 0.8, fy + 0.6, fy + 0.68, 0, 0.5);
    }
  }
  // Cornija no topo
  onFace(b, 'frame', face, plane, u0, u1, y0 + h - 0.35, y0 + h - 0.15, 0, 0.25);
}

// ~1 em 3 janelas acende à noite (11.1c). Escolha fixa pela posição: a mesma janela sempre, em qualquer sessão.
function litWindow(c, fy, plane) {
  const h = Math.sin(c * 12.9898 + fy * 78.233 + plane * 37.719) * 43758.5453;
  return h - Math.floor(h) < 0.32;
}

export function tree(b, x, z, y = S, size = 1) {
  b.box('trunk', x - 0.18, y, z - 0.18, x + 0.18, y + 2.6 * size, z + 0.18);
  b.box('leaf', x - 1.6 * size, y + 2.4 * size, z - 1.6 * size, x + 1.6 * size, y + 4.2 * size, z + 1.6 * size, false);
  b.box('leafD', x - 1.0 * size, y + 4.2 * size, z - 1.0 * size, x + 1.0 * size, y + 5.1 * size, z + 1.0 * size, false);
}

// Banco de praça (alongado em x ou z). a = eixo longo, c = eixo curto.
export function bench(b, x, z, alongX = true, y = S) {
  const put = (mat, a0, a1, c0, c1, y0, y1, col = true) => alongX
    ? b.box(mat, x + a0, y0, z + c0, x + a1, y1, z + c1, col)
    : b.box(mat, x + c0, y0, z + a0, x + c1, y1, z + a1, col);
  put('wood', -1, 1, -0.25, 0.25, y + 0.4, y + 0.48);
  put('concrete', -0.9, -0.75, -0.2, 0.2, y, y + 0.4, false);
  put('concrete', 0.75, 0.9, -0.2, 0.2, y, y + 0.4, false);
  b.poi?.('assento', x, y, z);
}

// Cadeira simples (11.9b): assento com colisor (o NPC sentado o detecta como banco), encosto do lado oposto a `face`.
// face '+z' = quem senta olha para +z. Sem POI de assento: é a cadeira de alguém.
export function chair(b, x, z, face = '+z', y = S) {
  const s = face === '+z' ? 1 : -1;
  b.box('wood', x - 0.24, y + 0.44, z - 0.22, x + 0.24, y + 0.48, z + 0.22);
  for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]])
    b.box('wood', x + dx - 0.025, y, z + dz - 0.025, x + dx + 0.025, y + 0.44, z + dz + 0.025, false);
  const zb = z - s * 0.22;
  b.box('wood', x - 0.24, y + 0.48, Math.min(zb, zb - s * 0.05), x + 0.24, y + 0.95, Math.max(zb, zb - s * 0.05));
}

export function lamp(b, x, z, y = S) {
  b.box('iron', x - 0.07, y, z - 0.07, x + 0.07, y + 4.6, z + 0.07);
  b.box('iron', x - 0.25, y + 4.5, z - 0.2, x + 0.25, y + 4.65, z + 0.2, false);
  b.box('bulb', x - 0.16, y + 4.4, z - 0.12, x + 0.16, y + 4.5, z + 0.12, false);   // lâmpada (acende à noite, 11.1c)
  b.light?.(x, y + 4.42, z, y);
}

export function crate(b, x, z, y = S, s = 0.7) {
  b.box('wood', x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2);
}

export function bin(b, x, z, y = S) {
  b.box('bin', x - 0.35, y, z - 0.3, x + 0.35, y + 1.0, z + 0.3);
}

export function cardboard(b, x, z, y = S) {
  b.box('cardboard', x - 0.6, y, z - 0.45, x + 0.6, y + 0.5, z + 0.45);
  b.box('cardboard', x - 0.35, y + 0.5, z - 0.3, x + 0.4, y + 0.85, z + 0.3);
}

export function mattress(b, x, z, alongX = false, y = S) {
  const [hx, hz] = alongX ? [0.95, 0.45] : [0.45, 0.95];
  b.box('mattress', x - hx, y, z - hz, x + hx, y + 0.14, z + hz);
}

export function pallet(b, x, z, y = S) {
  b.box('wood', x - 0.6, y, z - 0.5, x + 0.6, y + 0.14, z + 0.5);
}

// Mesa de bar com dois banquinhos
export function barTable(b, x, z, y = S) {
  b.box('steel', x - 0.35, y + 0.7, z - 0.35, x + 0.35, y + 0.76, z + 0.35);
  b.box('steel', x - 0.04, y, z - 0.04, x + 0.04, y + 0.7, z + 0.04, false);
  b.box('awningY', x - 0.85, y, z - 0.2, x - 0.5, y + 0.45, z + 0.2);
  b.box('awningY', x + 0.5, y, z - 0.2, x + 0.85, y + 0.45, z + 0.2);
}

// Parapeito/mureta
export function rail(b, mat, x0, z0, x1, z1, y, h = 1.0) {
  b.box(mat, x0, y, z0, x1, y + h, z1);
}

/** Ponto de ônibus: dois postes, cobertura, painel de fundo e placa. face '+z' ou '-z' = para onde fica a rua. */
export function busStop(b, x, z, face = '-z', y = S) {
  const s = face === '-z' ? 1 : -1;                    // fundo do abrigo fica do lado oposto à rua
  const back = z + 0.9 * s;
  for (const px of [x - 1.4, x + 1.4]) b.box('steel', px - 0.05, y, back - 0.05, px + 0.05, y + 2.5, back + 0.05);
  b.box('glass', x - 1.5, y + 0.3, back - 0.03, x + 1.5, y + 2.2, back + 0.03);
  b.box('steel', x - 1.6, y + 2.5, z - 0.8, x + 1.6, y + 2.6, z + 0.8, false);
  b.cover?.(x - 1.6, z - 0.8, x + 1.6, z + 0.8, y + 2.5);
  b.box('wood', x - 1.2, y + 0.45, back - 0.4 * s - 0.15, x + 1.2, y + 0.5, back - 0.4 * s + 0.15, false);
  b.box('awningY', x + 1.2, y + 2.6, z - 0.75 * s - 0.03, x + 1.9, y + 3.1, z - 0.75 * s + 0.03, false);   // placa "ÔNIBUS"
}

// ---- 11.4: preenchimento do mapa. Tudo PROVISÓRIO (caixas), mesclado por material como o resto do setor. ----

/** Saco de lixo amarrado. s = escala. Pequeno demais para travar (sem colisão). */
export function trashBag(b, x, z, y = S, s = 1) {
  b.box('iron', x - 0.28 * s, y, z - 0.24 * s, x + 0.28 * s, y + 0.42 * s, z + 0.24 * s, false);
  b.box('iron', x - 0.12 * s, y + 0.42 * s, z - 0.1 * s, x + 0.12 * s, y + 0.56 * s, z + 0.1 * s, false);
}

/** Contêiner de lixo do comércio (verde, com tampa). */
export function dumpster(b, x, z, alongX = true, y = S) {
  const [hx, hz] = alongX ? [0.8, 0.6] : [0.6, 0.8];
  b.box('bin', x - hx, y + 0.12, z - hz, x + hx, y + 1.25, z + hz);
  b.box('iron', x - hx - 0.04, y + 1.25, z - hz - 0.04, x + hx + 0.04, y + 1.32, z + hz + 0.04, false);
  b.box('iron', x - hx + 0.1, y, z - hz + 0.1, x + hx - 0.1, y + 0.12, z + hz - 0.1, false);   // rodinhas
}

/** Caçamba de entulho (laranja) com entulho por cima. */
export function skip(b, x, z, alongX = true, y = S) {
  const [hx, hz] = alongX ? [1.8, 0.9] : [0.9, 1.8];
  b.box('cacamba', x - hx, y, z - hz, x + hx, y + 1.15, z + hz);
  b.box('concrete', x - hx * 0.6, y + 1.15, z - hz * 0.5, x + hx * 0.2, y + 1.4, z + hz * 0.4, false);
  b.box('wood', x - hx * 0.1, y + 1.15, z - hz * 0.7, x + hx * 0.75, y + 1.25, z - hz * 0.3, false);
}

/** Folha colada numa parede (cartaz, lambe-lambe). face = para onde a parede olha; plane = coordenada da parede. */
export function poster(b, mat, face, plane, u, y, w = 0.6, h = 0.85) {
  const s = face[0] === '+' ? 1 : -1, a = plane, c = plane + s * 0.02;
  if (face[1] === 'z') b.box(mat, u - w / 2, y, Math.min(a, c), u + w / 2, y + h, Math.max(a, c), false);
  else b.box(mat, Math.min(a, c), y, u - w / 2, Math.max(a, c), y + h, u + w / 2, false);
}

/** Grupo de lambe-lambes lado a lado (cores alternadas, posição fixa). */
export function posters(b, face, plane, u0, y, n = 3) {
  const mats = ['posterA', 'posterB', 'posterC'];
  for (let i = 0; i < n; i++) poster(b, mats[(i + Math.round(Math.abs(u0))) % mats.length], face, plane, u0 + i * 0.66, y + (i % 2) * 0.12);
}

/** Varal entre dois pontos (fio + roupas penduradas). Sem colisão. */
export function clothesline(b, x0, z0, x1, z1, y) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  if (alongX) b.box('iron', Math.min(x0, x1), y, z0 - 0.01, Math.max(x0, x1), y + 0.02, z0 + 0.01, false);
  else b.box('iron', x0 - 0.01, y, Math.min(z0, z1), x0 + 0.01, y + 0.02, Math.max(z0, z1), false);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), start = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const mats = ['posterB', 'posterA', 'posterC', 'mattress'];   // mesmas cores dos cartazes: menos materiais, menos desenhos
  for (let i = 0, u = start + 0.5; u < start + len - 0.5; i++, u += 0.9) {
    const w = 0.3 + (i % 2) * 0.15, hh = 0.5 + (i % 3) * 0.15;
    if (alongX) b.box(mats[i % 4], u - w, y - hh, z0 - 0.02, u + w, y, z0 + 0.02, false);
    else b.box(mats[i % 4], x0 - 0.02, y - hh, u - w, x0 + 0.02, y, u + w, false);
  }
}

/** Carrinho de catador (caixa de metal sobre duas rodas, com cabo). */
export function catadorCart(b, x, z, alongX = true, y = S) {
  const put = (mat, a0, a1, c0, c1, y0, y1, col = true) => alongX
    ? b.box(mat, x + a0, y0, z + c0, x + a1, y1, z + c1, col)
    : b.box(mat, x + c0, y0, z + a0, x + c1, y1, z + a1, col);
  put('steel', -0.8, 0.8, -0.5, 0.5, y + 0.35, y + 1.05);
  put('cardboard', -0.7, 0.6, -0.4, 0.4, y + 1.05, y + 1.35, false);           // papelão por cima
  put('iron', -0.2, 0.2, -0.58, -0.5, y, y + 0.4, false);                      // rodas
  put('iron', -0.2, 0.2, 0.5, 0.58, y, y + 0.4, false);
  put('wood', 0.8, 1.5, -0.45, -0.38, y + 0.85, y + 0.92, false);              // cabos
  put('wood', 0.8, 1.5, 0.38, 0.45, y + 0.85, y + 0.92, false);
}

/** Vaso com planta. */
export function planter(b, x, z, y = S) {
  b.box('brick', x - 0.3, y, z - 0.3, x + 0.3, y + 0.5, z + 0.3);
  b.box('leaf', x - 0.38, y + 0.5, z - 0.38, x + 0.38, y + 1.0, z + 0.38, false);
}

/** Orelhão (telefone público): poste e concha. */
export function payphone(b, x, z, y = S) {
  b.box('steel', x - 0.06, y, z - 0.06, x + 0.06, y + 1.9, z + 0.06);
  b.box('awningY', x - 0.5, y + 1.3, z - 0.45, x + 0.5, y + 2.4, z + 0.45, false);
}

/** Pertences de alguém que dorme ali (11.4): colchão, papelão de parede, caixote, rádio, sacola. Não é do jogador. */
export function belongings(b, x, z, alongX = false, y = S) {
  mattress(b, x, z, alongX, y);
  const [ox, oz] = alongX ? [0, 0.75] : [0.75, 0];
  b.box('cardboard', x + ox - (alongX ? 1.0 : 0.04), y, z + oz - (alongX ? 0.04 : 1.0), x + ox + (alongX ? 1.0 : 0.04), y + 0.9, z + oz + (alongX ? 0.04 : 1.0), false);
  const cx = x - (alongX ? 1.4 : 0), cz = z - (alongX ? 0 : 1.4);
  crate(b, cx, cz, y, 0.55);
  b.box('iron', cx - 0.15, y + 0.55, cz - 0.08, cx + 0.15, y + 0.72, cz + 0.08, false);     // radinho
  b.box('posterB', x - ox * 0.5 - 0.2, y + 0.14, z - oz * 0.5 - 0.15, x - ox * 0.5 + 0.2, y + 0.4, z - oz * 0.5 + 0.15, false);  // sacola
}

/** Banca do ferro-velho (11.5): bancada, balança, fardos de papelão amarrados e placa. face = lado de quem vende. */
export function scrapStand(b, x, z, y = S) {
  b.box('wood', x - 1.2, y, z - 0.4, x + 1.2, y + 0.9, z + 0.4);
  b.box('steel', x - 0.35, y + 0.9, z - 0.25, x + 0.35, y + 0.98, z + 0.25, false);       // prato da balança
  b.box('iron', x - 0.05, y + 0.98, z - 0.05, x + 0.05, y + 1.3, z + 0.05, false);
  b.box('cardboard', x + 1.5, y, z - 0.45, x + 2.6, y + 1.1, z + 0.45);                     // fardos
  b.box('iron', x + 1.5, y + 0.5, z - 0.46, x + 2.6, y + 0.54, z + 0.46, false);
  b.box('awningY', x - 0.9, y + 1.6, z + 0.35, x + 0.9, y + 2.1, z + 0.42, false);         // placa
}

/** Carrinho de ambulante fechado, coberto com lona amarrada (de dia guardado na praça). */
export function vendorCart(b, x, z, alongX = true, y = S) {
  const [hx, hz] = alongX ? [0.8, 0.5] : [0.5, 0.8];
  b.box('steel', x - hx, y + 0.3, z - hz, x + hx, y + 1.1, z + hz);
  b.box('posterC', x - hx - 0.05, y + 0.7, z - hz - 0.05, x + hx + 0.05, y + 1.35, z + hz + 0.05, false);   // lona
  b.box('iron', x - hx + 0.1, y, z - hz + 0.05, x - hx + 0.3, y + 0.3, z + hz - 0.05, false);                // rodas
  b.box('iron', x + hx - 0.3, y, z - hz + 0.05, x + hx - 0.1, y + 0.3, z + hz - 0.05, false);
}
