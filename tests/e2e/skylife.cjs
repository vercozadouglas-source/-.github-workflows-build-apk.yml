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
  const D = 1440;
  await page.evaluate(() => { SMU.game.state.needs.sede = SMU.game.state.needs.fome = 95; Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 0 }); });
  // Aponta a câmera para um ponto do mundo
  const aim = (p) => page.evaluate((p) => { const c = SMU.player.pos, dx = p.x - c.x, dz = p.z - c.z, dy = p.y - (c.y + 1.6);
    SMU.player.yaw = Math.atan2(-dx, -dz); SMU.player.pitch = Math.min(1.4, Math.atan2(dy, Math.hypot(dx, dz))); }, p);
  const flockPos = () => page.evaluate(() => { const u = SMU.world.skyLife.group.children[0].material.uniforms; const t = u.uT.value;
    return { x: u.uStart.value.x + u.uVel.value.x * t, y: u.uStart.value.y + u.uVel.value.y * t, z: u.uStart.value.z + u.uVel.value.z * t }; });
  const spawn = (k) => page.evaluate((k) => SMU.world.skyLife.spawn(k, SMU.player.pos.clone ? SMU.player.pos.clone() : new (SMU.world.scene.position.constructor)(SMU.player.pos.x, SMU.player.pos.y, SMU.player.pos.z)), k);
  const active = () => page.evaluate(() => SMU.world.skyLife.active);
  for (const [h, k, extra] of [[7, 'passagem', 6], [12, 'urubus', 14], [17.6, 'passagem', 7]]) {
    await page.evaluate((m) => { SMU.game.state.time = m; SMU.setCover(0.2); }, D + h * 60);
    await spawn(k); await page.waitForTimeout(extra * 1000);
    const a = await active();
    console.log(`${h}h ${k}:`, JSON.stringify(a));
    if (a.passaros !== k || a.aves < 2) errors.push(`${k} não apareceu`);
    await aim(await flockPos()); await page.waitForTimeout(250);
    await page.screenshot({ path: `ceu-${k}-${h}.png` });
  }
  // Avião de dia e de noite
  for (const h of [11, 22]) {
    await page.evaluate((m) => { SMU.game.state.time = m; SMU.setCover(0.2); }, D + h * 60);
    await page.waitForTimeout(300);
    await spawn('aviao'); await page.waitForTimeout(12000);
    const p = await page.evaluate(() => { const j = SMU.world.skyLife.group.children[1]; return { x: j.position.x, y: j.position.y, z: j.position.z }; });
    console.log(`${h}h avião:`, JSON.stringify(await active()), 'a', Math.round(Math.hypot(p.x, p.z)), 'm, altura', Math.round(p.y), 'm');
    await aim(p); await page.waitForTimeout(250);
    await page.screenshot({ path: `ceu-aviao-${h}.png` });
  }
  // Raridade de verdade: 90 s reais de dia sem forçar nada
  await page.evaluate((m) => { SMU.game.state.time = m; SMU.setCover(null); }, D + 7 * 60);
  const log = await page.evaluate(() => new Promise((res) => { const seen = []; let last = ''; const t0 = performance.now();
    const f = () => { const a = SMU.world.skyLife.active, s = (a.passaros || '-') + '/' + (a.aviao ? 'aviao' : '-'); if (s !== last) { seen.push(((performance.now() - t0) / 1000).toFixed(0) + 's ' + s); last = s; }
      if (performance.now() - t0 < 90000) requestAnimationFrame(f); else res(seen); }; requestAnimationFrame(f); }));
  console.log('90 s sem forçar (7h):', log.join(' · '));
  // FPS com bando + avião no céu, olhando para cima
  await page.evaluate((m) => { SMU.game.state.time = m; }, D + 12 * 60);
  await spawn('passagem'); await spawn('aviao'); await page.waitForTimeout(3000);
  await aim(await flockPos());
  await page.evaluate(() => { SMU.player.yaw = 0.4; SMU.player.pitch = 0.5; });
  console.log('FPS com pássaros e avião (medio):', await fps());
  await page.evaluate(() => { SMU.world.skyLife.clear(); SMU.player.yaw = 0.4; SMU.player.pitch = 0.5; });
  console.log('FPS sem nada no céu (medio, mesma vista):', await fps());
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
