// 11.9b B1: folha de teste das peças do gerador de corpo (fora do mapa: serve só para ver a geometria; o aceite visual é no mapa real, B2/B3).
// Uso (de tests/e2e/out): node ../variantes.cjs ROOT  → variantes.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 520 } });
  await ctx.setOffline(true);
  const errors = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'jogo.local') return r.abort();
    const p = path.join(ROOT, u.pathname); r.fulfill({ status: fs.existsSync(p)?200:404, contentType: TYPES[path.extname(p)], body: fs.existsSync(p)?fs.readFileSync(p):'' }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://jogo.local/index.html');
  await page.waitForFunction(() => document.getElementById('start-status').textContent === 'pronto', null, { timeout: 20000 });
  const out = await page.evaluate(async () => {
    const THREE = await import('three');
    const { createProceduralRig } = await import('/src/npc/view/rigs/procedural.js');
    const BASE = { skin: 0x7a4a30, top: 0x8f86c9, legs: 0x3f5f9a, extra: 0xd8cbb8, hair: 0x2a1a12, height: 1.62 };
    const V = [
      { ...BASE, body: { shoulder: 0.9, chest: 1.06, waist: 0.9, hip: 1.1 }, sleeve: 'curta', apron: 0xf0ece4, hat: 'turbante', hatColor: 0x6a8fd0, collar: false },
      { ...BASE, top: 0x6b4a2e, legs: 0x4f79a8, body: { shoulder: 0.88, chest: 1.04, waist: 0.88, hip: 1.04 }, sleeve: 'regata', hairStyle: 'crespo', bag: 'mochila', collar: false, height: 1.64 },
      { ...BASE, top: 0xd9d2c0, legs: 0x5a5c66, hair: 0xc9c4bc, sleeve: 'regata', suspenders: 0x3a332c, collar: false, height: 1.68 },
      { ...BASE, top: 0x3a3a3a, sleeve: 'regata', hairStyle: 'preso', bag: 'tiracolo', apron: 0x5a8a4a, collar: false },
      { ...BASE, top: 0x4a5878, legs: 0x5a4632, hat: 'capuz', beard: true, beardColor: 0x2a1e18, bag: true, collar: false, height: 1.74 },
    ];
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 520; document.body.appendChild(cv);
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
    const r = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true, antialias: true });
    r.setSize(1200, 520, false);
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x8aa0b4);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.4)); const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, -3); sc.add(d);
    const rigs = [];
    for (const row of [0, 1]) V.forEach((look, i) => {
      const rig = createProceduralRig(look, { phase: i }); rig.setAnimation('idle'); rig.update(0.1, 0);
      rig.object3d.position.set((i - 2) * 0.62, 0, 0); rig.object3d.rotation.y = row ? Math.PI * 0.9 : 0.15;
      sc.add(rig.object3d); rigs.push({ rig, row });
    });
    // duas filas: frente (esquerda) e costas (direita), em duas viewports
    const cam = new THREE.PerspectiveCamera(30, 600 / 520, 0.1, 50);
    r.setScissorTest(true);
    for (const row of [0, 1]) {
      rigs.forEach((o) => { o.rig.object3d.visible = o.row === row; });
      cam.position.set(0, 1.0, -5.6); cam.lookAt(0, 0.9, 0); cam.aspect = 600 / 520; cam.updateProjectionMatrix();
      r.setViewport(row * 600, 0, 600, 520); r.setScissor(row * 600, 0, 600, 520); r.render(sc, cam);
    }
    return { tris: rigs.filter((o) => o.row === 0).map((o) => o.rig.skinned.geometry.index.count / 3) };
  });
  console.log(JSON.stringify(out));
  await page.screenshot({ path: 'variantes.png' });
  console.log('erros:', errors.length, JSON.stringify(errors));
  await browser.close();
})();
