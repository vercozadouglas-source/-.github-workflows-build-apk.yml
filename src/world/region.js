import * as THREE from 'three';
import { createSectorBuilder } from './builder.js';
export { LAPA } from './regions/lapa.js';

// Monta UMA região (cena própria, colisores, setores, pontos de interesse). Só a região atual fica na memória:
// ao viajar, a anterior é desmontada com disposeRegion. Os materiais/texturas (mats) são criados uma vez e compartilhados.
export function buildRegion(def, mats) {
  const scene = new THREE.Scene();
  const sky = 0xc8c2b8;                     // fim de tarde nublado (provisório; sem ciclo dia/noite)
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 25, 70);
  scene.add(new THREE.HemisphereLight(0xe6ebef, 0x5b5046, 2.1));
  const sun = new THREE.DirectionalLight(0xffe2bd, 1.9);
  sun.position.set(-30, 40, 20);
  scene.add(sun);

  // Chão de segurança abaixo de tudo (evita "buracos" visuais)
  const base = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x3a3633 }));
  base.rotation.x = -Math.PI / 2; base.position.y = def.groundY ?? -0.06;   // regiões no alto (Santa Teresa) têm o chão bem abaixo
  scene.add(base);

  const sectors = [];
  const colliders = [];
  const allPois = [...def.pois];
  for (const s of def.sectors) {
    const b = createSectorBuilder(mats);
    s.build(b);
    const { group, colliders: col, pois } = b.finish(s.id);
    pois.forEach((p, i) => allPois.push({ id: `${s.id}-${p.type}-${i}`, sector: s.id, ...p }));
    scene.add(group);
    const box = new THREE.Box3().setFromObject(group);
    sectors.push({ id: s.id, name: s.name, area: s.area, group, bounds: box });
    for (const c of col) colliders.push(c);
  }
  return { id: def.id, name: def.name, def, scene, colliders, sectors, spawn: def.spawn, wake: def.wake || def.spawn,
    pois: allPois, pickups: def.pickups || [], npcs: def.npcs || [], mats };
}

/** Libera da placa de vídeo as malhas da região (os materiais compartilhados ficam). */
export function disposeRegion(world) {
  const shared = new Set(Object.values(world.mats));
  world.scene.traverse((o) => {
    o.geometry?.dispose();
    if (o.material && !shared.has(o.material)) o.material.dispose();
  });
  world.scene.clear();
}
