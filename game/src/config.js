// ASHENVALE tuning — one day = 75s day + 45s night. Survive 3 days to win.
export const CFG = {
  W: 1280, H: 720,
  WORLD_W: 2600, WORLD_H: 1800,
  DAY_LEN: 75, NIGHT_LEN: 45, DAYS_TO_WIN: 3,
  PLAYER_SPEED: 215, RUN_MULT: 1.55,
  MAX_HEALTH: 100, MAX_HUNGER: 100, MAX_STAMINA: 100,
  HUNGER_DRAIN: 100 / 150,      // ~150s to empty from full
  STARVE_DPS: 2.5,              // health lost per second at hunger 0
  CAMPFIRE_HEAL: 2.0,           // hp/s near campfire while hunger > 50
  SLEEP_HEAL: 30,
  BERRY_FOOD: 25, MUSHROOM_RAW_FOOD: 15, MUSHROOM_RAW_HURT: 5,
  COOKED_FOOD: 50, MUSHROOM_COOKED_FOOD: 30,
  WOLF_BITE: 15, WOLF_HP: 2,    // axe hits to drive one wolf off
  SCORE_PER_DAY: 500, SCORE_PER_WOLF: 120, SCORE_PER_BUILD: 80,
  COSTS: {
    campfire: { wood: 5, stone: 3, label: 'Campfire' },
    shelter:  { wood: 8, fiber: 4, label: 'Shelter' },
    spikes:   { wood: 4, stone: 2, label: 'Spikes' },
    torch:    { wood: 2, fiber: 1, label: 'Torch' },
  },
  INV_MAX: 99,
  ITEMS: ['wood', 'stone', 'berry', 'fiber', 'mushroom', 'torch'],
  ITEM_LABEL: { wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber', mushroom: 'Mushroom', torch: 'Torch' },
  ITEM_COLOR: { wood: '#b07a3e', stone: '#9aa0a8', berry: '#d43d4e', fiber: '#7fae5a', mushroom: '#c98ad0', torch: '#ffb347' },
};
export function dayPhase(t) {
  // t = seconds since day 1 dawn. Returns {day (1-based), phase: 'day'|'night', frac 0..1 in phase, label}
  const cycle = CFG.DAY_LEN + CFG.NIGHT_LEN;
  const day = Math.floor(t / cycle) + 1;
  const inCycle = t % cycle;
  if (inCycle < CFG.DAY_LEN) {
    const f = inCycle / CFG.DAY_LEN;
    const label = f < 0.33 ? 'Morning' : f < 0.66 ? 'Afternoon' : 'Dusk';
    return { day, phase: 'day', frac: f, label: `Day ${day} — ${label}` };
  }
  const f = (inCycle - CFG.DAY_LEN) / CFG.NIGHT_LEN;
  const label = f < 0.5 ? 'Night' : 'Deep Night';
  return { day, phase: 'night', frac: f, label: `Day ${day} — ${label}` };
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
