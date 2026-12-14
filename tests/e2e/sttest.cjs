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
  const st = () => page.evaluate(() => { const s = SMU.game.state, p = SMU.player.pos; return `${s.region} · ${(s.time/60).toFixed(2)}h · fome ${s.needs.fome.toFixed(1)} energia ${s.needs.energia.toFixed(1)} · pos ${p.x.toFixed(1)},${p.y.toFixed(2)},${p.z.toFixed(1)} · "${document.getElementById('place').textContent}" · ação "${document.getElementById('action').hidden ? '' : document.getElementById('action').textContent}"`; });
  // anda até cada ponto (teclado virtual), com tempo limite
  async function walk(pts, label) {
    for (const [x, z] of pts) {
      const ok = await page.evaluate(async ([x, z]) => {
        const P = SMU.player, A = SMU.actions; const t0 = performance.now();
        while (performance.now() - t0 < 25000) {
          const dx = x - P.pos.x, dz = z - P.pos.z;
          if (Math.hypot(dx, dz) < 0.6) { A.keyMove.y = 0; return true; }
          P.yaw = Math.atan2(-dx, -dz); P.pitch = 0; A.keyMove.y = 1;
          await new Promise((r) => setTimeout(r, 50));
        }
        A.keyMove.y = 0; return false;
      }, [x, z]);
      if (!ok) { console.log(`  ${label}: NÃO chegou em ${x},${z}:`, await st()); return false; }
    }
    console.log(`  ${label}: ok →`, await st());
    return true;
  }
  const fps = (secs = 5) => page.evaluate((secs) => new Promise((res) => { let n = 0; const t0 = performance.now(); const y0 = SMU.player.yaw;
    function f(t) { n++; SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8; if (t - t0 < secs * 1000) requestAnimationFrame(f); else res(`${(n / ((t - t0) / 1000)).toFixed(1)} fps · calls ${SMU.renderer.info.render.calls} · tris ${SMU.renderer.info.render.triangles}`); }
    requestAnimationFrame(f); }), secs);
  const shot = (n) => page.screenshot({ path: `st-${W}-${n}.png` });

  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  // Lapa: sobe a escadaria andando até a ladeira nova
  await page.evaluate(() => Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: -10 }));
  if (!await walk([[0, -30], [10.75, -33], [10.75, -38.6]], 'Lapa escadaria→ladeira')) process.exitCode = 1;
  await page.evaluate(() => { SMU.player.yaw = 0; }); await page.waitForTimeout(400);
  console.log('portal Lapa:', await st()); await shot('lapa-ladeira');
  await page.tap('#action'); await page.waitForTimeout(3300);
  console.log('chegou:', await st()); await shot('chegada');
  // Santa Teresa a pé: escadinhas → largo (contorna o bonde) → feirinha → ladeira → mirante
  await walk([[-22, 0], [-14, 3]], 'escadinhas→largo'); await page.evaluate(() => { SMU.player.yaw = -Math.PI / 2 + 0.3; }); await page.waitForTimeout(300); await shot('largo');
  await walk([[0, 4], [9.5, -5.2]], 'largo→chafariz'); await page.evaluate(() => { SMU.player.yaw = 0.1; }); await page.waitForTimeout(400);
  console.log('chafariz:', await st());
  await walk([[0, 14], [-2, 18.3]], 'largo→feirinha'); await page.evaluate(() => { SMU.player.yaw = Math.PI; }); await page.waitForTimeout(300); await shot('feirinha');
  await walk([[10, 6], [19, 0], [21, 0]], 'feirinha→pé da ladeira'); await page.evaluate(() => { SMU.player.yaw = -Math.PI / 2; }); await page.waitForTimeout(300); await shot('ladeira');
  await walk([[51, 0], [60, 0], [68.2, 0]], 'ladeira→mirante'); await page.evaluate(() => { SMU.player.yaw = -Math.PI / 2; }); await page.waitForTimeout(400);
  console.log('mirante:', await st()); await shot('mirante');
  await page.evaluate(() => { SMU.player.yaw = Math.PI / 2; }); await page.waitForTimeout(300); await shot('mirante-volta');
  console.log('FPS mirante (girando):', await fps(5));
  await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 0, y: 2.0, z: 5 }); }); await page.waitForTimeout(400);
  console.log('FPS largo (girando):', await fps(5));
  // Volta para a Lapa pelas escadinhas
  await walk([[-22, 0], [-33.5, 0]], 'largo→escadinhas'); await page.evaluate(() => { SMU.player.yaw = Math.PI / 2; }); await page.waitForTimeout(400);
  console.log('portal ST:', await st());
  await page.tap('#action'); await page.waitForTimeout(3300);
  console.log('voltou:', await st()); await shot('voltou-lapa');
  await page.evaluate(() => Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 2 })); await page.waitForTimeout(400);
  console.log('FPS praça Lapa (girando):', await fps(5));
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
