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
  const OLD = fs.readFileSync(path.join(ROOT, 'tests/fixtures/save-etapa9.json'), 'utf8');
  await page.addInitScript((old) => { if (!sessionStorage.getItem('injetado')) { localStorage.setItem('somaisum.save.v1', old); sessionStorage.setItem('injetado', '1'); } }, OLD);
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  const st = () => page.evaluate(() => { const s = SMU.game.state, p = SMU.player.pos; return `${s.region} · ${(s.time / 60).toFixed(2)}h · pos ${p.x.toFixed(1)},${p.z.toFixed(1)} · inv ${s.inventory.items.map((i) => i.id + '×' + i.qty).join(',')}`; });
  const fail = (m) => { errors.push('FALHA: ' + m); };
  const info = await page.evaluate(() => ({ dis: document.getElementById('btn-continue').disabled, txt: document.getElementById('save-info').textContent }));
  console.log('menu:', JSON.stringify(info));
  if (info.dis) fail('Continuar desabilitado com save da etapa 9');
  await page.tap('#btn-continue'); await page.waitForTimeout(1200);
  console.log('carregou:', await st());
  const s0 = await page.evaluate(() => ({ r: SMU.game.state.region, t: SMU.game.state.time, n: Object.keys(SMU.game.state.npcs).length, catador: !!SMU.game.state.npcs.catador, step: SMU.game.state.missions.noite.step }));
  if (s0.r !== 'lapa' || Math.abs(s0.t - 2310) > 5 || s0.n !== 7 || !s0.catador || s0.step !== 'cida') fail('estado carregado diferente do esperado: ' + JSON.stringify(s0));
  // anda um pouco (controles respondem) e vê os NPCs da Lapa
  await page.evaluate(async () => { SMU.actions.keyMove.y = 1; await new Promise((r) => setTimeout(r, 1200)); SMU.actions.keyMove.y = 0; });
  console.log('andou:', await st(), '| NPCs:', await page.evaluate(() => SMU.game.sim.list.map((e) => e.id + '@' + e.s.spot).join(' ')));
  // sobe para Santa Teresa pela ladeira e salva pelo menu
  await page.evaluate(() => { Object.assign(SMU.player.pos, { x: 10.75, y: 7.97, z: -38.6 }); SMU.player.yaw = 0; });
  await page.waitForTimeout(500); await page.tap('#action'); await page.waitForTimeout(3300);
  console.log('viajou:', await st());
  await page.tap('#btn-opts'); await page.waitForTimeout(300); await page.tap('#btn-menu'); await page.waitForTimeout(800);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('somaisum.save.v1')));
  console.log('salvo de novo:', saved.state.region, saved.place, '| campos:', Object.keys(saved.state).sort().join(','));
  if (saved.state.region !== 'santaTeresa') fail('save novo não guardou a região');
  // recarrega a página: continua em Santa Teresa
  await page.reload(); await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-continue'); await page.waitForTimeout(1200);
  console.log('recarregou:', await st());
  if (await page.evaluate(() => SMU.game.state.region) !== 'santaTeresa') fail('não voltou em Santa Teresa');
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
