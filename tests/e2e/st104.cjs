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
  const st = () => page.evaluate(() => { const s = SMU.game.state, p = SMU.player.pos; return `${s.region} · ${(s.time/60).toFixed(2)}h · fome ${s.needs.fome.toFixed(1)} energia ${s.needs.energia.toFixed(1)} · pos ${p.x.toFixed(1)},${p.y.toFixed(2)},${p.z.toFixed(1)} · "${document.getElementById('place').textContent}" · ação "${document.getElementById('action').hidden ? '' : document.getElementById('action').textContent}"`; });
  // anda até cada ponto (teclado virtual), com tempo limite
  async function walk(pts, label) {
    for (const [x, z] of pts) {
      const ok = await page.evaluate(async ([x, z]) => {
        const P = SMU.player, A = SMU.actions; const t0 = performance.now();
        while (performance.now() - t0 < 25000) {
          const dx = x - P.pos.x, dz = z - P.pos.z;
          if (Math.hypot(dx, dz) < 0.6) { A.keyMove.y = 0; return true; }
          P.yaw = Math.atan2(-dx, -dz); P.pitch = 0; A.keyMove.y = 1;
          await new Promise((r) => setTimeout(r, 50));
        }
        A.keyMove.y = 0; return false;
      }, [x, z]);
      if (!ok) { console.log(`  ${label}: NÃO chegou em ${x},${z}:`, await st()); return false; }
    }
    console.log(`  ${label}: ok →`, await st());
    return true;
  }
  const fps = (secs = 5) => page.evaluate((secs) => new Promise((res) => { let n = 0; const t0 = performance.now(); const y0 = SMU.player.yaw;
    function f(t) { n++; SMU.player.yaw = y0 + (t - t0) / 1000 * 0.8; if (t - t0 < secs * 1000) requestAnimationFrame(f); else res(`${(n / ((t - t0) / 1000)).toFixed(1)} fps · calls ${SMU.renderer.info.render.calls} · tris ${SMU.renderer.info.render.triangles}`); }
    requestAnimationFrame(f); }), secs);
  const shot = (n) => page.screenshot({ path: `st-${W}-${n}.png` });


  const talkView = () => page.evaluate(() => { const t = document.getElementById('talk'); return t.hidden ? null : { who: t.querySelector('.who').textContent.trim(), note: t.querySelector('.note').textContent, line: t.querySelector('.line').textContent, opts: [...t.querySelectorAll('.opts button')].map(b => (b.disabled ? '(x)' : '') + b.dataset.id) }; });
  const pick = async (id) => { await page.evaluate((id) => document.querySelector(`#talk .opts button[data-id="${id}"]`).click(), id); await page.waitForTimeout(150); return talkView(); };
  const npcs = () => page.evaluate(() => SMU.game.sim.list.map((e) => `${e.id}@${e.s.spot}${e.hidden ? '(oculto)' : ''}(${e.s.x.toFixed(1)},${e.s.z.toFixed(1)})`).join(' '));
  const PATH = process.argv[5] || 'A';
  const msg = () => page.evaluate(() => document.getElementById('msg').textContent);
  const inv = () => page.evaluate(() => SMU.game.state.inventory.items.map(i => i.id + '×' + i.qty).join(','));
  const label = () => page.evaluate(() => document.getElementById('action').hidden ? '' : document.getElementById('action').textContent);
  const go = async (t, x, y, z, yaw) => { await page.evaluate(([t, x, y, z, yaw]) => { if (t != null) SMU.game.state.time = t; SMU.game.sim.settle(); Object.assign(SMU.player.pos, { x, y, z }); SMU.player.yaw = yaw; SMU.player.pitch = 0; }, [t, x, y, z, yaw]); await page.waitForTimeout(600); };
  const doAct = async (name) => { const l = await label(); const t0 = await page.evaluate(() => SMU.game.state.time);
    await page.tap('#action'); await page.waitForTimeout(400);
    const veil = await page.evaluate(() => document.getElementById('travel').hidden ? '' : document.querySelector('#travel p').textContent);
    await page.waitForTimeout(2400);
    const t1 = await page.evaluate(() => SMU.game.state.time);
    console.log(`${name}: ação "${l}" | tela: "${veil}" | +${(t1 - t0).toFixed(0)} min | msg: ${await msg()} | inv: ${await inv()}`); };
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  // Lapa → Santa Teresa pela ladeira, 8h
  await page.evaluate(() => { SMU.game.state.time = 8 * 60; Object.assign(SMU.player.pos, { x: 10.75, y: 7.97, z: -38.6 }); SMU.player.yaw = 0; });
  await page.waitForTimeout(500);
  await page.tap('#action'); await page.waitForTimeout(3300);
  console.log('chegou:', await st());
  // 1) Banca da Neide sem licença: recusa
  await go(9 * 60, -4.7, 2.0, 20.2, -Math.PI / 2);
  console.log('perto da banca:', await label(), '|', await npcs());
  await page.tap('#action'); await page.waitForTimeout(400);
  console.log('sem licença:', await msg());
  // Licença da feira (caminho A da missão da pochete, já testado na 10.3) — dada direto para encurtar
  await page.evaluate(() => { SMU.game.state.world.permissoes.feira = true; });
  await doAct('ajudar a vender');
  await shot('feira-ajudou');
  await page.tap('#action'); await page.waitForTimeout(400); console.log('de novo:', await msg());
  // Conversa com a Neide continua acessível de frente para o balcão
  await go(null, -2, 2.0, 19.2, Math.PI);
  console.log('de frente:', await label());
  // 2) Desmontar, 13h40
  await go(13.67 * 60, -4.7, 2.0, 20.2, -Math.PI / 2);
  console.log('13h40:', await npcs());
  await doAct('desmontar');
  // 3) Papelão da feira, 15h
  await go(15 * 60, -16.6, 2.0, 22.1, Math.atan2(0.9, -0.7));
  await doAct('papelão da feira');
  // 4) Lixeira do largo, 16h
  await go(16 * 60, -5, 2.0, -9.3, 0);
  await doAct('lixeira do largo');
  await page.tap('#action'); await page.waitForTimeout(400); console.log('de novo:', await msg());
  // Damião na lixeira: deixa para ele (amanhã 6h-11h ele ronda lixo/chafariz/feiraLixo)
  await page.evaluate(() => { const d = SMU.game.state.npcs.damiao; SMU.game.state.time = 1440 + 6.2 * 60; SMU.game.sim.settle(); });
  const dspot = await page.evaluate(() => SMU.game.state.npcs.damiao.spot);
  await go(null, -6.3, 2.0, -10.9, -Math.PI / 2);
  console.log('dbg:', await st(), await page.evaluate(() => ({ paused: SMU.game.paused(), dlg: document.getElementById('dialog').hidden ? '' : document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog p').textContent, talk: !document.getElementById('talk').hidden, bag: !document.getElementById('bag').hidden, travel: !document.getElementById('travel').hidden })));
  if (dspot === 'lixo') { await page.tap('#action'); await page.waitForTimeout(400); console.log('Damião na lixeira:', await label(), '|', await msg()); }
  else console.log('Damião às 6h12 em', dspot, '(não na lixeira)');
  if (await talkView()) { await pick('tchau'); if (await talkView()) await pick('__close'); }
  // 5) Receitas pela mochila
  await page.evaluate(() => { const s = SMU.game.state; s.inventory.items.push({ id: 'garrafa_agua', qty: 2 }, { id: 'pano', qty: 1 }); });
  await page.tap('#btn-bag'); await page.waitForTimeout(400);
  for (const id of ['suco_manga', 'curativo_pano']) {
    const b = await page.evaluate((id) => { const b = document.querySelector(`#bag [data-craft="${id}"]`); return b ? (b.disabled ? 'desabilitado: ' + b.textContent : (b.click(), 'feito')) : 'sem botão'; }, id);
    await page.waitForTimeout(300); console.log('receita', id, b, '|', await inv());
  }
  await shot('mochila-receitas');
  await page.evaluate(() => document.querySelector('#bag .close, #bag [data-act="close"]')?.click()); await page.waitForTimeout(300);
  if (await page.evaluate(() => !document.getElementById('bag').hidden)) await page.tap('#btn-bag');
  await page.waitForTimeout(300);
  // 6) Volta à Lapa e cata na rua comercial de manhã, depois troca latinha com o Jorge
  await go(null, -33.5, 0.15, 0, Math.PI / 2);
  console.log('portal:', await label());
  await page.tap('#action'); await page.waitForTimeout(3300);
  await go(2 * 1440 + 7 * 60, -14, 0.15, 17.3, Math.PI);
  await doAct('lixeira da rua (Lapa, 7h)');
  await go(null, -39.0, 0.15, 5.4, Math.PI / 2);   // beco
  await doAct('lixeiras do beco');
  console.log('antes do push:', await inv());
  await page.evaluate(() => { const s = SMU.game.state; s.inventory.items.push({ id: 'latinha', qty: 6 }); });
  console.log('depois do push:', await inv());
  const j = await page.evaluate(() => { const s = SMU.game.state.npcs.jorge; return [s.x, s.z, s.spot]; });
  await go(null, j[0], 0.15, j[1] + 1.3, 0);
  console.log('Jorge em', j[2], '| ação:', await label());
  await page.tap('#action'); await page.waitForTimeout(300);
  let v = await talkView(); console.log('Jorge:', JSON.stringify(v?.opts));
  if (v?.opts.includes('negociar')) { v = await pick('negociar'); console.log('trocas (desconhecido):', v.line); }
  await pick('tchau'); if (await talkView()) await pick('__close');
  await page.evaluate(() => { const r = SMU.game.state.npcs.jorge.rel; for (let i = 0; i < 4; i++) r.memory.push({ type: 'ajudou', t: SMU.game.state.time, w: 15 }); });
  await page.tap('#action'); await page.waitForTimeout(300);
  v = await pick('negociar'); console.log('trocas (amigo):', v.line, JSON.stringify(v.opts));
  const lat = v.opts.find((o) => /latinha|trade/.test(o) && !o.startsWith('(x)'));
  const btns = await page.evaluate(() => [...document.querySelectorAll('#talk .opts button')].map(b => b.dataset.id + '=' + b.textContent));
  console.log('botões:', JSON.stringify(btns));
  const tid = await page.evaluate(() => [...document.querySelectorAll('#talk .opts button')].find(b => /latinha/i.test(b.textContent))?.dataset.id);
  console.log('antes da troca:', await inv());
  if (tid) { v = await pick(tid); console.log('trocou:', v.line, '| inv:', await inv()); }
  await shot('jorge-trocas');
  console.log('final:', await st());
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
