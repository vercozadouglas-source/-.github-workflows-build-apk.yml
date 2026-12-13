const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: +(process.argv[6] || 1) });
  await ctx.setOffline(true);
  const errors = [], ext = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') { ext.push(u.href); return r.abort(); }
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  // 11.9a P2: portão visual do Seu Jorge com o corpo procedural, no mapa real da Lapa (luz, céu e chão de verdade).
  // Uso (de tests/e2e/out): node ../piloto.cjs ROOT 1100 520 RIG [escala]  → p-RIG-*.png. RIG: procedural | boxes
  const RIG = process.argv[5] || 'procedural';
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  await page.evaluate((rig) => { SMU.setQuality('alto'); SMU.setRig('jorge', rig); const s = SMU.game.state; SMU.useRegion('santaTeresa'); s.region = 'santaTeresa'; }, RIG);
  await page.waitForTimeout(600);
  await page.evaluate(() => { const s = SMU.game.state; SMU.useRegion('lapa'); s.region = 'lapa'; SMU.setCover(0); });   // recarrega a Lapa com o corpo escolhido
  await page.waitForTimeout(900);
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  const time = (h) => page.evaluate((h) => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = h * 60; }, h);
  const place = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const e = SMU.game.sim.byId.jorge; e.path = []; e.moving = false; e.s.x = x; e.s.z = z; e.s.yaw = yaw; }, [x, z, yaw]);
  // câmera nos olhos do jogador (1,6 m), olhando para o ponto (tx, ty, tz)
  const look = (x, z, tx, ty, tz) => page.evaluate(([x, z, tx, ty, tz]) => {
    const p = SMU.player; Object.assign(p.pos, { x, y: 0.15, z }); p.vel.x = p.vel.z = 0; p.onGround = true;
    p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = Math.atan2(ty - 1.75, Math.hypot(tx - x, tz - z));
  }, [x, z, tx, ty, tz]);
  const info = () => page.evaluate(() => { const e = SMU.game.sim.byId.jorge; return { pose: e.pose, x: +e.s.x.toFixed(2), z: +e.s.z.toFixed(2), stats: SMU.game.npcView.stats() }; });
  const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: `p-${RIG}-${name}.png` }); console.log(name, JSON.stringify(await info())); };

  // 1) Volta completa ao meio-dia na praça (17h é o horário em pé dele; o lugar da agenda é o viaduto, então ele fica onde for posto)
  await time(17.0); await page.waitForTimeout(600);
  await page.evaluate(() => { SMU.game.state.time = 12 * 60; });   // luz de meio-dia, mas a agenda das 17h já foi lida
  await page.waitForTimeout(300);
  await time(17.0);
  const PX = 0, PZ = 2.2;
  await place(PX, PZ, Math.PI / 2); await page.waitForTimeout(1500);   // a simulação vira ele para a direção do lugar; a câmera gira em volta
  const orbit = async (name, ang, dist, ty) => {
    const e = await page.evaluate(() => { const e = SMU.game.sim.byId.jorge; return { x: e.s.x, z: e.s.z, yaw: e.s.yaw }; });
    const a = e.yaw + ang;   // frente do NPC: (−sen yaw, −cos yaw)
    await look(e.x - Math.sin(a) * dist, e.z - Math.cos(a) * dist, e.x, ty, e.z); await shot(name);
  };
  for (const [name, ang] of [['frente', 0], ['tres-quartos', Math.PI / 4], ['lado', Math.PI / 2], ['costas', Math.PI]]) await orbit(name, ang, 2.2, 0.95);
  await orbit('rosto', 0.25, 0.85, 1.58);
  // 2) Noite, em pé no lugar dele sob o viaduto (20h)
  await time(20.0); await page.waitForTimeout(1500);
  await place(43.2, -15, Math.PI / 2); await page.waitForTimeout(800); await orbit('noite', 0.4, 2.2, 0.95);
  // 3) Sentado no beco (13h): joelho e cotovelo dobrados
  await time(13.0); await page.waitForTimeout(1500);
  await place(-40.5, -1.6, -Math.PI / 2); await look(-40.5, -1.6 + 2.2, -40.5, 0.5, -1.6); await shot('sentado');
  await look(-40.5 + 2.0, -1.6 + 0.9, -40.5, 0.5, -1.6); await shot('sentado-lado');
  // 4) Deitado na cama dele (23h)
  await time(23.0); await page.waitForTimeout(1500);
  await place(45.5, 28, -Math.PI / 2); await look(45.5, 28 + 2.6, 45.5, 0.2, 28); await shot('deitado');
  // 5) Andando (quadro parado da pose de andar; o movimento é do P3): 17h, a caminho do viaduto
  await look(-36, -1.6, -40.5, 0.9, -1.6);   // perto: a simulação só anda de verdade perto do jogador
  await time(16.9); await page.waitForTimeout(600); await place(-40.5, -1.6, -Math.PI / 2);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const dbg = () => page.evaluate(() => ({ t: (SMU.game.state.time / 60).toFixed(3), dialog: !document.getElementById('dialog')?.hidden, talk: !document.getElementById('talk')?.hidden, bag: !document.getElementById('bag')?.hidden, slot: SMU.game.sim.byId.jorge.slot?.spot, spot: SMU.game.sim.byId.jorge.s.spot, path: SMU.game.sim.byId.jorge.path.length }));
  console.log('antes de andar', JSON.stringify(await dbg()));
  await time(17.0); await page.waitForTimeout(2500);
  console.log('depois', JSON.stringify(await dbg()));
  const w = await info();
  if (w.pose !== 'andando') fail('não estava andando: ' + w.pose);
  const yaw = await page.evaluate(() => SMU.game.sim.byId.jorge.s.yaw);
  // de frente, no caminho dele (o beco é estreito demais para ver de lado): ele vem na direção da câmera
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  await look(w.x + fx * 3.6, w.z + fz * 3.6, w.x + fx * 0.8, 0.95, w.z + fz * 0.8);
  await page.waitForTimeout(450); await page.screenshot({ path: `p-${RIG}-andando.png` }); console.log('andando', JSON.stringify(await info()));
  const st = (await info()).stats;
  console.log('CONTAGENS', JSON.stringify(st));
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
