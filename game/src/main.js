// ASHENVALE — Survive the Last Light. State machine + loop + survival rules + score.
import { CFG, dayPhase } from './config.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { createWorld, updateWorld, daylight, spawnParticles, popup } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { createWolf, updateWolf } from './wolf.js';
import { nearestGatherable, gather, gatherLabel, eatBerry, cookAtFire, GATHER_RANGE } from './gather.js';
import { placeBuilding, canAfford, nearestCampfire, nearestShelter } from './build.js';
import { drawWorld, drawHUD, drawTitle, drawEnd } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const fast = params.get('debug') === 'fast';

function loadBest() {
  try {
    return { days: parseInt(localStorage.getItem('ashenvale_best_days') || '0', 10) || 0, score: parseInt(localStorage.getItem('ashenvale_best_score') || '0', 10) || 0 };
  } catch { return { days: 0, score: 0 }; }
}
function saveBest(days, score) {
  try {
    const b = loadBest();
    if (days > b.days) localStorage.setItem('ashenvale_best_days', String(days));
    if (score > b.score) localStorage.setItem('ashenvale_best_score', String(score));
  } catch { /* storage unavailable */ }
}

const input = new Input(canvas);
const audio = new AudioSys();
const best = loadBest();

const s = {
  state: 'title', time: 0, score: 0,
  world: createWorld(seed),
  player: createPlayer(),
  wolves: [], buildings: [],
  cam: { x: 0, y: 0 },
  phase: dayPhase(0),
  stats: { days: 0, wood: 0, stone: 0, berries: 0, gathered: 0, wolves: 0, built: 0 },
  prompt: '', buildOpen: false, buildSel: null,
  best: best.days, bestScore: best.score,
  audio, input, shotMode: false,
  canAfford: (k) => canAfford(s.player, k),
  // gather.js looks campfires up through world.buildings; keep it pointing at the live list.

  _nightSpawned: 0, _dayCounted: 0, _sleepUsed: 0,
};
s.world.buildings = s.buildings; // campfire lookup for cooking (see gather.js)
window.__ashenvale = s; // probe hook for automated playtests

function startGame() {
  s.world = createWorld(seed + Math.floor(Math.random() * 1000));
  s.player = createPlayer();
  s.wolves = []; s.buildings = [];
  s.world.buildings = s.buildings;
  s.time = 0; s.score = 0; s.state = 'playing';
  s.stats = { days: 0, wood: 0, stone: 0, berries: 0, gathered: 0, wolves: 0, built: 0 };
  s._nightSpawned = 0; s._dayCounted = 0; s._sleepUsed = 0;
  s.buildOpen = false; s.prompt = '';
  audio.ensure(); audio.startMusic();
}
function endGame(won) {
  s.state = won ? 'won' : 'lost';
  saveBest(s.stats.days, s.score);
  s.best = Math.max(s.best, s.stats.days);
  s.bestScore = Math.max(s.bestScore, s.score);
  audio.sfx(won ? 'win' : 'lose');
}
function bite(wolf) {
  const p = s.player;
  p.health -= CFG.WOLF_BITE;
  p.hurtT = 0.5; s.world.shake = 14; s.world.flash = 1;
  const d = Math.hypot(p.x - wolf.x, p.y - wolf.y) || 1;
  p.x += ((p.x - wolf.x) / d) * 46; p.y += ((p.y - wolf.y) / d) * 46;
  popup(s.world, p.x, p.y - 56, `-${CFG.WOLF_BITE} Health!`, '#ff7a6a');
  audio.sfx('hurt');
}
function attack() {
  const p = s.player;
  if (p.swingCd > 0) return;
  p.swingT = 0.32; p.swingCd = 0.34;
  audio.sfx('chop');
  let hit = false;
  for (const w of s.wolves) {
    if (w.state === 'gone') continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < 130) {
      hit = true; w.hp -= 1; w.flash = 0.35;
      w.x += ((w.x - p.x) / (d || 1)) * 70; w.y += ((w.y - p.y) / (d || 1)) * 70;
      spawnParticles(s.world, w.x, w.y - 10, '#cfcfd8', 8);
      if (w.hp <= 0) {
        w.state = 'gone';
        s.stats.wolves += 1; s.score += CFG.SCORE_PER_WOLF;
        popup(s.world, w.x, w.y - 40, 'Wolf driven off! +120', '#9fe08a');
        audio.sfx('wolfdie');
      }
    }
  }
  if (!hit) {
    // axe can also chop a tree in range
    const o = nearestGatherable(s.world, p);
    if (o && o.kind === 'tree') gather(s.world, p, o, audio, s.stats);
  }
}
function sleep() {
  const shelter = nearestShelter(s);
  if (!shelter || s.phase.phase !== 'night' || s._sleepUsed >= s.phase.day) return false;
  s._sleepUsed = s.phase.day;
  s.time = (Math.floor(s.time / (CFG.DAY_LEN + CFG.NIGHT_LEN)) + 1) * (CFG.DAY_LEN + CFG.NIGHT_LEN);
  s.player.health = Math.min(CFG.MAX_HEALTH, s.player.health + CFG.SLEEP_HEAL);
  s.wolves = [];
  popup(s.world, s.player.x, s.player.y - 56, 'You sleep through the night… +30 Health', '#9fe08a');
  audio.sfx('win');
  return true;
}

function update(dt) {
  if (s.state !== 'playing') return;
  const p = s.player;
  const running = input.down('ShiftLeft', 'ShiftRight') && p.stamina > 1;
  updatePlayer(p, input, dt, running);
  if (running && p.moving && p.runDust > 0.12) {
    p.runDust = 0;
    spawnParticles(s.world, p.x, p.y + 30, '#cbb98a', 2, 40);
  }
  // clock + scoring per day survived
  s.time += dt * (fast ? 8 : 1);
  s.phase = dayPhase(s.time);
  if (s.phase.day > s._dayCounted) {
    s._dayCounted = s.phase.day;
    if (s._dayCounted > 1) { s.stats.days = s._dayCounted - 1; s.score += CFG.SCORE_PER_DAY; popup(s.world, p.x, p.y - 70, `Day ${s._dayCounted} — +${CFG.SCORE_PER_DAY} score`, '#ffe9a8'); }
    else s.stats.days = 0;
  }
  if (s.phase.day > CFG.DAYS_TO_WIN) { endGame(true); return; }
  audio.setNight(s.phase.phase === 'night');
  // hunger / starvation / campfire healing
  p.hunger = Math.max(0, p.hunger - CFG.HUNGER_DRAIN * dt);
  if (p.hunger <= 0) p.health -= CFG.STARVE_DPS * dt;
  const fire = nearestCampfire(s);
  if (fire && p.hunger > 50) p.health = Math.min(CFG.MAX_HEALTH, p.health + CFG.CAMPFIRE_HEAL * dt);
  if (p.health <= 0) { p.health = 0; endGame(false); return; }
  // wolves: spawn 2-3 each night, clear at dawn
  if (s.phase.phase === 'night') {
    if (s._nightSpawned !== s.phase.day) {
      s._nightSpawned = s.phase.day;
      const n = 2 + (s.phase.day % 2);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283;
        s.wolves.push(createWolf(p.x + Math.cos(a) * 520, p.y + Math.sin(a) * 380));
      }
    }
  } else if (s.wolves.length && s.phase.frac < 0.05) {
    s.wolves = s.wolves.filter((w) => w.state !== 'gone');
    s.wolves = [];
  }
  for (const w of s.wolves) updateWolf(w, dt, p, s.buildings, s.world, audio, bite);
  s.wolves = s.wolves.filter((w) => w.state !== 'gone');
  updateWorld(s.world, dt, p, s.time);
  // campfire crackle
  if (fire && Math.random() < dt * 2) spawnParticles(s.world, fire.x, fire.y - 14, '#ffb347', 1, 30);
  // gather prompt
  const near = nearestGatherable(s.world, p);
  if (s.buildOpen) s.prompt = 'Click a slot or press 1-4 to build (near you)';
  else if (near) s.prompt = `E — ${gatherLabel(near)}${near.hp > 1 ? `  (${near.hp} hits left)` : ''}`;
  else if (fire && (p.inv.mushroom > 0 || p.inv.berry > 0)) s.prompt = 'C — Cook at the campfire';
  else if (nearestShelter(s) && s.phase.phase === 'night') s.prompt = 'T — Sleep in the shelter (skip the night)';
  else s.prompt = '';
  // camera follows player
  s.cam.x = Math.max(0, Math.min(CFG.WORLD_W - CFG.W, p.x - CFG.W / 2));
  s.cam.y = Math.max(0, Math.min(CFG.WORLD_H - CFG.H, p.y - CFG.H / 2));
}

function handleInput() {
  if (input.hit('KeyM')) { const m = audio.toggleMute(); popup(s.world, s.player.x, s.player.y - 56, m ? 'Muted' : 'Sound on', '#ddd'); }
  if (input.hit('KeyR') && s.state !== 'title') { startGame(); return; }
  if (s.state === 'title') {
    if (input.hit('Enter', 'Space') || input.mouse.clicked) { audio.ensure(); startGame(); }
    return;
  }
  if (s.state === 'won' || s.state === 'lost') {
    if (input.hit('Enter', 'Space', 'KeyR') || input.mouse.clicked) startGame();
    return;
  }
  if (input.hit('KeyP')) { s.state = s.state === 'paused' ? 'playing' : 'paused'; return; }
  if (s.state === 'paused') return;
  if (input.hit('KeyB')) { s.buildOpen = !s.buildOpen; audio.sfx('click'); }
  if (s.buildOpen) {
    const kinds = ['campfire', 'shelter', 'spikes', 'torch'];
    kinds.forEach((k, i) => { if (input.hit('Digit' + (i + 1), 'Numpad' + (i + 1))) { if (!placeBuilding(s, k)) popup(s.world, s.player.x, s.player.y - 56, 'Not enough resources!', '#ff9a8a'); s.buildOpen = false; } });
    if (input.mouse.clicked) {
      const mx = input.mouse.cx, my = input.mouse.cy;
      const kinds2 = ['campfire', 'shelter', 'spikes', 'torch'];
      kinds2.forEach((k, i) => { const y = 250 + i * 50; if (mx > 400 && mx < 880 && my > y - 24 && my < y + 12) { if (!placeBuilding(s, k)) popup(s.world, s.player.x, s.player.y - 56, 'Not enough resources!', '#ff9a8a'); s.buildOpen = false; } });
    }
    return;
  }
  if (input.hit('KeyE')) { const o = nearestGatherable(s.world, s.player); if (o) gather(s.world, s.player, o, audio, s.stats); }
  if (input.hit('Space')) attack();
  if (input.hit('KeyF')) eatBerry(s.player, s.world, audio);
  if (input.hit('KeyC')) { const r = cookAtFire(s.player, s.world, audio); if (r === 'no-fire') popup(s.world, s.player.x, s.player.y - 56, 'Need a campfire nearby', '#ff9a8a'); else if (r === 'nothing') popup(s.world, s.player.x, s.player.y - 56, 'Nothing to cook', '#ff9a8a'); }
  if (input.hit('KeyT')) sleep();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleInput();
  if (s.state === 'playing' && !s.shotMode) update(dt);
  else if (s.state === 'playing' && s.shotMode) { s.phase = dayPhase(s.time); }
  if (s.state === 'title') s.time += dt;
  // draw
  if (s.state === 'title') drawTitle(ctx, s);
  else {
    drawWorld(ctx, s, now / 1000);
    drawHUD(ctx, s);
    if (s.state === 'won' || s.state === 'lost') drawEnd(ctx, s, s.state === 'won');
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
if (params.get('shot')) {
  applyShot(s, params.get('shot'));
  s.phase = dayPhase(s.time);
}
requestAnimationFrame(frame);
