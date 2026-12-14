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
  // 11.10: reaparecimento por zona. Pega a manga, ela volta em outro lugar; perto do jogador ou na chuva, espera.
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  const faceFrom = (x, z, tx, tz, y = 0.15) => page.evaluate(([x, z, tx, tz, y]) => { const p = SMU.player; Object.assign(p.pos, { x, y, z }); p.vel.x = p.vel.z = 0; p.onGround = true; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.6; }, [x, z, tx, tz, y]);
  const action = () => page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? '' : a.textContent; });
  const W_ = () => page.evaluate(() => { const w = SMU.game.state.world; return { t: SMU.game.state.time, at: w.pickups['manga-1'], lugar: w.lugar?.['manga-1'] ?? 0, zonas: w.zonas }; });
  const P = await page.evaluate(() => SMU.world.pickups.find((p) => p.id === 'manga-1'));
  const spots = [[P.x, P.y, P.z], ...P.spots];
  await page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 6; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = 1440 + 10 * 60; }); await page.waitForTimeout(300);

  // 1) Pega no lugar original
  await faceFrom(P.x, P.z + 1.2, P.x, P.z); await page.waitForTimeout(500);
  const a1 = await action(); console.log('botão na manga:', a1);
  if (!/manga/i.test(a1)) fail('manga não está pegável no lugar original');
  await page.tap('#action'); await page.waitForTimeout(400);
  let w = await W_(); console.log('pegou: volta em', ((w.at - w.t) / 60).toFixed(1), 'h · lugar', w.lugar, '· zonas', JSON.stringify(w.zonas));
  if (!(w.at > w.t) || !w.zonas) fail('não marcou a volta');
  const S = spots[w.lugar];

  // 2) Prestes a voltar, com o jogador do lado do lugar novo: adia
  await page.evaluate(() => { const s = SMU.game.state; s.time = s.world.pickups['manga-1'] - 2; }); 
  await faceFrom(S[0] + 2, S[2], S[0], S[2]); await page.waitForTimeout(2500);
  w = await W_(); console.log('perto: falta', (w.at - w.t).toFixed(1), 'min');
  if (!(w.at > w.t)) fail('brotou na frente do jogador');

  // 3) Chuva: pausa mesmo longe
  await page.evaluate(() => { const s = SMU.game.state; s.time = s.world.pickups['manga-1'] - 2; const m = s.time % 1440; s.events.clima[Math.floor(s.time / 1440) + 1] = { tipo: 'chuva', ini: m - 90, fim: m + 120 }; });
  await faceFrom(30, 20, 30, 10); await page.waitForTimeout(2500);
  w = await W_(); console.log('chuva: falta', (w.at - w.t).toFixed(1), 'min');
  if (!(w.at - w.t > 10)) fail('não pausou na chuva');

  // 4) Seco e longe: volta, no lugar sorteado, e dá para pegar lá
  await page.evaluate(() => { const s = SMU.game.state; for (let d = 1; d <= 6; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = s.world.pickups['manga-1'] - 1; });
  await page.waitForTimeout(3000);
  w = await W_(); console.log('seco e longe: disponível', !(w.at > w.t));
  if (w.at > w.t) fail('não voltou');
  await faceFrom(S[0], S[2] + 1.2, S[0], S[2], S[1]); await page.waitForTimeout(600);
  const a4 = await action(); console.log('botão no lugar novo', JSON.stringify(S), ':', a4);
  if (!/manga/i.test(a4)) fail('manga não está pegável no lugar novo');
  await page.screenshot({ path: `r-${W}-lugar-novo.png` });
  if (w.lugar !== 0) {
    await faceFrom(P.x, P.z + 1.2, P.x, P.z); await page.waitForTimeout(600);
    const a5 = await action(); console.log('botão no lugar antigo:', a5 || '(nada)');
    if (/manga/i.test(a5)) fail('manga pegável no lugar antigo também');
  }
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
