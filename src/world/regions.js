import { LAPA } from './regions/lapa.js';
import { MEIER } from './regions/meier.js';

// Registro de regiões. Nova região = novo arquivo em regions/ + uma linha aqui.
// Formato: { id, name, sectors, spawn, wake, pois (portais incluídos), pickups, npcs }.
export const REGIONS = { [LAPA.id]: LAPA, [MEIER.id]: MEIER };
export const DEFAULT_REGION = LAPA.id;
export const regionDef = (id) => REGIONS[id] || REGIONS[DEFAULT_REGION];
