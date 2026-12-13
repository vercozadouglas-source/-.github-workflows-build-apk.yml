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
  const D = 1440;                      // dia 2 começa em 1440
  await page.evaluate(() => { window.__msgs = []; new MutationObserver(() => window.__msgs.push(document.getElementById('msg').textContent)).observe(document.getElementById('msg'), { childList: true, characterData: true, subtree: true }); });
  const msgs = () => page.evaluate(() => window.__msgs.join(' | '));
  const place = (x, y, z, yaw = 0, pitch = 0.1) => page.evaluate(([x, y, z, yaw, pitch]) => { Object.assign(SMU.player.pos, { x, y, z }); SMU.player.vel.x = SMU.player.vel.z = 0; SMU.player.yaw = yaw; SMU.player.pitch = pitch; }, [x, y, z, yaw, pitch]);
  // Chuva marcada para 11h10-12h40 do dia 2 (como se tivesse sido sorteada às 5h)
  await page.evaluate((D) => { const s = SMU.game.state; s.events.clima[2] = { tipo: 'chuva', ini: 670, fim: 760 }; s.time = D + 10 * 60 + 15; s.needs.sede = s.needs.fome = 95; }, D);
  await place(0, 0.15, 0);
  await page.waitForTimeout(1500);
  await page.evaluate((D) => { SMU.game.state.time = D + 11 * 60 + 5; }, D);
  await page.waitForTimeout(9000);                 // 11h05 → ~11h18: começa
  // Energia por minuto de jogo: praça aberta × debaixo do viaduto
  const rate = async (x, y, z) => {
    await place(x, y, z);
    await page.waitForTimeout(300);
    const a = await page.evaluate(() => ({ e: SMU.game.state.needs.energia, t: SMU.game.state.time }));
    await page.waitForTimeout(5000);
    const b = await page.evaluate(() => ({ e: SMU.game.state.needs.energia, t: SMU.game.state.time }));
    return (a.e - b.e) / ((b.t - a.t) / 60);         // energia por hora de jogo
  };
  await page.evaluate(() => { SMU.game.state.needs.energia = 80; });
  const aberto = await rate(0, 0.15, 0), viaduto = await rate(44, 0.15, -16);
  console.log(`energia por hora: praça ${aberto.toFixed(2)} · sob o viaduto ${viaduto.toFixed(2)} · razão ${(aberto / viaduto).toFixed(2)}`);
  if (!(aberto / viaduto > 1.35 && aberto / viaduto < 1.65)) errors.push('razão de cansaço fora do esperado');
  const covers = await page.evaluate(() => SMU.world.covers.length);
  console.log('áreas cobertas na Lapa:', covers);
  // Visual: rua na chuva, céu, debaixo do viaduto
  await place(0, 0.15, 0, 0.6, 0.35); await page.waitForTimeout(500); await page.screenshot({ path: 'chuva-praca.png' });
  await place(0, 0.15, 6, Math.PI, 0.02); await page.waitForTimeout(500); await page.screenshot({ path: 'chuva-praca-rua.png' });
  await place(44, 0.15, -16, Math.PI / 2, 0.05); await page.waitForTimeout(500); await page.screenshot({ path: 'chuva-viaduto.png' });
  await place(0, 0.15, 0, 0, 0.05);
  await page.evaluate(() => { SMU.setRain(0); SMU.setCover(0.3); });
  console.log('FPS praça sem chuva (visual forçado):', await fps());
  await page.evaluate(() => { SMU.setRain(null); SMU.setCover(null); });
  await place(0, 0.15, 0, 0, 0.05);
  console.log('FPS praça na chuva (medio):', await fps());
  // Fim
  await page.evaluate((D) => { SMU.game.state.time = D + 12 * 60 + 58; }, D);
  await page.waitForTimeout(3000);
  const log = await page.evaluate(() => [...new Set(window.__msgs)].filter((x) => /chuv|chov/i.test(x)));
  console.log('mensagens do clima, em ordem:\n  ' + log.join('\n  '));
  const iA = log.findIndex((x) => /Vai chover/.test(x)), iI = log.findIndex((x) => /Começou a chover/.test(x)), iF = log.findIndex((x) => /A chuva passou/.test(x));
  if (!(iA >= 0 && iI > iA && iF > iI)) errors.push('avisos fora de ordem ou faltando (aviso → começo → fim)');
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
