// ---------- world ----------
const W = 320, H = 180;
const scene = hiRes(document.getElementById('game'), 320, VIEW.h);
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
let coins = [];                 // floating down to the raft: stand in their way to catch them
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
  fish = []; f = fromCheckpoint ? CHECKPOINT_AT : 0; raft = RAFT_MAX; score = 0; state = 'play'; splash = []; coins = [];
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
      score++; Wallet.add(1);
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

  if (f % 100 === 50) coins.push({ x: BOAT.x + 10 + Math.random() * (BOAT.w - 20), y: -8 });
  coins = coins.filter(c => {
    c.y += rapids ? 1.6 : 0.9;
    if (players.some(p => Math.abs(p.x - c.x) < 11 && Math.abs(p.y - 6 - c.y) < 11)) { Wallet.add(1); Sound.play('click'); return false; }
    return c.y < H + 8;
  });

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
  const sea = scene.createLinearGradient(36, 0, 284, 0);
  sea.addColorStop(0, '#46a6da'); sea.addColorStop(0.2, '#2f88c8'); sea.addColorStop(0.5, '#2571b4'); sea.addColorStop(0.8, '#2f88c8'); sea.addColorStop(1, '#46a6da');
  scene.fillStyle = sea; scene.fillRect(0, 0, W, H);
  const rough = isRapids();
  scene.lineCap = 'round';
  for (let i = 0; i < 70; i++) {                                        // ripples sliding past
    const x = 46 + Scenery.noise(i, 1) * 222, y = (Scenery.noise(i, 2) * 200 + scroll * (1 + (i % 3) * 0.25)) % 200 - 10;
    scene.strokeStyle = 'rgba(214,242,255,' + (rough ? 0.55 : 0.3) + ')'; scene.lineWidth = i % 5 ? 0.8 : 1.4;
    scene.beginPath(); scene.moveTo(x, y); scene.quadraticCurveTo(x + 5, y - (rough ? 3.5 : 1.8), x + 10 + (i % 4) * 2, y); scene.stroke();
  }
  scene.lineCap = 'butt';
  if (rough) for (let i = 0; i < 26; i++) {                             // white water
    const x = 44 + Scenery.noise(i, 5) * 232, y = (Scenery.noise(i, 6) * 190 + scroll * 1.6) % 190 - 5;
    oval(scene, x, y, 3.5, 1.3, 'rgba(255,255,255,0.45)'); oval(scene, x + 2.5, y - 1, 1.6, 1.1, '#ffffff');
  }
  for (const [edge, out] of [[36, -1], [284, 1]]) {                     // the two banks
    for (let k = -1; k < 17; k++) {
      const y = k * 12 + (scroll % 12), n = Math.floor(scroll / 12) - k;
      oval(scene, edge - out * (1 + Math.sin(f / 16 + n) * 1.2), y, 4, 7, 'rgba(230,247,255,0.8)');
      oval(scene, edge + out * 2, y, 5 + Scenery.noise(n, out + 2) * 3, 8, '#7a5a3a');
    }
    scene.fillStyle = '#62a548'; scene.fillRect(out < 0 ? 0 : edge + 4, 0, out < 0 ? edge - 4 : W - edge - 4, H);
    for (let k = -1; k < 17; k++) {
      const y = k * 12 + (scroll % 12), n = Math.floor(scroll / 12) - k;
      oval(scene, edge + out * 6, y, 4 + Scenery.noise(n, out + 5) * 3, 7.5, '#62a548');
      oval(scene, edge + out * (10 + Scenery.noise(n, out + 9) * 22), y, 5, 2.6, n % 2 ? 'rgba(170,222,110,0.5)' : 'rgba(46,112,60,0.4)');
    }
  }
  for (let k = -1; k < 7; k++) {                                        // bushes, rocks and flowers gliding by
    const y = k * 40 + (scroll % 40), n = Math.floor(scroll / 40) - k;
    for (const [x, side] of [[15, 0], [305, 1]]) {
      const kind = Math.floor(Scenery.noise(n, side, 3) * 3), dx = x + (Scenery.noise(n, side, 4) - 0.5) * 10, dy = y + side * 17;
      oval(scene, dx + 3, dy + 7, 12, 4, 'rgba(10,40,25,0.25)');
      if (kind === 0) sphere(scene, dx, dy + 2, 8, 6, ROCK);
      else { sphere(scene, dx, dy, 11, 10, LEAF1); sphere(scene, dx - 4, dy - 6, 7, 6, LEAF1); if (kind === 2) for (const [ox, oy] of [[-4, 1], [3, -3], [5, 4]]) oval(scene, dx + ox, dy + oy, 1.4, 1.4, '#ffdf5a'); }
    }
  }
}

// Raft: planked deck, rope lashings, and damage that builds as the raft takes hits
function drawRaft() {
  const sway = Math.round(Math.sin(f / 20) + (shake ? (Math.random() * 2 - 1) : 0));
  const x0 = BOAT.x + sway, y0 = BOAT.y;
  const damage = 1 - raft / RAFT_MAX;

  pill(scene, x0 + 3, y0 + 5, BOAT.w, BOAT.h, 6, 'rgba(6,40,70,0.35)');
  for (let k = 0; k < 3; k++) {                                         // wake trailing behind
    const u = (f / 2 + k * 14) % 42;
    for (const d of [-1, 1]) oval(scene, x0 + BOAT.w / 2 + d * (BOAT.w / 2 - 6 + u * 0.35), y0 + BOAT.h + u * 0.8, 4, 1.2, 'rgba(230,247,255,' + (0.6 - u / 80).toFixed(2) + ')');
  }
  for (let i = 0; i < 6; i++) {                                         // six logs lashed together
    const px = x0 + i * (BOAT.w / 6), lw = BOAT.w / 6, drop = i % 2 ? 1.5 : 0;
    pill(scene, px, y0 - drop, lw, BOAT.h + drop * 2, 6, OUT);
    pill(scene, px + 0.7, y0 - drop + 0.7, lw - 1.4, BOAT.h + drop * 2 - 1.4, 5.5, i % 2 ? '#a86c38' : '#935c30');
    scene.fillStyle = 'rgba(255,222,160,0.4)'; scene.fillRect(px + 2.5, y0 + 4, 1.4, BOAT.h - 10);
    scene.fillStyle = 'rgba(60,30,10,0.35)'; scene.fillRect(px + lw - 4, y0 + 8 + (i * 7) % 12, 1, 9);
    oval(scene, px + lw / 2, y0 + BOAT.h + drop - 3.5, lw / 2 - 2, 2.6, '#d9a86a'); oval(scene, px + lw / 2, y0 + BOAT.h + drop - 3.5, 2, 1.1, '#a87642');
  }
  for (const ly of [y0 + 6, y0 + BOAT.h - 11]) {                        // ropes across the logs
    pill(scene, x0 - 1, ly, BOAT.w + 2, 3, 1.5, ROPE[3]); pill(scene, x0 - 0.4, ly + 0.5, BOAT.w + 0.8, 1.9, 1, ROPE[1]);
    for (let k = 3; k < BOAT.w; k += 5) { scene.fillStyle = ROPE[2]; scene.fillRect(x0 + k, ly + 0.6, 1, 1.8); }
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
    const on = Math.floor(f / 8) % 2 === 0, x = fsh.side < 0 ? 44 : 276, d = fsh.side < 0 ? 1 : -1, y = fsh.y;
    glow(scene, x, y, 14, '255,60,60', on ? 0.8 : 0.3);
    poly(scene, [[x - d * 5, y - 7], [x + d * 6, y], [x - d * 5, y + 7]], OUT);
    poly(scene, [[x - d * 3.8, y - 5], [x + d * 4, y], [x - d * 3.8, y + 5]], on ? '#ff5a5a' : '#c83c48');
  }
}

function drawSplash() {
  for (const s of splash) {
    const u = (20 - s.t) / 20;
    scene.globalAlpha = 1 - u * 0.7;
    scene.strokeStyle = '#e6f7ff'; scene.lineWidth = 1.2; scene.beginPath(); scene.ellipse(s.x, s.y + 2, 3 + u * 15, 1.5 + u * 6, 0, 0, Math.PI * 2); scene.stroke();
    for (let k = 0; k < 8; k++) { const a = k * 0.785; oval(scene, s.x + Math.cos(a) * u * 16, s.y + Math.sin(a) * u * 6 - Math.sin(u * Math.PI) * (6 + (k % 3) * 4), 1.5, 1.5, '#e6f7ff'); }
    scene.globalAlpha = 1;
  }
}

function drawSwipes() {
  for (const p of players) {
    if (p.swipe > 0) swingArt(scene, Math.round(p.x), Math.round(p.y - 9), p.swFx || 1, 0.1, 1 - p.swipe / 12, p === dadP ? 'dad' : 'son');
  }
}

function drawHUD() {
  scene.save(); scene.translate(0, -VIEW.top - 2);      // up in the strip above the river
  panel(scene, 4, 4, 96, 31);
  scene.font = UI_FONT(6.5, true);
  label(scene, 'RAFT', 9, 13.5, '#fffbe0', 'left');
  const ratio = raft / RAFT_MAX;
  pill(scene, 30, 8, 64, 7, 3.5, OUT);
  if (ratio > 0) { pill(scene, 31, 9, 62 * ratio, 5, 2.5, ratio > 0.5 ? '#6cc065' : ratio > 0.25 ? '#ffd34d' : '#ff5a5a'); pill(scene, 32, 9.6, Math.max(0, 62 * ratio - 2), 1.2, 0.6, 'rgba(255,255,255,0.45)'); }
  // how far down the river, with the checkpoint flag
  const done = Math.min(1, f / FINISH_AT), cx = 10 + 82 * CHECKPOINT_AT / FINISH_AT;
  pill(scene, 9, 24, 86, 5, 2.5, OUT); pill(scene, 10, 25, Math.max(2, 84 * done), 3, 1.5, '#8fd8ff');
  scene.fillStyle = '#fffbe0'; scene.fillRect(cx, 19, 0.8, 9); poly(scene, [[cx + 0.8, 19], [cx + 6, 21], [cx + 0.8, 23]], f >= CHECKPOINT_AT ? '#7cf08c' : '#ff8a5a');
  oval(scene, 10 + 83 * done, 26.5, 3, 3, OUT); oval(scene, 10 + 83 * done, 26.5, 2, 2, '#ffe36e');

  scene.font = UI_FONT(8, true);
  coinArt(scene, 112, 11.5, 0); label(scene, String(Wallet.coins()), 118, 14.4, '#ffe36e', 'left');
  const text = 'fish fended: ' + score, w = scene.measureText(text).width + 14;
  panel(scene, W - 4 - w, 4, w, 15); label(scene, text, W - 4 - w / 2, 14.4);
  scene.restore();
}

// Messages and key hints go in the strip under the river, never over the water where the fish come.
function drawBottom() {
  if (state !== 'play') return;
  const incoming = fish.find(fsh => fsh.wait > 0);
  let banner = '';
  if (incoming) banner = 'FISH COMING from the ' + (incoming.side < 0 ? 'LEFT' : 'RIGHT') + '! Get ready to attack';
  else if (isRapids()) banner = 'RAPIDS! Fish are faster now';
  if (banner2T > 0) banner = banner2;
  // whoever is on the left of the keyboard is written first
  const order = players.slice().sort((a, b) => (a.keys.left === 'KeyA' ? 0 : 1) - (b.keys.left === 'KeyA' ? 0 : 1));
  const name = p => p === dadP ? 'Dad' : 'Son';
  const near = p => fish.some(fsh => fsh.wait <= 0 && !fsh.knocked && Math.abs(fsh.x - p.x) < REACH_X + 4 && Math.abs(fsh.y - p.y) < REACH_Y);
  const lines = banner ? [banner, order.map(p => name(p) + ': ATTACK ' + p.actName).join('      ')]
    : order.map(p => name(p) + ':  MOVE ' + p.label + '    ATTACK ' + p.actName);
  const close = players.filter(near);
  if (close.length && !banner) lines.splice(0, 2, close.map(p => name(p) + ', ATTACK now: ' + p.actName).join('      '));
  messageBar(scene, lines, close.length && Math.floor(f / 6) % 2 === 0 ? '#ffffff' : '#ffe36e', incoming ? '#ff6a6a' : undefined);
}

// A full-screen message card: [text, y, size, colour]
function card(rows, top, height) {
  scene.fillStyle = 'rgba(8,10,30,0.6)'; scene.fillRect(0, -VIEW.top, W, VIEW.h);
  panel(scene, 14, top, W - 28, height);
  for (const [text, y, size, color] of rows) { scene.font = UI_FONT(size, size > 9); label(scene, text, W / 2, y, color); }
}
function drawIntro() {
  card([['RAFT RUN', 40, 14, '#ffe36e'],
    ['Dad: ' + dadP.label + ' to move, ' + dadP.actName + ' to attack', 63, 8],
    ['Son: ' + sonP.label + ' to move, ' + sonP.actName + ' to attack', 76, 8],
    ['Red arrows = a fish is coming that side', 96, 8],
    ['Attack fish before they hit the raft', 110, 8],
    ['Press ACTION to start', 131, 10, '#ffe36e'],
    ['Esc or P pauses', 147, 7, '#c8c8e0']], 20, 138);
}

function drawOver() {
  card([['The raft is sunk!', 80, 12, '#ffb0a8'],
    [usedCheckpoint || lastHalf ? 'Press ACTION to restart from the checkpoint' : 'Press ACTION to try again', 100, 8],
    ['Press M for the menu', 114, 8]], 62, 62);
}

function drawWon() {
  card([['You made it down the river!', 74, 11, '#ffe36e'],
    ['Fish fended off: ' + score, 92, 8],
    [testRun ? 'Press ACTION to go back to the menu' : 'Press ACTION to go on', 111, 8]], 56, 68);
}

function render() {
  scene.save();
  scene.fillStyle = '#0c1022'; scene.fillRect(0, 0, W, VIEW.h);
  scene.translate(0, VIEW.top);
  scene.save(); scene.beginPath(); scene.rect(0, 0, W, H); scene.clip();
  drawWater(); drawRaft(); drawWarnings(); drawFish(); drawSplash();
  for (const p of players) p.sprite(scene, p.x, p.y, { face: { x: p.dx ? Math.sign(p.dx) : 0, y: p.dx ? 0 : p.dy < 0 ? -1 : 1 }, walk: p.dx || p.dy ? f + (p === sonP ? 7 : 0) : 0, t: f });
  for (const c of coins) coinArt(scene, c.x, c.y, f + c.x);
  drawSwipes();
  Scenery.ambience(scene, RIVER, RIVER_GRID, f);
  scene.restore();
  drawHUD(); drawBottom();
  if (state === 'intro') drawIntro();
  if (state === 'over') drawOver();
  if (state === 'won') drawWon();
  if (paused) PauseMenu.draw(scene, raftPauseInfo());
  scene.restore();
}
const RIVER = { id: 'river', theme: 'village' }, RIVER_GRID = [['.']];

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
