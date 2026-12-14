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
  await page.tap('#btn-new');
  const setTime = (h, day = 1) => page.evaluate(([h, d]) => { SMU.game.state.time = (d - 1) * 1440 + h * 60; }, [h, day]);
  const npcPos = (id) => page.evaluate((id) => { const e = SMU.game.sim.byId[id]; return { x: e.s.x, z: e.s.z, pose: e.pose, hidden: e.hidden, act: e.slot.act }; }, id);
  const faceFrom = (x, z, tx, tz, y = 0.15) => page.evaluate(([x, z, tx, tz, y]) => { const p = SMU.player; Object.assign(p.pos, { x, y, z }); p.onGround = true; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.05; }, [x, z, tx, tz, y]);
  const talkView = () => page.evaluate(() => { const t = document.getElementById('talk'); return t.hidden ? null : { who: t.querySelector('.who').textContent.trim(), note: t.querySelector('.note').textContent, line: t.querySelector('.line').textContent, opts: [...t.querySelectorAll('.opts button')].map(b => (b.disabled ? '(x)' : '') + b.dataset.id) }; });
  const pick = async (id) => { await page.evaluate((id) => document.querySelector(`#talk .opts button[data-id="${id}"]`).click(), id); await page.waitForTimeout(100); return talkView(); };
  async function approach(id, dz = 2, dx = 0) {
    await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 200 }); });
    await page.waitForTimeout(400);
    const n = await npcPos(id);
    await faceFrom(n.x + dx, n.z + dz, n.x, n.z, n.y);
    await page.waitForTimeout(300);
    return page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? null : a.textContent; });
  }

  // 1) Manhã: Dona Cida na barraca
  await setTime(8);
  await page.waitForTimeout(400);
  console.log('8h  Cida', JSON.stringify(await npcPos('cida')), '| Bia', JSON.stringify(await npcPos('bia')), '| Jorge', JSON.stringify(await npcPos('jorge')));
  console.log('botão:', await approach('cida', 2.2));
  await page.screenshot({ path: `n-${W}-cida-mundo.png` });
  await page.tap('#action'); await page.waitForTimeout(200);
  console.log('abre:', JSON.stringify(await talkView()));
  await page.screenshot({ path: `n-${W}-cida-conversa.png` });
  console.log('cumprimentar:', (await pick('cumprimentar')).line);
  console.log('perguntar:', (await pick('perguntar')).line);
  await page.evaluate(() => { const s = SMU.game.state; s.inventory.items.push({ id: 'garrafa_vazia', qty: 2 }); });
  const neg = await pick('negociar'); console.log('negociar:', JSON.stringify(neg.opts));
  console.log('trocar:', (await pick('trocar:0')).line, '| msg:', await page.evaluate(() => document.getElementById('msg').textContent));
  console.log('tchau:', JSON.stringify(await pick('tchau')));
  await pick('__close');
  console.log('fechou:', await talkView(), 'inv:', await page.evaluate(() => SMU.game.state.inventory.items.map(i => i.id + '×' + i.qty).join(',')));

  // 2) Bia no sinal à tarde pede água
  await setTime(13);
  await page.waitForTimeout(500);
  console.log('13h Bia', JSON.stringify(await npcPos('bia')));
  console.log('botão:', await approach('bia', -2.0));
  await page.screenshot({ path: `n-${W}-bia-malabares.png` });
  await page.tap('#action'); await page.waitForTimeout(200);
  let v = await talkView(); console.log('abre:', v.line, JSON.stringify(v.opts));
  await page.evaluate(() => SMU.game.state.inventory.items.push({ id: 'garrafa_agua', qty: 1 }));
  v = await pick('perguntar'); console.log('opções após pegar água:', JSON.stringify(v.opts));
  v = await pick('darAgua'); console.log('darAgua:', v.line, '| humor:', v.who);
  await pick('tchau'); await pick('__close');

  // 3) Jorge: grosso à tarde no beco, no dia seguinte lembra
  await setTime(14);
  await page.waitForTimeout(500);
  console.log('14h Jorge', JSON.stringify(await npcPos('jorge')));
  console.log('botão:', await approach('jorge', 1.6, 0));
  await page.screenshot({ path: `n-${W}-jorge-beco.png` });
  await page.tap('#action'); await page.waitForTimeout(200);
  v = await talkView(); console.log('abre:', v.who, '|', v.line);
  console.log('negociar:', (await pick('negociar')).line);
  v = await pick('grosso'); console.log('grosso:', JSON.stringify(v));
  await pick('__close');
  await setTime(14, 2);
  await page.waitForTimeout(500);
  await approach('jorge', 1.6, 0);
  await page.tap('#action'); await page.waitForTimeout(200);
  v = await talkView(); console.log('dia 2:', v.who, '|', v.line);
  await pick('tchau'); await pick('__close');

  // 4) Noite: Jorge dormindo sob o viaduto; Dona Cida foi para casa
  await setTime(23, 2);
  await page.waitForTimeout(500);
  console.log('23h Jorge', JSON.stringify(await npcPos('jorge')), '| Cida', JSON.stringify(await npcPos('cida')), '| Bia', JSON.stringify(await npcPos('bia')));
  console.log('botão:', await approach('jorge', 0, -2));
  await page.screenshot({ path: `n-${W}-jorge-dormindo.png` });
  await page.tap('#action'); await page.waitForTimeout(200);
  v = await talkView(); console.log('dormindo:', v.note, JSON.stringify(v.opts));
  await pick('deixar');
  console.log('fechou:', await talkView());
  // Colisão: jogador não atravessa a Bia em pé
  await setTime(17, 3); await page.waitForTimeout(500);
  const b = await npcPos('bia');
  await page.evaluate(([x, z]) => { const p = SMU.player; Object.assign(p.pos, { x, y: 6.97, z: z + 3 }); p.yaw = 0; p.onGround = true; SMU.actions.keyMove.y = 1; }, [b.x, b.z]);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { SMU.actions.keyMove.y = 0; });
  const pz = await page.evaluate(() => SMU.player.pos.z);
  console.log('colisão com a Bia: jogador parou em z', pz.toFixed(2), '(Bia em', b.z.toFixed(2) + ')');
  console.log('externas:', ext.length, 'erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
