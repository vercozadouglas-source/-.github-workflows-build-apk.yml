// 11.7 R1: fama local pela interface (emulação). Um fato da Dona Cida chega ao Jorge no dia seguinte e ele comenta uma vez; no mesmo dia não. Uso (de tests/e2e/out): node ../fama.cjs ROOT 860 400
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

  const registra = (fato, vitima, nome, viu) => page.evaluate(async ([fato, vitima, nome, viu]) => { const { registraFato } = await import('/src/npc/fama.js'); return registraFato(SMU.game.state, { fato, vitima, nome, viu }).id; }, [fato, vitima, nome, viu]);
  // dia 1, 10h: a Cida conta que alguém pagou o fiado; o Jorge, no mesmo dia, ainda não sabe
  await em(10, 1); await page.evaluate(() => { SMU.game.sim.settle(); const s = SMU.game.state; s.needs.sede = 80; s.needs.fome = 80; s.needs.energia = 80; });
  await registra('pagou-fiado', 'cida', 'Dona Cida', ['cida']);
  await poe('jorge', 0, 2); await jogador(0, 4.2, 0); await falar('Jorge'); let p = await painel(); console.log('mesmo dia:', p.linha);
  if (/Cida/.test(p.linha)) fail('no mesmo dia o Jorge não devia saber: ' + p.linha); await fechar();
  // dia 2: o Jorge comenta, uma vez só
  await em(10, 2); await page.evaluate(() => SMU.game.sim.settle()); await poe('jorge', 0, 2); await jogador(0, 4.2, 0); await falar('Jorge');
  p = await painel(); console.log('dia seguinte:', p.linha); if (!/Cida/.test(p.linha)) fail('o Jorge devia comentar o fato da Cida: ' + p.linha);
  await page.screenshot({ path: 'fama-comentario.png' }); await fechar();
  await falar('Jorge'); p = await painel(); console.log('de novo:', p.linha); if (/Pagou|pagou/.test(p.linha)) fail('não devia repetir: ' + p.linha); await fechar();
  // o fato fica no estado salvo
  const f = await page.evaluate(() => JSON.stringify(SMU.game.state.fama)); console.log('state.fama:', f); if (!/pagou-fiado/.test(f)) fail('o fato devia estar no estado');
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
