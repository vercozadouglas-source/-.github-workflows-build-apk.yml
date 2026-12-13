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
  await page.tap('#btn-new');
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    const gl = SMU.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context');
    SMU.game.state.needs.fome = 21.5;
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    const during = [document.getElementById('fatal').hidden, document.querySelector('#fatal h2').textContent, JSON.parse(localStorage.getItem('somaisum.save.v1')).state.needs.fome];
    ext.restoreContext();
    await new Promise((r) => setTimeout(r, 800));
    return { during, after: document.getElementById('fatal').hidden, lost: gl.isContextLost() };
  });
  console.log('perda:', JSON.stringify(r.during), '| depois: overlay oculto', r.after, '| contexto perdido', r.lost);
  await page.screenshot({ path: `c-${W}-restaurado.png` });
  // perda sem volta: depois de 4 s oferece recarregar
  await page.evaluate(() => SMU.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
  await page.waitForTimeout(4500);
  console.log('sem volta:', await page.evaluate(() => [document.querySelector('#fatal h2').textContent, document.querySelector('#fatal button').hidden]));
  await page.screenshot({ path: `c-${W}-sem-volta.png` });
  await page.tap('#fatal button'); await page.waitForTimeout(1500);
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto');
  console.log('recarregou: continuar =', await page.evaluate(() => document.getElementById('save-info').textContent));
  console.log('externas:', ext.length, 'erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
