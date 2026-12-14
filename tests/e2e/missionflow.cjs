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
  const npcPos = (id) => page.evaluate((id) => { const e = SMU.game.sim.byId[id]; return { x: e.s.x, z: e.s.z, pose: e.pose }; }, id);
  const faceFrom = (x, z, tx, tz, y = 0.15) => page.evaluate(([x, z, tx, tz, y]) => { const p = SMU.player; Object.assign(p.pos, { x, y, z }); p.onGround = true; p.seated = false; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.2; }, [x, z, tx, tz, y]);
  const talkView = () => page.evaluate(() => { const t = document.getElementById('talk'); return t.hidden ? null : { line: t.querySelector('.line').textContent, opts: [...t.querySelectorAll('.opts button')].map(b => (b.disabled ? '(x)' : '') + b.dataset.id) }; });
  const pick = async (id) => { await page.evaluate((id) => document.querySelector(`#talk .opts button[data-id="${id}"]`).click(), id); await page.waitForTimeout(120); return talkView(); };
  const label = () => page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? null : a.textContent; });
  const msg = () => page.evaluate(() => document.getElementById('msg').textContent);
  const obj = () => page.evaluate(() => SMU.game.missions.objective());
  const give = (id, q) => page.evaluate(([id, q]) => SMU.game.state.inventory.items.push({ id, qty: q }), [id, q]);
  async function approach(id, dz, dx = 0) {
    await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 200 }); });
    await page.waitForTimeout(400);
    const n = await npcPos(id);
    await faceFrom(n.x + dx, n.z + dz, n.x, n.z);
    await page.waitForTimeout(300);
    return label();
  }
  async function talkTo(id, dz, dx = 0) { const l = await approach(id, dz, dx); await page.tap('#action'); await page.waitForTimeout(200); return [l, await talkView()]; }
  async function dialogs(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      await page.waitForSelector('#dialog .ok:not([hidden])', { timeout: 8000 });
      out.push(await page.evaluate(() => document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog p').textContent));
      if (i === n - 1) await page.screenshot({ path: `m-${W}-dialogo.png` });
      await page.tap('#dialog .ok'); await page.waitForTimeout(150);
    }
    return out;
  }
  const MODE = process.argv[5] || 'A';
  await page.waitForTimeout(600);
  console.log('início: objetivo =', await obj(), '| msg =', await msg(), '| pílula visível =', await page.evaluate(() => !document.getElementById('objective').hidden));
  console.log('erros até aqui:', errors);
  await page.screenshot({ path: `m-${W}-inicio.png` });

  if (MODE === 'A') {
    // Dona Cida
    let [l, v] = await talkTo('cida', 2.2);
    console.log('Cida:', l, JSON.stringify(v.opts));
    await page.screenshot({ path: `m-${W}-cida-opcao.png` });
    v = await pick('m:noite:cida'); console.log('  →', v.line.slice(0, 80) + '…');
    await pick('tchau'); await pick('__close');
    console.log('  objetivo:', await obj());
    // Barraco sem licença
    await setTime(14);
    await faceFrom(44.6, -8, 46.4, -8); await page.waitForTimeout(250);
    console.log('barraco sem licença:', await label()); await page.tap('#action'); await page.waitForTimeout(150); console.log('  msg:', await msg());
    // Jorge desconfiado → dar feijão → pedir → garrafas
    [l, v] = await talkTo('jorge', 1.6);
    console.log('Jorge:', JSON.stringify(v.opts));
    v = await pick('m:noite:jorge'); console.log('  pedir (desconfiado):', v.line);
    await give('lata_feijao', 1);
    await pick('perguntar'); v = await pick('oferecer'); v = await pick('dar:lata_feijao'); console.log('  deu feijão:', v.line);
    v = await pick('m:noite:jorge'); console.log('  pedir (neutro):', v.line, JSON.stringify(v.opts.slice(0, 2)));
    await give('garrafa_vazia', 2);
    await pick('perguntar');
    v = await pick('m:noite:garrafas'); console.log('  entregou:', v.line);
    await pick('tchau'); await pick('__close');
    console.log('  msg:', await msg(), '| objetivo:', await obj());
    // Noite: dormir no barraco
    await setTime(21);
    await page.waitForTimeout(300);
    await faceFrom(44.6, -8, 46.4, -8); await page.waitForTimeout(250);
    console.log('barraco à noite:', await label()); await page.tap('#action');
    console.log(' ', (await dialogs(2)).join('\n  '));
    await page.waitForTimeout(300);
    console.log('  objetivo:', await obj(), '| msg:', await msg(), '| pílula oculta =', await page.evaluate(() => document.getElementById('objective').hidden));
    await page.tap('#btn-bag'); await page.waitForTimeout(200);
    await page.screenshot({ path: `m-${W}-mochila.png` });
    console.log('  mochila:', await page.evaluate(() => document.querySelector('#bag .journal').textContent.replace(/\s+/g, ' ').trim()));
    await page.evaluate(() => document.querySelector('#bag [data-act=close]').click());
  } else {
    // Caminho B: Bia
    await setTime(13);
    await faceFrom(-46.5, -22.6, -46.5, -24.2); await page.waitForTimeout(250);
    console.log('marquise sem licença:', await label()); await page.tap('#action'); await page.waitForTimeout(150); console.log('  msg:', await msg());
    let [l, v] = await talkTo('bia', -2.0);
    console.log('Bia:', JSON.stringify(v.opts));
    v = await pick('m:noite:bia'); console.log('  pedir sem cama:', v.line);
    await pick('tchau'); await pick('__close');
    console.log('  objetivo:', await obj());
    await give('papelao', 2);
    await page.tap('#btn-bag'); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('#bag [data-craft=cama_papelao]').click());
    await page.evaluate(() => document.querySelector('#bag [data-act=close]').click());
    [l, v] = await talkTo('bia', -2.0);
    v = await pick('m:noite:bia'); console.log('  pedir com cama:', v.line);
    await pick('tchau'); await pick('__close');
    console.log('  objetivo:', await obj());
    // Marmita (evento forçado) no banco da praça
    await page.evaluate(() => { delete SMU.game.state.world.pickups['marmita-1']; });
    await page.waitForTimeout(1200);
    await faceFrom(-8, 0.2, -8, -1.2); await page.waitForTimeout(250);
    console.log('marmita:', await label()); await page.tap('#action'); await page.waitForTimeout(150); console.log('  msg:', await msg());
    // 22h aviso de garoa já passou; dormir na marquise
    await setTime(19.5); await page.waitForTimeout(3600);
    console.log('aviso 19h30:', await msg()); await page.waitForTimeout(5000); console.log('  depois:', await msg());
    await setTime(22.2); await page.waitForTimeout(400);
    await faceFrom(-46.5, -22.6, -46.5, -24.2); await page.waitForTimeout(250);
    console.log('marquise à noite:', await label()); await page.tap('#action');
    console.log(' ', (await dialogs(2)).join('\n  '));
    console.log('  objetivo:', await obj(), '| inv:', await page.evaluate(() => SMU.game.state.inventory.items.map(i => i.id + '×' + i.qty).join(',')));
    // Dormir ao relento na garoa (noite seguinte é sorteada; força garoa)
    await page.evaluate(() => { const s = SMU.game.state; s.events.garoa[2] = true; s.time = 1440 + 23 * 60; s.needs.energia = 30; });
    await faceFrom(10, 15, 10, 10); await page.waitForTimeout(300);
    await page.tap('#btn-bag'); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('#bag [data-act=sleep]').click());
    console.log('  relento na garoa:', (await dialogs(1)).join(''));
    console.log('  inv:', await page.evaluate(() => SMU.game.state.inventory.items.map(i => i.id + '×' + i.qty).join(',')));
  }
  console.log('externas:', ext.length, 'erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
