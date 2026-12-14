// Planta vista de cima (ortográfica) do mapa real, para marcar lugares com coordenadas. Uso (de tests/e2e/out):
//   node ../planta.cjs ROOT X0 Z0 X1 Z1 PXM CORTE NOME   → planta-NOME.png (sem grade; a grade é desenhada depois, em Python)
// CORTE = altura (m) do corte horizontal (tira o tabuleiro do viaduto, telhados altos); 0 = sem corte. X para a direita, Z para BAIXO.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [ROOT, X0, Z0, X1, Z1, PXM, CORTE, NOME] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6], +process.argv[7], +process.argv[8], process.argv[9]];
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
(async () => {
  const W = Math.round((X1 - X0) * PXM), H = Math.round((Z1 - Z0) * PXM);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 860, height: 400 }, hasTouch: true, isMobile: true });
  await ctx.setOffline(true);
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') return r.abort();
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  await page.evaluate(() => { const r = SMU.renderer, o = r.render.bind(r); r.render = (s, c) => { window.__sc = s; return o(s, c); }; });
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  await page.evaluate(() => { const s = SMU.game.state; s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = 12 * 60; SMU.setCover(0); });
  await page.waitForTimeout(1500);
  const url = await page.evaluate(async ([X0, Z0, X1, Z1, W, H, CORTE]) => {
    const THREE = await import('three');
    const sc = window.__sc; sc.fog = null; for (const n of ['ceu','vida-no-ceu','luzes-da-cidade','chuva']) { const o = sc.getObjectByName(n); if (o) o.visible = false; } for (const c of sc.children) if (c.isGroup) c.visible = true;   // setores longe ficam ocultos pelo jogo
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.id = 'planta';
    const r = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true, antialias: true }); r.setSize(W, H, false);
    // câmera de cima: +X para a direita, +Z para baixo da imagem
    const top = CORTE || 80;
    const cam = new THREE.OrthographicCamera(X0, X1, -Z0, -Z1, 0.1, top + 5);
    cam.position.set(0, top, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    // ortográfica com up=-Z: a imagem fica com Z crescendo para baixo; ajusta os limites para isso
    cam.left = -(X1 - X0) / 2; cam.right = (X1 - X0) / 2; cam.top = (Z1 - Z0) / 2; cam.bottom = -(Z1 - Z0) / 2;
    cam.position.set((X0 + X1) / 2, top, (Z0 + Z1) / 2); cam.lookAt((X0 + X1) / 2, 0, (Z0 + Z1) / 2); cam.updateProjectionMatrix();
    const bg = sc.background; sc.background = new THREE.Color(0x1a1a1a);
    r.render(sc, cam); sc.background = bg;
    return cv.toDataURL('image/png');
  }, [X0, Z0, X1, Z1, W, H, CORTE]);
  fs.writeFileSync(`planta-${NOME}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('ok', W, H, 'erros:', errors.length, JSON.stringify(errors));
  await browser.close();
})();
