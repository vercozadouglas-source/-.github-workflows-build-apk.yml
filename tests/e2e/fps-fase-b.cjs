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
  // 11.9b B4, portão final da fase B: FPS e contagens com TODOS os NPCs de caixas × corpo procedural, nas duas regiões, mesma cena,
  // ordem alternada (emulação SwiftShader, não é celular). Os 3 NPCs da região ficam em fila a 4 m da câmera (o pior caso de tela).
  // Uso (de tests/e2e/out): node ../fps-fase-b.cjs ROOT 860 400 [qualidade=medio] [rodadas=3]
  const Q = process.argv[5] || 'medio', R = +(process.argv[6] || 3);
  const IDS = ['cida', 'jorge', 'bia', 'tiao', 'neide', 'damiao'];
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  await page.evaluate((q) => { SMU.setQuality(q); const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); s.time = 9 * 60; }, Q);
  const load = async (reg, rig) => {
    const other = reg === 'lapa' ? 'santaTeresa' : 'lapa';
    await page.evaluate(([rig, other, ids]) => { for (const id of ids) SMU.setRig(id, rig); const s = SMU.game.state; SMU.useRegion(other); s.region = other; }, [rig, other, IDS]);
    await page.waitForTimeout(500);
    await page.evaluate((reg) => { const s = SMU.game.state; SMU.useRegion(reg); s.region = reg; }, reg);
    await page.waitForTimeout(900);
  };
  const scene = async () => {   // jogador no ponto de entrada da região; os NPCs em fila 4 m à frente, de frente para a câmera
    await page.evaluate(() => {
      const p = SMU.player; p.vel.x = p.vel.z = 0; p.yaw = 0; p.pitch = -0.05;
      const list = SMU.game.sim.list;
      list.forEach((e, i) => { e.path = []; e.moving = false; e.s.x = p.pos.x + (i - (list.length - 1) / 2) * 1.8; e.s.z = p.pos.z - 4; e.s.yaw = Math.PI; });
    });
    await page.waitForTimeout(700);
  };
  const medir = (secs, gira) => page.evaluate(([secs, gira]) => new Promise((res) => {
    const info = SMU.renderer.info; let n = 0, worst = 0, last = performance.now(); const t0 = last, y0 = SMU.player.yaw;
    function f(t) { n++; worst = Math.max(worst, t - last); last = t; if (gira) SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8;
      if (t - t0 < secs * 1000) requestAnimationFrame(f);
      else res({ fps: +(n / ((t - t0) / 1000)).toFixed(1), pior_ms: +worst.toFixed(1), calls: info.render.calls, tris: info.render.triangles }); }
    requestAnimationFrame(f); }), [secs, gira]);
  // Sem vsync: tempo de render de um quadro (ms), mesma vista, 40 renders seguidos, cada um terminado por uma leitura de 1 pixel (força a espera do rasterizador). Mais sensível que o FPS, que trava em 60.
  // É renderizador de SOFTWARE (SwiftShader): inclui o custo de pele dos vértices na CPU; não representa a GPU de um celular.
  const renderMs = () => page.evaluate(() => new Promise((res) => {
    const r = SMU.renderer, orig = r.render.bind(r); let cap = null;
    r.render = (sc, cam) => { cap = [sc, cam]; return orig(sc, cam); };
    requestAnimationFrame(() => requestAnimationFrame(() => {
      r.render = orig; const gl = r.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = [];
      for (let k = 0; k < 3; k++) { for (let i = 0; i < 10; i++) { orig(...cap); sync(); } }
      for (let i = 0; i < 40; i++) { const t0 = performance.now(); orig(...cap); sync(); t.push(performance.now() - t0); }
      t.sort((a, b) => a - b); res({ mediana: +t[20].toFixed(2), p90: +t[36].toFixed(2) });
    }));
  }));
  const res = {};
  for (const reg of ['lapa', 'santaTeresa']) {
    res[reg] = { boxes: [], procedural: [] };
    for (let r = 0; r < R; r++) {
      for (const rig of (r % 2 ? ['procedural', 'boxes'] : ['boxes', 'procedural'])) {
        await load(reg, rig); await scene();
        const stats = await page.evaluate(() => SMU.game.npcView.stats());
        const fixo = await medir(5, false), girando = await medir(5, true), render = await renderMs();
        res[reg][rig].push({ fixo, girando, render, malhas: stats.meshes, triangulos_npcs: stats.triangles, npcs: stats.npcs });
        console.log(reg, rig, 'rodada', r + 1, JSON.stringify({ fixo: fixo.fps, girando: girando.fps, render_ms: render }), '· NPCs:', stats.npcs, '/', stats.meshes, 'malhas', stats.triangles, 'triângulos');
      }
    }
  }
  const avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  for (const reg of Object.keys(res)) for (const rig of ['boxes', 'procedural']) {
    const a = res[reg][rig];
    console.log('MÉDIA', reg, rig, '· fixo', avg(a.map((x) => x.fixo.fps)), 'fps · girando', avg(a.map((x) => x.girando.fps)), 'fps · calls', a[0].fixo.calls, '· tris da cena', a[0].fixo.tris, '· NPCs', a[0].malhas, 'malhas', a[0].triangulos_npcs, 'tris · pior quadro', avg(a.map((x) => Math.max(x.fixo.pior_ms, x.girando.pior_ms))), 'ms · render sem vsync, mediana', avg(a.map((x) => x.render.mediana)), 'ms (p90', avg(a.map((x) => x.render.p90)) + ')');
  }
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
