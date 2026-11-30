// Buildings: campfire, shelter, spikes, torch. Placed with a click near the player.
import { CFG } from './config.js';
import { spawnParticles, popup } from './world.js';

export function canAfford(player, kind) {
  const c = CFG.COSTS[kind];
  return Object.entries(c).every(([k, v]) => k === 'label' || (player.inv[k] ?? 0) >= v);
}
export function costText(kind) {
  const c = CFG.COSTS[kind];
  return Object.entries(c).filter(([k]) => k !== 'label').map(([k, v]) => `${v} ${CFG.ITEM_LABEL[k]}`).join(' + ');
}
export function placeBuilding(state, kind) {
  const p = state.player;
  if (!canAfford(p, kind)) return false;
  const c = CFG.COSTS[kind];
  for (const [k, v] of Object.entries(c)) if (k !== 'label') p.inv[k] -= v;
  if (kind === 'torch') {
    p.inv.torch = Math.min(CFG.INV_MAX, p.inv.torch + 1);
    p.torchLit = true;
    popup(state.world, p.x, p.y - 56, 'Torch ready — light in the dark', '#ffb347');
  } else {
    const a = Math.random() * 6.283, d = 90;
    const b = { kind, x: Math.max(70, Math.min(CFG.WORLD_W - 70, p.x + Math.cos(a) * d)), y: Math.max(70, Math.min(CFG.WORLD_H - 70, p.y + Math.sin(a) * d)), t: 0 };
    state.buildings.push(b);
    spawnParticles(state.world, b.x, b.y, '#ffb347', 16);
    popup(state.world, b.x, b.y - 40, `${c.label} built!`, '#9fe08a');
    state.stats.built += 1;
  }
  state.audio.sfx('build');
  state.score += CFG.SCORE_PER_BUILD;
  return true;
}
export function nearestCampfire(state) {
  return state.buildings.find((b) => b.kind === 'campfire' && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 170);
}
export function nearestShelter(state) {
  return state.buildings.find((b) => b.kind === 'shelter' && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 150);
}
export function drawBuilding(ctx, b, time, night) {
  ctx.save(); ctx.translate(b.x, b.y);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 14, 34, 9, 0, 0, 6.29); ctx.fill();
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#6b6b72';
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, Math.sin(a) * 8 + 6, 7, 0, 6.29); ctx.fill(); }
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(16, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 10); ctx.lineTo(-16, 2); ctx.stroke();
    const fl = 1 + Math.sin(time * 9 + b.x) * 0.15;
    ctx.fillStyle = '#ff7a22';
    ctx.beginPath(); ctx.ellipse(0, -8, 11 * fl, 18 * fl, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(0, -5, 6 * fl, 11 * fl, 0, 0, 6.29); ctx.fill();
  } else if (b.kind === 'shelter') {
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath(); ctx.moveTo(-34, 14); ctx.lineTo(-30, -26); ctx.lineTo(30, -26); ctx.lineTo(34, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a87f4e';
    for (let i = 0; i < 5; i++) ctx.fillRect(-32 + i * 13, -24, 4, 36);
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath(); ctx.moveTo(-12, 14); ctx.lineTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(12, 14); ctx.closePath(); ctx.fill();
  } else if (b.kind === 'spikes') {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-30, 8, 60, 8);
    ctx.fillStyle = '#d8cbb0';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-26 + i * 17, 8); ctx.lineTo(-18 + i * 17, -16); ctx.lineTo(-10 + i * 17, 8); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
