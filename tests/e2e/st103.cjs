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
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  // Vai para Santa Teresa pela ladeira (teleporta para o alto da escadaria) às 8h
  await page.evaluate(() => { SMU.game.state.time = 8 * 60; Object.assign(SMU.player.pos, { x: 10.75, y: 7.97, z: -38.6 }); SMU.player.yaw = 0; });
  await page.waitForTimeout(500);
  console.log('dbg:', await page.evaluate(() => ({ paused: SMU.game.paused(), dlg: !document.getElementById('dialog').hidden, dlgt: document.querySelector('#dialog h2')?.textContent })), await st());
  await page.tap('#action'); await page.waitForTimeout(3300);
  console.log('chegou:', await st());
  console.log('NPCs:', await npcs(), '| bonecos', await page.evaluate(() => { let n = 0; SMU.world.scene.traverse((o) => { if (o.isGroup && o.children.length === 1 && o.parent === SMU.world.scene) n++; }); return n; }));
  // Sobe a ladeira e pega a pochete
  await walk([[-22, 0], [-14, 3], [0, 4], [17, 0], [34.3, 2.6]], 'até a pochete');
  await page.evaluate(() => { SMU.player.yaw = -Math.PI / 2; }); await page.waitForTimeout(400);
  console.log('perto da pochete:', await st());
  await page.tap('#action'); await page.waitForTimeout(500);
  console.log('objetivo:', await page.evaluate(() => document.getElementById('objective').hidden ? '(oculto)' : document.getElementById('objective').textContent), '| msg', await page.evaluate(() => document.getElementById('msg').textContent));
  await shot('pochete');
  if (PATH === 'A') {
    await walk([[17, 0], [0, 4], [0, 13], [-2, 19.2]], 'até a Neide');
    await page.evaluate(() => { SMU.player.yaw = Math.PI; }); await page.waitForTimeout(500);
    console.log('na banca:', await st(), '|', await npcs());
    await page.tap('#action'); await page.waitForTimeout(300);
    let v = await talkView(); console.log('Neide:', v.who, '|', v.line, '|', JSON.stringify(v.opts));
    await shot('neide');
    v = await pick('m:pochete:neide'); console.log('devolveu:', v.line);
    await shot('neide-devolveu');
    await pick('tchau'); if (await talkView()) await pick('__close'); await page.waitForTimeout(300);
    console.log('inv:', await page.evaluate(() => SMU.game.state.inventory.items.map(i => i.id + '×' + i.qty).join(',')), '| missão', await page.evaluate(() => JSON.stringify(SMU.game.state.missions.pochete)));
    // Tião ainda não libera a varanda
    await page.evaluate(() => { SMU.game.state.time = 1440 + 9.5 * 60; }); await page.waitForTimeout(300);
  } else {
    // Seu Tião às 9h30 no banco do largo
    await page.evaluate(() => { SMU.game.state.time = 9.6 * 60; }); await page.waitForTimeout(300);
    await page.evaluate(() => { SMU.game.sim.settle(); });
    await walk([[17, 0], [0, 4], [-14, 3], [-14, -7.6]], 'até o Seu Tião');
    await page.evaluate(() => { SMU.player.yaw = 0; }); await page.waitForTimeout(500);
    console.log('no banco:', await st(), '|', await npcs());
    await page.tap('#action'); await page.waitForTimeout(300);
    let v = await talkView(); console.log('Tião:', v.who, '|', v.note, '|', v.line, '|', JSON.stringify(v.opts));
    await shot('tiao');
    v = await pick('m:pochete:tiao'); console.log('deixou:', v.line);
    await pick('tchau'); if (await talkView()) await pick('__close'); await page.waitForTimeout(300);
    // Dorme na varanda à noite
    await page.evaluate(() => { SMU.game.state.time = 21.5 * 60; SMU.game.sim.settle(); Object.assign(SMU.player.pos, { x: 57.5, y: 4.25, z: -8.8 }); SMU.player.yaw = 0; });
    await page.waitForTimeout(600);
    console.log('na varanda:', await st());
    await page.tap('#action'); await page.waitForTimeout(2500);
    for (let k = 0; k < 3; k++) { const d = await page.evaluate(() => document.getElementById('dialog').hidden ? null : document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog p').textContent); console.log('diálogo:', d); if (!d) break; await page.evaluate(() => document.querySelector('#dialog .ok')?.click()); await page.waitForTimeout(700); }
    console.log('acordou:', await st());
    // Dia seguinte de manhã: a Neide agradece ao passar perto
    await page.evaluate(() => { SMU.game.state.time = 1440 + 9 * 60; SMU.game.sim.settle(); Object.assign(SMU.player.pos, { x: -2, y: 2.0, z: 18.6 }); SMU.player.yaw = Math.PI; });
    await page.waitForTimeout(1500);
    console.log('perto da Neide:', await page.evaluate(() => document.getElementById('msg').textContent));
  }
  // Damião dormindo nas escadinhas à noite
  await page.evaluate(() => { SMU.game.state.time = 1440 + 23 * 60; SMU.game.sim.settle(); Object.assign(SMU.player.pos, { x: -31, y: 0.15, z: -2.2 }); SMU.player.yaw = Math.PI / 2; });
  await page.waitForTimeout(600);
  console.log('dbg noite:', await st(), await npcs(), await page.evaluate(() => ({ paused: SMU.game.paused(), dlg: document.getElementById('dialog').hidden ? '' : document.querySelector('#dialog h2').textContent, talk: !document.getElementById('talk').hidden, bag: !document.getElementById('bag').hidden })));
  await page.tap('#action'); await page.waitForTimeout(300);
  let d = await talkView(); console.log('Damião à noite:', d?.note, JSON.stringify(d?.opts));
  await shot('damiao-noite');
  if (d) await pick('deixar');
  // FPS com os três NPCs visíveis no largo, de dia
  await page.evaluate(() => { SMU.game.state.time = 2 * 1440 + 19 * 60; SMU.game.sim.settle(); Object.assign(SMU.player.pos, { x: 4, y: 2.0, z: 4 }); SMU.player.yaw = 0.5; });
  await page.waitForTimeout(600); await shot('largo-npcs');
  console.log('NPCs às 19h:', await npcs());
  console.log('FPS largo com NPCs (girando):', await fps(5));
  console.log('diário:', await page.evaluate(() => SMU.game.missions.journal().map((j) => j.title + (j.done ? ' (concluída)' : '')).join(' | ')));
  console.log('erros:', errors.length, errors.slice(0, 5), '| externos:', ext.length);
  await browser.close();
})();
