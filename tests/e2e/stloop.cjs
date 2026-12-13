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
  const mem = () => page.evaluate(() => { const i = SMU.renderer.info; let n = 0; SMU.world.scene.traverse(() => n++); return `geo ${i.memory.geometries} tex ${i.memory.textures} obj ${n} labels ${document.querySelectorAll('.npc-name').length} calls ${i.render.calls}`; });
  const st = () => page.evaluate(() => { const s = SMU.game.state; return `região ${s.region}/${SMU.world.id} · hora ${(s.time/60).toFixed(2)} · fome ${s.needs.fome.toFixed(1)} · pos ${SMU.player.pos.x.toFixed(1)},${SMU.player.pos.z.toFixed(1)} · lugar "${document.getElementById('place').textContent}" · ação "${document.getElementById('action').hidden ? '' : document.getElementById('action').textContent}"`; });
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click()); await page.waitForTimeout(300);
  console.log('início:', await mem());
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => { const g = SMU.game; const p = g.world.pois.find((q) => q.type === 'portal' && (q.to === 'santaTeresa' || g.world.id === 'santaTeresa'));
      Object.assign(SMU.player.pos, { x: p.x, y: p.y + 0.05, z: p.z }); SMU.player.yaw = 0; });
    await page.waitForTimeout(500);
    await page.tap('#action'); await page.waitForTimeout(2900);
    if (i === 0 || i >= 10) console.log(i, await st(), '|', await mem());
  }
  console.log('heap', await page.evaluate(() => (performance.memory?.usedJSHeapSize / 1e6 || 0).toFixed(1)), 'MB');
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
