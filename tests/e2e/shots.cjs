const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2], MODE = process.argv[3] || 'shots';
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg' };
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 860, height: 400 }, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') return r.abort();
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-new');
  const place = (x, y, z, yaw, pitch = 0) => page.evaluate(([x, y, z, yaw, pitch]) => {
    Object.assign(SMU.player.pos, { x, y, z }); SMU.player.yaw = yaw; SMU.player.pitch = pitch; SMU.player.onGround = true;
  }, [x, y, z, yaw, pitch]);
  if (MODE === 'shots') {
    const views = [
      ['praca', 0, 0.15, 6, 0, 0.12], ['escadaria', 0, 0.15, -10, 0, 0.25], ['mirante', 9, 6.97, -26, 2.6, -0.2],
      ['rua', -6, 0.15, 19.5, -1.75, 0], ['viaduto', 41, 0.15, -16, 3.3, 0.1], ['beco', -39.5, 0.15, 9, 0, 0.05],
      ['descanso', -40, 0.15, -13, 0.9, 0], ['topo', 0, 6.95, -31.5, Math.PI, -0.1],
    ];
    for (const [n, ...v] of views) { await place(...v); await page.waitForTimeout(700); await page.screenshot({ path: 'r-' + n + '.png' }); }
  } else {
    // Medição: caminha em círculo pela praça/rua em cada preset, 12 s cada
    const res = {};
    for (const q of ['baixo', 'medio', 'alto']) {
      await page.evaluate(q => SMU.setQuality(q), q);
      await place(0, 0.15, 6, 0);
      await page.evaluate(() => { SMU.actions.keyMove.y = 1; SMU.actions.lookDX = 0; window._spin = setInterval(() => { SMU.actions.lookDX += 0.01; }, 16); });
      await page.waitForTimeout(1500); await page.evaluate(() => SMU.perf.reset());
      await page.waitForTimeout(12000);
      res[q] = await page.evaluate(() => { const s = SMU.perf.stats(); const i = SMU.renderer.info.render;
        return { fps: +s.fps.toFixed(1), avgMs: +s.avgMs.toFixed(1), p95: +s.p95.toFixed(1), worst: +s.worst.toFixed(1), calls: i.calls, tris: i.triangles, vis: SMU.sectorMgr.stats.visible,
          heap: performance.memory ? (performance.memory.usedJSHeapSize/1048576).toFixed(0) : 'n/d', buf: SMU.renderer.getContext().drawingBufferWidth + 'x' + SMU.renderer.getContext().drawingBufferHeight }; });
      await page.evaluate(() => { clearInterval(window._spin); SMU.actions.keyMove.y = 0; });
    }
    // Pior caso: no mirante olhando a região inteira
    await page.evaluate(() => SMU.setQuality('alto'));
    await place(9, 6.97, -16, 0.2 + Math.PI, -0.25); await page.waitForTimeout(1500); await page.evaluate(() => SMU.perf.reset()); await page.waitForTimeout(8000);
    res['alto-mirante (vista geral)'] = await page.evaluate(() => { const s = SMU.perf.stats(); const i = SMU.renderer.info.render; return { fps: +s.fps.toFixed(1), p95: +s.p95.toFixed(1), calls: i.calls, tris: i.triangles }; });
    const gpu = await page.evaluate(() => SMU.perf.report().split('\n').find(l => l.startsWith('GPU')));
    console.log(JSON.stringify(res, null, 1)); console.log(gpu);
    console.log('cpu', require('os').cpus().length, require('os').cpus()[0].model);
  }
  await browser.close();
})();
