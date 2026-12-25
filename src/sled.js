// Chapter Three's two sled stages. Stage 17: the Cliff Ride. Stage 18: the battle with the Snow Giant.
// Dad steers the sled with his move keys. The son throws snowballs with his action key.
// Nobody can lose: going over the edge only puts the sled back a short way, and getting hit only bumps it.
const Sled = (() => {
  const hooks = { onCheckpoint() {}, onComplete() {}, onExit() {} };
  const W = 320, H = 180;
  // Speeds are pixels per game step (60 a second). warn = notice before anything arrives, always 2 seconds or more.
  const LEVELS = {
    easy:   { speed: 0.8,  half: 56, every: 210, warn: 150, slam: 420, telegraph: 190, arc: 60 },
    normal: { speed: 1.0,  half: 48, every: 160, warn: 130, slam: 330, telegraph: 165, arc: 50 },
    hard:   { speed: 1.25, half: 40, every: 120, warn: 120, slam: 260, telegraph: 140, arc: 42 },
  };
  const LENGTH = 4200, HALFWAY = 2100;
  const GIANT = { x: 160, y: 96 };
  // Where each stolen piece is stuck on the giant: which way Dad has to come from (degrees, 0 = from the right).
  const PIECE_SPOTS = [['nose-orange', 180], ['eye-black', 0], ['eye-blue', 90], ['nose-long', 225], ['eye-purple', 315], ['nose-tiny', 135]];
  const ENDING = [
    'The Yeti: Oof... my giant! He was going to be my friend.',
    'The Yeti: It is very quiet up in the mountains. I only wanted someone to talk to.',
    'Captain Frosty: Then come to Snowdrop! But first, we want our FACES back!',
  ];

  let running = false, paused = false, testRun = false, stageId = 17, kind = 'ride', cfg = LEVELS.easy;
  let KEYS = {}, f = 0, acc = 0, lastT = 0, state = 'intro', stateT = 0, dist = 0, saved = false, inv = { tools: [], collectibles: [], quests: [] };
  let sled, things, balls, bits, toast = '', toastT = 0, nextThing = 0, count = 0, knocked = 0, slam = null, line = 0, cool = 0;
  const dadP = () => Options.controls('dad'), sonP = () => Options.controls('son');
  const say = (text, frames) => { toast = text; toastT = frames || 200; };
  const scene = hiRes(document.getElementById('game'), 320, VIEW.h);   // the same screen as the other stages: a strip above and below

  // ---------------------------------------------------------------- the track
  const flat = wx => Math.max(0, Math.min(1, (wx - 260) / 260, (LENGTH + 80 - wx) / 260));   // straight at both ends
  const middle = wx => 96 + flat(wx) * (Math.sin(wx / 170) * 16 + Math.sin(wx / 67) * 6);
  // Cracks in the ice, well apart, each leaving plenty of room on one side.
  const HOLES = [700, 1180, 1620, 2500, 2950, 3400, 3800].map((wx, i) => ({ wx, off: i % 2 ? 0.55 : -0.55, r: 12 }));
  const holeY = h => middle(h.wx) + h.off * cfg.half;
  // Coins along the ride, weaving from side to side.
  const COINS = Array.from({ length: 24 }, (_, i) => ({ i, wx: 480 + i * 155, off: [-0.45, 0, 0.45, 0][i % 4] }));
  const coinY = c => middle(c.wx) + c.off * cfg.half;
  let took = {};
  function offTrack(x, y) {
    const wx = dist + x;
    if (Math.abs(y - middle(wx)) > cfg.half - 3) return true;
    return HOLES.some(h => Math.hypot(wx - h.wx, (y - holeY(h)) * 1.2) < h.r);
  }

  function reset(fromCheckpoint) {
    f = 0; things = []; balls = []; bits = []; toastT = 0; nextThing = 260; count = 0; knocked = 0; slam = null; line = 0; cool = 0;
    dist = fromCheckpoint ? HALFWAY : 0; saved = !!fromCheckpoint;
    sled = kind === 'ride' ? { x: 80, y: middle(dist + 80), hurt: 0, face: 1 } : { x: 58, y: 140, hurt: 0, face: 1 };
    state = 'intro'; stateT = 0; took = {};
  }
  function burst(x, y, color, n) { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 2, t: 24 + (Math.random() * 20 | 0), c: color }); }
  function bump(dx, dy) {
    if (sled.hurt > 0) return;
    const l = Math.hypot(dx, dy) || 1; sled.hurt = 80; Sound.play('hurt'); burst(sled.x, sled.y - 8, '#ffffff', 14);
    sled.x += dx / l * 9; sled.y += dy / l * 9;
    if (kind === 'ride') { const m = middle(dist + sled.x); sled.y = Math.max(m - cfg.half + 8, Math.min(m + cfg.half - 8, sled.y)); }   // a bump never knocks you over the edge
  }
  function steer() {
    const k = dadP().keys; let dx = 0, dy = 0;
    if (KEYS[k.left]) dx -= 1; if (KEYS[k.right]) dx += 1;
    if (KEYS[k.up]) dy -= 1; if (KEYS[k.down]) dy += 1;
    return { dx, dy };
  }

  // ---------------------------------------------------------------- the ride
  const screenX = t => t.wx - dist;
  function updateRide() {
    const d = steer();
    sled.x = Math.max(40, Math.min(140, sled.x + d.dx)); sled.y = Math.max(8, Math.min(172, sled.y + d.dy * 1.3));
    dist += cfg.speed;
    if (!saved && dist >= HALFWAY) { saved = true; if (!testRun) hooks.onCheckpoint(stageId); say('Halfway! Jingle jingle!', 160); }
    if (dist >= LENGTH) { state = 'won'; stateT = 0; Sound.play('victory', 2); return; }
    if (--nextThing <= 0 && dist < LENGTH - 500) {
      nextThing = cfg.every;
      const wolf = count % 2 === 0; count++;
      const wx = dist + W + 8 + cfg.speed * cfg.warn, lane = ((count * 37) % 3 - 1) * cfg.half * 0.5;
      things.push(wolf ? { type: 'wolf', wx, y: middle(dist + 200) + lane } : { type: 'rock', wx, y: middle(wx) + lane });
      Sound.play('warn');
    }
    for (const t of things) {
      if (t.type === 'wolf' && screenX(t) < W + 8) { t.wx -= 0.35; if (screenX(t) > sled.x) t.y += Math.sign(sled.y - t.y) * 0.22; }
      if (!t.gone && Math.abs(screenX(t) - sled.x) < 15 && Math.abs(t.y - sled.y) < 10) {
        t.gone = true; bump(-1, sled.y - t.y || 1); burst(screenX(t), t.y, t.type === 'wolf' ? '#8a8a9a' : '#bff0ff', 10);
        say(t.type === 'wolf' ? 'Bonk! A wolf bumped the sled. Son: throw snowballs at them!' : 'Bump! An ice rock!', 140);
      }
    }
    things = things.filter(t => !t.gone && screenX(t) > -20);
    for (const c of COINS) if (!took[c.i] && Math.abs(c.wx - dist - sled.x) < 16 && Math.abs(coinY(c) - sled.y) < 12) { took[c.i] = true; Wallet.add(1); Sound.play('click'); burst(sled.x, sled.y - 12, '#ffe36e', 6); }
    if (sled.hurt <= 0 && offTrack(sled.x, sled.y)) {
      state = 'fall'; stateT = 0; things = []; balls = []; Sound.play('splash');
      say('Whoa! Over the edge! Dad whistles for Jingle...', 150);
    }
  }
  function updateFall() {
    if (stateT === 60) Sound.play('whistle');
    if (stateT < 130) return;
    dist = Math.max(saved ? HALFWAY : 0, dist - 220); sled.x = 80; sled.y = middle(dist + 80); sled.hurt = 100; state = 'play'; nextThing = 200;
    say('Jingle brought the sled back. Off we go!', 150);
  }

  // ---------------------------------------------------------------- the Snow Giant
  const giantScale = () => 1 - knocked * 0.07;
  const angleDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const sledAngle = () => (Math.atan2(sled.y - GIANT.y, sled.x - GIANT.x) * 180 / Math.PI + 360) % 360;
  const pieceAt = i => { const a = PIECE_SPOTS[i][1] * Math.PI / 180, r = 25 * giantScale(); return { x: GIANT.x + Math.cos(a) * r, y: GIANT.y - 6 + Math.sin(a) * r }; };
  const driveTo = i => { const a = PIECE_SPOTS[i][1] * Math.PI / 180; return { x: GIANT.x + Math.cos(a) * 80, y: GIANT.y + Math.sin(a) * 62 }; };
  const inPlace = () => knocked < PIECE_SPOTS.length && angleDiff(sledAngle(), PIECE_SPOTS[knocked][1]) < cfg.arc && Math.hypot(sled.x - GIANT.x, sled.y - GIANT.y) < 112;
  const ropeNear = () => Math.hypot(sled.x - GIANT.x, sled.y - GIANT.y) < 85;
  function updateGiant() {
    const d = steer();
    sled.x = Math.max(16, Math.min(W - 16, sled.x + d.dx * 1.35)); sled.y = Math.max(34, Math.min(H - 10, sled.y + d.dy * 1.2));
    if (d.dx) sled.face = d.dx;
    const gx = sled.x - GIANT.x, gy = sled.y - GIANT.y, l = Math.hypot(gx, gy), min = 44 * giantScale();
    if (l < min) { sled.x = GIANT.x + (gx / (l || 1)) * min; sled.y = GIANT.y + (gy / (l || 1)) * min; }
    if (state === 'rope') { if (++stateT > 70) { state = 'ending'; stateT = 0; line = 0; Sound.play('slam'); burst(GIANT.x, GIANT.y, '#ffffff', 60); } return; }
    if (knocked >= PIECE_SPOTS.length) return;                        // all pieces off: just the rope left
    if (slam) {
      if (--slam.t <= 0) {
        Sound.play('slam'); burst(slam.x, slam.y, '#ffffff', 30);
        if (Math.hypot(sled.x - slam.x, sled.y - slam.y) < 24) bump(sled.x - slam.x || 1, sled.y - slam.y);
        slam = null;
      }
    } else if (--nextThing <= 0) { nextThing = cfg.slam; slam = { x: sled.x, y: sled.y, t: cfg.telegraph, max: cfg.telegraph }; Sound.play('warn'); if (count++ === 0) say('A giant snowball! Dad, steer out of the red circle!', 200); }
  }

  // ---------------------------------------------------------------- snowballs
  function throwBall() {
    if (cool > 0) return;
    cool = 22;
    const from = { x: sled.x - 6 * (kind === 'ride' ? 1 : sled.face), y: sled.y - 16 };
    let to = null, target = null;
    if (kind === 'ride') {
      const ahead = things.filter(t => screenX(t) > sled.x - 10 && screenX(t) < W).sort((a, b) => Math.hypot(screenX(a) - sled.x, a.y - sled.y) - Math.hypot(screenX(b) - sled.x, b.y - sled.y));
      target = ahead[0] || null;
      to = target ? { x: screenX(target), y: target.y - 4 } : { x: from.x + 100, y: from.y };
    } else if (knocked >= PIECE_SPOTS.length) {
      if (!ropeNear()) { say('Too far for the rope! Dad, drive closer.', 120); return; }
      state = 'rope'; stateT = 0; Sound.play('hook'); say('The rope wraps around the giant\'s legs...', 120); return;
    } else if (inPlace()) { to = pieceAt(knocked); target = 'piece'; }
    else { to = { x: GIANT.x, y: GIANT.y - 6 }; say('Plop! Dad, steer to the glowing circle first.', 100); }
    const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1;
    Sound.play('throw'); balls.push({ x: from.x, y: from.y, vx: dx / len * 4, vy: dy / len * 4, target, t: target ? Math.ceil(len / 4) + 6 : Math.min(30, Math.ceil(len / 4)) });
  }
  function updateBalls() {
    for (const b of balls) {
      b.x += b.vx; b.y += b.vy; b.t--;
      if (kind === 'ride') {
        for (const t of things) if (!t.gone && b.t > 0 && Math.hypot(b.x - screenX(t), b.y - (t.y - 4)) < 11) {
          t.gone = true; b.t = 0; Wallet.add(1); Sound.play(t.type === 'wolf' ? 'pop' : 'poof'); burst(b.x, b.y, t.type === 'wolf' ? '#c8c8d8' : '#bff0ff', 14);
        }
      } else if (b.target === 'piece' && knocked < PIECE_SPOTS.length) {
        const p = pieceAt(knocked);
        if (Math.hypot(b.x - p.x, b.y - p.y) < 8) {
          knocked++; b.t = 0; Wallet.add(2); slam = null; nextThing = Math.max(nextThing, 120); Sound.play('hit'); burst(p.x, p.y, '#ffd34d', 26);
          const left = PIECE_SPOTS.length - knocked;
          say(left ? 'POP! It fell in the snow! ' + left + ' to go!' : 'All the faces are off! Dad drive close, Son: throw the rope!', 220);
        }
      }
      if (b.t <= 0) burst(b.x, b.y, '#ffffff', 5);
    }
    balls = balls.filter(b => b.t > 0);
    things = things.filter(t => !t.gone);
  }

  function update() {
    if (!running || paused) return;
    f++; stateT += state === 'rope' ? 0 : 1; if (toastT > 0) toastT--; if (cool > 0) cool--; if (sled.hurt > 0) sled.hurt--;
    Sound.music(kind === 'ride' ? 'sleigh' : state === 'ending' || state === 'won' ? 'tundra' : 'boss');
    for (const q of bits) { q.x += q.vx; q.y += q.vy; q.vy += 0.06; q.t--; }
    bits = bits.filter(q => q.t > 0);
    if (state === 'play') { kind === 'ride' ? updateRide() : updateGiant(); updateBalls(); }
    else if (state === 'fall') updateFall();
    else if (state === 'rope') updateGiant();
  }

  // ---------------------------------------------------------------- input
  const PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Tab', 'Enter'];
  function pauseInfo() {
    return {
      goal: kind === 'ride' ? 'Goal: ride the sled to the Giant\'s cave' : 'Goal: knock the faces off the Snow Giant', extra: '',
      map: { done: Stages.LIST.map(x => x.id).filter(id => id < stageId), current: stageId, quest: false, got: inv.collectibles.length, total: Object.keys(Chapter1.COLLECTIBLES).length },
      tools: inv.tools, keys: 0, collectibles: inv.collectibles,
    };
  }
  function onKeyDown(e) {
    if (!running) return;
    if (PREVENT.includes(e.code)) e.preventDefault();
    KEYS[e.code] = true;
    if (e.repeat) return;
    if (paused) {
      const act = PauseMenu.key(e.code);
      if (act === 'resume') paused = false;
      else if (act === 'quit') { paused = false; running = false; hooks.onExit(); }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') { PauseMenu.open('menu'); paused = true; return; }
    if (e.code === 'KeyM') { PauseMenu.open('map'); paused = true; return; }
    const isSon = sonP().act.includes(e.code), isAct = isSon || dadP().act.includes(e.code);
    if (!isAct) return;
    if (state === 'intro') { if (stateT > 30) { state = 'play'; stateT = 0; } return; }
    if (state === 'ending') { if (stateT > 30) { line++; stateT = 0; Sound.play('talk'); if (line >= ENDING.length) { state = 'won'; stateT = 0; Sound.play('victory', 2); } } return; }
    if (state === 'won') { if (stateT > 60) { running = false; testRun ? hooks.onExit() : hooks.onComplete(stageId); } return; }
    if (state !== 'play') return;
    if (isSon) throwBall(); else say('Dad steers! Son: press ' + sonP().actName + ' to throw.', 120);
  }
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', e => { KEYS[e.code] = false; });

  // ---------------------------------------------------------------- drawing
  function drawSled(x, y, face) {
    ctxSave(x, y, face, () => {
      shadow(scene, 0, 2, 30);
      scene.strokeStyle = '#3a2412'; scene.lineWidth = 1.6; scene.beginPath(); scene.moveTo(-15, 2); scene.lineTo(10, 2); scene.quadraticCurveTo(17, 1, 14, -5); scene.stroke();
      scene.save(); scene.translate(-7, -3); scene.scale(0.7, 0.7); son(scene, 0, 0, { t: f, face: { x: 1, y: 0 } }); scene.restore();
      scene.save(); scene.translate(4, -3); scene.scale(0.7, 0.7); dad(scene, 0, 0, { t: f, face: { x: 1, y: 0 } }); scene.restore();
      rect(scene, -14, -7, 25, 7, ['#e86a5a', '#c8303a', '#8a1a22', OUT]);
      scene.fillStyle = '#f0c53c'; scene.fillRect(-13, -5, 23, 1);
      scene.strokeStyle = '#8a6a34'; scene.lineWidth = 0.7; scene.beginPath(); scene.moveTo(10, -9); scene.lineTo(26, -10); scene.stroke();
      reindeerArt(scene, 31, 2, 1, state === 'play' ? f : 0);
    });
  }
  function ctxSave(x, y, face, draw) { scene.save(); scene.translate(x, y); scene.scale(face || 1, 1); draw(); scene.restore(); }
  function wolfArt(x, y) {
    const pal = ['#b8bccb', '#7c8096', '#4a4e62', OUT];
    shadow(scene, x, y, 18);
    for (const lx of [-6, -2, 3, 6]) rect(scene, x + lx - 1 + Math.sin(f / 3 + lx) * 1.5, y - 5, 2, 5, pal);
    sphere(scene, x, y - 7, 8, 4.5, pal); sphere(scene, x - 8, y - 10, 4.5, 4, pal);
    for (const d of [-2.5, 1.5]) poly(scene, [[x - 8 + d - 1.5, y - 13], [x - 8 + d, y - 17], [x - 8 + d + 1.5, y - 13]], '#4a4e62');
    scene.fillStyle = '#ffe36e'; scene.fillRect(x - 11, y - 11, 1.4, 1.4);
    oval(scene, x - 12.4, y - 9, 1.2, 1, OUT); sphere(scene, x + 9, y - 10, 3, 2, pal);
  }
  function iceRockArt(x, y) { shadow(scene, x, y + 2, 16); poly(scene, [[x - 9, y + 2], [x - 5, y - 10], [x + 1, y - 6], [x + 5, y - 12], [x + 9, y + 2]], '#2a5a80'); poly(scene, [[x - 7, y + 1], [x - 4, y - 8], [x + 1, y - 4], [x + 5, y - 10], [x + 7, y + 1]], '#a8e4f8'); }
  function aurora() {
    ['80,230,150', '90,190,255', '170,120,255'].forEach((c, i) => glow(scene, 60 + i * 100 + Math.sin(f / 90 + i) * 30, 4, 60, c, 0.3));
  }
  function snowfall() { for (let i = 0; i < 45; i++) { const u = (f * (0.3 + Scenery.noise(i, 1) * 0.4) + Scenery.noise(i, 2) * 200) % 200 - 10; const x = ((Scenery.noise(i, 3) * 340 - f * (kind === 'ride' ? 0.4 : 0.1)) % 340 + 340) % 340 - 10; oval(scene, x, u, 0.7, 0.7, '#ffffff'); } }
  function drawRide() {
    scene.fillStyle = '#1c2b52'; scene.fillRect(0, 0, W, H);                     // the long drop on both sides
    for (let i = 0; i < 26; i++) { const x = ((i * 53 - dist * 0.4) % 360 + 360) % 360 - 20, y = i % 2 ? 6 + (i * 7) % 24 : H - 6 - (i * 11) % 24; poly(scene, [[x - 9, y + 8], [x, y - 7], [x + 9, y + 8]], '#2d4270'); poly(scene, [[x - 3, y - 2], [x, y - 7], [x + 3, y - 2]], '#8aa4cc'); }
    const top = [], bottom = [];
    for (let x = -8; x <= W + 8; x += 8) { const m = middle(dist + x); top.push([x, m - cfg.half]); bottom.push([x, m + cfg.half]); }
    poly(scene, top.concat(bottom.slice().reverse()).map(([x, y]) => [x, y]), '#e6f2fb');
    for (const side of [top, bottom]) { const under = side === bottom; scene.strokeStyle = under ? '#5a7fb0' : '#8fb0d8'; scene.lineWidth = under ? 6 : 3; scene.beginPath(); side.forEach(([x, y], i) => scene[i ? 'lineTo' : 'moveTo'](x, y + (under ? 3 : -1))); scene.stroke(); scene.strokeStyle = '#ffffff'; scene.lineWidth = 1.5; scene.beginPath(); side.forEach(([x, y], i) => scene[i ? 'lineTo' : 'moveTo'](x, y)); scene.stroke(); }
    for (let i = 0; i < 40; i++) { const x = ((i * 47 - dist) % 340 + 340) % 340 - 10, y = middle(dist + x) + ((i * 29) % 80 - 40) * cfg.half / 46; oval(scene, x, y, 3, 1, '#c4dcf0'); }
    for (const h of HOLES) { const x = h.wx - dist; if (x > -20 && x < W + 20) { const y = holeY(h); oval(scene, x, y, h.r + 2, (h.r + 2) * 0.8, '#8fb0d8'); oval(scene, x, y + 1, h.r - 1, (h.r - 1) * 0.75, '#14203f'); } }
    if (LENGTH + 80 - dist < W + 20) { const x = LENGTH + 80 - dist; rect(scene, x, middle(LENGTH) - 40, 26, 80, ['#8aa4cc', '#5a7fb0', '#34507c', OUT]); oval(scene, x + 6, middle(LENGTH), 9, 20, '#0e1630'); }
    for (const c of COINS) { const x = c.wx - dist; if (!took[c.i] && x > -8 && x < W + 8) coinArt(scene, x, coinY(c), f + c.i * 7); }
    for (const t of things) { const x = screenX(t); if (x < W + 6) t.type === 'wolf' ? wolfArt(x, t.y + 4) : iceRockArt(x, t.y + 4); else if (f % 30 < 20) { const y = Math.max(20, Math.min(160, t.y)); panel(scene, 298, y - 9, 19, 18, '#ff5a64'); scene.font = UI_FONT(9, true); label(scene, '\u25c0!', 307.5, y + 3, '#ffb0a8'); } }
    if (state === 'fall') { const k = Math.min(1, stateT / 40); if (stateT < 40) { scene.save(); scene.translate(sled.x, sled.y); scene.scale(1 - k * 0.8, 1 - k * 0.8); scene.rotate(k * 2); drawSled(0, 0, 1); scene.restore(); } else if (stateT > 70) drawSled(-40 + (sled.x + 40) * Math.min(1, (stateT - 70) / 60), middle(dist + sled.x), 1); }
    else if (!(sled.hurt > 0 && sled.hurt % 8 < 3)) drawSled(sled.x, sled.y + 4, 1);
  }
  function giantArt() {
    const k = giantScale() * (state === 'rope' ? 1 - stateT / 400 : 1), sway = Math.sin(f / 30) * 2;
    scene.save(); scene.translate(GIANT.x + sway, GIANT.y + 30); scene.scale(k, k); if (state === 'rope') scene.rotate(stateT / 90);
    shadow(scene, 0, 0, 62);
    sphere(scene, 0, -16, 28, 20, SNOW);
    for (const d of [-1, 1]) sphere(scene, d * 30, -30 + Math.sin(f / 22) * d * 3, 9, 11, SNOW);
    sphere(scene, 0, -40, 21, 17, SNOW); sphere(scene, 0, -62, 13, 12, SNOW);
    scene.fillStyle = OUT; scene.fillRect(-9, -67, 6, 2); scene.fillRect(3, -67, 6, 2); scene.fillRect(-7, -55, 14, 3);
    for (const d of [-1, 1]) { oval(scene, d * 6, -63, 2.2, 2.2, '#3ab0ff'); glow(scene, d * 6, -63, 7, '80,180,255', 0.8); }
    scene.restore();
  }
  function drawGiant() {
    scene.fillStyle = '#cfe2f2'; scene.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) oval(scene, Scenery.noise(i, 4) * 320, Scenery.noise(i, 5) * 180, 6 + Scenery.noise(i, 6) * 14, 4, i % 2 ? 'rgba(255,255,255,0.5)' : 'rgba(130,170,212,0.22)');
    scene.fillStyle = '#1a2448'; scene.fillRect(0, 0, W, 30); aurora();
    for (let x = 0; x <= W; x += 32) poly(scene, [[x - 24, 34], [x, 16 + (x % 64 ? 6 : 0)], [x + 24, 34]], '#8aa4cc');
    if (state === 'play' && knocked < PIECE_SPOTS.length) {                       // where Dad should drive
      const to = driveTo(knocked), on = inPlace();
      oval(scene, to.x, to.y, 17, 12, on ? 'rgba(90,220,110,0.5)' : 'rgba(255,200,40,' + (0.35 + 0.2 * Math.sin(f / 8)).toFixed(2) + ')');
    }
    if (slam) {
      const k = 1 - slam.t / slam.max;
      oval(scene, slam.x, slam.y, 24, 18, 'rgba(255,60,60,0.25)'); oval(scene, slam.x, slam.y, 24 * k, 18 * k, 'rgba(255,70,70,0.45)');
      if (slam.t < 50) { const e = 1 - slam.t / 50; snowball(scene, GIANT.x + (slam.x - GIANT.x) * e, GIANT.y - 40 + (slam.y - GIANT.y + 40) * e - Math.sin(e * Math.PI) * 30, 8); }
    }
    for (let i = 0; i < knocked; i++) { const a = PIECE_SPOTS[i][1] * Math.PI / 180; pieceArt(scene, PIECE_SPOTS[i][0], GIANT.x + Math.cos(a) * 58, Math.min(172, GIANT.y + Math.sin(a) * 48 + 16), 1.4); }
    const down = state === 'ending' || state === 'won';
    const behind = sled.y < GIANT.y + 14;
    if (behind && !down) drawSled(sled.x, sled.y, sled.face);
    if (!down) {
      giantArt();
      for (let i = knocked; i < PIECE_SPOTS.length; i++) {
        const p = pieceAt(i);
        if (i === knocked && state === 'play') glow(scene, p.x, p.y, 13, '255,220,90', 0.7 + 0.3 * Math.sin(f / 6));
        pieceArt(scene, PIECE_SPOTS[i][0], p.x, p.y, i === knocked ? 1.7 : 1.1);
      }
    } else {
      for (const [x, y, r] of [[140, 108, 18], [172, 112, 22], [158, 96, 15], [192, 104, 12]]) sphere(scene, x, y, r, r * 0.7, SNOW);
      yetiArt(scene, GIANT.x, GIANT.y + 8, f, true);
    }
    if (!behind || down) drawSled(sled.x, sled.y, sled.face);
    if (state === 'rope') { scene.strokeStyle = ROPE[1]; scene.lineWidth = 1.6; scene.beginPath(); scene.moveTo(sled.x, sled.y - 12); const k = Math.min(1, stateT / 30); scene.lineTo(sled.x + (GIANT.x - sled.x) * k, sled.y - 12 + (GIANT.y + 20 - sled.y + 12) * k); scene.stroke(); }
    if (state === 'play' && knocked >= PIECE_SPOTS.length) { scene.strokeStyle = ropeNear() ? '#3fd06a' : '#ffc928'; scene.lineWidth = 1.5; scene.beginPath(); scene.ellipse(GIANT.x, GIANT.y + 14, 85, 62, 0, 0, Math.PI * 2); scene.stroke(); }
  }
  function card(title, lines, prompt) {
    const h = 44 + lines.length * 11;
    panel(scene, 22, 90 - h / 2, 276, h);
    scene.font = UI_FONT(11, true); label(scene, title, 160, 90 - h / 2 + 16, '#ffe36e');
    scene.font = UI_FONT(7.5); lines.forEach((t, i) => label(scene, t, 160, 90 - h / 2 + 30 + i * 11, '#fffbe0'));
    if (stateT > 30) { scene.font = UI_FONT(7, true); label(scene, prompt, 160, 90 + h / 2 - 7, f % 40 < 20 ? '#ffe36e' : '#c0a850'); }
  }
  function render() {
    scene.save();
    scene.fillStyle = '#0c1022'; scene.fillRect(0, 0, W, VIEW.h);
    scene.translate(0, VIEW.top);                    // as elsewhere: the goal above the world, messages below it
    scene.save(); scene.beginPath(); scene.rect(0, 0, W, H); scene.clip();
    kind === 'ride' ? drawRide() : drawGiant();
    for (const b of balls) snowball(scene, b.x, b.y, 3.2);
    for (const q of bits) oval(scene, q.x, q.y, 1.3, 1.3, q.c);
    snowfall();
    scene.restore();
    const dn = dadP(), sn = sonP();
    scene.font = UI_FONT(7.5, true);
    const goal = kind === 'ride' ? 'Dad steers (' + dn.label + '). Son throws (' + sn.actName + ').'
      : knocked >= PIECE_SPOTS.length ? 'Goal: drive close and throw the rope!' : 'Goal: knock the faces off (' + knocked + ' of ' + PIECE_SPOTS.length + ')';
    const gw = scene.measureText(goal).width + 16;
    if (state !== 'ending' && state !== 'won') { panel(scene, 160 - gw / 2, -13, gw, 12.5); label(scene, goal, 160, -4, '#ffe36e'); }
    if (kind === 'ride') { panel(scene, 244, 3, 73, 9); pill(scene, 247, 6, 67, 3, 1.5, '#34507c'); pill(scene, 247, 6, Math.max(2, 67 * Math.min(1, dist / LENGTH)), 3, 1.5, '#ffe36e'); }
    coinArt(scene, 9, 8.5, 0); scene.font = UI_FONT(7, true); label(scene, String(Wallet.coins()), 15, 11, '#ffe36e', 'left'); scene.font = UI_FONT(7.5, true);
    if (toastT > 0 && (state === 'play' || state === 'fall' || state === 'rope')) messageBar(scene, toast);
    else if (state === 'play' || state === 'fall') messageBar(scene, 'Dad: steer with ' + dn.label + '    Son: throw with ' + sn.actName);
    if (state === 'intro') kind === 'ride'
      ? card('The Cliff Ride', ['Dad: steer away from the edges and cracks.', 'Son: press ' + sn.actName + ' to throw snowballs at wolves and ice.', 'Fall off? Whistle! You only go back a little way.'], 'press ACTION to go')
      : card('THE SNOW GIANT', ['Dad: drive to the glowing circle.', 'Son: press ' + sn.actName + ' to shoot the glowing piece off!', 'Stay out of the red circles.'], 'press ACTION to start');
    if (state === 'ending') { messageBar(scene, ENDING[line]); if (stateT > 30) { scene.font = UI_FONT(5.5, true); label(scene, 'ACTION \u25b6', 310, 187, '#ffe36e', 'right'); } }
    if (state === 'won') card('Stage ' + stageId + ' complete!', kind === 'ride' ? ['You made it to the Giant\'s cave!'] : ['The Snow Giant is just a pile of snow.', 'Now to give back all those faces.'], 'press ACTION to go on');
    scene.font = UI_FONT(8);
    if (paused) PauseMenu.draw(scene, pauseInfo());
    scene.restore();
  }

  let gen = 0;
  function startLoop() {
    const mine = ++gen;
    const tick = t => {
      if (!running || mine !== gen) return;
      acc += Math.min(100, t - lastT); lastT = t;
      while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
      render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return {
    hooks,
    start(id, fromCheckpoint, test, inventory) {
      stageId = id; kind = Stages.byId(id).sled; testRun = !!test; inv = inventory || inv;
      cfg = LEVELS[Options.difficulty()]; KEYS = {}; paused = false;
      reset(fromCheckpoint && kind === 'ride');
      running = true; acc = 0; lastT = performance.now();
      startLoop();
    },
    stop() { running = false; },
    _debug: {
      step(n) { for (let i = 0; i < n; i++) update(); render(); },
      state: () => ({ state, dist, knocked, saved, sled: [sled.x, sled.y], things: things.map(t => ({ type: t.type, x: screenX(t), y: t.y })), slam: slam && Object.assign({}, slam), line, toast }),
      key(code) { onKeyDown({ code, repeat: false, preventDefault() {} }); KEYS[code] = false; },
      hold(code, on) { KEYS[code] = on; },
      put(x, y) { sled.x = x; sled.y = y; },
      middle: x => middle(dist + x),
      driveTo: () => driveTo(knocked),
      holes: () => HOLES.map(h => ({ x: h.wx - dist, y: holeY(h), r: h.r })),
    },
  };
})();
