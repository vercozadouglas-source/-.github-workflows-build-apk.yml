const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
(async () => {
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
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
  const MIN = +(process.argv[5] || 4);   // minutos reais
  const sample = () => page.evaluate(() => {
    const i = SMU.renderer.info, s = SMU.perf.stats();
    return { dia: 'Dia ' + (1 + Math.floor(SMU.game.state.time / 1440)) + ' ' + String(Math.floor(SMU.game.state.time % 1440 / 60)).padStart(2,'0') + 'h', fps: +s.fps.toFixed(1), p95: +s.p95.toFixed(1), heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      geo: i.memory.geometries, tex: i.memory.textures, calls: i.render.calls, objs: (() => { let n = 0; SMU.world.scene.traverse(() => n++); return n; })(), labels: document.querySelectorAll('.npc-name').length };
  });
  const rows = [];
  const t0 = Date.now();
  let cycle = 0;
  const spots = [[0, 2], [-14, 7], [8, -1], [0, -20], [30, 14], [44, -12], [-40, 0], [-47, -19], [-3, 12]];
  while (Date.now() - t0 < MIN * 60000) {
    cycle++;
    // anda numa direção aleatória por 8 s, olhando em volta
    const [x, z] = spots[cycle % spots.length];
    await page.evaluate(([x, z]) => { Object.assign(SMU.player.pos, { x, y: 0.15, z }); SMU.player.onGround = true; SMU.actions.keyMove.y = 1; SMU.actions.keyMove.x = Math.random() - 0.5; SMU.actions.run = Math.random() < 0.3; }, [x, z]);
    for (let k = 0; k < 8; k++) { await page.evaluate(() => { SMU.player.yaw += 0.6; }); await page.waitForTimeout(1000); }
    await page.evaluate(() => { SMU.actions.keyMove.x = SMU.actions.keyMove.y = 0; SMU.actions.run = false; });
    // pula 5 h de jogo (atravessa dias, garoa, agendas, eventos); mantém o personagem vivo
    await page.evaluate(() => { const s = SMU.game.state; s.time += 300; Object.assign(s.needs, { sede: 70, fome: 70, energia: 70 }); });
    // a cada 4 ciclos: salva, volta ao menu, continua
    if (cycle % 4 === 0) {
      await page.evaluate(() => document.getElementById('btn-opts').click()); await page.waitForTimeout(150);
      await page.evaluate(() => document.getElementById('btn-menu').click()); await page.waitForTimeout(800);
      await page.evaluate(() => document.getElementById('btn-continue').click()); await page.waitForTimeout(800);
    }
    if (cycle % 3 === 0) { await page.evaluate(() => SMU.perf.reset()); await page.waitForTimeout(2500); const r = await sample(); rows.push(r); console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(r)); }
  }
  console.log('ciclos:', cycle, '| save/continuar:', Math.floor(cycle / 4));
  console.log('externas:', ext.length, 'erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
