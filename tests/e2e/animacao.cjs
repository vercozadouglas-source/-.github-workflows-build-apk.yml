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
  // 11.9a P3 / 11.9b: animações do corpo procedural (Seu Jorge; malabares da Bia) no mapa real: passo por distância, pé no chão, transições, pausa, conversa, distância.
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const fail = (m) => { errors.push(m); console.log('FALHA:', m); };
  await page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; SMU.setCover(0); s.time = 16.9 * 60; });
  await page.waitForTimeout(600);
  const rigInfo = await page.evaluate(() => SMU.game.npcView.stats().rigs.join(','));
  console.log('corpos:', rigInfo);
  if (!/procedural/.test(rigInfo)) fail('Jorge não está com o corpo procedural por padrão');
  const E = () => page.evaluate(() => { const e = SMU.game.sim.byId.jorge; return { x: e.s.x, z: e.s.z, yaw: e.s.yaw, pose: e.pose }; });
  // lê osso e posição do pé em coordenadas de mundo (relativa ao chão do NPC)
  const body = () => page.evaluate(() => {
    const rig = SMU.game.npcView.rigOf('jorge'), b = (n) => rig.bones.find((x) => x.name === n);
    rig.object3d.updateWorldMatrix(true, true);
    const w = (n) => { const o = b(n); const p = o.getWorldPosition(new o.position.constructor()); return p; };
    const root = rig.object3d.parent.position.y;
    return { thighL: b('upLegL').rotation.x, thighR: b('upLegR').rotation.x, kneeL: b('legL').rotation.x, armR: b('upperArmR').rotation.x, foreR: b('foreArmR').rotation.x,
      headY: b('head').rotation.y, headX: b('head').rotation.x, chestX: b('chest').rotation.x, hipsY: b('hips').position.y,
      footLy: w('footL').y - root, footRy: w('footR').y - root, ground: root };
  });
  const place = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const e = SMU.game.sim.byId.jorge; e.path = []; e.moving = false; e.s.x = x; e.s.z = z; e.s.yaw = yaw; }, [x, z, yaw]);
  const look = (x, z, tx, tz) => page.evaluate(([x, z, tx, tz]) => { const p = SMU.player; Object.assign(p.pos, { x, y: 0.15, z }); p.vel.x = p.vel.z = 0; p.onGround = true; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = -0.15; }, [x, z, tx, tz]);
  const crossings = (a) => { let n = 0; for (let i = 1; i < a.length; i++) if ((a[i - 1] < 0) !== (a[i] < 0)) n++; return n; };

  // 1) Andando: ele sai do beco para o viaduto às 17h. O ciclo do passo tem de acompanhar a distância (1,5 m por ciclo).
  await place(-40.5, -1.6, -Math.PI / 2); await look(-36, -1.6, -40.5, -1.6);
  await page.waitForTimeout(500);
  await page.evaluate(() => { SMU.game.state.time = 17.0 * 60; });
  const rows = []; let d0 = null, dist = 0, prev = null;
  for (let i = 0; i < 90; i++) {
    await page.waitForTimeout(40);
    const e = await E(), b = await body();
    if (prev) dist += Math.hypot(e.x - prev.x, e.z - prev.z);
    prev = e;
    if (e.pose === 'andando') rows.push({ ...b, dist });
  }
  rows.splice(0, 13);   // descarta 0,5 s: o começo é a mistura sentado → andando (0,25 s), não o passo
  console.log('quadros andando:', rows.length, '· distância andada', dist.toFixed(2), 'm');
  if (rows.length < 40) fail('não andou o bastante para medir (' + rows.length + ' quadros)');
  const cyc = (rows[rows.length - 1].dist - rows[0].dist) / 1.5, cross = crossings(rows.map((r) => r.thighL));
  console.log('ciclos esperados', cyc.toFixed(2), '· cruzamentos da coxa esquerda', cross, '(esperado ≈ 2 por ciclo =', (2 * cyc).toFixed(1) + ')');
  if (Math.abs(cross - 2 * cyc) > 2.1) fail('o ciclo do passo não acompanha a distância');
  const amp = Math.max(...rows.map((r) => Math.abs(r.thighL)));
  console.log('amplitude da coxa', amp.toFixed(2), 'rad · joelho', Math.min(...rows.map((r) => r.kneeL)).toFixed(2));
  if (amp < 0.25 || amp > 0.6) fail('amplitude do passo fora do esperado: ' + amp);
  // pé no chão: o pé mais baixo fica junto do chão (tornozelo a 0,08 m) o tempo todo
  const lows = rows.map((r) => Math.min(r.footLy, r.footRy)), lo = Math.min(...lows), hi = Math.max(...lows);
  console.log('pé mais baixo (tornozelo, m acima do chão): de', lo.toFixed(3), 'a', hi.toFixed(3), '(parado: 0.080)');
  if (lo < 0.04 || hi > 0.125) fail('pé fora do chão ao andar: ' + lo.toFixed(3) + '..' + hi.toFixed(3));

  // 2) Pausa (mochila aberta) com ele andando: tem de parar de mexer as pernas
  await place(-40.5, -1.6, -Math.PI / 2); await page.evaluate(() => { SMU.game.state.time = 16.9 * 60; }); await page.waitForTimeout(300);
  await page.evaluate(() => { SMU.game.state.time = 17.0 * 60; }); await page.waitForTimeout(900);
  const antes = await E();
  if (antes.pose !== 'andando') fail('não voltou a andar para o teste da pausa');
  await page.tap('#btn-bag'); await page.waitForTimeout(900);
  const pausado = []; for (let i = 0; i < 8; i++) { pausado.push(Math.abs((await body()).thighL)); await page.waitForTimeout(60); }
  console.log('pausa: coxa (rad) →', pausado.map((v) => v.toFixed(3)).join(' '));
  if (Math.max(...pausado) > 0.06) fail('andando no lugar durante a pausa');
  await page.evaluate(() => document.querySelector('#bag [data-act="close"]')?.click()); await page.waitForTimeout(300);

  // 3) Parado em pé: respira e olha em volta (cabeça e peito mexem devagar, sem sair do lugar)
  await place(43.2, -15, Math.PI / 2); await page.evaluate(() => { SMU.game.state.time = 18 * 60; }); await look(40.8, -15, 43.2, -15); await page.waitForTimeout(1200);
  const idle = []; for (let i = 0; i < 40; i++) { idle.push(await body()); await page.waitForTimeout(100); }
  const rng = (k) => Math.max(...idle.map((r) => r[k])) - Math.min(...idle.map((r) => r[k]));
  console.log('em pé 4 s: cabeça girou', rng('headY').toFixed(3), 'rad · peito', rng('chestX').toFixed(4), 'rad · coxa', rng('thighL').toFixed(4));
  if (rng('headY') < 0.02) fail('não olha em volta parado');
  if (rng('chestX') < 0.003) fail('não respira');
  if (rng('thighL') > 0.05) fail('perna mexendo parado');

  // 4) Conversa de verdade: botão "Conversar", gesto da mão direita e cabeça virada para quem fala
  await look(40.9, -15, 43.2, -15); await page.waitForTimeout(500);
  const label = await page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? '' : a.textContent; });
  console.log('botão:', label);
  if (!/Conversar com Jorge/.test(label)) fail('sem botão de conversa com o Jorge');
  await page.tap('#action'); await page.waitForTimeout(500);
  const talk = []; for (let i = 0; i < 30; i++) { talk.push(await body()); await page.waitForTimeout(80); }
  const trng = (k) => Math.max(...talk.map((r) => r[k])) - Math.min(...talk.map((r) => r[k]));
  console.log('conversa: braço direito', Math.min(...talk.map((r) => r.armR)).toFixed(2), 'a', Math.max(...talk.map((r) => r.armR)).toFixed(2), '· antebraço', trng('foreR').toFixed(2), '· cabeça x', trng('headX').toFixed(3));
  if (Math.min(...talk.map((r) => r.armR)) < 0.3) fail('não levantou a mão ao conversar');
  if (trng('foreR') < 0.2) fail('sem gesto de antebraço na conversa');
  await page.screenshot({ path: `a-${W}-conversa.png` });
  await page.evaluate(() => { document.querySelector('#talk .opts button[data-id="__close"]')?.click(); document.querySelector('#talk .opts button[data-id="tchau"]')?.click(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('#talk .opts button[data-id="__close"]')?.click()); await page.waitForTimeout(600);
  const depois = []; for (let i = 0; i < 6; i++) { depois.push((await body()).armR); await page.waitForTimeout(60); }
  console.log('depois da conversa: braço direito', depois.map((v) => v.toFixed(2)).join(' '));
  if (Math.max(...depois) > 0.2) fail('continuou gesticulando depois de fechar a conversa');

  // 5) Transições: andando → sentado no beco, sem estalo (nenhum osso salta mais de 0,5 rad entre quadros) e pés no chão sentado
  await place(-30, -1.6, -Math.PI / 2); await page.evaluate(() => { SMU.game.state.time = 11.95 * 60; }); await look(-36, -1.6, -40.5, -1.6); await page.waitForTimeout(500);
  await page.evaluate(() => { SMU.game.state.time = 12.05 * 60; });   // agenda: sentar no beco (12h)
  // Amostra dentro da página, a cada quadro (medir de fora dependia do atraso de cada consulta: 0,3 a 0,8 rad no mesmo código).
  // Estalo = velocidade de osso alta numa janela de ≥ 50 ms. A mistura de 0,25 s chega a ~12 rad/s; um estalo de 1,9 rad num quadro passa de 39.
  await page.evaluate(() => {
    const rig = SMU.game.npcView.rigOf('jorge'), b = (n) => rig.bones.find((x) => x.name === n), S = (window.__sit = []);
    const tick = () => { S.push({ t: performance.now(), th: b('upLegL').rotation.x, kn: b('legL').rotation.x, pose: SMU.game.sim.byId.jorge?.pose }); if (S.length < 600) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  let sat = false;
  for (let i = 0; i < 160 && !sat; i++) { await page.waitForTimeout(100); sat = await page.evaluate(() => window.__sit.some((x) => x.pose === 'sentado')); }
  await page.waitForTimeout(600);
  const maxJump = await page.evaluate(() => {
    const S = window.__sit; let v = 0;
    for (let i = 0; i < S.length; i++) {
      let j = i + 1; while (j < S.length && S[j].t - S[i].t < 50) j++;
      if (j >= S.length) break;
      const dt = (S[j].t - S[i].t) / 1000;
      v = Math.max(v, Math.abs(S[j].th - S[i].th) / dt, Math.abs(S[j].kn - S[i].kn) / dt);
    }
    return v;
  });
  await page.waitForTimeout(500);
  const sentado = await body();
  console.log('sentou:', sat, '· maior velocidade de osso', maxJump.toFixed(1), 'rad/s · coxa sentado', sentado.thighL.toFixed(2), '· pé', sentado.footLy.toFixed(3));
  if (!sat) fail('não chegou a sentar');
  if (maxJump > 20) fail('estalo na transição: ' + maxJump.toFixed(1) + ' rad/s');
  if (sentado.thighL < 1.7) fail('não sentou de verdade');
  if (sentado.footLy < 0.03 || sentado.footLy > 0.2) fail('pé fora do chão sentado: ' + sentado.footLy);

  // 6) Longe: o corpo continua inteiro e o nível de detalhe cai (15 Hz); sem erro
  await page.evaluate(() => { Object.assign(SMU.player.pos, { x: -40.5 + 40, y: 0.15, z: -1.6 }); });
  await page.waitForTimeout(800);
  const far = await page.evaluate(() => SMU.game.npcView.stats());
  console.log('longe:', JSON.stringify(far));
  // 7) 11.9b: Bia fazendo malabares no sinal (10h): braços à frente, 3 bolinhas no ar entre as mãos; para os malabares para conversar
  await page.evaluate(() => { SMU.game.state.time = 10 * 60; });
  await page.waitForTimeout(300);
  await page.evaluate(() => { const e = SMU.game.sim.byId.bia; e.path = []; e.moving = false; e.s.x = -3; e.s.z = 9.6; e.s.yaw = Math.PI; });
  await look(-3, 11.2, -3, 9.6); await page.waitForTimeout(1000);
  const jug = () => page.evaluate(() => {
    const rig = SMU.game.npcView.rigOf('bia'), b = (n) => rig.bones.find((x) => x.name === n);
    const ys = [0, 1, 2].map((i) => rig.balls.instanceMatrix.array[i * 16 + 13]);
    rig.object3d.updateWorldMatrix(true, true);
    const h = b('handR'), hand = h.getWorldPosition(new h.position.constructor()).y - rig.object3d.parent.position.y;
    return { pose: SMU.game.sim.byId.bia.pose, visivel: rig.balls.visible, armL: b('upperArmL').rotation.x, armR: b('upperArmR').rotation.x, ys, hand };
  });
  const j1 = await jug(); await page.waitForTimeout(230); const j2 = await jug();
  console.log('malabares:', JSON.stringify(j1), '→', JSON.stringify(j2.ys.map((y) => +y.toFixed(2))));
  if (j1.pose !== 'malabares') fail('Bia não está no sinal fazendo malabares: ' + j1.pose);
  if (!j1.visivel) fail('bolinhas não aparecem');
  if (j1.armL < 0.25 || j1.armR < 0.25) fail('braços não estão à frente');
  if (Math.max(...j1.ys) < j1.hand + 0.1) fail('bolinhas não sobem acima das mãos');
  if (j1.ys.every((y, i) => Math.abs(y - j2.ys[i]) < 0.01)) fail('bolinhas paradas');
  await page.screenshot({ path: `a-${W}-malabares.png` });
  const lb = await page.evaluate(() => { const a = document.getElementById('action'); return a.hidden ? '' : a.textContent; });
  if (!/Conversar com Bia/.test(lb)) fail('sem botão de conversa com a Bia: ' + lb);
  await page.tap('#action'); await page.waitForTimeout(800);
  const jt = await jug();
  console.log('conversando com a Bia: bolinhas visíveis', jt.visivel);
  if (jt.visivel) fail('continua fazendo malabares durante a conversa');
  for (let i = 0; i < 4 && await page.evaluate(() => !document.getElementById('talk').hidden); i++) {
    await page.evaluate(() => { document.querySelector('#talk .opts button[data-id="tchau"]')?.click() || document.querySelector('#talk .opts button[data-id="__close"]')?.click(); });
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(800);
  const jb = await jug();
  console.log('depois da conversa: bolinhas visíveis', jb.visivel);
  if (!jb.visivel) fail('não voltou aos malabares depois da conversa');

  // 8) 11.9b: sentado num banco de Santa Teresa (Damião, 12h, banco do largo): postura de banco, pé no chão, nádega no assento
  await page.evaluate(() => { const s = SMU.game.state; SMU.useRegion('santaTeresa'); s.region = 'santaTeresa'; s.time = 12 * 60; });
  await page.waitForTimeout(900);
  await page.evaluate(() => { const e = SMU.game.sim.byId.damiao; e.path = []; e.moving = false; e.s.x = 15; e.s.z = -2.5; e.s.yaw = Math.PI / 2; Object.assign(SMU.player.pos, { x: 12.5, y: 2.15, z: -2.5 }); });
  await page.waitForTimeout(1200);
  const banco = await page.evaluate(() => {
    const rig = SMU.game.npcView.rigOf('damiao'), b = (n) => rig.bones.find((x) => x.name === n);
    rig.object3d.updateWorldMatrix(true, true);
    const w = (n) => { const o = b(n); return o.getWorldPosition(new o.position.constructor()); };
    return { pose: SMU.game.sim.byId.damiao.pose, postura: rig.posture, coxa: rig.seat?.angle, assento: rig.object3d.parent.position.y, pe: w('footL').y, quadril: w('upLegL').y };
  });
  const k = 1.74 / 1.72, chao = banco.assento - 0.48;
  console.log('banco:', JSON.stringify(banco), '· tornozelo acima do chão', (banco.pe - chao).toFixed(3), '· nádega acima do assento', (banco.quadril - 0.085 * k - banco.assento).toFixed(3));
  if (banco.pose !== 'sentado' || banco.postura !== 'sitSeat') fail('Damião não sentou no banco: ' + JSON.stringify(banco));
  if (Math.abs(banco.pe - chao - 0.08 * k) > 0.04) fail('pé fora do chão no banco: ' + (banco.pe - chao).toFixed(3));
  if (Math.abs(banco.quadril - 0.085 * k - banco.assento) > 0.02) fail('nádega fora do assento: ' + (banco.quadril - banco.assento).toFixed(3));
  await page.screenshot({ path: `a-${W}-banco.png` });

  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
