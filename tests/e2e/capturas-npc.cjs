// 11.9b: capturas de um NPC com o corpo procedural no mapa real (luz, céu e chão de verdade), para o portão visual.
// Uso (de tests/e2e/out): node ../capturas-npc.cjs ROOT 1100 520 NPC [RIG]  → n-NPC-*.png. NPC: cida | bia | catador | tonico | pipoca (cão) | mingau (gato) (Lapa) | damiao | tiao | neide (Santa Teresa). RIG: procedural | boxes
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
const ID = process.argv[5] || 'cida', RIG = process.argv[6] || 'procedural';
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
// Roteiro por NPC: spots = [nome, hora, nó, ângulo da câmera em volta do NPC (0 = de frente), distância]. Hora = um horário da agenda em que ele está naquele nó.
const PLAN = {
  cida: { orbit: [13, 'ruaC'], face: 1.44, spots: [['manha-barraca', 8, 'barraca', 0, 3.0], ['tarde-rua', 13, 'ruaL'], ['fim-de-tarde', 17.6, 'ruaO']], walk: [12.2, 'ruaL'] },
  damiao: { region: 'santaTeresa', orbit: [7, 'chafariz'], face: 1.56, spots: [['catando', 7, 'lixo'], ['banco-largo', 12, 'bancoL'], ['banco-noite', 19, 'bancoN'], ['dormindo', 23, 'escBaixo']], walk: [13.2, 'bancoL'] },
  tiao: { region: 'santaTeresa', orbit: [7, 'varanda'], face: 1.5, spots: [['jornal-banco', 10, 'bancoNO'], ['mirante-banco', 14.5, 'mirBanco'], ['varanda-fresca', 19, 'varandaSent']], walk: [14.2, 'varanda'] },
  neide: { region: 'santaTeresa', orbit: [13.2, 'feiraFundo'], face: 1.46, spots: [['banca', 8, 'barraca', 0, 3.0], ['desmontando', 13.7, 'barraca']], walk: [13.2, 'feiraLixo'] },
  catador: { orbit: [14, 'ruaC'], face: 1.52, spots: [['rua-tarde', 15, 'ruaL'], ['ferro-velho', 17.4, 'viaS'], ['fim-do-dia', 19, 'sinal']], walk: [14.2, 'ruaO'] },
  pipoca: { ty: 0.4, d: 1.7, orbit: [10.5, 'sinal'], face: 0.6, spots: [['farejando', 7, 'pracaC'], ['rua', 14, 'viaRua'], ['dormindo', 22, 'viaN']], walk: [6.2, 'becoS'] },
  mingau: { ty: 0.25, d: 1.3, orbit: [7, 'descanso'], face: 0.4, spots: [['beco', 12, 'becoN'], ['marquise', 22, 'marq1']], walk: [11.02, 'descanso'] },
  caramelo: { region: 'santaTeresa', ty: 0.4, d: 1.8, orbit: [9, 'feiraN'], face: 0.6, spots: [['passeio', 18, 'chafariz'], ['soneca', 13, 'bancoL']], walk: [8.2, 'feiraN'] },
  tonico: { orbit: [12, 'pracaC'], face: 1.5, spots: [['cafe', 8, 'becoS'], ['pracaC', 12, 'pracaC'], ['viaduto', 21, 'viaRua'], ['dormindo', 1, 'viaS']], walk: [15.2, 'ruaL'] },
  bia: { orbit: [11, 'sinal'], face: 1.5, spots: [['malabares', 10, 'sinal'], ['mirante', 17, 'mirante', 0, 2.2], ['noite-praca', 20.2, 'pracaC'], ['deitada', 23, 'marq1']], walk: [16.2, 'sinal'] },
};
(async () => {
  const plan = PLAN[ID];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
  await ctx.setOffline(true);
  const errors = [], ext = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') { ext.push(u.href); return r.abort(); }
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  // carrega a região do NPC com o corpo escolhido (passa pela outra para recarregar)
  const REG = plan.region || 'lapa', OTHER = REG === 'lapa' ? 'santaTeresa' : 'lapa';
  await page.evaluate(([id, rig, o]) => { SMU.setQuality('alto'); SMU.setRig(id, rig); const s = SMU.game.state; SMU.useRegion(o); s.region = o; }, [ID, RIG, OTHER]);
  await page.waitForTimeout(600);
  await page.evaluate((r) => { const s = SMU.game.state; SMU.useRegion(r); s.region = r; SMU.setCover(0); }, REG);
  await page.waitForTimeout(900);
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  const time = (h) => page.evaluate((h) => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = h * 60; }, h);
  const node = (n) => page.evaluate(async ([id, n]) => (SMU.game.sim.byId[id].profile.nav || (await import('/src/world/navgraph.js')).LAPA_NAV).NODES[n], [ID, n]);
  const place = (x, z, yaw) => page.evaluate(([id, x, z, yaw]) => { const e = SMU.game.sim.byId[id]; e.path = []; e.moving = false; e.s.x = x; e.s.z = z; e.s.yaw = yaw; }, [ID, x, z, yaw]);
  // câmera nos olhos do jogador; a altura acompanha o chão sob o NPC (mirante e escadaria são elevados)
  const look = (x, z, tx, ty, tz) => page.evaluate(([id, x, z, tx, ty, tz]) => {
    const gy = SMU.game.npcView.rigOf(id).object3d.parent.position.y;
    const p = SMU.player; Object.assign(p.pos, { x, y: gy + 0.15, z }); p.vel.x = p.vel.z = 0; p.onGround = true;
    p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = Math.atan2(ty - 1.75, Math.hypot(tx - x, tz - z));
  }, [ID, x, z, tx, ty, tz]);
  const info = () => page.evaluate((id) => { const e = SMU.game.sim.byId[id], r = SMU.game.npcView.rigOf(id); return { pose: e.pose, hidden: e.hidden, x: +e.s.x.toFixed(2), z: +e.s.z.toFixed(2), postura: r.posture, coxa: r.posture === 'sitSeat' ? +r.seat.angle.toFixed(2) : undefined }; }, ID);
  const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: `n-${ID}-${name}.png` }); console.log(name, JSON.stringify(await info())); };
  const E = () => page.evaluate((id) => { const e = SMU.game.sim.byId[id]; return { x: e.s.x, z: e.s.z, yaw: e.s.yaw }; }, ID);
  const orbit = async (name, ang, dist, ty) => {
    const e = await E(), a = e.yaw + ang;
    await look(e.x - Math.sin(a) * dist, e.z - Math.cos(a) * dist, e.x, ty, e.z); await shot(name);
  };
  const at = async (h, nodeId) => {   // põe o NPC no nó da agenda daquela hora (sem caminhar)
    await time(h); await page.waitForTimeout(400);
    const n = await node(nodeId); await place(n.x, n.z, n.yaw ?? 0); await page.waitForTimeout(500);
    return n;
  };
  // 1) Volta completa e rosto
  await at(plan.orbit[0], plan.orbit[1]);
  for (const [name, ang] of [['frente', 0], ['tres-quartos', Math.PI / 4], ['lado', Math.PI / 2], ['costas', Math.PI]]) await orbit(name, ang, plan.d || 2.2, plan.ty || 0.9);
  await orbit('rosto', 0.25, plan.ty ? 0.7 : 0.8, plan.face);
  if (ID === 'bia') { await time(10); await page.waitForTimeout(300); const n = await node('sinal'); await place(n.x, n.z, n.yaw); await page.waitForTimeout(600); await orbit('malabares-perto', 0, 1.6, 1.2); }
  // 2) Cada lugar da agenda
  for (const [name, h, nodeId, ang = 0.35, dist = 2.6] of plan.spots) {
    await at(h, nodeId);
    const i = await info();
    if (i.hidden) { fail(name + ': escondido'); continue; }
    if (i.pose === 'deitado') { await look(i.x + 0.4, i.z + 2.6, i.x, 0.2, i.z); await shot(name); }
    else await orbit(name, ang, plan.d || dist, plan.ty || 0.9);
  }
  // 3) Andando: de um nó ao outro, com o jogador perto (a simulação só anda de verdade perto)
  // começa num nó longe do lugar da agenda e segue o caminho do grafo até ele
  const [wh, a] = plan.walk;
  const na = await node(a);
  await look(na.x + 3, na.z + 3, na.x, 0.9, na.z);   // jogador perto ANTES (longe, a simulação leva direto ao destino)
  await time(wh); await page.waitForTimeout(300);
  await place(na.x, na.z, 0);
  await page.evaluate(async (id) => {
    const e = SMU.game.sim.byId[id], nav = e.profile.nav || (await import('/src/world/navgraph.js')).LAPA_NAV;
    e.s.spot = e.slot.spot; e.path = (nav.findPath(nav.nearestNode(e.s.x, e.s.z), e.slot.spot) || []).map((n) => nav.NODES[n]);
  }, ID);
  await look(na.x + 3, na.z + 3, na.x, 0.9, na.z);
  await page.waitForTimeout(2200);
  const w = await info();
  if (w.pose !== 'andando') fail('não estava andando: ' + w.pose);
  const yaw = (await E()).yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  await look(w.x + fx * 3.4, w.z + fz * 3.4, w.x + fx * 0.8, 0.9, w.z + fz * 0.8);
  await page.waitForTimeout(400); await page.screenshot({ path: `n-${ID}-andando.png` }); console.log('andando', JSON.stringify(await info()));
  const st = await page.evaluate(() => SMU.game.npcView.stats());
  console.log('CONTAGENS', JSON.stringify(st));
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
