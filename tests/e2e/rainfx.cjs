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
  const place = (x, y, z, yaw = 0, pitch = 0.1) => page.evaluate(([x, y, z, yaw, pitch]) => { Object.assign(SMU.player.pos, { x, y, z }); SMU.player.vel.x = SMU.player.vel.z = 0; SMU.player.yaw = yaw; SMU.player.pitch = pitch; }, [x, y, z, yaw, pitch]);
  const set = (min, precip) => page.evaluate(([min, p]) => { SMU.game.state.time = min; SMU.setPrecip(p); SMU.setCover(p && p.kind ? (p.kind === 'chuva' ? 0.95 : 0.88) : null); }, [min, precip]);
  const drops = () => page.evaluate(() => { const r = SMU.world.rain.mesh; return r.visible ? r.geometry.drawRange.count / 2 : 0; });
  await page.evaluate(() => SMU.game.state.needs.sede = SMU.game.state.needs.fome = 95);
  const CH = { kind: 'chuva', k: 1 }, GA = { kind: 'garoa', k: 1 };
  await set(D + 12 * 60, CH); await place(0, 0.15, 6, Math.PI, 0.05); await page.waitForTimeout(500);
  console.log('gotas (chuva, médio):', await drops());
  await page.screenshot({ path: 'gotas-chuva-praca.png' });
  await place(0, 0.15, 0, 0.6, 0.35); await page.waitForTimeout(400); await page.screenshot({ path: 'gotas-chuva-ceu.png' });
  await place(44, 0.15, -16, Math.PI / 2, 0.15); await page.waitForTimeout(400); await page.screenshot({ path: 'gotas-chuva-viaduto.png' });
  await set(D + 23 * 60, GA); await place(0, 0.15, 6, Math.PI, 0.05); await page.waitForTimeout(500);
  console.log('gotas (garoa, médio):', await drops());
  await page.screenshot({ path: 'gotas-garoa-noite.png' });
  await set(D + 9 * 60, GA); await page.waitForTimeout(400); await page.screenshot({ path: 'gotas-garoa-dia.png' });   // garoa forçada de dia, só para comparar com a chuva
  // Chão molhado: cor do calçamento seco × molhado
  const pav = () => page.evaluate(() => SMU.world.mats.pavement.color.getHexString());
  await set(D + 12 * 60, CH); await page.waitForTimeout(300); const molhado = await pav();
  await set(D + 9 * 60, null); await page.evaluate(() => SMU.setPrecip({ kind: null, k: 0 })); await page.waitForTimeout(300); const seco = await pav();
  console.log('calçamento seco', seco, '× molhado', molhado);
  if (seco === molhado) errors.push('chão não escureceu na chuva');
  // Qualidade e opção: baixo não desenha; opção desliga; clima continua
  const fpsAt = async (label) => { await set(D + 12 * 60, CH); await place(0, 0.15, 0, 0, 0.05); console.log(label, await fps()); };
  await fpsAt('FPS praça com gotas (medio):');
  await page.evaluate(() => { SMU.settings.rainFx = false; SMU.world.rain.setBudget(0); });
  await fpsAt('FPS praça sem gotas (medio, mesma chuva):');
  await page.evaluate(() => { SMU.settings.rainFx = true; SMU.setQuality('alto', false); });
  await fpsAt('FPS praça com gotas (alto):');
  console.log('gotas (alto):', await drops());
  await page.evaluate(() => SMU.setQuality('baixo', false));
  await set(D + 12 * 60, CH); await page.waitForTimeout(300);
  const nBaixo = await drops();
  console.log('gotas (baixo):', nBaixo);
  if (nBaixo !== 0) errors.push('qualidade baixa ainda desenha gotas');
  await page.evaluate(() => SMU.setQuality('medio', false));
  await page.evaluate(() => SMU.setPrecip(null));
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
