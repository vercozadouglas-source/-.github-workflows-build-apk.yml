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
  const C = await import(path.join(ROOT, 'src/world/celestial.js'));
  const fps = (secs = 4) => page.evaluate((secs) => new Promise((res) => { let n = 0; const t0 = performance.now(); const y0 = SMU.player.yaw;
    function f(t) { n++; SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8; if (t - t0 < secs * 1000) requestAnimationFrame(f); else res(`${(n / ((t - t0) / 1000)).toFixed(1)} fps · calls ${SMU.renderer.info.render.calls}`); }
    requestAnimationFrame(f); }), secs);
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const shot = async (min, cover, yaw, pitch, name) => {
    await page.evaluate(([min, cover, yaw, pitch]) => { SMU.game.state.time = min; SMU.setCover(cover); Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 0 }); SMU.player.yaw = yaw; SMU.player.pitch = pitch; },
      [min, cover, yaw, pitch]);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `nuvens-${name}.png` });
  };
  const D = 1440 * 2;
  await shot(D + 11 * 60, 0.15, 0.6, 0.55, 'meio-dia-pouca');
  await shot(D + 11 * 60, 0.45, 0.6, 0.55, 'meio-dia-media');
  await shot(D + 11 * 60, 0.95, 0.6, 0.35, 'meio-dia-fechado');
  await shot(D + 11 * 60, 0.95, 0.6, 0.02, 'meio-dia-fechado-rua');
  const sd = C.sunDir(D + 17.4 * 60);
  await shot(D + 17.4 * 60, 0.45, Math.atan2(-sd[0], -sd[2]), 0.3, 'entardecer');
  await shot(D + 23 * 60, 0.45, 0.6, 0.6, 'noite-media');
  await shot(D + 23 * 60, 0.9, 0.6, 0.6, 'noite-fechado');
  // Movimento: mesma vista 20 min de jogo depois tem que mudar
  const px = () => page.screenshot().then(b => b.length);
  await page.evaluate(() => { SMU.game.state.time = 1440 * 2 + 10 * 60; SMU.setCover(0.45); SMU.player.pitch = 0.7; });
  await page.waitForTimeout(400); const a = await page.screenshot();
  await page.evaluate(() => { SMU.game.state.time += 20; });
  await page.waitForTimeout(400); const b = await page.screenshot();
  console.log('nuvens andam:', !a.equals(b));
  if (a.equals(b)) errors.push('nuvens paradas');
  // Cobertura automática (sem forçar) e garoa da 1ª noite: céu fecha antes das 22h
  // Dia 2 limpo de propósito: o sorteio do clima (11.2b) podia cair nublado/chuva e o céu das 8h não abria (teste instável).
  await page.evaluate(() => { SMU.setCover(null); SMU.game.state.events.clima ||= {}; SMU.game.state.events.clima[2] = { tipo: 'limpo' }; });
  const cov = [];
  for (const h of [8, 14, 19.2, 21, 22.5, 3 + 24, 8 + 24]) {
    await page.evaluate((h) => { SMU.game.state.time = h * 60; }, h);
    await page.waitForTimeout(250);                    // eventos rodam (a garoa da noite é sorteada às 19h)
    cov.push(h + 'h ' + (await page.evaluate(() => SMU.cover)).toFixed(2));
  }
  console.log('cobertura dia 1 (garoa na 1ª noite):', cov.join(' · '));
  if (!(parseFloat(cov[4].split(' ')[1]) >= 0.85 && parseFloat(cov[6].split(' ')[1]) < 0.7)) errors.push('céu não fechou na garoa ou não abriu de manhã');
  // FPS: muito céu na tela, com nuvens, nas qualidades médio e baixo
  for (const q of ['medio', 'baixo']) {
    await page.evaluate((q) => { SMU.setQuality(q, false); SMU.game.state.time = 1440 * 3 + 12 * 60; SMU.setCover(0.5); SMU.player.pitch = 0.9; }, q);
    console.log(`FPS olhando o céu com nuvens (${q}):`, await fps());
  }
  await page.evaluate(() => { SMU.setQuality('medio', false); SMU.setCover(0); SMU.player.pitch = 0.9; });
  console.log('FPS olhando o céu sem nuvens (medio):', await fps());
  await page.evaluate(() => { SMU.setCover(0); SMU.player.pitch = 0.05; });
  console.log('FPS praça sem nuvens (medio):', await fps());
  await page.evaluate(() => { SMU.setCover(0.5); SMU.player.pitch = 0.05; });
  console.log('FPS praça com nuvens (medio):', await fps());
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
