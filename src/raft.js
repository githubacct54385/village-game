// ---------- world ----------
const W = 320, H = 180;
const scene = document.getElementById('game').getContext('2d');
const BOAT = { x: 116, y: 118, w: 88, h: 34 };
const CENTER_X = 160, CENTER_Y = 135;
const RAFT_MAX = 10;
const HOLES = [[128, 126], [168, 142], [192, 124], [146, 146], [206, 140]];

const dadP = { x: 138, y: 140, cool: 0, swipe: 0, dx: 0, dy: 0, sprite: dad, who: 'dad' };
const sonP = { x: 182, y: 140, cool: 0, swipe: 0, dx: 0, dy: 0, sprite: son, who: 'son' };
const players = [dadP, sonP];
const applyControls = () => { for (const p of players) Object.assign(p, Options.controls(p.who)); };
applyControls();

let KEYS = {};
let fish = [];
// Difficulty numbers come from Options.raft(), set when a run starts.
let REACH_X = 42, REACH_Y = 26, FISH_SPEED = 0.6, RAPIDS_SPEED = 0.9, WARN_FRAMES = 130, SPAWN = 120, RAPIDS_SPAWN = 80;
function applyDifficulty() {
  const d = Options.raft();
  REACH_X = d.reachX; REACH_Y = d.reachY; FISH_SPEED = d.fishSpeed; RAPIDS_SPEED = d.rapidsSpeed;
  WARN_FRAMES = d.warn; SPAWN = d.spawn; RAPIDS_SPAWN = d.rapidsSpawn;
}
const CHECKPOINT_AT = 2400;   // halfway down the river
const FINISH_AT = 4800;
let f = 0, scroll = 0, raft = RAFT_MAX, score = 0, state = 'intro', shake = 0, splash = [];
let running = false, paused = false, usedCheckpoint = false, acc = 0, lastT = 0, banner2 = '', banner2T = 0;
const hooks = { onCheckpoint() {}, onWin() {}, onComplete() {}, onExit() {} };
let testRun = false;
let raftInv = { tools: [], collectibles: [], quests: [] };
function raftPauseInfo() {
  return {
    goal: 'Goal: ride the raft down the river', extra: '',
    map: { done: [1, 2, 3, 4, 5, 6], current: 7, quest: false, got: raftInv.collectibles.length, total: Object.keys(Chapter1.COLLECTIBLES).length },
    tools: raftInv.tools, keys: 0, collectibles: raftInv.collectibles,
  };
}

function reset(fromCheckpoint) {
  usedCheckpoint = !!fromCheckpoint;
  fish = []; f = fromCheckpoint ? CHECKPOINT_AT : 0; raft = RAFT_MAX; score = 0; state = 'play'; splash = [];
  dadP.x = 138; dadP.y = 140; sonP.x = 182; sonP.y = 140;
}

function swipe(p) {
  if (p.cool > 0 || state !== 'play') return;
  Sound.play('swing'); p.cool = 22; p.swipe = 12; p.swFx = p.x < CENTER_X ? 1 : -1;
  let nearest = 1e9;
  for (const fsh of fish) if (!fsh.knocked && fsh.wait <= 0 && Math.abs(fsh.x - p.x) < nearest) { nearest = Math.abs(fsh.x - p.x); p.swFx = fsh.x >= p.x ? 1 : -1; }
  for (const fsh of fish) {
    if (fsh.knocked || fsh.wait > 0) continue;
    const dx = fsh.x - p.x, dy = fsh.y - p.y;
    if (Math.abs(dx) < REACH_X && Math.abs(dy) < REACH_Y) {
      fsh.knocked = true; Sound.play('bonk');
      fsh.vx = (dx >= 0 ? 1 : -1) * 3;
      score++;
    }
  }
}

const PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Tab'];
document.addEventListener('keydown', e => {
  if (!running) return;
  if (PREVENT.includes(e.code)) e.preventDefault();
  KEYS[e.code] = true;
  if (e.repeat) return;
  if (paused) {                                            // the pause menu takes every key while it is open
    const act = PauseMenu.key(e.code);
    if (act === 'resume') { paused = false; applyControls(); }
    else if (act === 'quit') { paused = false; running = false; hooks.onExit(); }
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') { PauseMenu.open('menu'); paused = true; return; }
  if (e.code === 'KeyM' && state === 'play') { PauseMenu.open('map'); paused = true; return; }
  const isAct = dadP.act.includes(e.code) || sonP.act.includes(e.code);
  if (state === 'intro') { if (isAct) reset(false); return; }
  if (state === 'over') {
    if (isAct) reset(usedCheckpoint || lastHalf);
    else if (e.code === 'KeyM') { running = false; hooks.onExit(); }
    return;
  }
  if (state === 'won') {
    if (isAct) { running = false; (testRun ? hooks.onExit : hooks.onComplete)(); }
    else if (e.code === 'KeyM') { running = false; hooks.onExit(); }
    return;
  }
  if (dadP.act.includes(e.code)) swipe(dadP);
  if (sonP.act.includes(e.code)) swipe(sonP);
});
document.addEventListener('keyup', e => { KEYS[e.code] = false; });
let lastHalf = false;

function movePlayer(p) {
  p.dx = 0; p.dy = 0;
  const s = 1.4;
  if (KEYS[p.keys.left]) p.dx -= s;
  if (KEYS[p.keys.right]) p.dx += s;
  if (KEYS[p.keys.up]) p.dy -= s;
  if (KEYS[p.keys.down]) p.dy += s;
  p.x = Math.min(BOAT.x + BOAT.w - 6, Math.max(BOAT.x + 6, p.x + p.dx));
  p.y = Math.min(BOAT.y + BOAT.h + 4, Math.max(BOAT.y + 8, p.y + p.dy));
  if (p.cool > 0) p.cool--;
  if (p.swipe > 0) p.swipe--;
}

function isRapids() { return (f % 900) > 600; }  // rapids for 5 of every 15 seconds

function update() {
  if (state !== 'play') return;
  f++;
  const rapids = isRapids();
  scroll += rapids ? 2.5 : 1;
  if (shake > 0) shake--;

  players.forEach(movePlayer);

  const interval = rapids ? RAPIDS_SPAWN : SPAWN;
  if (f % interval === 0) {
    const fromLeft = Math.random() > 0.5;
    fish.push({
      x: fromLeft ? -14 : W + 14,
      y: 118 + Math.random() * 30,
      size: Math.random() > 0.6 ? 9 : 6,
      knocked: false,
      vx: 0,
      phase: Math.random() * 6,
      wait: (Sound.play('warn'), WARN_FRAMES),
      side: fromLeft ? -1 : 1,
      dead: false
    });
  }

  for (const fsh of fish) {
    if (fsh.wait > 0) { fsh.wait--; continue; }
    if (fsh.knocked) {
      fsh.x += fsh.vx;
    } else {
      const toward = CENTER_X > fsh.x ? 1 : -1;
      fsh.x += toward * (rapids ? RAPIDS_SPEED : FISH_SPEED);
      fsh.y += Math.sin(f / 15 + fsh.phase) * 0.25;
      if (Math.abs(fsh.x - CENTER_X) < 50 && Math.abs(fsh.y - CENTER_Y) < 16) {
        raft = Math.max(0, raft - 1);
        shake = 12; Sound.play('splash'); Sound.play('hurt');
        splash.push({ x: fsh.x, y: fsh.y, t: 20 });
        fsh.dead = true;
      }
    }
  }
  fish = fish.filter(fsh => !fsh.dead && fsh.x > -30 && fsh.x < W + 30);
  splash.forEach(s => s.t--);
  splash = splash.filter(s => s.t > 0);

  if (f === CHECKPOINT_AT && !usedCheckpoint) { lastHalf = true; if (!testRun) hooks.onCheckpoint(); banner2 = testRun ? 'Checkpoint reached (test run, not saved)' : 'Checkpoint saved!'; banner2T = 120; Sound.play('solved'); }
  if (f >= CHECKPOINT_AT) lastHalf = true;
  if (banner2T > 0) banner2T--;
  if (f >= FINISH_AT) { state = 'won'; Sound.play('victory'); if (!testRun) hooks.onWin(score); return; }
  if (raft <= 0) { state = 'over'; Sound.play('wrong'); }
}

function drawWater() {
  for (let y = 0; y < H; y++) {
    scene.fillStyle = ((y + Math.floor(scroll)) % 16) < 2 ? '#5aa6e0' : '#3a8fd0';
    scene.fillRect(0, y, W, 1);
  }
  scene.fillStyle = '#7cba5a'; scene.fillRect(0, 0, 36, H); scene.fillRect(284, 0, 36, H);
  scene.fillStyle = '#4f8f3c'; scene.fillRect(36, 0, 1, H); scene.fillRect(283, 0, 1, H);
  for (let k = 0; k < 6; k++) {
    const y = ((k * 41 + scroll) % 220) - 20;
    sphere(scene, 14, y, 6, 5, ROCK);
    sphere(scene, 306, y + 20, 9, 8, LEAF1);
  }
}

// Raft: planked deck, rope lashings, and damage that builds as the raft takes hits
function drawRaft() {
  const sway = Math.round(Math.sin(f / 20) + (shake ? (Math.random() * 2 - 1) : 0));
  const x0 = BOAT.x + sway, y0 = BOAT.y;
  const damage = 1 - raft / RAFT_MAX;

  rect(scene, x0, y0, BOAT.w, BOAT.h, WOOD);
  for (let i = 0; i < 5; i++) {
    const px = x0 + 2 + i * 17;
    rect(scene, px, y0 + 2, 15, BOAT.h - 4, i % 2 ? WOOD : WOOD_DARK);
  }
  for (const lx of [x0 + 5, x0 + 42, x0 + 80]) {
    scene.fillStyle = ROPE[1];
    scene.fillRect(lx, y0 + 1, 2, BOAT.h - 2);
    scene.fillStyle = ROPE[0];
    scene.fillRect(lx, y0 + 1, 1, BOAT.h - 2);
  }

  const holeCount = Math.floor(damage * HOLES.length + 0.001);
  for (let i = 0; i < holeCount; i++) {
    const [hx, hy] = HOLES[i];
    const hxx = hx + sway;
    scene.fillStyle = OUT;
    scene.fillRect(hxx - 3, hy - 2, 6, 4);
    scene.fillStyle = '#3a8fd0';
    scene.fillRect(hxx - 2, hy - 1, 4, 2);
    scene.fillStyle = '#e6f7ff';
    scene.fillRect(hxx - 1 + (f % 6 < 3 ? 0 : 1), hy - 1, 1, 1);
  }
  if (damage > 0.5) {
    scene.fillStyle = OUT;
    scene.fillRect(x0 + 30, y0 + 5, 1, 4); scene.fillRect(x0 + 31, y0 + 9, 1, 3); scene.fillRect(x0 + 32, y0 + 12, 2, 1);
    scene.fillRect(x0 + 60, y0 + 18, 1, 5); scene.fillRect(x0 + 61, y0 + 22, 3, 1);
  }
  if (damage > 0.7) {
    scene.fillStyle = '#7cc8f2';
    for (let k = 0; k < 8; k++) {
      const sx = x0 + 6 + ((k * 11 + f) % (BOAT.w - 12));
      const sy = y0 + 4 + ((k * 5) % (BOAT.h - 8));
      scene.fillRect(sx, sy, 1, 1);
    }
  }
}

function drawFish() {
  for (const fsh of fish) {
    if (fsh.wait > 0) continue;
    const fd = fsh.knocked ? (fsh.vx >= 0 ? 1 : -1) : (CENTER_X > fsh.x ? 1 : -1);
    meanFish(scene, fsh.x, fsh.y, fsh.size, fd);
  }
}

// Red warning arrows at the screen edge while a fish is about to come in
function drawWarnings() {
  for (const fsh of fish) {
    if (fsh.wait <= 0) continue;
    const blink = Math.floor(f / 8) % 2 === 0;
    if (!blink) continue;
    const y = Math.round(fsh.y);
    scene.fillStyle = '#ff5a5a';
    if (fsh.side < 0) {
      scene.fillRect(40, y - 4, 1, 8);
      scene.fillRect(41, y - 3, 1, 6);
      scene.fillRect(42, y - 2, 1, 4);
      scene.fillRect(43, y - 1, 1, 2);
    } else {
      scene.fillRect(279, y - 4, 1, 8);
      scene.fillRect(278, y - 3, 1, 6);
      scene.fillRect(277, y - 2, 1, 4);
      scene.fillRect(276, y - 1, 1, 2);
    }
  }
}

function drawSplash() {
  for (const s of splash) {
    scene.fillStyle = '#e6f7ff';
    const r = (20 - s.t) / 2;
    scene.fillRect(Math.round(s.x - r), Math.round(s.y), 1, 1);
    scene.fillRect(Math.round(s.x + r), Math.round(s.y), 1, 1);
    scene.fillRect(Math.round(s.x), Math.round(s.y - r), 1, 1);
    scene.fillRect(Math.round(s.x), Math.round(s.y + r), 1, 1);
  }
}

function drawSwipes() {
  for (const p of players) {
    if (p.swipe > 0) swingArt(scene, Math.round(p.x), Math.round(p.y - 9), p.swFx || 1, 0.1, 1 - p.swipe / 12, p === dadP ? 'dad' : 'son');
  }
}

// Key hints above each player. They always show how to move and attack,
// and the attack line lights up and pulses when a fish is close.
function drawLabels() {
  scene.font = '8px monospace';
  scene.textAlign = 'left';
  const close = Math.abs(dadP.x - sonP.x) < 44;
  for (const p of players) {
    const near = fish.some(fsh => fsh.wait <= 0 && !fsh.knocked && Math.abs(fsh.x - p.x) < REACH_X + 4 && Math.abs(fsh.y - p.y) < REACH_Y);
    const l1 = 'MOVE: ' + p.label, l2 = 'ATTACK: ' + p.actName;
    const w = Math.max(l1.length, l2.length) * 4.8 + 8;
    const isDad = p === dadP;
    // Dad's hint sits to the left of his head and the son's to the right, so they don't cover each other.
    let x = isDad ? p.x + 14 - w : p.x - 14;
    x = Math.round(Math.min(W - w - 2, Math.max(2, x)));
    // If they stand close together, lift Dad's hint above the son's.
    const y = Math.round(p.y - (isDad ? 54 : 46) - (isDad && close ? 20 : 0));
    scene.fillStyle = 'rgba(0,0,0,0.65)';
    scene.fillRect(x, y, w, 20);
    scene.fillStyle = '#fffbe0';
    scene.fillText(l1, x + 4, y + 8);
    const pulse = near && Math.floor(f / 6) % 2 === 0;
    scene.fillStyle = near ? (pulse ? '#ffffff' : '#ffe36e') : '#ffd34d';
    scene.fillText(l2, x + 4, y + 17);
    if (near) { scene.strokeStyle = '#ffe36e'; scene.strokeRect(x + 0.5, y + 0.5, w - 1, 19); }
    // little pointer toward the head
    const tx = Math.round(Math.min(x + w - 4, Math.max(x + 4, p.x)));
    scene.fillStyle = 'rgba(0,0,0,0.65)';
    scene.fillRect(tx - 2, y + 20, 5, 1); scene.fillRect(tx - 1, y + 21, 3, 1); scene.fillRect(tx, y + 22, 1, 1);
  }
}

function drawHUD() {
  scene.fillStyle = OUT; scene.fillRect(6, 6, 84, 10);
  const ratio = raft / RAFT_MAX;
  scene.fillStyle = ratio > 0.5 ? '#6cc065' : ratio > 0.25 ? '#ffd34d' : '#ff5a5a';
  scene.fillRect(8, 8, Math.round(80 * ratio), 6);
  scene.font = '8px monospace';
  scene.fillStyle = '#fffbe0';
  scene.fillText('RAFT', 6, 26);

  scene.font = '10px monospace';
  scene.fillStyle = '#fffbe0';
  scene.textAlign = 'right';
  scene.fillText('fish fended: ' + score, W - 8, 14);
  scene.textAlign = 'left';

  scene.fillStyle = OUT; scene.fillRect(6, 30, 84, 4);
  scene.fillStyle = '#ffe36e'; scene.fillRect(7, 31, Math.round(82 * Math.min(1, f / FINISH_AT)), 2);
  scene.fillStyle = '#fffbe0'; scene.fillRect(7 + Math.round(82 * CHECKPOINT_AT / FINISH_AT), 29, 1, 6);
  const incoming = fish.find(fsh => fsh.wait > 0);
  let banner = '';
  if (incoming) banner = 'FISH COMING from the ' + (incoming.side < 0 ? 'LEFT' : 'RIGHT') + '! Get ready to attack';
  else if (isRapids()) banner = 'RAPIDS! Fish are faster now';
  if (banner2T > 0) banner = banner2;
  if (banner) {
    scene.fillStyle = 'rgba(0,0,0,0.55)';
    scene.fillRect(14, 150, 292, 14);
    scene.fillStyle = '#ffe36e';
    scene.textAlign = 'center';
    scene.fillText(banner, W / 2, 160);
    scene.textAlign = 'left';
  }
}

function drawIntro() {
  scene.fillStyle = 'rgba(0,0,0,0.6)';
  scene.fillRect(0, 0, W, H);
  scene.fillStyle = '#fffbe0';
  scene.textAlign = 'center';
  scene.font = '12px monospace';
  scene.fillText('RAFT RUN', W / 2, 40);
  scene.font = '9px monospace';
  scene.fillText('Dad: ' + dadP.label + ' to move, ' + dadP.actName + ' to attack', W / 2, 62);
  scene.fillText('Son: ' + sonP.label + ' to move, ' + sonP.actName + ' to attack', W / 2, 76);
  scene.fillText('Red arrows = a fish is coming that side', W / 2, 96);
  scene.fillText('Attack fish before they hit the raft', W / 2, 110);
  scene.fillStyle = '#ffe36e';
  scene.fillText('Press ACTION to start', W / 2, 130);
  scene.fillText('Esc or P pauses', W / 2, 146);
  scene.textAlign = 'left';
}

function drawOver() {
  scene.fillStyle = 'rgba(0,0,0,0.55)';
  scene.fillRect(0, 0, W, H);
  scene.fillStyle = '#fffbe0';
  scene.textAlign = 'center';
  scene.font = '11px monospace';
  scene.fillText('The raft is sunk!', W / 2, 80);
  scene.font = '9px monospace';
  scene.fillText(usedCheckpoint || lastHalf ? 'Press ACTION to restart from the checkpoint' : 'Press ACTION to try again', W / 2, 100);
  scene.fillText('Press M for the menu', W / 2, 114);
  scene.textAlign = 'left';
}

function drawWon() {
  scene.fillStyle = 'rgba(0,0,0,0.55)'; scene.fillRect(0, 0, W, H);
  scene.fillStyle = '#fffbe0'; scene.textAlign = 'center';
  scene.font = '11px monospace'; scene.fillText('You made it down the river!', W / 2, 74);
  scene.font = '9px monospace';
  scene.fillText('Fish fended off: ' + score, W / 2, 92);
  scene.fillText(testRun ? 'Press ACTION to go back to the menu' : 'Press ACTION to go on', W / 2, 110);
  scene.textAlign = 'left';
}

function render() {
  drawWater(); drawRaft(); drawWarnings(); drawFish(); drawSplash();
  dad(scene, dadP.x, dadP.y); son(scene, sonP.x, sonP.y);
  drawSwipes(); drawLabels(); drawHUD();
  if (state === 'intro') drawIntro();
  if (state === 'over') drawOver();
  if (state === 'won') drawWon();
  if (paused) PauseMenu.draw(scene, raftPauseInfo());
}

// Game steps run at a fixed 60 per second, whatever the screen's refresh rate.
let gen = 0;
function startLoop() {
  const mine = ++gen;
  const tick = t => {
    if (!running || mine !== gen) return;
    acc += Math.min(100, t - lastT); lastT = t;
    const STEP = 1000 / 60;
    while (acc >= STEP) { if (!paused) update(); acc -= STEP; }
    render();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const Raft = {
  hooks,
  // test = true when started from the test menu: nothing is saved.
  start(fromCheckpoint, test, inventory) {
    testRun = !!test;
    raftInv = inventory || { tools: [], collectibles: [], quests: [] };
    applyDifficulty(); applyControls(); Sound.music('raft');
    KEYS = {}; paused = false; lastHalf = !!fromCheckpoint;
    reset(fromCheckpoint);
    if (!fromCheckpoint) state = 'intro';
    running = true; acc = 0; lastT = performance.now();
    startLoop();
  },
  stop() { running = false; },
  // for tests and screenshots
  _debug: { step(n) { for (let i = 0; i < n; i++) update(); render(); }, state: () => ({ f, raft, state }) }
};
