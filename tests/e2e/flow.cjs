const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 860, height: 400 }, isMobile: true, hasTouch: true });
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
  const S = () => page.evaluate(() => { const s = SMU.game.state; return { t: 'D' + (1 + Math.floor(s.time / 1440)) + ' ' + String(Math.floor(s.time % 1440 / 60)).padStart(2,'0') + ':' + String(Math.floor(s.time % 60)).padStart(2,'0'), n: Object.fromEntries(Object.entries(s.needs).map(([k,v])=>[k,+v.toFixed(1)])), inv: s.inventory.items.map(i=>i.id+'×'+i.qty).join(', ') }; });
  // Vai até um ponto olhando para o alvo e toca no botão de ação.
  async function goAct(x, z, tx, tz, expect, y = 0.15) {
    await page.evaluate(([x, z, tx, tz, y]) => { const p = SMU.player; Object.assign(p.pos, { x, y, z }); p.onGround = true; p.seated = false; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.3; }, [x, z, tx, tz, y]);
    await page.waitForTimeout(250);
    const label = await page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? null : a.textContent; });
    const ok = label && (!expect || label.includes(expect));
    if (label) await page.tap('#action');
    await page.waitForTimeout(150);
    const msg = await page.evaluate(() => document.getElementById('msg').textContent);
    console.log((ok ? 'OK ' : 'XX ') + `[${label}] -> ${msg}`);
    return ok;
  }
  console.log('início', JSON.stringify(await S()));
  await page.screenshot({ path: 'f0-inicio.png' });
  await goAct(-37.2, 20.2, -37.2, 18.9, 'garrafa');
  await page.evaluate(() => { SMU.game.state.needs.sede = 30; SMU.game.state.needs.fome = 30; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'f1-avisos.png' });
  await goAct(8, -0.8, 8, -2, 'Beber');
  console.log('  depois de beber', JSON.stringify(await S()));
  await goAct(-4.4, -4.2, -5.5, -4.2, 'manga');
  await goAct(20.5, 19.4, 20.5, 20.3, 'papelão');
  await goAct(-30.5, 19.4, -30.5, 20.3, 'papelão');
  await goAct(-38.6, 0.4, -38.6, -0.8, 'pano', 0.15);
  // Mochila: comer manga, fazer cama
  await page.tap('#btn-bag'); await page.waitForTimeout(200);
  await page.screenshot({ path: 'f2-mochila.png' });
  await page.evaluate(() => { const b = [...document.querySelectorAll('#bag .slot')].find(x => x.textContent.includes('Manga')); b.click(); });
  await page.evaluate(() => [...document.querySelectorAll('#bag [data-act=use]')][0].click());
  await page.evaluate(() => document.querySelector('#bag [data-craft=cama_papelao]').click());
  console.log('  depois de comer e fazer cama', JSON.stringify(await S()));
  await page.screenshot({ path: 'f3-mochila-cama.png' });
  await page.evaluate(() => document.querySelector('#bag [data-act=close]').click());
  // Sentar num banco
  await page.evaluate(() => { SMU.game.state.needs.energia = 40; });
  await goAct(-8, 0.2, -8, -1.2, 'Sentar');
  await page.waitForTimeout(3000);
  console.log('  sentado 3 s (energia deve subir)', JSON.stringify((await S()).n), 'seated', await page.evaluate(() => SMU.player.seated));
  // Dormir no barraco
  await page.evaluate(() => { SMU.game.state.needs.energia = 20; SMU.game.state.world.permissoes['abrigo-zinco'] = true; SMU.game.state.npcs.jorge.rel.memory.push({ type: 'ajudou', t: 0, w: 20 }); });
  await goAct(44.6, -8, 46.4, -8, 'Dormir');
  await page.waitForSelector('#dialog .ok:not([hidden])', { timeout: 6000 });
  console.log('  sono:', await page.evaluate(() => document.querySelector('#dialog p').textContent));
  await page.screenshot({ path: 'f4-acordou.png' });
  await page.tap('#dialog .ok');
  console.log('  depois de dormir', JSON.stringify(await S()));
  // Desmaio forçado: sem água e saúde no fim
  await page.evaluate(() => { const s = SMU.game.state; s.needs.sede = 0; s.needs.saude = 0.02; s.health.causes = { sede: 40 }; });
  await page.waitForSelector('#dialog .ok:not([hidden])', { timeout: 6000 });
  console.log('  desmaio:', await page.evaluate(() => document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog p').textContent));
  await page.screenshot({ path: 'f5-desmaio.png' });
  await page.tap('#dialog .ok');
  console.log('  depois do desmaio', JSON.stringify(await S()), 'pos', await page.evaluate(() => [SMU.player.pos.x, SMU.player.pos.z]));
  // Item some depois de pego e não aparece botão
  const g = await page.evaluate(() => { const p = SMU.player; Object.assign(p.pos, { x: 20.5, y: .15, z: 19.4 }); p.yaw = Math.PI; return 1; });
  await page.waitForTimeout(250);
  console.log('  papelão já pego: botão', await page.evaluate(() => document.getElementById('action').hidden ? 'oculto (ok)' : document.getElementById('action').textContent));
  console.log('externas:', ext.length, 'erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
