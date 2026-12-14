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
  // Olha para um astro a partir do meio da praça (céu aberto)
  const look = async (min, dir, name) => {
    await page.evaluate(([min, yaw, pitch]) => { SMU.game.state.time = min; Object.assign(SMU.player.pos, { x: 0, y: 0.15, z: 0 }); SMU.player.yaw = yaw; SMU.player.pitch = pitch; },
      [min, Math.atan2(-dir[0], -dir[2]), Math.min(1.35, Math.asin(dir[1]) * 0.85)]);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `sky-${name}.png` });
  };
  for (const h of [7, 12, 17.3]) await look(1440 + h * 60, C.sunDir(1440 + h * 60), `sol-${h}`);
  // Noites com fases diferentes: procura o dia em que cada fase está mais perto, à hora em que a Lua está mais alta
  for (const [alvo, nome] of [[0.5, 'cheia'], [0.25, 'quarto-crescente'], [0.12, 'crescente'], [0.75, 'quarto-minguante']]) {
    let best = null;
    for (let m = 1440; m < 32 * 1440; m += 30) {
      const mo = C.moonAt(m); const h = (m / 60) % 24;
      if (!(h >= 20.5 || h < 4.5) || mo.dir[1] < 0.35) continue;
      const d = Math.abs(mo.phase - alvo);
      if (!best || d < best.d - 0.004 || (Math.abs(d - best.d) < 0.004 && mo.dir[1] > best.mo.dir[1])) best = { m, d, mo };
    }
    if (!best) { console.log('sem noite com Lua alta para', nome); continue; }
    await look(best.m, best.mo.dir, `lua-${nome}`);
    console.log(`Lua ${nome}: dia ${Math.floor(best.m / 1440) + 1} ${((best.m / 60) % 24).toFixed(1)}h · fase ${best.mo.phase.toFixed(2)} (${best.mo.name}) · iluminada ${(best.mo.illum * 100).toFixed(0)}%`);
  }
  // Estrelas: Lua nova, meia-noite, olhando para cima
  let nova = 1440; for (let d = 1; d < 31; d++) if (C.moonAt(d * 1440).illum < C.moonAt(nova).illum) nova = d * 1440;
  await look(nova + 23.5 * 60, [0.3, 0.8, -0.5], 'estrelas-lua-nova');
  // FPS olhando o céu (pior caso: muito céu na tela) e a cena normal
  await page.evaluate(() => { SMU.game.state.time = 1440 * 3 + 12 * 60; SMU.player.pitch = 0.9; });
  console.log('FPS olhando o céu (meio-dia):', await fps());
  await page.evaluate(() => { SMU.player.pitch = 0.05; });
  console.log('FPS praça (meio-dia):', await fps());
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
