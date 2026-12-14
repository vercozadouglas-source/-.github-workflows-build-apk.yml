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
  // Média de brilho da tela (0-255) pelo canvas
  const bright = () => page.evaluate(() => { const c = SMU.renderer.domElement, g = document.createElement('canvas'); g.width = 64; g.height = 32;
    const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 32); const d = x.getImageData(0, 0, 64, 32).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return Math.round(s / (d.length / 4)); });
  await page.evaluate(() => SMU.renderer.getContext().getContextAttributes());
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const HRS = [6.3, 9, 12, 15.5, 17.4, 18.3, 19.2, 23];
  const pose = (x, y, z, yaw, pitch = 0.08) => page.evaluate(([x, y, z, yaw, pitch]) => { Object.assign(SMU.player.pos, { x, y, z }); SMU.player.yaw = yaw; SMU.player.pitch = pitch; }, [x, y, z, yaw, pitch]);
  const lum = [];
  for (const h of HRS) {
    await page.evaluate((h) => { SMU.game.state.time = 1440 + h * 60; SMU.game.sim.settle(); }, h);
    await pose(-2, 0.15, 6, 0.6); await page.waitForTimeout(500);
    // preserveDrawingBuffer não está ligado: captura logo após um quadro
    lum.push(`${h}h:${await bright()}`);
    await page.screenshot({ path: `dl-lapa-${String(h).replace('.', '_')}.png` });
  }
  console.log('brilho praça Lapa:', lum.join(' '));
  for (const h of [12, 23]) { await page.evaluate((h) => { SMU.game.state.time = 1440 * 2 + h * 60; }, h); await pose(-2, 0.15, 6, 0.6); await page.waitForTimeout(400); console.log(`FPS praça ${h}h:`, await fps()); }
  // Santa Teresa, mirante: entardecer e noite
  await page.evaluate(() => { SMU.game.state.time = 1440 * 3 + 8 * 60; Object.assign(SMU.player.pos, { x: 10.75, y: 7.97, z: -38.6 }); SMU.player.yaw = 0; });
  await page.waitForTimeout(500); await page.tap('#action'); await page.waitForTimeout(3300);
  for (const h of [17.4, 23]) {
    await page.evaluate((h) => { SMU.game.state.time = 1440 * 3 + h * 60; SMU.game.sim.settle(); }, h);
    await pose(66, 4.25, 0, -Math.PI / 2, 0.02); await page.waitForTimeout(500);
    await page.screenshot({ path: `dl-mirante-${String(h).replace('.', '_')}.png` });
  }
  // Menu (tarde dourada fixa)
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
