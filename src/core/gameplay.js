import { createState } from './state.js';
import { createSurvival, faint } from './survival.js';
import { movementLimits } from '../needs/needs.js';
import { sleep, sleepPlace, PLACE_TEXT } from '../needs/rest.js';
import { useItem, discardItem } from '../inventory/inventory.js';
import { craft } from '../crafting/recipes.js';
import { createInteractables, findTarget, actionLabel, perform } from '../interaction/interaction.js';
import { createPickupMeshes } from '../world/pickups.js';
import { createHud } from '../ui/hud.js';
import { createDialog } from '../ui/dialog.js';
import { createInventoryPanel } from '../ui/inventoryPanel.js';
import { ICONS } from '../ui/icons.js';
import { LAPA_NPCS } from '../npc/index.js';
import { createNpcSim } from '../npc/npcs.js';
import { createNpcView } from '../npc/npcView.js';
import { openConversation, choose } from '../npc/dialogue.js';
import { createDialoguePanel } from '../ui/dialoguePanel.js';
import { createMissions } from '../missions/missions.js';
import { createEvents, nightOf } from '../events/events.js';
import { hourOf } from './clock.js';

const WAKE_SPOT = { x: -47, z: -19.5, yaw: 0 };   // área de descanso, de frente para a marquise

// Ciclo de sobrevivência ligado ao jogo: estado, HUD, interação, mochila, sono e desmaio.
export function createGameplay({ $, world, scene, player, actions, camera }) {
  const state = createState();
  const survival = createSurvival(state);
  const interactables = createInteractables(world.pois, world.pickups);
  const pickups = createPickupMeshes(scene, world.pickups);
  const hud = createHud({ clock: $('clock'), needs: $('needs'), msg: $('msg'), action: $('action'), objective: $('objective') });
  const dialog = createDialog($('dialog'));
  let busy = false, target = null, pickupTimer = 0;
  const sectorAt = (p) => world.sectors.find(({ area: [x0, z0, x1, z1] }) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1)?.id || null;

  // NPCs: simulação (dados) + bonecos (visual). Colisores dos NPCs entram na lista do jogador.
  const sim = createNpcSim(LAPA_NPCS, state);
  const staticColliders = world.colliders.slice();
  for (const e of sim.list) world.colliders.push(e.box);
  const npcView = createNpcView(scene, sim, staticColliders, camera, $('npc-labels'));

  // Missão inicial e eventos do mundo (etapa 6).
  const missions = createMissions(state);
  const events = createEvents(state, {
    profiles: Object.fromEntries(LAPA_NPCS.map((p) => [p.id, p])),
    npcPos: (id) => { const e = sim.byId[id]; return { x: e.s.x, z: e.s.z, hidden: e.hidden }; },
  });
  let talking = null;
  // NPC ainda a caminho da cama conta como acordado.
  const talkCtx = () => ({ npc: { rel: talking.s.rel, slot: talking.path.length ? { ...talking.slot, pose: 'em_pe' } : talking.slot }, profile: talking.profile, state, now: state.time, hooks: missions.hooks });
  const talk = createDialoguePanel($('talk'), (id) => {
    if (id === '__close') { endTalk(); return; }
    const r = choose(talkCtx(), id);
    if (r.hud) hud.message(r.hud);
    if (r.end) {
      if (r.line) talk.show(talking.profile, { line: r.line, mood: null, options: [{ id: '__close', label: 'Sair' }] });
      else endTalk();
    } else talk.show(talking.profile, r);
  });
  function startTalk(e) {
    talking = e; standUp();
    player.vel.x = player.vel.z = 0;
    talk.show(e.profile, openConversation(talkCtx()));
  }
  function endTalk() { talk.close(); talking = null; survival.resync(); }

  const bag = createInventoryPanel($('bag'), {
    onUse: (id) => { hud.message(useItem(state, id).text); survival.resync(); },
    onDiscard: (id) => hud.message(discardItem(state, id).text),
    onCraft: (id) => hud.message(craft(state, id).text),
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

  const paused = () => busy || bag.open || dialog.open || talk.open;

  function standUp() { if (player.seated) { player.seated = false; } }

  function act() {
    if (!target) return;
    if (target.kind === 'npc') { startTalk(target.npc); return; }
    const r = perform(target, state);
    if (r.text) hud.message(r.text);
    if (r.event === 'pickup') pickups.sync(state);
    if (r.event === 'sit') { player.seated = true; player.vel.x = player.vel.z = 0; }
    if (r.event === 'sleep') doSleep(r.sheltered, target.id);
    survival.resync();
  }

  /** poiId: lugar de dormir (barraco, marquise...) ou null para "dormir aqui". */
  async function doSleep(sheltered, poiId = null) {
    if (poiId) {
      const c = missions.canSleep(poiId);
      if (!c.ok) { hud.message(c.text); return; }
    }
    busy = true; standUp();
    const startedAt = state.time;
    const ev = events.beforeSleep({ sheltered, sector: sectorAt(player.pos), startedAt });
    const place = ev.place || sleepPlace(state, sheltered);
    const wet = ev.garoa && !sheltered;
    await dialog.show({ title: 'Dormindo…', text: wet ? 'Você se encolhe e tenta dormir, mas a garoa não dá trégua.' : `Você se ajeita ${PLACE_TEXT[place]} e fecha os olhos.`, wait: 1800 });
    // De noite dorme até amanhecer (6h), a não ser que algo acorde antes; de dia, até descansar.
    const night = nightOf(startedAt) != null;
    const maxH = night ? Math.min(ev.maxHours, Math.max(1, (30 - hourOf(startedAt)) % 24)) : Math.min(ev.maxHours, 8);
    const r = sleep(state, place, maxH, { wakeWhenRested: !night });
    const b = r.before, a = r.after;
    let text = `Dormiu ${r.hours.toFixed(r.hours % 1 ? 1 : 0)} h ${wet ? 'na garoa' : PLACE_TEXT[place]}. Energia ${Math.round(b.energia)} → ${Math.round(a.energia)}. `
      + `Sede ${Math.round(a.sede)}, fome ${Math.round(a.fome)}.`;
    if (ev.notes.length) text += ' ' + ev.notes.join(' ');
    else if (place === 'chao') text += ' Dormir no chão descansa pouco: uma cama de papelão ou um abrigo ajudam.';
    await dialog.show({ title: 'Acordou', text, button: 'Levantar' });
    const epi = missions.afterSleep({ poiId, startedAt, garoa: ev.garoa });
    if (epi) {
      await dialog.show({ title: epi.title, text: epi.text, button: 'Continuar' });
      hud.message('Objetivo concluído: ' + epi.title + '.');
    }
    survival.resync(); pickups.sync(state);
    busy = false;
  }

  async function doFaint() {
    busy = true; standUp();
    const r = faint(state);
    Object.assign(player.pos, { x: WAKE_SPOT.x, y: 0.15, z: WAKE_SPOT.z });
    player.yaw = WAKE_SPOT.yaw; player.pitch = 0; player.vel.x = player.vel.z = player.vel.y = 0; player.onGround = true;
    const text = `Você acordou ${r.hours} horas depois, na área de descanso. ${r.why}`
      + (r.gotWater ? ' Alguém deixou uma garrafa d\'água do seu lado.' : '')
      + ' Beba água e coma alguma coisa antes que o corpo chegue ao limite de novo.';
    await dialog.show({ title: 'Você desmaiou', text, button: 'Levantar' });
    survival.resync(); pickups.sync(state);
    busy = false;
  }

  pickups.sync(state);

  return {
    state,
    sim,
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
      if (!paused()) {
        const running = actions.run && player.speed > 2.4;
        const r = survival.update(dt, { running, resting: player.seated ? 'sentado' : null });
        for (const m of r.alerts) hud.message(m.text, m.level);
        if (r.fainted) doFaint();
        pickupTimer -= dt;
        if (pickupTimer <= 0) { pickupTimer = 1; pickups.sync(state); }
        sim.update(dt, player.pos);
        for (const m of events.update({ sector: sectorAt(player.pos), pos: player.pos })) hud.message(m.text, m.level);
        target = null;
        if (!player.seated) {
          const item = findTarget(interactables, state, player.pos, player.yaw);
          const n = sim.findNpc(player.pos, player.yaw);
          const itemD = item ? Math.hypot(item.x - player.pos.x, item.z - player.pos.z) : Infinity;
          target = n && n.dist <= itemD + 0.5 ? { kind: 'npc', npc: n.npc } : item;
        }
        hud.setAction(target ? (target.kind === 'npc' ? 'Conversar com ' + target.npc.profile.name : actionLabel(target)) : null, act);
      } else {
        if (talking) sim.update(0, player.pos, talking.id);
        hud.setAction(null);
      }
      npcView.update(dt, now / 1000, player.pos);
      hud.update(state, now);
      hud.setObjective(busy ? undefined : missions.objective());
    },
  };
}
