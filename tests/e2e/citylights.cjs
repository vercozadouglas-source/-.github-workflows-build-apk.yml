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
  const fps = (secs = 4) => page.evaluate((secs) => new Promise((res) => { let n = 0; const t0 = performance.now(); const y0 = SMU.player.yaw;
    function f(t) { n++; SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8; if (t - t0 < secs * 1000) requestAnimationFrame(f); else res(`${(n / ((t - t0) / 1000)).toFixed(1)} fps · calls ${SMU.renderer.info.render.calls}`); }
    requestAnimationFrame(f); }), secs);
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const view = async (h, x, y, z, yaw, name, pitch = 0.05) => {
    await page.evaluate(([min, x, y, z, yaw, pitch]) => { SMU.game.state.time = min; Object.assign(SMU.player.pos, { x, y, z }); SMU.player.yaw = yaw; SMU.player.pitch = pitch; }, [1440 + h * 60, x, y, z, yaw, pitch]);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `city-${name}.png` });
  };
  console.log('postes na Lapa:', await page.evaluate(() => SMU.world.city?.count));
  // Rua comercial (postes e prédios com janelas), olhando para oeste
  for (const h of [15, 18.2, 19, 23, 3]) await view(h, 20, 0.15, 16.5, Math.PI / 2, `rua-${String(h).replace('.', '_')}`);
  await view(21, 0, 0.15, 2, 0.6, 'praca-21');
  // Draw calls e FPS de dia e à noite, mesmo ponto
  for (const h of [12, 22]) { await view(h, 0, 0.15, 2, 0.6, 'fps'); console.log(`FPS praça ${h}h:`, await fps()); }
  // Santa Teresa à noite: largo
  await page.evaluate(() => { SMU.game.state.time = 1440 * 2 + 8 * 60; Object.assign(SMU.player.pos, { x: 10.75, y: 7.97, z: -38.6 }); SMU.player.yaw = 0; });
  await page.waitForTimeout(500); await page.tap('#action'); await page.waitForTimeout(3300);
  console.log('postes em Santa Teresa:', await page.evaluate(() => SMU.world.city?.count));
  await page.evaluate(() => { SMU.game.state.time = 1440 * 2 + 21 * 60; Object.assign(SMU.player.pos, { x: -16, y: 2.0, z: 6 }); SMU.player.yaw = -2.2; SMU.player.pitch = 0.05; });
  await page.waitForTimeout(500); await page.screenshot({ path: 'city-largo-21.png' });
  console.log('FPS largo 21h:', await fps());
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
