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
  // 11.9a portão final: FPS e contagens com o Jorge de caixas × corpo procedural, mesma cena, ordem alternada (emulação, não é celular).
  // Uso (de tests/e2e/out): node ../fps-piloto.cjs ROOT 860 400 [qualidade=medio] [rodadas=3]
  const Q = process.argv[5] || 'medio', R = +(process.argv[6] || 3);
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  await page.evaluate((q) => { SMU.setQuality(q); const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); s.time = 9 * 60; }, Q);
  const load = async (rig) => {
    await page.evaluate((rig) => { SMU.setRig('jorge', rig); const s = SMU.game.state; SMU.useRegion('santaTeresa'); s.region = 'santaTeresa'; }, rig);
    await page.waitForTimeout(500);
    await page.evaluate(() => { const s = SMU.game.state; SMU.useRegion('lapa'); s.region = 'lapa'; });
    await page.waitForTimeout(900);
  };
  const scene = async () => {   // Jorge de pé na praça a 3 m da câmera, Cida e Bia onde a agenda põe; câmera fixa
    await page.evaluate(() => {
      const e = SMU.game.sim.byId.jorge; e.path = []; e.moving = false; e.s.x = 0; e.s.z = 2.2; e.s.yaw = 0;
      const p = SMU.player; Object.assign(p.pos, { x: 0, y: 0.15, z: 5.4 }); p.vel.x = p.vel.z = 0; p.onGround = true; p.yaw = 0; p.pitch = -0.05;
    });
    await page.waitForTimeout(600);
  };
  const medir = (secs, gira) => page.evaluate(([secs, gira]) => new Promise((res) => {
    const info = SMU.renderer.info; let n = 0, worst = 0, last = performance.now(); const t0 = last, y0 = SMU.player.yaw;
    function f(t) { n++; worst = Math.max(worst, t - last); last = t; if (gira) SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8;
      if (t - t0 < secs * 1000) requestAnimationFrame(f);
      else res({ fps: +(n / ((t - t0) / 1000)).toFixed(1), pior_ms: +worst.toFixed(1), calls: info.render.calls, tris: info.render.triangles }); }
    requestAnimationFrame(f); }), [secs, gira]);
  const res = { boxes: [], procedural: [] };
  for (let r = 0; r < R; r++) {
    for (const rig of (r % 2 ? ['procedural', 'boxes'] : ['boxes', 'procedural'])) {
      await load(rig); await scene();
      const stats = await page.evaluate(() => SMU.game.npcView.stats());
      const fixo = await medir(5, false);
      const girando = await medir(5, true);
      res[rig].push({ fixo, girando, malhas: stats.meshes, triangulos_npcs: stats.triangles });
      console.log(rig, 'rodada', r + 1, JSON.stringify({ fixo, girando }), '· NPCs:', stats.meshes, 'malhas', stats.triangles, 'triângulos');
    }
  }
  const avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  for (const rig of ['boxes', 'procedural']) console.log('MÉDIA', rig, 'fixo', avg(res[rig].map((x) => x.fixo.fps)), 'fps · girando', avg(res[rig].map((x) => x.girando.fps)), 'fps · calls', res[rig][0].fixo.calls, '· tris', res[rig][0].fixo.tris, '· pior quadro', avg(res[rig].map((x) => x.fixo.pior_ms)), 'ms');
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
