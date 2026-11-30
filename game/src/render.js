// All drawing: layered world, big readable HUD, title / pause / end screens.
import { CFG, dayPhase } from './config.js';
import { daylight } from './world.js';
import { drawPlayer } from './player.js';
import { drawWolf } from './wolf.js';
import { drawBuilding } from './build.js';
import { gatherLabel } from './gather.js';

function drawTree(ctx, o, time) {
  const sw = Math.sin(time * 1.2 + o.sway) * 2;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1.45 * o.s, 1.45 * o.s);
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 4, 26, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-5, -18, 10, 22);
  ctx.fillStyle = '#4c6b4a';
  for (let i = 0; i < 3; i++) {
    const w = 44 - i * 11, y = -16 - i * 22;
    ctx.beginPath(); ctx.moveTo(-w / 2 + sw, y + 14); ctx.lineTo(0 + sw, y - 12); ctx.lineTo(w / 2 + sw, y + 14); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawObject(ctx, o, time) {
  ctx.save(); ctx.translate(o.x, o.y);
  if (o.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 4, 24, 6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8d9299'; ctx.beginPath(); ctx.moveTo(-22, 4); ctx.lineTo(-12, -18); ctx.lineTo(8, -22); ctx.lineTo(22, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aab0b8'; ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(8, -22); ctx.lineTo(14, -8); ctx.lineTo(-4, -6); ctx.closePath(); ctx.fill();
  } else if (o.kind === 'bush') {
    ctx.fillStyle = '#3f6b35';
    ctx.beginPath(); ctx.arc(-12, -4, 15, 0, 6.29); ctx.arc(10, -6, 16, 0, 6.29); ctx.arc(0, -14, 14, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d43d4e';
    for (const [bx, by] of [[-14, -8], [8, -12], [2, -2], [14, 2], [-4, -18]]) { ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, 6.29); ctx.fill(); }
  } else if (o.kind === 'grass') {
    ctx.strokeStyle = '#7fae5a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 6, 4); ctx.quadraticCurveTo(i * 6 + 3, -12, i * 6 + 6, -18 - Math.abs(i)); ctx.stroke(); }
  } else if (o.kind === 'mushroom') {
    ctx.fillStyle = '#e8ddc0'; ctx.fillRect(-3, -6, 6, 12);
    ctx.fillStyle = '#c95a6a'; ctx.beginPath(); ctx.arc(0, -6, 12, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; for (const [mx, my] of [[-6, -12], [2, -15], [7, -10]]) { ctx.beginPath(); ctx.arc(mx, my, 2, 0, 6.29); ctx.fill(); }
  } else if (o.kind === 'flower') {
    ctx.strokeStyle = '#5d8a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = '#e8a2c0';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; ctx.beginPath(); ctx.arc(Math.cos(a) * 7, -14 + Math.sin(a) * 7, 4.5, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(0, -14, 4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
function drawLake(ctx, lake, time) {
  ctx.save();
  ctx.fillStyle = '#4a7a9e';
  ctx.beginPath(); ctx.ellipse(lake.x, lake.y, lake.rx, lake.ry, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6a9abe';
  ctx.beginPath(); ctx.ellipse(lake.x - 20, lake.y - 10, lake.rx * 0.8, lake.ry * 0.7, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const yy = lake.y - 40 + i * 36 + Math.sin(time + i) * 3;
    ctx.beginPath(); ctx.ellipse(lake.x + (i - 1) * 40, yy, 34, 5, 0, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}
export function drawWorld(ctx, s, time) {
  const { world, player, cam, phase } = s;
  const dl = daylight(s.time);
  ctx.save();
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  ctx.translate(-cam.x, -cam.y);
  // ground: warm ash-green gradient tiles with soft patches
  const g = ctx.createLinearGradient(cam.x, cam.y, cam.x, cam.y + CFG.H);
  g.addColorStop(0, phase.phase === 'day' ? '#8a9a5e' : '#3d4a42');
  g.addColorStop(1, phase.phase === 'day' ? '#6f7f4c' : '#2e3833');
  ctx.fillStyle = g; ctx.fillRect(cam.x - 40, cam.y - 40, CFG.W + 80, CFG.H + 80);
  // ground speckles (deterministic-ish by tile)
  ctx.fillStyle = 'rgba(0,0,0,.06)';
  const tx0 = Math.floor(cam.x / 90), ty0 = Math.floor(cam.y / 90);
  for (let i = 0; i < 60; i++) {
    const gx = ((tx0 * 7 + i * 37) % 15) * 90 + cam.x - (cam.x % 90);
    const gy = ((ty0 * 5 + i * 53) % 9) * 90 + cam.y - (cam.y % 90);
    ctx.beginPath(); ctx.ellipse(gx + 30, gy + 40, 26, 12, 0, 0, 6.29); ctx.fill();
  }
  drawLake(ctx, world.lake, time);
  // falling leaves
  ctx.fillStyle = 'rgba(214,178,90,.7)';
  for (const l of world.leaves) if (l.x > cam.x - 20 && l.x < cam.x + CFG.W + 20 && l.y > cam.y - 20 && l.y < cam.y + CFG.H + 20) {
    ctx.beginPath(); ctx.ellipse(l.x, l.y, l.s + 2, l.s, l.ph, 0, 6.29); ctx.fill();
  }
  // depth-sorted draw: objects, buildings, wolves, player
  const draws = [];
  for (const o of world.objs) if (!o.dead) draws.push({ y: o.y, f: () => o.kind === 'tree' ? drawTree(ctx, o, time) : drawObject(ctx, o, time) });
  for (const b of s.buildings) draws.push({ y: b.y, f: () => drawBuilding(ctx, b, time, phase.phase === 'night') });
  for (const w of s.wolves) draws.push({ y: w.y, f: () => drawWolf(ctx, w, time) });
  draws.push({ y: player.y, f: () => drawPlayer(ctx, player, time) });
  draws.sort((a, b) => a.y - b.y);
  for (const d of draws) d.f();
  // particles + popups
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.font = 'bold 17px Georgia';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = p.color; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3;
    ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // night darkness + warm light pools (screen space)
  if (phase.phase === 'night') {
    const dark = ctx.createRadialGradient(CFG.W / 2, CFG.H / 2, 140, CFG.W / 2, CFG.H / 2, 720);
    dark.addColorStop(0, 'rgba(8,12,34,0)');
    dark.addColorStop(1, 'rgba(8,12,34,0.82)');
    ctx.fillStyle = dark; ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.globalCompositeOperation = 'lighter';
    const glow = (sx, sy, r, a) => {
      const gg = ctx.createRadialGradient(sx, sy, 8, sx, sy, r);
      gg.addColorStop(0, `rgba(255,170,60,${a})`); gg.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.29); ctx.fill();
    };
    const px = player.x - cam.x, py = player.y - cam.y;
    if (player.torchLit && player.inv.torch > 0) glow(px, py - 10, 190, 0.5);
    for (const b of s.buildings) if (b.kind === 'campfire') glow(b.x - cam.x, b.y - cam.y - 8, 260, 0.55);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (world.flash > 0) { ctx.fillStyle = `rgba(255,40,20,${world.flash * 0.25})`; ctx.fillRect(0, 0, CFG.W, CFG.H); }
  drawSky(ctx, s, time);
}
function drawSky(ctx, s, time) {
  const { phase } = s;
  const dl = daylight(s.time);
  // sun / moon + clouds in the top band, kept small so they never crowd the HUD
  if (phase.phase === 'day') {
    const sx = 480 + Math.sin(phase.frac * 3.14) * 220, sy = 100 - Math.sin(phase.frac * 3.14) * 40;
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(sx, sy, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(sx, sy, 18, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = '#e8e4d0'; ctx.beginPath(); ctx.arc(880, 84, 22, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9c4ae'; ctx.beginPath(); ctx.arc(872, 78, 6, 0, 6.29); ctx.arc(888, 90, 4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 24; i++) { const sx = (i * 173) % 1280, sy = (i * 97) % 180; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.5 + i)); ctx.fillRect(sx, sy, 2, 2); }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 8 + i * 430) % 1500) - 120, cy = 150 + i * 28;
    ctx.beginPath(); ctx.ellipse(cx, cy, 46, 13, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 22, cy + 5, 30, 10, 0, 0, 6.29); ctx.fill();
  }
}
// ---- HUD (big, one corner per job) ----
function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 8); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), h, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h - 6);
  ctx.textAlign = 'right'; ctx.fillText(text, x + w - 8, y + h - 6); ctx.textAlign = 'left';
}
export function drawHUD(ctx, s) {
  const p = s.player;
  // top-left: three big bars
  bar(ctx, 20, 18, 300, 22, p.health / CFG.MAX_HEALTH, '#d43d3d', 'HEALTH', `${Math.ceil(p.health)}`);
  bar(ctx, 20, 52, 300, 22, p.hunger / CFG.MAX_HUNGER, '#e8862e', 'HUNGER', `${Math.ceil(p.hunger)}`);
  bar(ctx, 20, 86, 300, 22, p.stamina / CFG.MAX_STAMINA, '#4da34d', 'STAMINA', `${Math.ceil(p.stamina)}`);
  // top-right: clock + score (never more than two lines there)
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(940, 14, 320, 66, 10); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 26px Georgia';
  ctx.fillText((s.phase.phase === 'day' ? '☀ ' : '☾ ') + s.phase.label, 1244, 42);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Georgia';
  ctx.fillText(`Score ${s.score}   •   Wolves driven off ${s.stats.wolves}`, 1244, 68);
  // bottom-centre: 6-slot hotbar with counts
  const slot = 62, gap = 8, total = 6 * slot + 5 * gap, x0 = (CFG.W - total) / 2, y0 = CFG.H - 84;
  ctx.textAlign = 'center';
  CFG.ITEMS.forEach((item, i) => {
    const x = x0 + i * (slot + gap);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.roundRect(x, y0, slot, slot, 10); ctx.fill();
    ctx.strokeStyle = s.buildSel === item ? '#ffd23e' : 'rgba(255,255,255,.35)'; ctx.lineWidth = s.buildSel === item ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y0, slot, slot, 10); ctx.stroke();
    ctx.fillStyle = CFG.ITEM_COLOR[item];
    ctx.beginPath(); ctx.arc(x + slot / 2, y0 + 24, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Georgia';
    ctx.fillText(String(p.inv[item] ?? 0), x + slot / 2, y0 + 52);
    ctx.fillStyle = '#ddd'; ctx.font = '12px Georgia';
    ctx.fillText(CFG.ITEM_LABEL[item], x + slot / 2, y0 + slot + 15);
  });
  // context prompt, one line only, above the hotbar
  if (s.prompt) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; const w = ctx.measureText(s.prompt).width + 28;
    ctx.beginPath(); ctx.roundRect((CFG.W - w) / 2, CFG.H - 128, w, 30, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(s.prompt, CFG.W / 2, CFG.H - 108);
  }
  // build menu (B) — one tidy panel, centred
  if (s.buildOpen) {
    ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.beginPath(); ctx.roundRect(390, 170, 500, 300, 14); ctx.fill();
    ctx.strokeStyle = '#cbb98a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(390, 170, 500, 300, 14); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 26px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('BUILD  —  press 1-4, B to close', 640, 208);
    const kinds = ['campfire', 'shelter', 'spikes', 'torch'];
    kinds.forEach((k, i) => {
      const y = 250 + i * 50;
      const afford = s.canAfford(k);
      ctx.fillStyle = afford ? '#fff' : '#888'; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}. ${CFG.COSTS[k].label}`, 420, y);
      ctx.fillStyle = afford ? '#cfe8b0' : '#aa7777'; ctx.font = '17px Georgia';
      const { costText } = { costText: null };
      ctx.fillText(costTextFor(k), 560, y);
    });
    ctx.fillStyle = '#ddd'; ctx.font = '15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('Campfire: light, warmth, cooking, wolves stay away.', 640, 452);
  }
  // pause chip
  if (s.state === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 54px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = '#fff'; ctx.font = '20px Georgia';
    ctx.fillText('Press P to continue  •  R to restart', 640, 372);
  }
  ctx.textAlign = 'left';
}
import { costText } from './build.js';
function costTextFor(k) { return costText(k); }
export function drawTitle(ctx, s) {
  // painted valley backdrop behind the title
  const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, '#e8b96a'); g.addColorStop(0.55, '#8a9a5e'); g.addColorStop(1, '#3d4a42');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(1020, 110, 42, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d6b52';
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(220, 380); ctx.lineTo(430, 560); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(320, 560); ctx.lineTo(620, 330); ctx.lineTo(900, 560); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(820, 560); ctx.lineTo(1080, 400); ctx.lineTo(1280, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4c6b4a';
  for (let i = 0; i < 14; i++) { const x = 60 + i * 88, h = 70 + (i % 3) * 22; ctx.beginPath(); ctx.moveTo(x - 26, 620); ctx.lineTo(x, 620 - h); ctx.lineTo(x + 26, 620); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 84px Georgia';
  ctx.fillText('ASHENVALE', 640, 190);
  ctx.fillStyle = '#fff'; ctx.font = 'italic 30px Georgia';
  ctx.fillText('Survive the Last Light', 640, 238);
  ctx.font = '21px Georgia';
  ctx.fillText('Wren the forager is stranded in the ash valley.', 640, 300);
  ctx.fillText('Survive 3 days until the dawn rescue. Gather, build, keep the fire lit.', 640, 332);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 24px Georgia';
  ctx.fillText('▶  CLICK or press ENTER to begin', 640, 420);
  ctx.fillStyle = '#e8ddc0'; ctx.font = '18px Georgia';
  ctx.fillText('WASD move  •  Shift run  •  E gather  •  Space attack  •  B build  •  F eat berry', 640, 486);
  ctx.fillText('Cook at a campfire  •  Sleep in a shelter to skip the night', 640, 514);
  if (s.best > 0) {
    ctx.fillStyle = '#9fe08a'; ctx.font = 'bold 20px Georgia';
    ctx.fillText(`Best: survived ${s.best} day${s.best === 1 ? '' : 's'}  •  best score ${s.bestScore}`, 640, 560);
  }
  ctx.textAlign = 'left';
}
export function drawEnd(ctx, s, won) {
  ctx.fillStyle = won ? 'rgba(20,50,26,.82)' : 'rgba(30,10,10,.85)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffe9a8' : '#ff9a8a'; ctx.font = 'bold 58px Georgia';
  ctx.fillText(won ? 'YOU SURVIVED THE VALE' : 'THE VALE CLAIMS YOU', 640, 220);
  ctx.fillStyle = '#fff'; ctx.font = '24px Georgia';
  const st = s.stats;
  ctx.fillText(`Days survived: ${st.days}  •  Score: ${s.score}`, 640, 290);
  ctx.fillText(`Wood gathered: ${st.wood}   •   Berries picked: ${st.berries}`, 640, 336);
  ctx.fillText(`Wolves driven off: ${st.wolves}   •   Buildings raised: ${st.built}`, 640, 382);
  ctx.fillText(`Resources gathered: ${st.gathered}`, 640, 428);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 24px Georgia';
  ctx.fillText('Press R or click to play again', 640, 500);
  ctx.textAlign = 'left';
}
