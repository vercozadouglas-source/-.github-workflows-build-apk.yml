// 11.6 P3/P4: população no mapa real. Uso (de tests/e2e/out): node ../populacao.cjs ROOT [W H]
//  1) prancha do elenco (todos os figurantes e animais da região em fila, para conferir variedade de aparência) → elenco-REGIAO.png
//  2) a rua em horários diferentes, com a simulação andando de verdade (jogador no meio) → pop-REGIAO-HHh.png, e a contagem de gente/animais à vista
//  3) conversa (uma fala só nos transeuntes: aviso que fecha, sem painel) e animal que não vira alvo
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 1100), H = +(process.argv[4] || 520);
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
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const clear = () => page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 9; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); });
  const hora = (h, dia = 1) => page.evaluate(([h, d]) => { SMU.game.state.time = (d - 1) * 1440 + h * 60; }, [h, dia]);
  const ver = () => page.evaluate(() => SMU.game.npcView.stats());

  for (const [REG, startPos, look] of [['lapa', { x: 0, z: 12 }, 0], ['santaTeresa', { x: 0, z: 8 }, 0]]) {
    await page.evaluate(([r]) => { const s = SMU.game.state; const o = r === 'lapa' ? 'santaTeresa' : 'lapa'; SMU.useRegion(o); s.region = o; }, [REG]);
    await page.waitForTimeout(500);
    await page.evaluate(([r]) => { const s = SMU.game.state; SMU.useRegion(r); s.region = r; SMU.setQuality('alto'); }, [REG]);
    await clear(); await page.waitForTimeout(900);
    const ids = await page.evaluate(() => SMU.game.sim.list.map((e) => ({ id: e.id, animal: e.profile.kind === 'animal', balao: e.profile.talk === 'balao' })));
    console.log(REG, 'NPCs:', ids.length, '| animais:', ids.filter((x) => x.animal).length, '| transeuntes:', ids.filter((x) => x.balao).length);

    // 1) prancha do elenco: todos em fila, à vista (força aparecer; só para esta foto)
    await hora(12);
    await page.evaluate(async () => {
      const { setFigLimits } = await import('/src/npc/view/figLimits.js'); setFigLimits(200, 40, 20);
      const sim = SMU.game.sim, ids = sim.list.filter((e) => e.profile.kind !== 'animal').map((e) => e.id), bichos = sim.list.filter((e) => e.profile.kind === 'animal').map((e) => e.id);
      window.__fila = { ids, bichos };
      const orig = sim.update.bind(sim);
      sim.update = (...a) => { orig(...a); for (const e of sim.list) { e.hidden = false; if (e.profile.kind !== 'animal') e.pose = 'em_pe'; } };
    });
    const fila = await page.evaluate(([sx, sz]) => {
      const { ids, bichos } = window.__fila, sim = SMU.game.sim, g = (e) => e;
      const n = ids.length, gap = 0.95, x0 = sx - (n - 1) * gap / 2;
      ids.forEach((id, i) => { const e = sim.byId[id]; e.path = []; e.moving = false; e.s.x = x0 + i * gap; e.s.z = sz - 6; e.s.yaw = Math.PI; });
      bichos.forEach((id, i) => { const e = sim.byId[id]; e.path = []; e.moving = false; e.s.x = sx - (bichos.length - 1) * 0.7 / 2 + i * 0.7; e.s.z = sz - 3; e.s.yaw = Math.PI; e.pose = 'em_pe'; });
      return { n, largura: (n - 1) * gap };
    }, [startPos.x, startPos.z]);
    await page.evaluate(([sx, sz]) => { const p = SMU.player; Object.assign(p.pos, { x: sx, y: 0.15, z: sz + 1 }); p.yaw = 0; p.pitch = 0.02; p.vel.x = p.vel.z = 0; p.onGround = true; }, [startPos.x, startPos.z]);
    await page.waitForTimeout(1500);
    // a fila é larga: afasta o jogador até caber (FOV)
    await page.evaluate(([sx, sz, larg]) => { const p = SMU.player; p.pos.z = sz - 6 + Math.max(7, larg * 0.62); }, [startPos.x, startPos.z, fila.largura]);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `elenco-${REG}.png` });
    const sheet = await ver(); console.log(REG, 'prancha:', JSON.stringify({ npcs: sheet.npcs, tri: sheet.triangles, gente: sheet.figurantes, animais: sheet.animais }));
    if (sheet.figurantes.drawn < sheet.figurantes.total) fail(`${REG}: prancha com ${sheet.figurantes.drawn}/${sheet.figurantes.total} figurantes`);
    // restaura a simulação normal recarregando a região
    await page.evaluate(([r]) => { const s = SMU.game.state; const o = r === 'lapa' ? 'santaTeresa' : 'lapa'; SMU.useRegion(o); s.region = o; }, [REG]);
    await page.waitForTimeout(400);
    await page.evaluate(([r]) => { const s = SMU.game.state; SMU.useRegion(r); s.region = r; SMU.setQuality('medio'); }, [REG]);
    await clear(); await page.waitForTimeout(700);

    // 2) a rua em horários diferentes (simulação normal)
    const centro = REG === 'lapa' ? { x: 0, z: 13, tx: 20, tz: 14 } : { x: 0, z: 4, tx: 18, tz: 0 };
    const tabela = [];
    for (const h of REG === 'lapa' ? [7, 12, 17.5, 21, 3] : [9, 12, 17, 21, 3]) {
      await hora(h, 2); await page.evaluate(() => SMU.game.sim.settle()); await page.waitForTimeout(500);   // como ao voltar de viagem: cada um já está onde a agenda manda
      // deixa a simulação andar um pouco com o jogador no meio da região (ela só anda de verdade perto)
      await page.evaluate(([c]) => { const p = SMU.player; Object.assign(p.pos, { x: c.x, y: 0.15, z: c.z }); p.yaw = Math.atan2(-(c.tx - c.x), -(c.tz - c.z)); p.pitch = 0.05; p.vel.x = p.vel.z = 0; p.onGround = true; }, [centro]);
      await page.waitForTimeout(2600);
      const v = await ver(), vis = await page.evaluate(() => SMU.game.sim.list.filter((e) => !e.hidden && e.profile.kind === 'figurante').length);
      const ani = await page.evaluate(() => SMU.game.sim.list.filter((e) => !e.hidden && e.profile.kind === 'animal').length);
      tabela.push({ hora: h, gente: vis, animais: ani, desenhados: v.figurantes.drawn + '/' + v.animais.drawn });
      await page.screenshot({ path: `pop-${REG}-${String(h).replace('.', '_')}h.png` });
    }
    console.log(REG, 'à vista por hora:', JSON.stringify(tabela));
  }

  // 3) transeunte: uma fala, aviso que fecha, sem painel; animal não vira alvo
  await page.evaluate(() => { const s = SMU.game.state; SMU.useRegion('santaTeresa'); s.region = 'santaTeresa'; });
  await page.evaluate(() => { SMU.useRegion('lapa'); SMU.game.state.region = 'lapa'; }); await clear(); await page.waitForTimeout(800);
  await hora(12, 3); await page.waitForTimeout(400);
  await page.evaluate(() => { const e = SMU.game.sim.byId.sacola; e.path = []; e.moving = false; e.s.x = 0; e.s.z = 10; e.s.yaw = Math.PI; const p = SMU.player; Object.assign(p.pos, { x: 0, y: 0.15, z: 12 }); p.yaw = 0; p.pitch = 0; p.vel.x = p.vel.z = 0; p.onGround = true; });
  await page.waitForTimeout(800);
  const rotulo = await page.evaluate(() => document.getElementById('action').textContent);
  console.log('botão:', rotulo);
  if (!/Falar com Moça com sacolas/.test(rotulo)) fail('botão do transeunte: ' + rotulo);
  await page.tap('#action'); await page.waitForTimeout(400);
  const aviso = await page.evaluate(() => ({ painel: !document.getElementById('talk').hidden, msg: document.getElementById('msg').textContent }));
  console.log('aviso:', JSON.stringify(aviso));
  if (aviso.painel || !/Moça com sacolas: “/.test(aviso.msg)) fail('transeunte devia dar uma fala e não abrir painel: ' + JSON.stringify(aviso));
  await page.screenshot({ path: 'transeunte-fala.png' });
  // cachorro bem na frente do jogador: o botão continua apontando para a moça, nunca para o animal
  await page.evaluate(() => { const c = SMU.game.sim.byId.pipoca; c.path = []; c.s.x = 0; c.s.z = 11.2; c.hidden = false; });
  await page.waitForTimeout(600);
  const r2 = await page.evaluate(() => document.getElementById('action').textContent);
  if (/Pipoca/.test(r2)) fail('animal virou alvo de conversa: ' + r2);

  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
