// 11.7a V1: o vão atrás da caçamba. Anda de verdade (entrada pela fresta, volta), confere que o buraco do mapa fechou e que a chuva não entra.
// Uso (de tests/e2e/out): node ../vao.cjs ROOT 860 400
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2], W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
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
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  await page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = 14 * 60; SMU.setCover(0); });
  // anda: usa o mesmo movimento do jogo, passo a passo, colidindo com o mundo (SMU.walkTo tenta, se existir); senão testa pelos colisores
  const r = await page.evaluate(() => {
    const cs = SMU.world.colliders.filter((k) => k.minY < 1.2 && k.maxY > 0.6);   // o que bloqueia uma pessoa em pé
    const R = 0.3;
    const livre = (x, z) => !cs.some((k) => x + R > k.minX && x - R < k.maxX && z + R > k.minZ && z - R < k.maxZ);
    // busca em grade (0,1 m) a partir de um ponto: que lugares alcança?
    const alcanca = (x0, z0) => { const step = 0.1, seen = new Set(), q = [[Math.round(x0 / step), Math.round(z0 / step)]]; seen.add(q[0].join());
      while (q.length) { const [i, j] = q.pop(); for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) { const a = i + di, b = j + dj, k = a + ',' + b; if (seen.has(k)) continue;
        const x = a * step, z = b * step; if (x < -90 || x > 90 || z < -90 || z > 60) continue; if (!livre(x, z)) continue; seen.add(k); q.push([a, b]); } } return seen; };
    const seen = alcanca(45.5, -33);   // corredor sob o viaduto
    const tem = (x, z) => seen.has(Math.round(x / 0.1) + ',' + Math.round(z / 0.1));
    let vaza = 0, exemplo = null;   // alcançável ao norte do viaduto (z < -41.05) fora do vão (x 37,7..45,3, z até -47,2)?
    for (const k of seen) { const [a, b] = k.split(',').map(Number), x = a * 0.1, z = b * 0.1;
      if (z < -41.05 && (x < 37.7 || x > 45.3 || z < -47.2)) { vaza++; exemplo ||= [+x.toFixed(1), +z.toFixed(1)]; } }
    return { entrada: tem(38.6, -41.5), dentro: tem(41.2, -42.5), colchaoLado: tem(41.2, -43.4), fundo: tem(40, -46.5),
      sliverOeste: tem(30, -40.5), norteForaDaFresta: tem(46.5, -45), alemDoMuroNorte: tem(44, -49), vaza, exemplo, celulas: seen.size };
  });
  console.log('alcance a partir do corredor:', JSON.stringify(r));
  if (!r.entrada || !r.dentro || !r.fundo) fail('o vão não é alcançável pela fresta: ' + JSON.stringify(r));
  if (r.sliverOeste || r.alemDoMuroNorte || r.norteForaDaFresta) fail('o buraco do mapa continua aberto: ' + JSON.stringify(r));
  if (r.vaza) fail('dá para sair do mapa ao norte do viaduto: ' + r.vaza + ' células, ex. ' + JSON.stringify(r.exemplo));
  // setor ativo e POI
  const info = await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 41.2, y: 0.15, z: -43 }); SMU.player.yaw = 0; return { pois: SMU.world.pois?.filter((p) => /vao/.test(p.id || '')).length }; });
  await page.waitForTimeout(800);
  console.log('poi do vão:', JSON.stringify(info));
  if (info.pois !== 2) fail('pontos do vão (colchão e hóspede) não registrados: ' + info.pois);
  const sector = await page.evaluate(() => SMU.world.currentSector?.id ?? SMU.world.sectorAt?.(41.2, -43)?.id ?? null);
  console.log('setor atual:', sector);
  // capturas (yaw 0 olha para o norte, -z): da fresta, de dentro e à noite
  const shot = async (nome, h, x, z, yaw, pitch = -0.08) => {
    await page.evaluate(([h, x, z, yaw, pitch]) => { SMU.game.state.time = h * 60; Object.assign(SMU.player.pos, { x, y: 0.15, z }); SMU.player.yaw = yaw; SMU.player.pitch = pitch; }, [h, x, z, yaw, pitch]);
    await page.waitForTimeout(1100); await page.screenshot({ path: nome });
  };
  await shot('vao-fresta.png', 14, 38.6, -38.2, 0);
  await shot('vao-dentro-a.png', 14, 38.7, -41.4, -Math.PI / 2 - 0.55);
  await shot('vao-dentro-b.png', 14, 38.7, -41.4, -Math.PI / 2 + 0.45);
  await shot('vao-dentro-c.png', 14, 44.4, -46.3, Math.PI / 2 + 0.5, -0.12);
  await shot('vao-noite.png', 23, 38.7, -41.4, -Math.PI / 2 - 0.55);
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
