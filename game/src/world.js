// Terrain, scattered resources, lake, particles, day/night lighting.
import { CFG, mulberry32 } from './config.js';

export function createWorld(seed) {
  const rnd = mulberry32(seed);
  const objs = [];
  const kinds = [
    ['tree', 46], ['rock', 20], ['bush', 18], ['grass', 60], ['mushroom', 14], ['flower', 26],
  ];
  const lake = { x: CFG.WORLD_W * 0.72, y: CFG.WORLD_H * 0.30, rx: 210, ry: 130 };
  let id = 0;
  for (const [kind, n] of kinds) {
    for (let i = 0; i < n; i++) {
      let x = 80 + rnd() * (CFG.WORLD_W - 160);
      let y = 80 + rnd() * (CFG.WORLD_H - 160);
      if (Math.hypot((x - lake.x) / lake.rx, (y - lake.y) / lake.ry) < 1.15) { i--; continue; }
      if (Math.hypot(x - CFG.WORLD_W / 2, y - CFG.WORLD_H / 2) < 160) { i--; continue; }
      objs.push({ id: id++, kind, x, y, hp: kind === 'tree' ? 3 : kind === 'rock' ? 2 : 1, maxHp: kind === 'tree' ? 3 : kind === 'rock' ? 2 : 1, s: 0.85 + rnd() * 0.35, sway: rnd() * 6.28, dead: false });
    }
  }
  return {
    seed, rnd, objs, lake,
    particles: [], popups: [],
    leaves: Array.from({ length: 40 }, () => ({ x: rnd() * CFG.WORLD_W, y: rnd() * CFG.WORLD_H, s: 1 + rnd() * 2, v: 12 + rnd() * 18, ph: rnd() * 6.28 })),
    shake: 0, flash: 0,
    respawnT: 0,
  };
}
export function spawnParticles(world, x, y, color, n, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.5, max: 1, color, size: 2 + Math.random() * 4 });
  }
}
export function popup(world, x, y, text, color = '#ffe9a8') {
  world.popups.push({ x, y, text, color, life: 1.1 });
}
export function updateWorld(world, dt, player, time) {
  for (const p of world.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) { p.life -= dt; p.y -= 34 * dt; }
  world.popups = world.popups.filter((p) => p.life > 0);
  for (const l of world.leaves) { l.y += l.v * dt; l.x += Math.sin(time * 0.7 + l.ph) * 14 * dt; if (l.y > CFG.WORLD_H) { l.y = -10; l.x = Math.random() * CFG.WORLD_W; } }
  world.shake = Math.max(0, world.shake - dt * 26);
  world.flash = Math.max(0, world.flash - dt * 2.5);
  // Slow respawn at the map edge so the vale never runs dry.
  world.respawnT += dt;
  if (world.respawnT > 9) {
    world.respawnT = 0;
    const dead = world.objs.filter((o) => o.dead);
    if (dead.length > 4) {
      const o = dead[Math.floor(Math.random() * dead.length)];
      o.dead = false; o.hp = o.maxHp;
      o.x = 120 + Math.random() * (CFG.WORLD_W - 240);
      o.y = 120 + Math.random() * (CFG.WORLD_H - 240);
    }
  }
}
// Daylight 0..1 across the cycle (1 = noon, ~0.12 = deep night).
export function daylight(t) {
  const cycle = CFG.DAY_LEN + CFG.NIGHT_LEN;
  const c = t % cycle;
  if (c < CFG.DAY_LEN) {
    const f = c / CFG.DAY_LEN;
    return f < 0.15 ? 0.75 + f * 1.6 : f > 0.8 ? 1 - (f - 0.8) * 3.2 : 1;
  }
  const f = (c - CFG.DAY_LEN) / CFG.NIGHT_LEN;
  return f < 0.2 ? 0.35 - f : 0.12;
}
