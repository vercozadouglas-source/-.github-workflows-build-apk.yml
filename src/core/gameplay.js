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

const WAKE_SPOT = { x: -47, z: -19.5, yaw: 0 };   // área de descanso, de frente para a marquise

// Ciclo de sobrevivência ligado ao jogo: estado, HUD, interação, mochila, sono e desmaio.
export function createGameplay({ $, world, scene, player, actions }) {
  const state = createState();
  const survival = createSurvival(state);
  const interactables = createInteractables(world.pois, world.pickups);
  const pickups = createPickupMeshes(scene, world.pickups);
  const hud = createHud({ clock: $('clock'), needs: $('needs'), msg: $('msg'), action: $('action') });
  const dialog = createDialog($('dialog'));
  let busy = false, target = null, pickupTimer = 0;

  const bag = createInventoryPanel($('bag'), {
    onUse: (id) => { hud.message(useItem(state, id).text); survival.resync(); },
    onDiscard: (id) => hud.message(discardItem(state, id).text),
    onCraft: (id) => hud.message(craft(state, id).text),
    onSleepHere: () => { bag.close(); doSleep(false); },
    sleepLabel: (s) => `Dormir aqui (${PLACE_TEXT[sleepPlace(s, false)]})`,
  });
  $('btn-bag').innerHTML = ICONS.bag;
  $('btn-bag').addEventListener('click', () => (bag.open ? bag.close() : bag.show(state)));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyI') bag.open ? bag.close() : bag.show(state);
    if (e.code === 'KeyE' && target && !paused()) act();
  });

  const paused = () => busy || bag.open || dialog.open;

  function standUp() { if (player.seated) { player.seated = false; } }

  function act() {
    if (!target) return;
    const r = perform(target, state);
    if (r.text) hud.message(r.text);
    if (r.event === 'pickup') pickups.sync(state);
    if (r.event === 'sit') { player.seated = true; player.vel.x = player.vel.z = 0; }
    if (r.event === 'sleep') doSleep(r.sheltered);
    survival.resync();
  }

  async function doSleep(sheltered) {
    busy = true; standUp();
    const place = sleepPlace(state, sheltered);
    await dialog.show({ title: 'Dormindo…', text: `Você se ajeita ${PLACE_TEXT[place]} e fecha os olhos.`, wait: 1800 });
    const r = sleep(state, place);
    const b = r.before, a = r.after;
    let text = `Dormiu ${r.hours.toFixed(r.hours % 1 ? 1 : 0)} h ${PLACE_TEXT[place]}. Energia ${Math.round(b.energia)} → ${Math.round(a.energia)}. `
      + `Sede ${Math.round(a.sede)}, fome ${Math.round(a.fome)}.`;
    if (place === 'chao') text += ' Dormir no chão descansa pouco: uma cama de papelão ou um abrigo ajudam.';
    await dialog.show({ title: 'Acordou', text, button: 'Levantar' });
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
        target = player.seated ? null : findTarget(interactables, state, player.pos, player.yaw);
        hud.setAction(target ? actionLabel(target) : null, act);
      } else {
        hud.setAction(null);
      }
      hud.update(state, now);
    },
  };
}
