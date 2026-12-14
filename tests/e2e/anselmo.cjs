// 11.7a V5: Padre Anselmo pela interface (emulação). Prega no patamar da escadaria de manhã, conversa, pão só no domingo (dia 7), some à noite. Uso (de tests/e2e/out): node ../anselmo.cjs ROOT 860 400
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
  const jogador = (x, z, yaw = 0) => page.evaluate(([x, z, yaw]) => { const p = SMU.player; Object.assign(p.pos, { x, y: 0.15, z }); p.yaw = yaw; p.pitch = 0; p.vel.x = p.vel.z = 0; p.onGround = true; }, [x, z, yaw]);
  const painel = () => page.evaluate(() => ({ aberto: !document.getElementById('talk').hidden, linha: document.querySelector('#talk .line').textContent,
    opcoes: [...document.querySelectorAll('#talk .opts button')].map((b) => ({ id: b.dataset.id, off: b.disabled })) }));
  const clicar = async (id) => { await page.evaluate((id) => document.querySelector(`#talk .opts button[data-id="${id}"]`).click(), id); await page.waitForTimeout(250); };
  const fechar = async () => { for (let i = 0; i < 3; i++) { const o = await painel(); if (!o.aberto) return; const ids = o.opcoes.map((x) => x.id);
    await clicar(ids.includes('__close') ? '__close' : ids.includes('tchau') ? 'tchau' : ids[0]); } };
  const hud = () => page.evaluate(() => document.getElementById('msg').textContent);
  const botao = () => page.evaluate(() => document.getElementById('action').textContent);
  const falar = async (quem) => { await page.waitForTimeout(600); const a = await botao(); if (!new RegExp(quem).test(a)) fail('botão: ' + a); await page.tap('#action'); await page.waitForTimeout(500); };
  const dialogo = () => page.evaluate(() => { const d = document.getElementById('dialog'); return { visivel: !d.hidden, texto: d.innerText.replace(/\s+/g, ' ').slice(0, 140) }; });
  const poe = (id, x, z) => page.evaluate(([id, x, z]) => { const e = SMU.game.sim.byId[id]; e.path = []; e.moving = false; e.s.x = x; e.s.z = z; e.s.yaw = Math.PI; }, [id, x, z]);

  const item = (id) => page.evaluate((id) => SMU.game.state.inventory.items.find((i) => i.id === id)?.qty ?? 0, id);
  const estado = () => page.evaluate(() => { const e = SMU.game.sim.byId.anselmo; return e ? { oculto: !!e.hidden, x: +e.s.x.toFixed(1), z: +e.s.z.toFixed(1) } : null; });
  // 1) dia 2, 8h: no patamar, pregando
  await em(8, 2); await page.evaluate(() => { SMU.game.sim.settle(); const s = SMU.game.state; s.needs.sede = 80; s.needs.fome = 80; s.needs.energia = 80; });
  let e = await estado(); console.log('8h:', JSON.stringify(e)); if (!e || e.oculto || Math.abs(e.z + 21.9) > 1.5) fail('Anselmo devia estar no patamar: ' + JSON.stringify(e));
  await poe('anselmo', 0, -21.9); await jogador(0.6, -20.2, 0); await page.evaluate(() => { SMU.player.pos.y = 3.7; }); await falar('Anselmo');
  let p = await painel(); console.log('fala:', p.linha, '| opções:', p.opcoes.map((o) => o.id).join());
  if (!/fim está próximo/.test(p.linha)) fail('devia começar no tom do sermão: ' + p.linha);
  if (p.opcoes.some((o) => o.id === 'partilha')) fail('pão fora do domingo');
  await page.screenshot({ path: 'anselmo-prega.png' });
  await clicar('perguntar'); p = await painel(); console.log('pergunta:', p.linha); await fechar();
  // 2) dia 7 (domingo): pão uma vez
  await em(8, 7); await page.evaluate(() => SMU.game.sim.settle()); await poe('anselmo', 0, -21.9); await jogador(0.6, -20.2, 0); await page.evaluate(() => { SMU.player.pos.y = 3.7; }); await falar('Anselmo');
  p = await painel(); console.log('domingo:', p.linha); if (!/domingo/i.test(p.linha) || !p.opcoes.some((o) => o.id === 'partilha' && !o.off)) fail('devia oferecer o pão: ' + JSON.stringify(p));
  const antes = await item('pao'); await clicar('partilha'); p = await painel(); console.log('pegou:', p.linha, '| hud:', await hud());
  if (await item('pao') !== antes + 1) fail('o pão não veio'); if (!p.opcoes.find((o) => o.id === 'partilha')?.off) fail('só um por domingo');
  await page.screenshot({ path: 'anselmo-domingo.png' }); await fechar();
  // 3) à noite não está na escadaria
  await em(22, 7); await page.evaluate(() => SMU.game.sim.settle()); e = await estado(); console.log('22h:', JSON.stringify(e)); if (!e?.oculto) fail('à noite devia estar recolhido');
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
