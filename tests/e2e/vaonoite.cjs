// 11.7a V3: a noite no vão, de ponta a ponta pela interface (emulação). Convite da Kelly (cigarro), licença de uma noite só, dormir, café, ronda derruba, compra na Lúcia e fumar. Uso (de tests/e2e/out): node ../vaonoite.cjs ROOT 860 400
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

  // 1) 14h: Kelly na praça. Pede o vão sem confiança alta: ela pede um cigarro
  await em(14); await page.evaluate(() => { SMU.game.sim.settle(); const s = SMU.game.state; s.inventory.items.push({ id: 'cigarro', qty: 2 }); s.needs.sede = 80; s.needs.fome = 80; s.needs.energia = 70; });
  await poe('kelly', 0, 2); await jogador(0, 4.2, 0); await falar('Kelly');
  let p = await painel(); console.log('opções (14h):', p.opcoes.map((o) => o.id).join());
  if (!p.opcoes.some((o) => o.id === 'm:vao:pedir')) fail('falta "Perguntar se dá para passar a noite no vão"');
  await clicar('m:vao:pedir'); p = await painel(); console.log('resposta:', p.linha);
  if (!/cigarro/.test(p.linha) || !p.opcoes.some((o) => o.id === 'm:vao:cigarro' && !o.off)) fail('ela devia pedir um cigarro: ' + JSON.stringify(p));
  await clicar('m:vao:cigarro'); p = await painel(); console.log('combinado:', p.linha, '| hud:', await hud());
  const perm = await page.evaluate(() => JSON.stringify(SMU.game.state.world.permissoes));
  const cig = await page.evaluate(() => SMU.game.state.inventory.items.find((i) => i.id === 'cigarro')?.qty ?? 0);
  console.log('licença:', perm, '| cigarros que sobraram:', cig);
  if (!/vao-kelly/.test(perm) || cig !== 1) fail('licença/cigarro: ' + perm + ' ' + cig);
  await fechar();
  // 2) às 14h o vão é dela: ainda não pode dormir (ela só sai às 21h)
  await jogador(43.5, -43.3, Math.PI); await page.waitForTimeout(700);
  let b = await botao(); console.log('botão no vão (14h):', b);
  if (!/Dormir/.test(b)) fail('devia ter "Dormir" no cantinho do hóspede: ' + b);
  await page.tap('#action'); await page.waitForTimeout(500);
  const msg14 = await hud(); console.log('tentou às 14h:', msg14); if (!/nove da noite/.test(msg14)) fail('às 14h devia dizer que só a partir das 21h: ' + msg14);
  // 3) 23h: dorme de verdade: sem sorteio de acordar, café ao amanhecer, licença consumida
  await em(23); await page.evaluate(() => SMU.game.sim.settle()); await jogador(43.5, -43.3, Math.PI); await page.waitForTimeout(700);
  const antes = await page.evaluate(() => ({ ...SMU.game.state.needs }));
  await page.tap('#action'); await page.waitForTimeout(400);
  const seq = [];
  for (let i = 0; i < 10; i++) {   // "Dormindo…" fecha sozinho; "Acordou" e o epílogo pedem clique
    await page.waitForTimeout(2200);
    const d = await dialogo(); if (!d.visivel) { if (seq.length) break; else continue; }
    seq.push(d.texto); await page.screenshot({ path: `vaonoite-dialogo${seq.length}.png` });
    await page.evaluate(() => document.querySelector('#dialog .ok, #dialog button')?.click());
  }
  console.log('diálogos:\n  ' + seq.join('\n  '));
  await page.waitForTimeout(600);
  const depois = await page.evaluate(() => ({ h: +(SMU.game.state.time % 1440 / 60).toFixed(1), needs: { ...SMU.game.state.needs }, perm: JSON.stringify(SMU.game.state.world.permissoes), vao: SMU.game.state.missions.vao }));
  console.log('depois:', JSON.stringify(depois), '| antes:', JSON.stringify(antes));
  if (!seq.some((t) => /vão da Kelly/i.test(t))) fail('faltou o epílogo do vão');
  if (depois.needs.energia <= antes.energia + 20) fail('energia devia subir bastante: ' + antes.energia + ' → ' + depois.needs.energia);
  if (/vao-kelly/.test(depois.perm) || depois.vao.noites !== 1) fail('licença devia ser consumida: ' + JSON.stringify(depois));
  await page.screenshot({ path: 'vaonoite-manha.png' });
  // 4) ronda na mesma noite derruba a licença
  await em(15, 2); await page.evaluate(() => SMU.game.sim.settle()); await poe('kelly', 0, 2);
  await jogador(0, 4.2, 0); await falar('Kelly'); await clicar('m:vao:pedir'); await clicar('m:vao:cigarro'); await fechar();
  await em(22.5, 2); await page.evaluate(() => SMU.game.sim.settle()); await poe('kelly', 22, 14);
  await jogador(22, 16.3, 0); await falar('Kelly'); await fechar(); await falar('Kelly'); p = await painel(); console.log('ronda:', p.linha); await fechar();
  await em(23.5, 2); await jogador(43.5, -43.3, Math.PI); await page.waitForTimeout(700); await page.tap('#action'); await page.waitForTimeout(500);
  const msgR = await hud(); console.log('depois da ronda:', msgR); if (!/rondando/.test(msgR)) fail('depois da ronda devia ser negado: ' + msgR);
  // 5) Lúcia vende cigarro; fumar custa saúde e dá fôlego curto
  await em(12, 3); await page.evaluate(() => { SMU.game.sim.settle(); SMU.game.state.money = 300; }); await poe('lucia', 30, 14);
  await jogador(30, 16.2, 0); await page.waitForTimeout(700); await falar('Lúcia');
  p = await painel(); if (!p.opcoes.some((o) => o.id === 'comprar')) fail('Lúcia devia ter "Comprar": ' + JSON.stringify(p.opcoes));
  await clicar('comprar'); await clicar('compra:0'); console.log('compra:', await hud());
  const dinheiro = await page.evaluate(() => SMU.game.state.money); if (dinheiro !== 200) fail('devia sobrar R$ 2,00, sobrou ' + dinheiro);
  await fechar();
  const fumou = await page.evaluate(async () => { const { useItem } = await import('/src/inventory/inventory.js'); const s = SMU.game.state; s.needs.energia = 50; s.needs.sede = 60; s.needs.saude = 100;
    const r = useItem(s, 'cigarro'); return { texto: r.text, energia: s.needs.energia, sede: s.needs.sede, saude: +s.needs.saude.toFixed(1), dep: s.subst?.cigarro?.dep }; });
  console.log('fumar:', JSON.stringify(fumou));
  if (fumou.energia !== 54 || fumou.saude >= 100 || fumou.dep !== 6) fail('fumar: ' + JSON.stringify(fumou));
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
