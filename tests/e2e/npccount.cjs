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
  // 11.9a: contagens objetivas dos bonecos dos NPCs (não é FPS). Mesma hora e mesma câmera, para comparar antes/depois da refatoração.
  await page.tap('#btn-new'); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#dialog .ok')?.click());
  const count = (label) => page.evaluate((label) => {
    const scene = SMU.world.scene, r = SMU.renderer.info;
    let meshes = 0, tris = 0, visible = 0; const geos = new Set(), mats = new Set();
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.material?.vertexColors || !o.geometry.attributes.color) return;
      // só bonecos: malhas com cor por vértice dentro de um Group solto na raiz da cena (os setores são Groups de setor, com material por textura)
      let p = o; while (p.parent && p.parent !== scene) p = p.parent;
      if (p.parent !== scene || !p.isGroup || p.children.length !== 1) return;
      meshes++; geos.add(o.geometry.uuid); mats.add(o.material.uuid);
      const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
      tris += n / 3; let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) visible++;
    });
    const sim = SMU.game.sim;
    return { label, npcs: sim?.list?.length ?? 0, malhas: meshes, visiveis: visible, triangulos: tris, geometrias: geos.size, materiais: mats.size, rotulos: document.querySelectorAll('.npc-name').length };
  }, label);
  const setup = async (region, hour, x, z, tx, tz) => {
    await page.evaluate(([rid, h]) => { const s = SMU.game.state; if (s.region !== rid) { SMU.useRegion(rid); s.region = rid; } SMU.setCover(0); s.events.clima ||= {}; for (let d = 1; d <= 3; d++) s.events.clima[d] = { tipo: 'limpo' }; s.time = h * 60; }, [region, hour]);
    await page.waitForTimeout(900);
    await page.evaluate(([x, z, tx, tz]) => { const p = SMU.player; Object.assign(p.pos, { x, y: SMU.world.id === 'lapa' ? 0.15 : p.pos.y, z }); p.vel.x = p.vel.z = 0; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = 0; }, [x, z, tx, tz]);
    await page.waitForTimeout(700);
  };
  const out = [];
  // Lapa às 8h: Cida na barraca, Jorge na rua comercial, Bia no sinal
  await setup('lapa', 8, 0, 8, 0, -4);
  out.push(await count('lapa 8h')); out.push(await count('lapa 8h (de novo)'));
  await setup('lapa', 22, 0, 8, 0, -4);
  out.push(await count('lapa 22h'));
  // Contrato do rig (docs/ARQUITETURA_PERSONAGENS.md): cada tipo de corpo cumpre a mesma interface e libera tudo no dispose
  const contrato = await page.evaluate(async () => {
    const res = {};
    const look = { skin: 0x7a5236, top: 0xa08a68, legs: 0x6c6a66, extra: 0x3f5a7a, hair: 0xd8cfb8, height: 1.72, hat: 'chapeu' };
    const mods = { boxes: ['/src/npc/view/rigs/boxes.js', 'createBoxesRig'] };
    for (const [nome, [path, fn]] of Object.entries(mods)) {
      const m = await import(path), rig = m[fn](look, { phase: 1 });
      const info = SMU.renderer.info.memory.geometries;
      const falta = ['setAnimation', 'update', 'setLOD', 'dispose'].filter((k) => typeof rig[k] !== 'function');
      if (!rig.object3d || !(rig.height > 1.5)) falta.push('object3d/height');
      for (const p of ['idle', 'walk', 'sit', 'lie', 'juggle']) { rig.setAnimation(p, { talking: true }); rig.update(0.016, 1.234); }
      rig.setLOD(1); rig.dispose();
      res[nome] = { falta, aposDispose: rig.object3d.parent === null };
    }
    return res;
  });
  console.log('CONTRATO', JSON.stringify(contrato));
  for (const [n, c] of Object.entries(contrato)) { if (c.falta.length || !c.aposDispose) errors.push(`rig ${n} não cumpre o contrato: ${JSON.stringify(c)}`); }
  const viewStats = await page.evaluate(() => SMU.game.npcView?.stats?.());
  console.log('DIRETOR', JSON.stringify(viewStats));
  if (!viewStats || viewStats.npcs !== 3) errors.push('diretor não expôs contagens');
  for (const o of out) console.log('CONTAGENS', JSON.stringify(o));
  const same = JSON.stringify({ ...out[0], label: 0 }) === JSON.stringify({ ...out[1], label: 0 });
  if (!same) { errors.push('contagens instáveis entre duas leituras iguais'); }
  if (!out[0].malhas) { errors.push('nenhum boneco encontrado: o seletor da contagem está errado'); }
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
