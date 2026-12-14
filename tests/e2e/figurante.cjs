// 11.6 P2: figurante (piloto: Welington, o catador da Lapa) no jogo real: conversa curta pela interface (sem retrato), memória que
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
  const clear = () => page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 6; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); });
  await clear();
  const put = (x, z, yaw = 0) => page.evaluate(([x, z, yaw]) => { const e = SMU.game.sim.byId.catador; e.path = []; e.moving = false; e.s.x = x; e.s.z = z; e.s.yaw = yaw; }, [x, z, yaw]);
  const stats = () => page.evaluate(() => SMU.game.npcView.stats());

  // 1) Está na Lapa, com corpo procedural leve, 1 malha, ≤ 650 triângulos
  await page.evaluate(() => { SMU.game.state.time = 15 * 60; });
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => { const r = SMU.game.npcView.rigOf('catador'); return { tris: r.skinned.geometry.index.count / 3, skinned: r.skinned.isSkinnedMesh, hidden: SMU.game.sim.byId.catador.hidden }; });
  console.log('catador:', JSON.stringify(info));
  if (!info.skinned || info.tris > 650) fail('corpo do figurante fora do orçamento: ' + JSON.stringify(info));
  if (info.hidden) fail('catador deveria estar na rua às 15h');

  // 2) Conversa curta pela interface (jogador de frente para ele, perto)
  await page.evaluate(() => { SMU.game.state.needs.sede = 80; SMU.game.state.needs.fome = 80; });
  await put(0, 10, Math.PI);
  await page.evaluate(() => { const p = SMU.player; Object.assign(p.pos, { x: 0, y: 0.15, z: 12 }); p.yaw = 0; p.pitch = 0; p.vel.x = p.vel.z = 0; p.onGround = true; });
  await page.waitForTimeout(700);
  const act = await page.evaluate(() => document.getElementById('action').textContent);
  console.log('botão:', act);
  if (!/Welington/.test(act)) fail('botão de conversa não aparece: ' + act);
  await page.tap('#action'); await page.waitForTimeout(500);
  const painel = await page.evaluate(() => ({ aberto: !document.getElementById('talk').hidden, img: !document.querySelector('#talk img').hidden,
    nome: document.querySelector('#talk .who b').textContent, linha: document.querySelector('#talk .line').textContent,
    opcoes: [...document.querySelectorAll('#talk .opts button')].map((b) => b.dataset.id) }));
  console.log('painel:', JSON.stringify(painel));
  if (!painel.aberto || painel.img) fail('painel: ' + JSON.stringify(painel));
  if (painel.opcoes.join() !== 'cumprimentar,perguntar,grosso,tchau') fail('opções: ' + painel.opcoes);
  await page.screenshot({ path: 'figurante-conversa.png' });
  await page.evaluate(() => document.querySelector('#talk .opts button[data-id="cumprimentar"]').click()); await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('#talk .opts button[data-id="perguntar"]').click()); await page.waitForTimeout(200);
  const apos = await page.evaluate(() => ({ linha: document.querySelector('#talk .line').textContent, opcoes: [...document.querySelectorAll('#talk .opts button')].map((b) => b.dataset.id) }));
  if (apos.opcoes.includes('cumprimentar')) fail('cumprimentar devia sumir depois de usado hoje');
  const mem = await page.evaluate(() => SMU.game.state.npcs.catador.rel.memory.map((m) => m.type));
  console.log('memória:', mem.join(','));
  if (!mem.includes('cumprimentou') || !mem.includes('perguntou')) fail('memória não gravou: ' + mem);
  await page.evaluate(() => document.querySelector('#talk .opts button[data-id="tchau"]').click()); await page.waitForTimeout(300);
  const despedida = await page.evaluate(() => ({ linha: document.querySelector('#talk .line').textContent, opcoes: [...document.querySelectorAll('#talk .opts button')].map((b) => b.dataset.id) }));
  if (despedida.opcoes.join() !== '__close' || !despedida.linha) fail('despedida: ' + JSON.stringify(despedida));
  await page.evaluate(() => document.querySelector('#talk .opts button[data-id="__close"]').click()); await page.waitForTimeout(300);
  if (await page.evaluate(() => !document.getElementById('talk').hidden)) fail('a conversa não fechou');

  // 3) Memória sobrevive a salvar e continuar; o corpo continua leve; a conversa seguinte lembra da gentileza
  await page.evaluate(() => SMU.save());
  await page.evaluate(() => document.getElementById('btn-opts').click()); await page.tap('#btn-menu'); await page.waitForTimeout(400);
  await page.reload(); await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-continue'); await page.waitForTimeout(1500);
  const depois = await page.evaluate(() => ({ mem: SMU.game.state.npcs.catador.rel.memory.map((m) => m.type), tris: SMU.game.npcView.rigOf('catador').skinned.geometry.index.count / 3, hidden: SMU.game.sim.byId.catador.hidden }));
  console.log('depois de continuar:', JSON.stringify(depois));
  if (!depois.mem.includes('cumprimentou') || depois.tris > 650) fail('save/continuar: ' + JSON.stringify(depois));

  // 4) Limite de desenho por distância e por qualidade (medio: 35 m; baixo: 25 m)
  await clear();
  const drawn = () => page.evaluate(() => { const r = SMU.game.npcView.rigOf('catador').object3d; let o = r; while (o) { if (o.visible === false) return 0; o = o.parent; } return 1; });   // o catador está desenhado?
  await page.evaluate(() => { SMU.setQuality('medio'); const p = SMU.player; Object.assign(p.pos, { x: 0, y: 0.15, z: 0 }); });
  await put(0, 20, 0); await page.waitForTimeout(500);
  if (await drawn() !== 1) fail('a 20 m devia estar desenhado');
  await put(0, 40, 0); await page.waitForTimeout(500);   // 40 m: fora dos 35 m do médio
  if (await drawn() !== 0) fail('a 40 m (médio) não devia ser desenhado');
  await page.screenshot({ path: 'figurante-longe.png' });
  await page.evaluate(() => SMU.setQuality('baixo')); await put(0, 30, 0); await page.waitForTimeout(500);
  if (await drawn() !== 0) fail('a 30 m (baixo: 25 m) não devia ser desenhado');
  await page.evaluate(() => SMU.setQuality('alto')); await page.waitForTimeout(500);
  if (await drawn() !== 1) fail('a 30 m (alto: 45 m) devia ser desenhado');
  await put(0, 12, 0); await page.evaluate(() => SMU.setQuality('medio')); await page.waitForTimeout(500);
  if (await drawn() !== 1) fail('voltou perto e não reapareceu');
  const v = await page.evaluate(() => document.querySelector('#npc-labels').textContent);

  // 5) À noite ele some em casa (agenda), sem erro. Jogador longe: a simulação o leva direto ao destino.
  await put(-30, 14, 0); await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 45, y: 0.15, z: 26 }); });
  await page.evaluate(() => { SMU.game.state.time = 1440 + 22 * 60; }); await page.waitForTimeout(800);
  const noite = await page.evaluate(() => SMU.game.sim.byId.catador.hidden);
  if (!noite) fail('às 22h ele devia estar em casa');
  await page.evaluate(() => { SMU.game.state.time = 1440 * 2 + 9 * 60; }); await page.waitForTimeout(800);
  if (!await page.evaluate(() => SMU.game.sim.byId.catador.hidden)) fail('às 9h a rua é do Jorge: ele devia estar em casa');

  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
