// 11.7a V4: maconha e cocaína pela interface (emulação). Rafa à noite (conversa, baseado de graça, primeira dose, compra), confirmação do papelote, tinta/FOV de cada onda, Kelly recusa quem está alterado. Uso (de tests/e2e/out): node ../substancias.cjs ROOT 860 400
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

  const tela = () => page.evaluate(() => ({ cls: document.getElementById('efeito').className, op: getComputedStyle(document.getElementById('efeito')).opacity }));
  const fov = () => page.evaluate(() => SMU.camera?.fov ?? null);
  const item = (id) => page.evaluate((id) => SMU.game.state.inventory.items.find((i) => i.id === id)?.qty ?? 0, id);
  const usar = (id) => page.evaluate(async (id) => { const { useItem } = await import('/src/inventory/inventory.js'); const s = SMU.game.state; const r = useItem(s, id); return { ok: r.ok, texto: r.text, energia: s.needs.energia, saude: +s.needs.saude.toFixed(1) }; }, id);

  // 1) 23h na Lapa: Rafa conversa; só vende depois de perguntar; baseado de graça uma vez; primeira dose; compra
  await em(23); await page.evaluate(() => { SMU.game.sim.settle(); const s = SMU.game.state; s.money = 5000; s.needs.sede = 80; s.needs.fome = 80; s.needs.energia = 40; });
  const onde = await page.evaluate(() => { const e = SMU.game.sim.byId.rafa; return e ? { oculto: !!e.hidden, x: +e.s.x.toFixed(1), z: +e.s.z.toFixed(1) } : null; });
  console.log('Rafa 23h:', JSON.stringify(onde)); if (!onde || onde.oculto) fail('Rafa devia estar na rua às 23h');
  await poe('rafa', 0, 2); await jogador(0, 4.2, 0); await falar('Rafa');
  let p = await painel(); console.log('opções:', p.opcoes.map((o) => o.id).join());
  if (p.opcoes.some((o) => /^(baseado|primeira|compra:)/.test(o.id))) fail('não devia oferecer de cara: ' + JSON.stringify(p.opcoes));
  if (!p.opcoes.some((o) => o.id === 'comprar')) fail('falta "Perguntar se ele tem alguma coisa"');
  await clicar('comprar'); p = await painel(); console.log('ele diz:', p.linha);
  if (!/baseado/.test(p.opcoes.map((o) => o.id).join()) || !/primeira/.test(p.opcoes.map((o) => o.id).join())) fail('devia listar baseado e primeira: ' + JSON.stringify(p.opcoes));
  await clicar('baseado'); if (await item('baseado') !== 1) fail('baseado não veio'); console.log('hud:', await hud());
  await clicar('comprar'); p = await painel(); if (!p.opcoes.find((o) => o.id === 'baseado')?.off) fail('baseado devia estar desligado (um por noite)');
  await clicar('primeira'); if (await item('papelote') !== 1) fail('primeira dose não veio');
  await clicar('comprar'); p = await painel(); if (p.opcoes.some((o) => o.id === 'primeira')) fail('primeira só uma vez');
  await clicar('compra:0'); const din = await page.evaluate(() => SMU.game.state.money); if (din !== 3000 || await item('papelote') !== 2) fail('compra: R$ ' + din + ' / papelotes ' + await item('papelote'));
  await fechar(); await page.screenshot({ path: 'subst-rafa.png' });

  // 2) baseado: tinta quente, mais devagar, larica depois
  const f0 = await fov(); let r = await usar('baseado'); console.log('baseado:', JSON.stringify(r));
  await page.waitForTimeout(2200); let t = await tela(); console.log('tinta:', JSON.stringify(t));
  if (!/on/.test(t.cls) || !/t-maconha/.test(t.cls)) fail('tinta da maconha: ' + JSON.stringify(t));
  const lim = await page.evaluate(async () => { const { movementLimits } = await import('/src/needs/needs.js'); return movementLimits(SMU.game.state).speedMult; });
  if (Math.abs(lim - 0.9) > 1e-6) fail('maconha devia andar a 0,9: ' + lim);
  await page.screenshot({ path: 'subst-maconha.png' });
  await page.evaluate(() => { SMU.game.state.time += 150; }); await page.waitForTimeout(2200);
  t = await tela(); if (/t-maconha/.test(t.cls) && /on/.test(t.cls)) fail('passada a onda a tinta devia sair: ' + JSON.stringify(t));

  // 3) papelote: primeira dose sobe, FOV, tinta clara; segunda dose pede confirmação; queda escurece
  await page.evaluate(() => { SMU.game.state.time += 6 * 60; SMU.game.state.needs.saude = 100; });
  r = await usar('papelote'); console.log('papelote 1:', JSON.stringify(r)); if (!r.ok || r.energia < 70) fail('papelote 1: ' + JSON.stringify(r));
  await page.waitForTimeout(2200); t = await tela(); const f1 = await fov(); console.log('tinta:', JSON.stringify(t), '| FOV', f0, '→', f1);
  if (!/t-coca/.test(t.cls) || !/on/.test(t.cls)) fail('tinta da cocaína: ' + JSON.stringify(t));
  if (f0 != null && f1 != null && !(f1 > f0)) fail('FOV devia abrir: ' + f0 + ' → ' + f1);
  await page.screenshot({ path: 'subst-coca.png' });
  r = await usar('papelote'); console.log('papelote 2 (aviso):', JSON.stringify(r)); if (r.ok || !/coração/.test(r.texto)) fail('devia avisar antes: ' + JSON.stringify(r));
  if (await item('papelote') !== 1) fail('o aviso não pode gastar o papelote');
  await page.evaluate(() => { SMU.game.state.time += 60; }); await page.waitForTimeout(2200); t = await tela();
  if (!/t-queda/.test(t.cls) || !/on/.test(t.cls)) fail('tinta da queda: ' + JSON.stringify(t));
  console.log('queda:', JSON.stringify(t)); await page.screenshot({ path: 'subst-queda.png' });

  // 4) Kelly recusa quem está alterado
  await em(14, 2);
  await page.evaluate(() => { const s = SMU.game.state; s.subst.cocaina.last = s.time - 30; SMU.game.sim.settle(); });
  await poe('kelly', 0, 2); await jogador(0, 4.2, 0); await falar('Kelly'); p = await painel();
  if (p.opcoes.some((o) => o.id === 'm:vao:pedir')) { await clicar('m:vao:pedir'); p = await painel(); console.log('Kelly alterado:', p.linha); if (!/alterad|assim|olho/i.test(p.linha)) fail('Kelly devia recusar: ' + p.linha); }
  else fail('falta a opção do vão');
  const perm = await page.evaluate(() => JSON.stringify(SMU.game.state.world.permissoes)); if (/vao-kelly/.test(perm)) fail('não devia ter licença: ' + perm);
  await fechar();
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
