// Wren, the forager — big vector character with walk + axe-swing animation.
import { CFG } from './config.js';

export function createPlayer() {
  return {
    x: CFG.WORLD_W / 2, y: CFG.WORLD_H / 2, r: 26,
    dir: 1, moving: false, walkT: 0, swingT: 0, swingCd: 0,
    health: CFG.MAX_HEALTH, hunger: CFG.MAX_HUNGER, stamina: CFG.MAX_STAMINA,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, mushroom: 0, torch: 1 },
    torchLit: true, hurtT: 0, runDust: 0,
  };
}
export function updatePlayer(p, input, dt, running) {
  const a = input.axis();
  p.moving = a.moving;
  if (a.moving) {
    const sp = CFG.PLAYER_SPEED * (running ? CFG.RUN_MULT : 1);
    p.x += a.x * sp * dt; p.y += a.y * sp * dt;
    if (a.x !== 0) p.dir = a.x > 0 ? 1 : -1;
    p.walkT += dt * (running ? 13 : 9);
    if (running) { p.stamina = Math.max(0, p.stamina - 14 * dt); p.runDust += dt; }
    else p.stamina = Math.min(CFG.MAX_STAMINA, p.stamina + 7 * dt);
  } else {
    p.stamina = Math.min(CFG.MAX_STAMINA, p.stamina + 10 * dt);
  }
  if (!running) p.runDust = 0;
  p.x = Math.max(40, Math.min(CFG.WORLD_W - 40, p.x));
  p.y = Math.max(40, Math.min(CFG.WORLD_H - 40, p.y));
  p.swingT = Math.max(0, p.swingT - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
}
export function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.walkT) * 3 : Math.sin(time * 2) * 1.2;
  const legSwing = p.moving ? Math.sin(p.walkT) * 14 : 0;
  const swing = p.swingT > 0 ? Math.sin((1 - p.swingT / 0.32) * Math.PI) * -1.9 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  if (p.hurtT > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(0, 34, 30, 9, 0, 0, 6.29); ctx.fill();
  // legs
  ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(-6 + legSwing, 32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, 8); ctx.lineTo(7 - legSwing, 32); ctx.stroke();
  // body: moss-green tunic
  ctx.fillStyle = '#4e7a45';
  ctx.beginPath(); ctx.roundRect(-19, -18, 38, 32, 9); ctx.fill();
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-19, 8, 38, 5); // belt
  ctx.fillStyle = '#e8c96a'; ctx.fillRect(-3, 9, 6, 6);   // buckle
  // head + hair + hood
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(0, -32, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath(); ctx.arc(0, -35, 15.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-15.5, -38, 31, 7);
  // eyes (look toward facing)
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(p.dir * 4 - 5, -32, 2.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(p.dir * 4 + 5, -32, 2.2, 0, 6.29); ctx.fill();
  // arm + stone axe (swings when chopping/attacking)
  ctx.save();
  ctx.translate(p.dir * 16, -8);
  ctx.rotate(p.dir * (0.5 + swing));
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.dir * 10, 26); ctx.stroke();
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath(); ctx.moveTo(p.dir * 10, 26); ctx.lineTo(p.dir * 10 + p.dir * 14, 20); ctx.lineTo(p.dir * 10 + p.dir * 12, 32); ctx.closePath(); ctx.fill();
  ctx.restore();
  // torch glow in hand at night (drawn as light in render.js; small flame here)
  if (p.torchLit && p.inv.torch > 0) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.ellipse(-p.dir * 20, -14, 5, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffdd88';
    ctx.beginPath(); ctx.ellipse(-p.dir * 20, -15, 2.5, 4.5, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
