// Gathering: chop trees, mine stone, pick berries/fiber/mushrooms. E near an object.
import { CFG } from './config.js';
import { spawnParticles, popup } from './world.js';

export const GATHER_RANGE = 95;
export function nearestGatherable(world, player) {
  let best = null, bd = GATHER_RANGE;
  for (const o of world.objs) {
    if (o.dead) continue;
    const d = Math.hypot(o.x - player.x, o.y - player.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
export function gatherLabel(o) {
  return { tree: 'Chop tree', rock: 'Mine stone', bush: 'Pick berries', grass: 'Gather fiber', mushroom: 'Pick mushroom', flower: 'Pick flower' }[o.kind] || 'Gather';
}
export function gather(world, player, o, audio, stats) {
  o.hp -= 1;
  player.swingT = 0.32; player.swingCd = 0.3;
  audio.sfx('chop');
  const colors = { tree: '#b07a3e', rock: '#9aa0a8', bush: '#d43d4e', grass: '#7fae5a', mushroom: '#c98ad0', flower: '#e8a2c0' };
  spawnParticles(world, o.x, o.y - 20, colors[o.kind] || '#fff', o.kind === 'tree' ? 12 : 8);
  if (o.hp > 0) return null;
  o.dead = true;
  const give = (item, n) => {
    player.inv[item] = Math.min(CFG.INV_MAX, player.inv[item] + n);
    popup(world, player.x, player.y - 56, `+${n} ${CFG.ITEM_LABEL[item]}`, '#ffe9a8');
    stats.gathered += n;
  };
  if (o.kind === 'tree') { give('wood', 3); stats.wood += 3; }
  else if (o.kind === 'rock') { give('stone', 2); stats.stone += 2; }
  else if (o.kind === 'bush') { give('berry', 2); stats.berries += 2; }
  else if (o.kind === 'grass') { give('fiber', 1); }
  else if (o.kind === 'mushroom') { give('mushroom', 1); }
  else if (o.kind === 'flower') { give('berry', 1); stats.berries += 1; }
  audio.sfx('pickup');
  return o.kind;
}
export function eatBerry(player, world, audio) {
  if (player.inv.berry <= 0) return false;
  player.inv.berry -= 1;
  player.hunger = Math.min(CFG.MAX_HUNGER, player.hunger + CFG.BERRY_FOOD);
  popup(world, player.x, player.y - 56, `+${CFG.BERRY_FOOD} Hunger`, '#ffb347');
  audio.sfx('eat');
  return true;
}
export function eatMushroom(player, world, audio, cooked) {
  if (player.inv.mushroom <= 0) return false;
  player.inv.mushroom -= 1;
  if (cooked) {
    player.hunger = Math.min(CFG.MAX_HUNGER, player.hunger + CFG.MUSHROOM_COOKED_FOOD);
    popup(world, player.x, player.y - 56, `+${CFG.MUSHROOM_COOKED_FOOD} Hunger`, '#ffb347');
  } else {
    player.hunger = Math.min(CFG.MAX_HUNGER, player.hunger + CFG.MUSHROOM_RAW_FOOD);
    player.health = Math.max(1, player.health - CFG.MUSHROOM_RAW_HURT);
    popup(world, player.x, player.y - 56, `+${CFG.MUSHROOM_RAW_FOOD} Hunger, -${CFG.MUSHROOM_RAW_HURT} Health`, '#e88');
  }
  audio.sfx('eat');
  return true;
}
// Cook at a campfire: 1 mushroom -> cooked meal (+50 hunger), needs a fire nearby.
export function cookAtFire(player, world, audio) {
  const near = world.buildings && world.buildings.some((b) => b.kind === 'campfire' && Math.hypot(b.x - player.x, b.y - player.y) < 150);
  if (!near) return 'no-fire';
  if (player.inv.mushroom > 0) { eatMushroom(player, world, audio, true); return 'cooked'; }
  if (player.inv.berry > 0) {
    player.inv.berry -= 1;
    player.hunger = Math.min(CFG.MAX_HUNGER, player.hunger + CFG.COOKED_FOOD);
    popup(world, player.x, player.y - 56, `+${CFG.COOKED_FOOD} Hunger (roasted)`, '#ffb347');
    audio.sfx('eat'); return 'cooked';
  }
  return 'nothing';
}
