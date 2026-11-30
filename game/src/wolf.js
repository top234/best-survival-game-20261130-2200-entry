// Wolves: stalk at night, telegraph (!), then lunge. Driven off by 2 axe hits,
// scared of campfire light and a lit torch, hurt by spikes.
import { CFG } from './config.js';

export function createWolf(x, y) {
  return { x, y, r: 24, hp: CFG.WOLF_HP, state: 'stalk', t: 0, dir: -1, biteCd: 0, flash: 0, growled: false };
}
export function updateWolf(w, dt, player, buildings, world, audio, onBite) {
  w.t -= dt; w.biteCd = Math.max(0, w.biteCd - dt); w.flash = Math.max(0, w.flash - dt);
  const dx = player.x - w.x, dy = player.y - w.y;
  const d = Math.hypot(dx, dy) || 1;
  w.dir = dx >= 0 ? 1 : -1;
  // Campfire light repels; a lit torch keeps them at arm's length.
  const nearFire = buildings.some((b) => b.kind === 'campfire' && Math.hypot(b.x - w.x, b.y - w.y) < 190);
  const torchScare = player.torchLit && player.inv.torch > 0 && d < 120;
  if (nearFire || torchScare) {
    w.x -= (dx / d) * 150 * dt; w.y -= (dy / d) * 150 * dt;
    w.state = 'flee'; w.t = Math.max(w.t, 0.4);
    return;
  }
  // Spikes hurt wolves that step on them.
  for (const b of buildings) {
    if (b.kind === 'spikes' && Math.hypot(b.x - w.x, b.y - w.y) < 46 && w.flash <= 0) {
      w.hp -= 1; w.flash = 0.4; w.x -= (dx / d) * 60; w.y -= (dy / d) * 60;
      if (w.hp <= 0) { w.state = 'gone'; return; }
    }
  }
  if (w.state === 'stalk') {
    w.x += (dx / d) * 96 * dt; w.y += (dy / d) * 96 * dt;
    if (!w.growled && d < 320) { w.growled = true; audio.sfx('growl'); }
    if (d < 170 && w.t <= 0) { w.state = 'windup'; w.t = 0.7; }
  } else if (w.state === 'windup') {
    // crouch, then lunge
    if (w.t <= 0) { w.state = 'lunge'; w.t = 0.45; w.lx = dx / d; w.ly = dy / d; }
  } else if (w.state === 'lunge') {
    w.x += w.lx * 430 * dt; w.y += w.ly * 430 * dt;
    if (d < 52 && w.biteCd <= 0) {
      w.biteCd = 1.2; w.state = 'stalk'; w.t = 0.9;
      onBite(w);
    }
    if (w.t <= 0) { w.state = 'stalk'; w.t = 0.8; }
  } else if (w.state === 'flee') {
    w.x -= (dx / d) * 190 * dt; w.y -= (dy / d) * 190 * dt;
    if (w.t <= 0 && d > 420) w.state = 'stalk';
  }
}
export function drawWolf(ctx, w, time) {
  if (w.state === 'gone') return;
  const crouch = w.state === 'windup' ? 6 : 0;
  const runBob = w.state === 'lunge' ? Math.sin(time * 30) * 2 : Math.sin(time * 6 + w.x) * 1;
  ctx.save();
  ctx.translate(w.x, w.y + runBob * 0.3);
  if (w.flash > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.5;
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(0, 20, 30, 8, 0, 0, 6.29); ctx.fill();
  // body
  ctx.fillStyle = '#4a4a55';
  ctx.beginPath(); ctx.ellipse(0, -2 - crouch, 34, 16, 0, 0, 6.29); ctx.fill();
  // tail
  ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.quadraticCurveTo(-48, -14 - crouch, -44, 2); ctx.stroke();
  // legs
  ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 7;
  const lp = w.state === 'stalk' ? Math.sin(time * 8 + w.y) * 6 : 0;
  ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(-16 + lp, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, 8); ctx.lineTo(14 - lp, 20); ctx.stroke();
  // head
  ctx.fillStyle = '#55555f';
  ctx.beginPath(); ctx.arc(w.dir * 30, -12 - crouch, 14, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w.dir * 30 - 8, -22 - crouch); ctx.lineTo(w.dir * 30 - 4, -34 - crouch); ctx.lineTo(w.dir * 30 + 2, -23 - crouch); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w.dir * 30 + 4, -23 - crouch); ctx.lineTo(w.dir * 30 + 10, -34 - crouch); ctx.lineTo(w.dir * 30 + 12, -21 - crouch); ctx.fill();
  // snout + glowing eyes
  ctx.fillStyle = '#3f3f48';
  ctx.beginPath(); ctx.ellipse(w.dir * 42, -8 - crouch, 9, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffdd55';
  ctx.beginPath(); ctx.arc(w.dir * 34, -16 - crouch, 3.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ff5522';
  ctx.beginPath(); ctx.arc(w.dir * 34, -16 - crouch, 1.6, 0, 6.29); ctx.fill();
  // telegraph "!" while winding up
  if (w.state === 'windup') {
    ctx.fillStyle = '#ffdd33'; ctx.strokeStyle = '#7a1a00'; ctx.lineWidth = 4;
    ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.strokeText('!', 0, -52 - Math.sin(time * 10) * 3);
    ctx.fillText('!', 0, -52 - Math.sin(time * 10) * 3);
  }
  ctx.restore();
}
