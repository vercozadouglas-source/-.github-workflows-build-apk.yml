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
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  // 11.5: ferro-velho (vender), saldo na mochila, comprar pão com a Cida, troca com estoque por dia, save com dinheiro.
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const setTime = (h, day = 1) => page.evaluate(([h, d]) => { SMU.game.state.time = (d - 1) * 1440 + h * 60; }, [h, day]);
  const npcPos = (id) => page.evaluate((id) => { const e = SMU.game.sim.byId[id]; return { x: e.s.x, z: e.s.z }; }, id);
  const faceFrom = (x, z, tx, tz, y = 0.15) => page.evaluate(([x, z, tx, tz, y]) => { const p = SMU.player; Object.assign(p.pos, { x, y, z }); p.vel.x = p.vel.z = 0; p.onGround = true; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.05; }, [x, z, tx, tz, y]);
  const action = () => page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? '' : a.textContent; });
  const msg = () => page.evaluate(() => document.getElementById('msg').textContent);
  const money = () => page.evaluate(() => SMU.game.state.money);
  const talkView = () => page.evaluate(() => { const t = document.getElementById('talk'); return t.hidden ? null : { line: t.querySelector('.line').textContent, note: t.querySelector('.note').textContent, opts: [...t.querySelectorAll('.opts button')].map(b => (b.disabled ? '(x)' : '') + b.dataset.id + ':' + b.textContent) }; });
  const pick = async (id) => { await page.evaluate((id) => document.querySelector(`#talk .opts button[data-id="${id}"]`).click(), id); await page.waitForTimeout(150); return talkView(); };
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };

  // 1) Ferro-velho fechado às 7h, aberto às 10h
  await page.evaluate(() => { const s = SMU.game.state; s.inventory.items.push({ id: 'latinha', qty: 10 }, { id: 'papelao', qty: 4 }); });
  await setTime(7, 2); await page.waitForTimeout(200);
  await faceFrom(46.4, 31.6, 46.4, 34.2); await page.waitForTimeout(400);
  const a7 = await action(); console.log('7h botão:', a7);
  if (a7 !== 'Vender recicláveis') fail('botão do ferro-velho não apareceu');
  await page.tap('#action'); await page.waitForTimeout(250);
  console.log('7h:', await msg());
  if (!/fechado/.test(await msg()) || (await money())) fail('vendeu fora do horário');
  await setTime(10, 2); await page.waitForTimeout(200);
  await page.tap('#action'); await page.waitForTimeout(250);
  console.log('10h:', await msg(), '| centavos', await money());
  if ((await money()) !== 10 * 10 + 4 * 20) fail('valor da venda errado');

  // 2) Saldo aparece na mochila
  await page.tap('#btn-bag'); await page.waitForTimeout(250);
  const bagMoney = await page.evaluate(() => document.querySelector('#bag .money')?.textContent);
  console.log('mochila:', bagMoney);
  if (bagMoney !== 'R$ 1,80') fail('saldo não aparece na mochila');
  await page.screenshot({ path: `e-${W}-mochila.png` });
  await page.evaluate(() => document.querySelector('#bag [data-act="close"]')?.click()); await page.waitForTimeout(200);

  // 3) Comprar pão com a Cida (8h-11h na barraca)
  await setTime(9, 2); await page.waitForTimeout(600);
  const c = await npcPos('cida');
  await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 200 }); }); await page.waitForTimeout(300);
  await faceFrom(c.x, c.z + 2.2, c.x, c.z); await page.waitForTimeout(400);
  console.log('Cida em', JSON.stringify(c), '| botão:', await action());
  await page.tap('#action'); await page.waitForTimeout(250);
  let v = await talkView();
  if (!v || !v.opts.some((o) => o.startsWith('comprar'))) fail('opção Comprar não aparece na Cida');
  v = await pick('comprar'); console.log('comprar:', v.note, JSON.stringify(v.opts));
  v = await pick('compra:0'); console.log('comprou:', v.line, '| msg', await msg(), '| centavos', await money());
  if ((await money()) !== 80) fail('pão não custou R$ 1,00');
  if (!(await page.evaluate(() => SMU.game.state.inventory.items.some((i) => i.id === 'pao')))) fail('pão não entrou na mochila');

  // 4) Troca com estoque: 2 garrafas → pão, uma vez por dia
  await page.evaluate(() => SMU.game.state.inventory.items.push({ id: 'garrafa_vazia', qty: 3 }, { id: 'garrafa_vazia', qty: 1 }));
  v = await pick('negociar'); console.log('negociar:', JSON.stringify(v.opts));
  v = await pick('trocar:0'); console.log('1ª troca:', v.line);
  v = await pick('negociar'); console.log('depois:', JSON.stringify(v.opts));
  if (!v.opts.some((o) => o.startsWith('(x)trocar:0') && /acabou por hoje/.test(o))) fail('troca sem estoque continua liberada');
  await pick('voltar'); await pick('tchau'); await page.waitForTimeout(300);

  // 5) Save guarda o dinheiro
  const saved = await page.evaluate(() => { SMU.save?.(); const raw = localStorage.getItem('somaisum.save.v1'); return raw ? JSON.parse(raw).state.money : null; });
  console.log('save: centavos', saved);
  if (saved !== null && saved !== 80) fail('dinheiro não foi salvo');

  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
