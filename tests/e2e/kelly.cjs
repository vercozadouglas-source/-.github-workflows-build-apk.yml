// 11.7a V2: Kelly no jogo (emulação). Dorme no vão de dia, anda pela rua, trabalha na esquina à noite; conversa pela interface (sono, dia, trabalho, ronda) e save/continuar. Uso (de tests/e2e/out): node ../kelly.cjs ROOT 860 400
// sobrevive a salvar/continuar, limite de desenho por distância e por qualidade, e corpo leve em 1 desenho.
// Uso (de tests/e2e/out): node ../figurante.cjs ROOT [W H]  → figurante-conversa.png, figurante-longe.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
  await ctx.setOffline(true);
  const errors = [], ext = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') { ext.push(u.href); return r.abort(); }
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  await page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 6; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); });
  const em = (h, dia = 1) => page.evaluate(([h, dia]) => { SMU.game.state.time = (dia - 1) * 1440 + h * 60; }, [h, dia]);
  const estado = () => page.evaluate(() => { const e = SMU.game.sim.byId.kelly; return { x: +e.s.x.toFixed(1), z: +e.s.z.toFixed(1), pose: e.pose, spot: e.s.spot, hidden: e.hidden, act: e.slot.act, busy: !!e.slot.busy }; });
  const jogador = (x, z, yaw = 0) => page.evaluate(([x, z, yaw]) => { const p = SMU.player; Object.assign(p.pos, { x, y: 0.15, z }); p.yaw = yaw; p.pitch = 0; p.vel.x = p.vel.z = 0; p.onGround = true; }, [x, z, yaw]);
  const painel = () => page.evaluate(() => ({ aberto: !document.getElementById('talk').hidden, img: !document.querySelector('#talk img').hidden, nome: document.querySelector('#talk .who b').textContent,
    linha: document.querySelector('#talk .line').textContent, opcoes: [...document.querySelectorAll('#talk .opts button')].map((b) => b.dataset.id) }));
  const falar = async () => { await page.waitForTimeout(600); const a = await page.evaluate(() => document.getElementById('action').textContent); if (!/Kelly/.test(a)) fail('botão de conversa: ' + a); await page.tap('#action'); await page.waitForTimeout(500); };
  const fechar = async () => { for (let i = 0; i < 3; i++) { const o = await painel(); if (!o.aberto) return; const id = o.opcoes.includes('__close') ? '__close' : o.opcoes.includes('tchau') ? 'tchau' : o.opcoes.includes('deixar') ? 'deixar' : o.opcoes[0];
    await page.evaluate((id) => document.querySelector(`#talk .opts button[data-id="${id}"]`).click(), id); await page.waitForTimeout(300); } };

  // 1) 8h: dormindo no colchão do vão, desenhada
  await em(8, 2); await page.evaluate(() => SMU.game.sim.settle()); await jogador(43.2, -42.6, 0.62); await page.waitForTimeout(1200);
  let k = await estado(); console.log('8h:', JSON.stringify(k));
  if (k.pose !== 'deitado' || Math.abs(k.x - 41.2) > 0.2 || Math.abs(k.z + 44.8) > 0.2 || k.hidden) fail('às 8h devia estar deitada no vão: ' + JSON.stringify(k));
  const draw = await page.evaluate(() => { const r = SMU.game.npcView.rigOf('kelly'); let o = r.object3d, vis = true; while (o) { if (o.visible === false) vis = false; o = o.parent; } return { rig: SMU.game.npcView.stats().rigs.length, vis, tris: r.skinned?.geometry.index.count / 3 }; });
  console.log('desenho:', JSON.stringify(draw)); if (!draw.vis) fail('Kelly não está desenhada no vão');
  await page.screenshot({ path: 'kelly-dormindo.png' });
  // 2) conversa dormindo (perto do colchão): só deixar ou acordar; deixar dormir não custa confiança
  await jogador(41.2, -45.9, Math.PI);
  await falar(); let p = await painel(); console.log('dormindo:', JSON.stringify(p));
  if (p.opcoes.join() !== 'deixar,acordar' || p.img) fail('opções dormindo: ' + JSON.stringify(p));
  await fechar();
  // 3) 16h: na praça; conversa normal; confiança sobe ao cumprimentar
  await em(16, 2); await page.evaluate(() => SMU.game.sim.settle()); k = await estado(); console.log('16h:', JSON.stringify(k));
  if (k.spot !== 'pracaC' || k.pose === 'deitado') fail('às 16h devia estar na praça: ' + JSON.stringify(k));
  await page.evaluate(() => { SMU.game.state.needs.sede = 80; SMU.game.state.needs.fome = 80; SMU.game.state.needs.energia = 80; });
  await jogador(0, 4.2, 0); await page.evaluate(() => { const e = SMU.game.sim.byId.kelly; e.path = []; e.moving = false; e.s.x = 0; e.s.z = 2; e.s.yaw = Math.PI; });
  await falar(); p = await painel(); console.log('dia:', JSON.stringify(p));
  for (const id of ['cumprimentar', 'perguntar', 'pedir', 'grosso', 'tchau']) if (!p.opcoes.includes(id)) fail('falta a opção ' + id);
  await page.screenshot({ path: 'kelly-conversa.png' });
  await page.evaluate(() => document.querySelector('#talk .opts button[data-id="cumprimentar"]').click()); await page.waitForTimeout(250);
  await fechar();
  // 4) 23h: na esquina, ocupada; primeira conversa gentil, segunda é ronda
  await em(23, 2); await page.evaluate(() => SMU.game.sim.settle()); k = await estado(); console.log('23h:', JSON.stringify(k));
  if (k.spot !== 'esquina' || !k.busy) fail('às 23h devia estar na esquina: ' + JSON.stringify(k));
  await jogador(22, 16.3, 0); await page.evaluate(() => { const e = SMU.game.sim.byId.kelly; e.path = []; e.moving = false; e.s.x = 22; e.s.z = 14; });
  await page.waitForTimeout(500); await page.screenshot({ path: 'kelly-esquina.png' });
  await falar(); p = await painel(); console.log('trabalhando:', JSON.stringify(p));
  if (p.opcoes.join() !== 'tchau' || !/trabalhando/.test(p.linha)) fail('conversa de trabalho: ' + JSON.stringify(p));
  await fechar();
  if (await page.evaluate(() => SMU.game.state.npcs.kelly.rel.flags.rondou != null)) fail('a 1ª conversa da noite não é ronda');
  await falar(); p = await painel(); console.log('de novo:', JSON.stringify(p));
  if (!/rondando/.test(p.linha) || !(await page.evaluate(() => SMU.game.state.npcs.kelly.rel.flags.rondou != null))) fail('a 2ª conversa devia ser ronda: ' + JSON.stringify(p));
  await fechar();
  // 5) save/continuar mantém a memória e a ronda
  await page.evaluate(() => SMU.save()); await page.evaluate(() => document.getElementById('btn-opts').click()); await page.tap('#btn-menu'); await page.waitForTimeout(400);
  await page.reload(); await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-continue'); await page.waitForTimeout(1500);
  const sv = await page.evaluate(() => ({ mem: SMU.game.state.npcs.kelly.rel.memory.map((m) => m.type), rondou: SMU.game.state.npcs.kelly.rel.flags.rondou }));
  console.log('depois de continuar:', JSON.stringify(sv)); if (sv.rondou == null || !sv.mem.includes('cumprimentou')) fail('save: ' + JSON.stringify(sv));
  // 6) a rota de volta ao vão: às 4h ela vem andando pela rua e às 5h está deitada
  await em(3.7, 3); await page.evaluate(() => SMU.game.sim.settle()); await page.waitForTimeout(300);
  const volta = await page.evaluate(() => SMU.game.sim.byId.kelly.s.spot);
  await em(6, 3); await page.evaluate(() => SMU.game.sim.settle()); k = await estado(); console.log('3h40 →', volta, '| 6h:', JSON.stringify(k));
  if (k.pose !== 'deitado') fail('às 6h devia estar deitada: ' + JSON.stringify(k));
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
