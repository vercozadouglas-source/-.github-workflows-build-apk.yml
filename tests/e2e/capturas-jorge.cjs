// 11.9a: captura o Seu Jorge sentado (beco, 13h) e deitado (viaduto, 23h) no mapa real. Uso (de tests/e2e/out): node ../capturas-jorge.cjs ROOT 860 400 NOME [boxes|procedural] → v-NOME-jorge-*.png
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
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const tag = process.argv[5];
  if (process.argv[6]) {   // corpo do Jorge (boxes | procedural): recarrega a Lapa passando por Santa Teresa
    await page.evaluate((rig) => { SMU.setRig('jorge', rig); const s = SMU.game.state; SMU.useRegion('santaTeresa'); s.region = 'santaTeresa'; }, process.argv[6]);
    await page.waitForTimeout(600);
    await page.evaluate(() => { const s = SMU.game.state; SMU.useRegion('lapa'); s.region = 'lapa'; });
    await page.waitForTimeout(900);
  }
  const shot = async (name, hour, id, dx, dz, spot) => {
    await page.evaluate((h) => { const s = SMU.game.state; SMU.setCover(0); s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = h * 60; }, hour);
    await page.waitForTimeout(500);
    await page.evaluate(([id, nx, nz, yaw]) => { const e = SMU.game.sim.byId[id]; e.path = []; e.s.x = nx; e.s.z = nz; e.s.yaw = yaw; }, [id, ...spot]);
    await page.waitForTimeout(900);
    const n = await page.evaluate((id) => { const e = SMU.game.sim.byId[id]; return { x: e.s.x, z: e.s.z, pose: e.pose }; }, id);
    await page.evaluate(([x, z, tx, tz]) => { const p = SMU.player; Object.assign(p.pos, { x, y: 0.15, z }); p.vel.x = p.vel.z = 0; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.1; }, [n.x + dx, n.z + dz, n.x, n.z]);
    await page.waitForTimeout(500);
    console.log(name, JSON.stringify(n));
    await page.screenshot({ path: `v-${tag}-${name}.png` });
  };
  await shot('jorge-sentado', 13, 'jorge', 0, 2.6, [-40.5, -1.6, -1.5707963267948966]);
  await shot('jorge-deitado', 23, 'jorge', 0, 2.6, [45.5, 28, -1.5707963267948966]);
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
