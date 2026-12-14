const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const W = +(process.argv[3] || 860), H = +(process.argv[4] || 400);
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
  await ctx.setOffline(true);
  const errors = [], ext = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') { ext.push(u.href); return r.abort(); }
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://jogo.local/index.html');
  const keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('somaisum.')));
  const info = () => page.evaluate(() => [document.getElementById('btn-continue').disabled, document.getElementById('save-info').textContent]);
  const ready = () => page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await ready();
  await page.waitForTimeout(2500);
  console.log('menu: visível', await page.evaluate(() => !document.getElementById('menu').hidden), '| continuar', JSON.stringify(await info()), '| chaves', JSON.stringify(await keys()));
  await page.screenshot({ path: `s-${W}-menu.png` });
  // Novo jogo
  await page.tap('#btn-new'); await page.waitForTimeout(500);
  console.log('jogando', await page.evaluate(() => SMU.playing), '| áudio', await page.evaluate(() => SMU.audio.running), '| chaves', JSON.stringify(await keys()));
  // Joga um pouco: anda, pega itens, avança missão, ofende o Jorge
  await page.evaluate(() => {
    const g = SMU.game, s = g.state;
    s.inventory.items.push({ id: 'pao', qty: 2 }, { id: 'cama_papelao', qty: 1 });
    s.needs.sede = 33; s.time = 1440 + 6 * 60;
    s.missions.noite.step = 'buscar'; s.missions.noite.bia = 'cama';
    s.npcs.jorge.rel.memory.push({ type: 'ofendeu', t: 1440, w: -20 });
    s.world.pickups['manga-1'] = 99999;
    Object.assign(SMU.player.pos, { x: 44, y: 0.15, z: -12 }); SMU.player.yaw = 1.2;
  });
  await page.waitForTimeout(1500);   // missão mudou -> checkpoint salva
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('somaisum.save.v1')));
  console.log('salvo:', before.place, '| dia', before.state.time, '| missão', before.state.missions.noite.step, '| pos', before.player.x.toFixed(1), before.player.z.toFixed(1));
  // Configurações no jogo
  await page.tap('#btn-opts'); await page.waitForTimeout(200);
  console.log('config no jogo: pausado', await page.evaluate(() => SMU.game.paused()), '| botão menu visível', await page.evaluate(() => !document.querySelector('#settings .ingame').hidden));
  await page.screenshot({ path: `s-${W}-config.png` });
  await page.evaluate(() => { const v = document.getElementById('vol'); v.value = 0.4; v.dispatchEvent(new Event('input')); });
  await page.tap('#btn-menu'); await page.waitForTimeout(400);
  console.log('voltou ao menu:', JSON.stringify(await info()));
  // Recarrega a página: continuar volta igual
  await page.reload(); await ready(); await page.waitForTimeout(500);
  console.log('após recarregar:', JSON.stringify(await info()), '| volume salvo', await page.evaluate(() => SMU.settings.volume));
  await page.tap('#btn-continue'); await page.waitForTimeout(600);
  const after = await page.evaluate(() => { const s = SMU.game.state; return { time: s.time, sede: s.needs.sede, inv: s.inventory.items.map((i) => i.id + '×' + i.qty).join(','), missao: s.missions.noite.step, bia: s.missions.noite.bia, jorgeMem: s.npcs.jorge.rel.memory.length, manga: s.world.pickups['manga-1'], obj: SMU.game.missions.objective(), pos: [SMU.player.pos.x.toFixed(1), SMU.player.pos.z.toFixed(1)], lugar: document.getElementById('place').textContent }; });
  console.log('continuou:', JSON.stringify(after));
  await page.screenshot({ path: `s-${W}-continuou.png` });
  // Novo jogo com save: pede confirmação; cancelar mantém
  await page.evaluate(() => document.getElementById('btn-opts').click()); await page.tap('#btn-menu'); await page.waitForTimeout(300);
  await page.tap('#btn-new'); await page.waitForTimeout(200);
  console.log('novo jogo com save:', await page.evaluate(() => document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog p').textContent));
  await page.screenshot({ path: `s-${W}-confirma-novo.png` });
  await page.tap('#dialog .cancel'); await page.waitForTimeout(200);
  console.log('  cancelou: menu', await page.evaluate(() => !document.getElementById('menu').hidden), JSON.stringify(await info()));
  // Apagar
  await page.tap('#btn-erase'); await page.waitForTimeout(200);
  console.log('apagar:', await page.evaluate(() => document.querySelector('#dialog p').textContent));
  await page.screenshot({ path: `s-${W}-confirma-apagar.png` });
  await page.tap('#dialog .ok'); await page.waitForTimeout(300);
  console.log('  resultado:', await page.evaluate(() => document.querySelector('#dialog h2').textContent + ' | ' + document.querySelector('#dialog p').textContent), '| chaves', JSON.stringify(await keys()));
  await page.tap('#dialog .ok');
  await page.reload(); await ready(); await page.waitForTimeout(300);
  console.log('  após recarregar:', JSON.stringify(await info()), '| chaves', JSON.stringify(await keys()), '| volume', await page.evaluate(() => SMU.settings.volume));
  // Save corrompido
  await page.evaluate(() => localStorage.setItem('somaisum.save.v1', '{"format":1,"state":{'));
  await page.reload(); await ready(); await page.waitForTimeout(300);
  console.log('corrompido:', JSON.stringify(await info()));
  await page.tap('#btn-new'); await page.waitForTimeout(500);
  console.log('  novo jogo direto:', await page.evaluate(() => SMU.playing), '| save novo ok:', await page.evaluate(() => JSON.parse(localStorage.getItem('somaisum.save.v1')).state.time));
  // Sair do app (aba escondida) salva
  await page.evaluate(() => { SMU.game.state.needs.fome = 12; document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); dispatchEvent(new Event('pagehide')); });
  console.log('pagehide salvou fome:', await page.evaluate(() => JSON.parse(localStorage.getItem('somaisum.save.v1')).state.needs.fome));
  console.log('externas:', ext.length, 'erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
