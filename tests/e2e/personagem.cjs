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
  // 11.9a P4: o corpo procedural no jogo inteiro: ida e volta de região sem vazar, salvar e continuar, custo do update por quadro.
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  const mem = () => page.evaluate(() => {
    const i = SMU.renderer.info; let skinned = 0, meshes = 0, skeletons = new Set(), cena = new Set();
    SMU.world.scene.traverse((o) => { if (o.geometry) cena.add(o.geometry.uuid); if (o.isMesh) meshes++; if (o.isSkinnedMesh) { skinned++; skeletons.add(o.skeleton.uuid); } });
    const r = SMU.game.npcView.stats();
    return { regiao: SMU.world.id, geometrias: i.memory.geometries, geoCena: cena.size, texturas: i.memory.textures, malhas: meshes, skinned, esqueletos: skeletons.size, rotulos: document.querySelectorAll('.npc-name').length, rigs: r.rigs.join(','), npcs: r.npcs };
  });
  const go = (rid) => page.evaluate((rid) => { const s = SMU.game.state; SMU.useRegion(rid); s.region = rid; }, rid);
  await page.waitForTimeout(500);
  const m0 = await mem(); console.log('início:', JSON.stringify(m0));
  // um corpo com esqueleto por NPC procedural da região (11.9a: só o Jorge; 11.9b: os da fase B que já entraram)
  const procs = (m) => m.rigs.split(',').filter((r) => r === 'procedural').length;
  if (!/procedural/.test(m0.rigs) || m0.skinned !== procs(m0) || m0.esqueletos !== procs(m0)) fail('corpos procedurais não carregaram: ' + JSON.stringify(m0));

  // 1) Ida e volta Lapa ⇄ Santa Teresa quatro vezes: memória e objetos voltam ao mesmo número
  const ciclos = [];
  for (let i = 0; i < 4; i++) {
    await go('santaTeresa'); await page.waitForTimeout(700);
    const st = await mem();
    if (st.skinned !== procs(st) || st.npcs !== st.rigs.split(',').length) fail('corpo ficou na região errada: ' + JSON.stringify(st));
    await go('lapa'); await page.waitForTimeout(700);
    ciclos.push(await mem());
  }
  for (const c of ciclos) console.log('volta à Lapa:', JSON.stringify(c));
  const ref = ciclos[0];
  for (const c of ciclos) {
    // texturas: o esqueleto de cada corpo procedural guarda os ossos numa textura; se o corpo não for liberado ela vaza (3 por volta, medido)
    if (c.geometrias !== ref.geometrias || c.texturas !== ref.texturas || c.geoCena !== ref.geoCena || c.malhas !== ref.malhas || c.skinned !== procs(m0) || c.esqueletos !== procs(m0) || c.rotulos !== ref.rotulos) fail('vazamento na ida e volta: ' + JSON.stringify(c));
  }
  // Vazamento = o que está na cena muda, ou a GPU cresce de uma volta para outra. O contador da GPU contra o início não serve:
  // ele só conta o que já foi desenhado uma vez (depende do que estava na tela; medido: 98→96 antes da 11.9b, 88→92 depois, cena igual nos dois).
  if (ref.geoCena !== m0.geoCena || ref.malhas !== m0.malhas) fail('a cena mudou em relação ao início: ' + ref.geoCena + ' × ' + m0.geoCena);

  // 2) Salvar e continuar: Jorge deitado na cama, o corpo volta igual
  await page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 4; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = 1440 + 23 * 60; Object.assign(SMU.player.pos, { x: 45.5, y: 0.15, z: 25.6 }); SMU.player.yaw = Math.PI; });
  await page.waitForTimeout(400);
  // Põe o Jorge na cama (a agenda das 23h): salvar no meio de um trajeto é um problema conhecido da simulação (RESUMO), fora deste teste
  await page.evaluate(() => { const e = SMU.game.sim.byId.jorge; e.path = []; e.moving = false; e.s.x = 45.5; e.s.z = 28; e.s.yaw = -Math.PI / 2; });
  await page.waitForTimeout(1200);
  const estado = () => page.evaluate(() => { const e = SMU.game.sim.byId.jorge, rig = SMU.game.npcView.rigOf('jorge'); return { pose: e.pose, x: +e.s.x.toFixed(2), z: +e.s.z.toFixed(2), grupoRx: +rig.object3d.rotation.x.toFixed(2), grupoY: +rig.object3d.position.y.toFixed(3), tipo: SMU.game.npcView.stats().rigs.join(',') }; });
  const antes = await estado(); console.log('antes de salvar:', JSON.stringify(antes));
  if (antes.pose !== 'deitado' || Math.abs(antes.grupoRx - 1.57) > 0.02) fail('não está deitado: ' + JSON.stringify(antes));
  await page.evaluate(() => SMU.save());
  const salvo = await page.evaluate(() => { const r = SMU.game.state; return JSON.stringify(Object.keys(r.npcs.jorge)); });
  console.log('estado do Jorge no save (só dados, nada do corpo):', salvo);
  if (/rig|bone|grupo/i.test(salvo)) fail('o save guardou dados do desenho');
  await page.evaluate(() => document.getElementById('btn-opts').click()); await page.tap('#btn-menu'); await page.waitForTimeout(400);
  await page.reload(); await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-continue'); await page.waitForTimeout(1500);
  const depois = await estado(); console.log('depois de continuar:', JSON.stringify(depois));
  if (depois.pose !== 'deitado' || Math.abs(depois.x - 45.5) > 0.1 || depois.tipo.indexOf('procedural') < 0 || Math.abs(depois.grupoRx - 1.57) > 0.02) fail('o corpo não voltou igual: ' + JSON.stringify(depois));

  // 3) Custo: o update do diretor por quadro, com o Jorge andando (pior caso do corpo) e parado; só emulação, só ordem de grandeza
  const custo = await page.evaluate(() => {
    const v = SMU.game.npcView, rig = v.rigOf('jorge'), pos = { x: 0, z: 0 };
    const bench = (posture, moved, n = 2000) => {
      rig.setAnimation(posture, { speed: moved ? 1.7 : 0, moved }); rig.update(0.016, 0);   // aquece e assenta a postura
      const t0 = performance.now();
      for (let i = 0; i < n; i++) { rig.setAnimation(posture, { speed: moved ? 1.7 : 0, moved }); rig.update(0.016, i * 0.016); }
      return +((performance.now() - t0) / n).toFixed(4);
    };
    return { andando_ms: bench('walk', 0.0283), parado_ms: bench('idle', 0), sentado_ms: bench('sit', 0), deitado_ms: bench('lie', 0) };
  });
  console.log('CUSTO por update do corpo (ms, emulação, não é celular):', JSON.stringify(custo));
  if (custo.andando_ms > 1.0) fail('update do corpo caro demais: ' + custo.andando_ms + ' ms');
  const r = await mem();
  console.log('CONTAGENS', JSON.stringify(r));
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
