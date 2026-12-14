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
    const look = (await import('/src/npc/data/jorge.js')).default.look;   // o piloto, com barba, chapéu e sacola (o caso mais caro)
    const mods = { boxes: ['/src/npc/view/rigs/boxes.js', 'createBoxesRig'], procedural: ['/src/npc/view/rigs/procedural.js', 'createProceduralRig'] };
    const THREE = await import('three');
    for (const [nome, [path, fn]] of Object.entries(mods)) {
      const m = await import(path), rig = m[fn](look, { phase: 1 });
      const info = SMU.renderer.info.memory.geometries;
      const falta = ['setAnimation', 'update', 'setLOD', 'dispose'].filter((k) => typeof rig[k] !== 'function');
      if (!rig.object3d || !(rig.height > 1.5)) falta.push('object3d/height');
      for (const p of ['idle', 'walk', 'sit', 'lie', 'juggle']) { rig.setAnimation(p, { talking: true }); rig.update(0.016, 1.234); }
      // corpo procedural: orçamento, um desenho só, ossos, altura e pés no chão (em pé e sentado)
      if (rig.skinned) {
        const g = rig.skinned.geometry, tris = g.index.count / 3;
        let meshes = 0; rig.object3d.traverse((o) => { if (o.isMesh) meshes++; });
        const box = () => { rig.object3d.updateMatrixWorld(true); return new THREE.Box3().setFromObject(rig.object3d, true); };
        const settle = (p) => { rig.setAnimation(p); for (let i = 0; i < 30; i++) rig.update(0.016, 0); };   // 0,48 s: passa da mistura de 0,25 s entre posturas
        settle('idle'); const em = box();
        settle('sit'); const se = box();
        settle('lie'); const de = box();
        res[nome + ':medidas'] = { tris, meshes, ossos: rig.skinned.skeleton.bones.length, emPe: [+em.min.y.toFixed(3), +em.max.y.toFixed(3)], sentado: [+se.min.y.toFixed(3), +se.max.y.toFixed(3)], deitado: [+de.min.y.toFixed(3), +de.max.y.toFixed(3)] };
        const m = res[nome + ':medidas'];
        if (tris > 1500) falta.push('triângulos ' + tris + ' > 1500');
        if (meshes !== 1) falta.push('malhas ' + meshes);
        if (Math.abs(m.emPe[0]) > 0.02 || m.emPe[1] < look.height || m.emPe[1] > look.height + 0.12) falta.push('altura/pé em pé ' + m.emPe);
        if (Math.abs(m.sentado[0]) > 0.02 || m.sentado[1] > 1.3) falta.push('sentado fora do chão ' + m.sentado);
        if (Math.abs(m.deitado[0]) > 0.03 || m.deitado[1] > 0.5) falta.push('deitado fora do chão ' + m.deitado);
      }
      rig.setLOD(1); rig.dispose();
      res[nome] = { falta, aposDispose: rig.object3d.parent === null, geometriasLiberadas: SMU.renderer.info.memory.geometries <= info };
    }
    return res;
  });
  console.log('CONTRATO', JSON.stringify(contrato));
  for (const [n, c] of Object.entries(contrato)) { if (n.includes(':')) continue; if (c.falta.length || !c.aposDispose) errors.push(`rig ${n} não cumpre o contrato: ${JSON.stringify(c)}`); }
  const viewStats = await page.evaluate(() => SMU.game.npcView?.stats?.());
  console.log('DIRETOR', JSON.stringify(viewStats));
  if (!viewStats || viewStats.npcs !== 16) errors.push('diretor não expôs contagens');
  for (const o of out) console.log('CONTAGENS', JSON.stringify(o));
  const same = JSON.stringify({ ...out[0], label: 0 }) === JSON.stringify({ ...out[1], label: 0 });
  if (!same) { errors.push('contagens instáveis entre duas leituras iguais'); }
  if (!out[0].malhas) { errors.push('nenhum boneco encontrado: o seletor da contagem está errado'); }
  console.log('erros:', errors.length, JSON.stringify(errors), '| externos:', ext.length);
  await browser.close();
})();
