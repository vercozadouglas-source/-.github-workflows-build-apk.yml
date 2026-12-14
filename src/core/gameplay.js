import { createState } from './state.js';
import { createSurvival, faint, travel } from './survival.js';
import { movementLimits } from '../needs/needs.js';
import { sleep, sleepPlace, PLACE_TEXT } from '../needs/rest.js';
import { useItem, discardItem } from '../inventory/inventory.js';
import { avisoFissura, visual } from '../needs/substances.js';
import { craft } from '../crafting/recipes.js';
import { createInteractables, findTarget, actionLabel, perform } from '../interaction/interaction.js';
import { createPickupMeshes } from '../world/pickups.js';
import { respawnTick } from '../world/respawn.js';
import { createHud } from '../ui/hud.js';
import { createDialog } from '../ui/dialog.js';
import { createInventoryPanel } from '../ui/inventoryPanel.js';
import { ICONS } from '../ui/icons.js';
import { ALL_NPCS } from '../npc/index.js';
import { createNpcSim, initNpcState } from '../npc/npcs.js';
import { createCharacterView } from '../npc/view/characterView.js';
import { openConversation, choose } from '../npc/dialogue.js';
import { openFigurante, chooseFigurante, balaoFigurante } from '../npc/figurante.js';
import { createDialoguePanel } from '../ui/dialoguePanel.js';
import { createMissions } from '../missions/missions.js';
import { createEvents, nightOf } from '../events/events.js';
import { hourOf } from './clock.js';
import { RAIN, rainAt, isCovered } from '../weather/weather.js';


// Ciclo de sobrevivência ligado ao jogo: estado, HUD, interação, mochila, sono e desmaio.
// sfx(nome): som de interface/ação (src/audio/audio.js). extraPause(): telas de fora (configurações, menu).
// A região atual (cena, colisores, itens, NPCs) entra por bindRegion; onTravel(id) pede ao main para montar outra.
export { createState };
const NO_SIM = { list: [], byId: {}, update() {}, findNpc: () => null, rebind() {}, settle() {} };
/** Quanto dormiu, em palavras (11.1d: sem números de hora na tela). */
function sleptFor(hours, night) {
  if (hours < 1.5) return 'Cochilou um pouco';
  if (hours < 4) return 'Dormiu algumas horas';
  if (!night) return 'Dormiu boa parte do dia';
  return hours >= 6 ? 'Dormiu a noite toda' : 'Dormiu boa parte da noite';
}

export function createGameplay({ $, player, actions, camera, sfx = () => {}, extraPause = () => false, onTravel = () => {} }) {
  const state = createState();
  const survival = createSurvival(state);
  let world = null, interactables = [], pickups = { sync() {}, dispose() {} }, sim = NO_SIM, npcView = null;
  const efeito = $('efeito'); let tint = '';
  const hud = createHud({ needs: $('needs'), msg: $('msg'), action: $('action'), objective: $('objective') });
  const dialog = createDialog($('dialog'));
  let busy = false, target = null, pickupTimer = 0;
  let checkpoint = false, lastObjective, safeTimer = 0;
  const safe = { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw };
  const sectorAt = (p) => world?.sectors.find(({ area: [x0, z0, x1, z1] }) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1)?.id || null;

  /** Liga o jogo a uma região montada: itens, pontos de interesse, NPCs daquela região (bonecos na cena dela). */
  function bindRegion(w) {
    unbindRegion();
    world = w;
    interactables = createInteractables(w.pois, w.pickups);
    pickups = createPickupMeshes(w.scene, w.pickups);
    // NPCs: simulação (dados) + bonecos (visual). Colisores dos NPCs entram na lista do jogador.
    sim = w.npcs.length ? createNpcSim(w.npcs, state) : NO_SIM;
    const staticColliders = w.colliders.slice();
    for (const e of sim.list) w.colliders.push(e.box);
    npcView = createCharacterView(w.scene, sim, staticColliders, camera, $('npc-labels'));
    pickups.sync(state);
    target = null;
  }
  function unbindRegion() {
    if (!world) return;
    pickups.dispose(); npcView.dispose();
    pickups = { sync() {}, dispose() {} }; sim = NO_SIM; npcView = null; interactables = []; world = null;
  }

  // Missão inicial e eventos do mundo (etapa 6).
  const missions = createMissions(state);
  const events = createEvents(state, {
    profiles: Object.fromEntries(ALL_NPCS.map((p) => [p.id, p])),
    // NPC de outra região conta como longe/escondido.
    npcPos: (id) => { const e = sim.byId[id]; return e ? { x: e.s.x, z: e.s.z, hidden: e.hidden } : { x: 1e6, z: 1e6, hidden: true }; },
  });
  let talking = null;
  // NPC ainda a caminho da cama conta como acordado.
  const ctxOf = (t) => ({ npc: { rel: t.s.rel, slot: t.path.length ? { ...t.slot, pose: 'em_pe' } : t.slot }, profile: t.profile, state, now: state.time, hooks: missions.hooks, raining: !isCovered(world?.covers, player.pos) && rainAt(state) >= RAIN.wetAt });
  const talkCtx = () => ctxOf(talking);
  const talk = createDialoguePanel($('talk'), (id) => {
    if (id === '__close') { endTalk(); return; }
    const r = (talking.profile.kind === 'figurante' ? chooseFigurante : choose)(talkCtx(), id);
    if (r.hud) { hud.message(r.hud); sfx('ok'); }
    if (r.end) {
      if (r.line) talk.show(talking.profile, { line: r.line, mood: null, options: [{ id: '__close', label: 'Sair' }] });
      else endTalk();
    } else talk.show(talking.profile, r);
  });
  function startTalk(e) {
    if (e.profile.talk === 'balao') {   // transeunte (11.6): uma fala num aviso, sem painel nem pausa
      hud.message(`${e.profile.name}: “${balaoFigurante(ctxOf(e))}”`); sfx('notice');
      return;
    }
    talking = e; standUp();
    player.vel.x = player.vel.z = 0;
    talk.show(e.profile, (e.profile.kind === 'figurante' ? openFigurante : openConversation)(talkCtx()));
  }
  function endTalk() { talk.close(); talking = null; survival.resync(); }

  const bag = createInventoryPanel($('bag'), {
    onUse: (id) => { hud.message(useItem(state, id).text); sfx('use'); survival.resync(); },
    onDiscard: (id) => hud.message(discardItem(state, id).text),
    onCraft: (id) => { const r = craft(state, id); hud.message(r.text); if (r.ok) sfx('ok'); },
    onSleepHere: () => { bag.close(); doSleep(false); },
    sleepLabel: (s) => `Dormir aqui (${PLACE_TEXT[sleepPlace(s, false)]})`,
    journal: () => missions.journal(),
  });
  $('btn-bag').innerHTML = ICONS.bag;
  $('btn-bag').addEventListener('click', () => (bag.open ? bag.close() : bag.show(state)));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyI') bag.open ? bag.close() : bag.show(state);
    if (e.code === 'KeyE' && target && !paused()) act();
  });

  const paused = () => busy || bag.open || dialog.open || talk.open || extraPause();

  function standUp() { if (player.seated) { player.seated = false; } }

  function act() {
    if (!target) return;
    if (target.kind === 'npc') { startTalk(target.npc); sfx('talk'); return; }
    const r = perform(target, state);
    if (r.event === 'work') { doWork(r); return; }
    if (r.text) hud.message(r.text);
    sfx(r.event === 'pickup' ? 'pickup' : target.type === 'agua' ? 'drink' : 'ok');
    if (r.event === 'pickup') pickups.sync(state);
    if (r.event === 'sit') { player.seated = true; player.vel.x = player.vel.z = 0; }
    if (r.event === 'sleep') doSleep(r.sheltered, target.id);
    if (r.event === 'travel') { doTravel(target); return; }
    survival.resync();
  }

  /** Ônibus para outra região: tela escura, o tempo passa sentado, a região nova é montada e a anterior desmontada. */
  async function doTravel(p) {
    busy = true; standUp();
    player.vel.x = player.vel.z = player.vel.y = 0;
    const veil = $('travel');
    veil.querySelector('p').textContent = p.text || '';
    veil.hidden = false;
    await new Promise((ok) => requestAnimationFrame(() => { veil.classList.add('on'); setTimeout(ok, 450); }));
    travel(state, p.minutes || 0, p.mode);
    state.region = p.to;
    onTravel(p.to);                // main monta a região nova e chama bindRegion
    sim.settle();                  // tempo passou fora daqui: NPCs já no lugar da agenda
    const s = p.spot;
    Object.assign(player.pos, { x: s.x, y: s.y, z: s.z });
    player.yaw = s.yaw; player.pitch = 0; player.onGround = true;
    Object.assign(safe, s);
    survival.resync(); pickups.sync(state);
    await new Promise((ok) => setTimeout(ok, 1500));
    veil.classList.remove('on');
    setTimeout(() => { veil.hidden = true; }, 450);
    hud.message(`Chegou: ${world.name}.`);
    busy = false; checkpoint = true;
  }

  /** Atividade (etapa 10.4): o tempo já passou em runActivity; aqui só a tela escura com o que a pessoa fez e o resultado. */
  async function doWork(r) {
    busy = true; standUp();
    player.vel.x = player.vel.z = 0;
    const veil = $('travel');
    veil.querySelector('p').textContent = r.veil || '';
    veil.hidden = false;
    await new Promise((ok) => requestAnimationFrame(() => { veil.classList.add('on'); setTimeout(ok, 450); }));
    sim.settle();                  // NPCs no lugar da agenda depois do tempo trabalhado
    survival.resync(); pickups.sync(state);
    sfx('ok');
    await new Promise((ok) => setTimeout(ok, 1300));
    veil.classList.remove('on');
    setTimeout(() => { veil.hidden = true; }, 450);
    hud.message(r.text);
    busy = false; checkpoint = true;
  }

  /** poiId: lugar de dormir (barraco, marquise...) ou null para "dormir aqui". */
  async function doSleep(sheltered, poiId = null) {
    if (poiId) {
      const c = missions.canSleep(poiId);
      if (!c.ok) { hud.message(c.text); sfx('no'); return; }
    }
    busy = true; standUp();
    const startedAt = state.time;
    const ev = events.beforeSleep({ sheltered, sector: sectorAt(player.pos), startedAt, covered: isCovered(world?.covers, player.pos) });
    const place = ev.place || sleepPlace(state, sheltered);
    const wet = (ev.garoa && !sheltered) || ev.chuva;
    const agua = ev.chuva ? 'a chuva' : 'a garoa';
    await dialog.show({ title: 'Dormindo…', text: wet ? `Você se encolhe e tenta dormir, mas ${agua} não dá trégua.` : `Você se ajeita ${PLACE_TEXT[place]} e fecha os olhos.`, wait: 1800 });
    // De noite dorme até amanhecer (6h), a não ser que algo acorde antes; de dia, até descansar.
    const night = nightOf(startedAt) != null;
    const maxH = night ? Math.min(ev.maxHours, Math.max(1, (30 - hourOf(startedAt)) % 24)) : Math.min(ev.maxHours, 8);
    const r = sleep(state, place, maxH, { wakeWhenRested: !night });
    const b = r.before, a = r.after;
    let text = `${sleptFor(r.hours, night)} ${wet ? (ev.chuva ? 'na chuva' : 'na garoa') : PLACE_TEXT[place]}. Energia ${Math.round(b.energia)} → ${Math.round(a.energia)}. `
      + `Sede ${Math.round(a.sede)}, fome ${Math.round(a.fome)}.`;
    if (ev.notes.length) text += ' ' + ev.notes.join(' ');
    else if (place === 'chao') text += ' Dormir no chão descansa pouco: uma cama de papelão ou um abrigo ajudam.';
    await dialog.show({ title: 'Acordou', text, button: 'Levantar' });
    const epi = missions.afterSleep({ poiId, startedAt, garoa: ev.garoa });
    if (epi) {
      await dialog.show({ title: epi.title, text: epi.text, button: 'Continuar' });
      hud.message('Objetivo concluído: ' + epi.title + '.');
      sfx('objective');
    }
    survival.resync(); pickups.sync(state);
    busy = false; checkpoint = true;
  }

  async function doFaint() {
    busy = true; standUp();
    const r = faint(state);
    const W = world.wake;
    Object.assign(player.pos, { x: W.x, y: W.y, z: W.z });
    player.yaw = W.yaw; player.pitch = 0; player.vel.x = player.vel.z = player.vel.y = 0; player.onGround = true;
    const text = `Você acordou muitas horas depois, ${world.id === 'lapa' ? 'na área de descanso' : 'na calçada, perto de onde caiu'}. ${r.why}`
      + (r.gotWater ? ' Alguém deixou uma garrafa d\'água do seu lado.' : '')
      + ' Beba água e coma alguma coisa antes que o corpo chegue ao limite de novo.';
    await dialog.show({ title: 'Você desmaiou', text, button: 'Levantar' });
    survival.resync(); pickups.sync(state);
    Object.assign(safe, { x: W.x, y: W.y, z: W.z, yaw: W.yaw });
    busy = false; checkpoint = true;
  }

  return {
    state,
    get sim() { return sim; },
    get world() { return world; },
    bindRegion,
    unbindRegion,
    missions,
    events,
    paused,
    /** Antes de mover o jogador: limites de cansaço e levantar ao mexer. */
    beforeMove() {
      const lim = movementLimits(state);
      actions.run = actions.run && lim.canRun;
      actions.speedMult = lim.speedMult;
      if (player.seated) {
        if (Math.hypot(actions.moveX, actions.moveY) > 0.2) standUp();
        else { actions.moveX = actions.moveY = 0; }
      }
    },
    update(dt, now) {
      // 11.7a V4: tom de tela e campo de visão das substâncias
      const vis = visual(state);
      if (vis.tint !== tint) { tint = vis.tint; efeito.className = tint ? 'on t-' + tint : ''; }
      const fov = 70 + vis.fov; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      if (!paused()) {
        const running = actions.run && player.speed > 2.4;
        const covered = isCovered(world?.covers, player.pos);
        const chuva = !covered && rainAt(state) >= RAIN.wetAt;                 // 11.2b: ao relento na chuva cansa mais
        const r = survival.update(dt, { running, resting: player.seated ? 'sentado' : null, chuva });
        for (const m of r.alerts) { hud.message(m.text, m.level); sfx(m.level === 'critico' ? 'alert' : 'notice'); }
        if (r.fainted) doFaint();
        pickupTimer -= dt;
        if (pickupTimer <= 0) { pickupTimer = 1; if (world) respawnTick(state, world.pickups, player.pos, rainAt(state) >= RAIN.wetAt); pickups.sync(state); }
        sim.update(dt, player.pos);
        const fissura = avisoFissura(state); if (fissura) { hud.message(fissura.text, 'aviso'); sfx('notice'); }   // 11.7a: vontade de fumar, avisada antes
        for (const m of events.update({ sector: sectorAt(player.pos), pos: player.pos, covered })) { hud.message(m.text, m.level); sfx('notice'); }
        // Ponto seguro para o save: última posição com os pés no chão.
        safeTimer -= dt;
        if (safeTimer <= 0 && player.onGround) { safeTimer = 1; Object.assign(safe, { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw }); }
        target = null;
        if (!player.seated) {
          const item = findTarget(interactables, state, player.pos, player.yaw);
          const n = sim.findNpc(player.pos, player.yaw);
          const itemD = item ? Math.hypot(item.x - player.pos.x, item.z - player.pos.z) : Infinity;
          target = n && n.dist <= itemD + 0.5 ? { kind: 'npc', npc: n.npc } : item;
        }
        hud.setAction(target ? (target.kind === 'npc' ? (target.npc.profile.talk === 'balao' ? 'Falar com ' : 'Conversar com ') + target.npc.profile.name : actionLabel(target)) : null, act);
      } else {
        if (talking) sim.update(0, player.pos, talking.id);
        hud.setAction(null);
      }
      npcView?.update(dt, now / 1000, player.pos, talking?.id);
      hud.update(state, now);
      if (!busy) {
        const o = missions.objective(state.region);
        if (o !== lastObjective) { if (lastObjective !== undefined) { checkpoint = true; if (o) sfx('objective'); } lastObjective = o; }
        hud.setObjective(o);
      }
    },
    /** Botão voltar: fecha mochila ou conversa. true se fechou algo. */
    back() {
      if (bag.open) { bag.close(); return true; }
      if (talk.open) { endTalk(); return true; }
      return false;
    },
    /** Ponto seguro para salvar (pés no chão). */
    safePoint() { return { ...safe }; },
    get npcView() { return npcView; },                  // só para testes (contagens)
    /** true uma vez depois de algo importante (dormiu, desmaiou, missão avançou): hora de salvar. */
    takeCheckpoint() { const c = checkpoint; checkpoint = false; return c; },
    /** Troca o estado inteiro (save carregado ou jogo novo), sem recriar o mundo. */
    load(newState, spot) {
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, JSON.parse(JSON.stringify(newState)));
      state.region ||= 'lapa';                         // saves de antes da etapa 10
      initNpcState(state, ALL_NPCS);                   // relações de todos, mesmo os de outra região
      sim.rebind(); missions.init(); events.reset(); survival.resync();
      pickups.sync(state);
      talk.close(); talking = null; bag.close(); dialog.close(); busy = false; target = null;
      checkpoint = false; lastObjective = undefined;
      hud.reset();
      Object.assign(player.pos, { x: spot.x, y: spot.y, z: spot.z });
      player.yaw = spot.yaw; player.pitch = 0; player.seated = false; player.onGround = true;
      player.vel.x = player.vel.y = player.vel.z = 0;
      Object.assign(safe, spot);
    },
  };
}
