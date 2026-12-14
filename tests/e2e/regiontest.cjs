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
  console.log('início:', await st(), '|', await mem());
  // Vai até o ponto de ônibus na Lapa, de frente para ele
  await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 26.5, y: 0.15, z: 18.6 }); SMU.player.yaw = Math.PI; });
  await page.waitForTimeout(700);
  console.log('no ponto:', await st());
  await page.screenshot({ path: `r-${W}-ponto-lapa.png` });
  const t0 = await page.evaluate(() => SMU.game.state.time);
  await page.tap('#action'); await page.waitForTimeout(900);
  await page.screenshot({ path: `r-${W}-viagem.png` });
  await page.waitForTimeout(2500);
  console.log('chegou:', await st(), '| min de jogo', (await page.evaluate(() => SMU.game.state.time) - t0).toFixed(1), '|', await mem());
  await page.screenshot({ path: `r-${W}-meier.png` });
  await page.evaluate(() => { SMU.player.yaw = Math.PI / 2; }); await page.waitForTimeout(500);
  await page.screenshot({ path: `r-${W}-meier-rua.png` });
  // Save no Méier, volta ao menu, recarrega, continua
  await page.evaluate(() => document.getElementById('btn-opts').click()); await page.tap('#btn-menu'); await page.waitForTimeout(500);
  console.log('menu: região montada', await page.evaluate(() => SMU.world.id), '| save', await page.evaluate(() => document.getElementById('save-info').textContent), '|', await mem());
  await page.reload(); await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-continue'); await page.waitForTimeout(800);
  console.log('continuou:', await st());
  // Desmaio no Méier: acorda na calçada do Méier
  // Volta para a Lapa pelo ponto do Méier
  await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 5.0 }); SMU.player.yaw = Math.PI; }); await page.waitForTimeout(700);
  console.log('ponto Méier:', await st());
  await page.tap('#action'); await page.waitForTimeout(3400);
  console.log('voltou:', await st(), '|', await mem());
  console.log('NPCs:', await page.evaluate(() => SMU.game.sim.list.map((e) => `${e.id}@${e.s.spot}`).join(' ')));
  // 10 viagens ida e volta: memória estável?
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => { const g = SMU.game; const p = g.world.pois.find((q) => q.type === 'portal' && (q.to === 'meier' || g.world.id === 'meier')); Object.assign(SMU.player.pos, { x: p.x, y: p.y, z: p.z - 0.5 }); SMU.player.yaw = Math.PI; });
    await page.waitForTimeout(400);
    await page.tap('#action'); await page.waitForTimeout(2900);
  }
  console.log('após 10 viagens:', await st(), '|', await mem(), '| heap', await page.evaluate(() => (performance.memory?.usedJSHeapSize / 1e6 || 0).toFixed(1)), 'MB');
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
