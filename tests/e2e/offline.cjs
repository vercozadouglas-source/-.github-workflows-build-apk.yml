const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 860, height: 400 }, isMobile: true, hasTouch: true });
  await ctx.setOffline(true);
  const local = [], external = [], errors = [];
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.host !== 'jogo.local') { external.push(r.request().url()); return r.abort(); }
    const p = path.join(ROOT, u.pathname);
    local.push(u.pathname);
    r.fulfill({ status: fs.existsSync(p) ? 200 : 404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p) ? fs.readFileSync(p) : '' });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', q => errors.push('falhou: ' + q.url()));
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 15000 });
  await page.tap('#btn-new'); await page.tap('#btn-perf'); await page.tap('#btn-quality');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1500); await page.keyboard.up('KeyW');
  const moved = await page.evaluate(() => SMU.player.pos.z);
  const fonts = await page.evaluate(() => [...document.fonts].map(f => f.family));
  console.log('modo offline: sim');
  console.log('requisições locais:', local.length, [...new Set(local.map(p => p.split('/').slice(0,2).join('/')))].join(' '));
  console.log('requisições externas:', external.length ? external : 'nenhuma');
  console.log('fontes web carregadas:', fonts.length ? fonts : 'nenhuma');
  console.log('jogador andou (z):', moved.toFixed(2));
  console.log('erros:', errors.length ? errors : 'nenhum');
  await browser.close();
})();
