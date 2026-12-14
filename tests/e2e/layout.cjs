const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [w, h] of [[836, 323], [640, 360], [915, 412]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
    const page = await ctx.newPage();
    await page.goto('http://jogo.local/index.html');
    await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto');
    await page.tap('#btn-new');
    // Pior caso: 4 necessidades críticas, aviso longo, lugar, botão de ação, joystick ativo
    await page.evaluate(() => { const s = SMU.game.state; Object.assign(s.needs, { sede: 10, fome: 10, energia: 10, saude: 20 });
      const p = SMU.player; Object.assign(p.pos, { x: 8, y: .15, z: -0.8 }); p.yaw = 0; });
    await page.waitForTimeout(400);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 110, y: h - 110, id: 1 }] });
    await page.evaluate(() => { document.getElementById('place').classList.add('on'); });
    await page.waitForTimeout(200);
    const rects = await page.evaluate(() => {
      const ids = ['objective', 'needs', 'msg', 'place', 'action', 'hud', 'stick'];
      return ids.map(id => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); const vis = !e.hidden && getComputedStyle(e).display !== 'none' && r.width > 0;
        return vis ? { id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; }).filter(Boolean);
    });
    const hits = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) hits.push(a.id + '×' + b.id);
      }
    const off = rects.filter(r => r.x0 < 0 || r.y0 < 0 || r.x1 > w || r.y1 > h).map(r => r.id);
    console.log(`${w}x${h}: sobreposições ${hits.length ? hits.join(', ') : 'nenhuma'} · fora da tela ${off.length ? off : 'nenhum'} · msg="${await page.evaluate(() => document.getElementById('msg').textContent)}"`);
    await page.screenshot({ path: `l-${w}x${h}-hud.png` });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.evaluate(() => { const s = SMU.game.state; for (const id of ['garrafa_agua','manga','pao','papelao','pano','curativo','lata_feijao','garrafa_vazia']) s.inventory.items.push({ id, qty: 2 }); });
    await page.tap('#btn-bag'); await page.waitForTimeout(200);
    const scroll = await page.evaluate(() => { const e = document.querySelector('#bag .sheet'); return [e.scrollHeight, e.clientHeight]; });
    console.log(`   mochila: altura do conteúdo ${scroll[0]} / visível ${scroll[1]} (rola: ${scroll[0] > scroll[1]})`);
    await page.screenshot({ path: `l-${w}x${h}-bag.png` });
    await ctx.close();
  }
  await browser.close();
})();
