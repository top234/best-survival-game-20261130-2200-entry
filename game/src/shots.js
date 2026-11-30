// Deterministic staging for screenshots: ?shot=day|night|build|title&seed=1
// Each shot renders one clear, readable frame from the real game code.
import { CFG } from './config.js';
import { createWolf } from './wolf.js';

export function applyShot(s, name) {
  const p = s.player, w = s.world;
  const centre = () => { p.x = CFG.WORLD_W / 2; p.y = CFG.WORLD_H / 2; };
  const nearTree = () => w.objs.find((o) => o.kind === 'tree' && !o.dead);
  if (name === 'day') {
    s.state = 'playing'; s.time = 30; // afternoon
    centre(); p.x += 40; p.y += 20;
    p.health = 92; p.hunger = 78; p.stamina = 88;
    p.inv = { wood: 6, stone: 4, berry: 5, fiber: 3, mushroom: 2, torch: 1 };
    const t = nearTree();
    if (t) { t.x = p.x + 90; t.y = p.y - 30; p.swingT = 0.2; }
    const bush = w.objs.find((o) => o.kind === 'bush' && !o.dead);
    if (bush) { bush.x = p.x - 130; bush.y = p.y + 60; }
    const rock = w.objs.find((o) => o.kind === 'rock' && !o.dead);
    if (rock) { rock.x = p.x + 150; rock.y = p.y + 90; }
    // one wolf far at the frame edge, not attacking
    const wolf = createWolf(p.x + 430, p.y - 160);
    wolf.state = 'stalk'; s.wolves = [wolf];
    s.prompt = 'E — Chop tree';
    s.shotMode = true;
  } else if (name === 'night') {
    s.state = 'playing'; s.time = CFG.DAY_LEN + 20; // night
    centre();
    p.health = 64; p.hunger = 28; p.stamina = 55;
    p.inv = { wood: 3, stone: 2, berry: 1, fiber: 2, mushroom: 1, torch: 1 };
    p.torchLit = true;
    s.buildings.push({ kind: 'campfire', x: p.x - 150, y: p.y + 40, t: 0 });
    const wolf = createWolf(p.x + 190, p.y - 40);
    wolf.state = 'windup'; wolf.t = 0.7; s.wolves = [wolf];
    s.prompt = 'Space — Drive off the wolf!';
    s.shotMode = true;
  } else if (name === 'build') {
    s.state = 'playing'; s.time = 20; // morning
    centre();
    p.health = 100; p.hunger = 90; p.stamina = 100;
    p.inv = { wood: 14, stone: 9, berry: 8, fiber: 7, mushroom: 3, torch: 2 };
    s.buildings.push(
      { kind: 'campfire', x: p.x - 170, y: p.y + 30, t: 0 },
      { kind: 'shelter', x: p.x + 190, y: p.y - 60, t: 0 },
      { kind: 'spikes', x: p.x + 60, y: p.y + 130, t: 0 },
    );
    s.prompt = 'Your camp — press B to build more';
    s.shotMode = true;
  } else { // title
    s.state = 'title'; s.time = 10;
    s.best = Math.max(s.best, 2); s.bestScore = Math.max(s.bestScore, 1240);
  }
  s.cam.x = Math.max(0, Math.min(CFG.WORLD_W - CFG.W, p.x - CFG.W / 2));
  s.cam.y = Math.max(0, Math.min(CFG.WORLD_H - CFG.H, p.y - CFG.H / 2));
}
