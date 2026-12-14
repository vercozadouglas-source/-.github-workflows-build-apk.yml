// 11.6 P5: custo da multidão. Mesma cena (Lapa e Santa Teresa, 12h, jogador no ponto de entrada), com e sem figurantes/animais
// desenhados (setFigLimits 0/0/0 = sem; preset de qualidade = com), ordem alternada. Emulação SwiftShader, NÃO é celular.
// Mede: FPS parado e girando, tempo de render sem vsync (mediana/p90), custo da simulação (sim.update, ms/chamada) e contagens.
// Uso (de tests/e2e/out): node ../fps-populacao.cjs ROOT 860 400 [qualidade=medio] [rodadas=3]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
const Q = process.argv[5] || 'medio', R = +(process.argv[6] || 3);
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
  await page.evaluate((q) => { SMU.setQuality(q); const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 6; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); }, Q);
  const limites = await page.evaluate(async () => { const m = await import('/src/npc/view/figLimits.js'); const o = { ...m.FIG }; window.__FL = m; window.__FIG0 = o; return o; });
  console.log('limites do preset', Q, JSON.stringify(limites));
  const load = async (reg, cond) => {
    const com = cond !== 'sem';
    const other = reg === 'lapa' ? 'santaTeresa' : 'lapa';
    await page.evaluate(([other, com]) => { const m = window.__FL, o = window.__FIG0; m.setFigLimits(com ? o.dist : 0, com ? o.max : 0, com ? o.animalMax : 0); const s = SMU.game.state; SMU.useRegion(other); s.region = other; }, [other, com]);
    await page.waitForTimeout(400);
    await page.evaluate((reg) => { const s = SMU.game.state; SMU.useRegion(reg); s.region = reg; s.time = 12 * 60; const p = SMU.player; p.vel.x = p.vel.z = 0; p.yaw = 0; p.pitch = -0.05; SMU.game.sim.settle(); }, reg);
    await page.waitForTimeout(1200);
    if (cond === 'pico') await page.evaluate(() => {   // pior caso de tela: todos os figurantes e animais num leque de 3 a 12 m à frente do jogador, sempre visíveis
      const p = SMU.player.pos; let i = 0;
      for (const e of SMU.game.sim.list) { if (!e.profile.kind) continue;
        e.path = []; e.moving = false; e.s.x = p.x + ((i % 6) - 2.5) * 2.2; e.s.z = p.z - 3 - Math.floor(i / 6) * 3; e.s.yaw = Math.PI; i++;
        Object.defineProperty(e, 'hidden', { get: () => false, set: () => {}, configurable: true });
        Object.defineProperty(e, 'moving', { get: () => false, set: () => {}, configurable: true }); }
    });
    await page.waitForTimeout(600);
  };
  const medir = (secs, gira) => page.evaluate(([secs, gira]) => new Promise((res) => {
    const info = SMU.renderer.info; let n = 0, worst = 0, last = performance.now(); const t0 = last, y0 = SMU.player.yaw;
    function f(t) { n++; worst = Math.max(worst, t - last); last = t; if (gira) SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8;
      if (t - t0 < secs * 1000) requestAnimationFrame(f);
      else res({ fps: +(n / ((t - t0) / 1000)).toFixed(1), pior_ms: +worst.toFixed(1), calls: info.render.calls, tris: info.render.triangles }); }
    requestAnimationFrame(f); }), [secs, gira]);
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
  // custo da simulação: 2000 chamadas de sim.update(1/60) (a mesma que o jogo faz por quadro), em ms por chamada
  const simMs = () => page.evaluate(() => { const sim = SMU.game.sim, p = SMU.player.pos; const t0 = performance.now(); for (let i = 0; i < 2000; i++) sim.update(1 / 60, p); return +((performance.now() - t0) / 2000).toFixed(4); });
  const res = {};
  for (const reg of ['lapa', 'santaTeresa']) {
    res[reg] = { sem: [], com: [], pico: [] };
    for (let r = 0; r < R; r++) {
      for (const cond of (r % 2 ? ['pico', 'com', 'sem'] : ['sem', 'com', 'pico'])) {
        await load(reg, cond);
        const st = await page.evaluate(() => SMU.game.npcView.stats());
        const fixo = await medir(4, false), girando = await medir(4, true), render = await renderMs(), sim = await simMs();
        res[reg][cond].push({ fixo, girando, render, sim, st });
        console.log(reg, cond, 'rodada', r + 1, JSON.stringify({ fixo: fixo.fps, girando: girando.fps, render_ms: render, sim_ms: sim }), '· NPCs', st.npcs, '· gente', JSON.stringify(st.figurantes), '· animais', JSON.stringify(st.animais), '· tris NPC', st.triangles);
      }
    }
  }
  const avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  for (const reg of Object.keys(res)) for (const c of ['sem', 'com', 'pico']) {
    const a = res[reg][c], z = a[0];
    console.log('MÉDIA', Q, reg, c, '· fixo', avg(a.map((x) => x.fixo.fps)), 'fps · girando', avg(a.map((x) => x.girando.fps)), 'fps · calls', z.fixo.calls, '· tris da cena', z.fixo.tris, '· tris NPC', z.st.triangles, '· pior quadro', avg(a.map((x) => Math.max(x.fixo.pior_ms, x.girando.pior_ms))), 'ms · render mediana', avg(a.map((x) => x.render.mediana)), 'ms (p90', avg(a.map((x) => x.render.p90)) + ') · sim', avg(a.map((x) => x.sim)), 'ms/update · desenhados', JSON.stringify(z.st.figurantes), JSON.stringify(z.st.animais));
  }
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
