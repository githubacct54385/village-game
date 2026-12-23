// Stage 1: Fishmonger's Bridge (first slice).
// Meet the Stinky Fishmonger, take his quest, walk to the old bridge, and solve the first puzzle:
// push the heavy rock onto the pressure plate (Dad), or stand on the plate, to open the gate.
const Stage1 = (() => {
  const T = Rooms.TILE, OY = Rooms.OY, COLS = Rooms.COLS, ROWS = Rooms.ROWS;
  const hooks = { onCheckpoint() {}, onExit() {} };

  // ---------- art (drawn in code, same style as the raft run) ----------
  const STRAW = ['#f2dc8a', '#d4b45a', '#8f7330', OUT];
  const GREYB = ['#f0f0f0', '#c8c8c8', '#8a8a8a', OUT];
  const COAT = ['#a0724a', '#7a5230', '#4e3219', OUT];
  const APRON = ['#ffffff', '#e6e6e6', '#b0b0b0', OUT];
  const SILVER = ['#cfe4f2', '#8fb4cc', '#56788f', OUT];
  const LEAF2 = ['#7fcc86', '#3f8d4c', '#25612f', OUT];

  function fishmonger(ctx, x, y) {
    shadow(ctx, x, y, 14);
    rect(ctx, x - 4, y - 7, 3, 7, PANTS); rect(ctx, x + 1, y - 7, 3, 7, PANTS);
    rect(ctx, x - 5, y - 2, 4, 2, BOOT); rect(ctx, x + 1, y - 2, 4, 2, BOOT);
    rect(ctx, x - 6, y - 19, 12, 13, COAT);
    rect(ctx, x - 4, y - 14, 8, 9, APRON);
    rect(ctx, x - 8, y - 18, 2, 9, COAT); rect(ctx, x + 6, y - 18, 2, 9, COAT);
    sphere(ctx, x, y - 21, 4.5, 4.5, SKIN);
    sphere(ctx, x, y - 17, 4, 3, GREYB);                 // grey beard
    ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 22, 1, 1); ctx.fillRect(x + 2, y - 22, 1, 1);
    rect(ctx, x - 8, y - 27, 16, 3, STRAW);              // hat brim
    sphere(ctx, x, y - 28, 4.5, 3.5, STRAW);             // hat top
  }
  function cart(ctx, x, y) {                              // x, y = bottom-left
    shadow(ctx, x + 14, y, 30);
    rect(ctx, x, y - 12, 28, 9, WOOD);
    rect(ctx, x + 2, y - 15, 24, 4, WOOD_DARK);
    for (let i = 0; i < 3; i++) sphere(ctx, x + 7 + i * 7, y - 16, 4, 2, SILVER);
    sphere(ctx, x + 5, y - 3, 3, 3, ROPE); sphere(ctx, x + 23, y - 3, 3, 3, ROPE);
  }
  function tree(ctx, cx, by) {                            // by = bottom of the trunk
    rect(ctx, cx - 2, by - 8, 4, 8, WOOD_DARK);
    sphere(ctx, cx, by - 12, 9, 8, LEAF2);
    sphere(ctx, cx - 3, by - 17, 7, 6, LEAF1);
    sphere(ctx, cx + 3, by - 20, 5, 4, LEAF1);
  }
  function plate(ctx, x, y, on) {
    ctx.fillStyle = OUT; ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.fillStyle = on ? '#7cd77c' : '#a8a8b0'; ctx.fillRect(x + 3, y + 3, 10, 9);
    ctx.fillStyle = on ? '#bff5bf' : '#d4d7de'; ctx.fillRect(x + 3, y + 3, 10, 2);
    ctx.fillStyle = on ? '#3f9d3f' : '#6b6b75'; ctx.fillRect(x + 3, y + 10, 10, 2);
  }
  function gate(ctx, x, y, h, open) {                     // x, y = top-left, h = height in pixels
    if (open) {
      rect(ctx, x + 1, y, 3, 8, WOOD_DARK); rect(ctx, x + 1, y + h - 8, 3, 8, WOOD_DARK);
      return;
    }
    for (let i = 0; i < 3; i++) rect(ctx, x + 1 + i * 5, y, 4, h, i % 2 ? WOOD : WOOD_DARK);
    ctx.fillStyle = ROPE[1]; ctx.fillRect(x, y + 6, T, 2); ctx.fillRect(x, y + h - 8, T, 2);
  }
  function drawBg(room) {                                  // cached picture of the still parts of a room
    const c = document.createElement('canvas'); c.width = 320; c.height = 180;
    const g = c.getContext('2d');
    let seed = room.id === 'A' ? 7 : 31;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    g.fillStyle = '#7cba5a'; g.fillRect(0, 0, 320, 180);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const ch = room.grid[ty][tx], x = tx * T, y = OY + ty * T;
      if (ch === 'W') { g.fillStyle = '#3a8fd0'; g.fillRect(x, y, T, T); continue; }
      if ((tx + ty) % 2) { g.fillStyle = '#74b254'; g.fillRect(x, y, T, T); }
      for (let k = 0; k < 3; k++) { g.fillStyle = rnd() > 0.5 ? '#5f9f45' : '#8fcd6a'; g.fillRect(x + (rnd() * 14 | 0), y + (rnd() * 14 | 0), 1, 2); }
      if (rnd() > 0.85) { g.fillStyle = rnd() > 0.5 ? '#ffe36e' : '#ff9ab0'; g.fillRect(x + 4 + (rnd() * 8 | 0), y + 4 + (rnd() * 8 | 0), 2, 2); }
    }
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      if (room.grid[ty][tx] === 'T' && ty > 0 && ty < ROWS - 1 && tx > 0 && tx < COLS - 1 || (room.grid[ty][tx] === 'T' && (ty === 0 || ty === ROWS - 1 || tx === 0 || tx === COLS - 1))) {
        tree(g, tx * T + 8, OY + ty * T + 15);
      }
    }
    if (room.id === 'B') {                                  // the broken old bridge
      g.fillStyle = OUT; g.fillRect(15 * T, OY + 4 * T + 2, 4 * T, 3);
      for (const [bx, by] of [[15, 4], [15, 5], [15, 6], [16, 4], [16, 6], [17, 5]]) {
        rect(g, bx * T + 1, OY + by * T + 2, 14, 12, bx > 15 && by === 5 ? WOOD_DARK : WOOD);
      }
    }
    return c;
  }

  // ---------- state ----------
  const scene = document.getElementById('game').getContext('2d');
  const dadP = { x: 0, y: 0, sprite: dad, name: 'Dad', label: 'ARROWS', actName: 'R-SHIFT or /', big: true, keys: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }, act: ['ShiftRight', 'Slash'] };
  const sonP = { x: 0, y: 0, sprite: son, name: 'Son', label: 'WASD', actName: 'E', big: false, keys: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' }, act: ['KeyE'] };
  const players = [dadP, sonP];
  const PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Tab'];
  const LINES = [
    'Ahoy, neighbors! I am the Stinky Fishmonger, and these are the best fish in the whole village!',
    'But the storm washed out the bridge, and my cart is stuck on this side of the river!',
    'Could you two help me fix it? Head east to the old bridge and see what you can find.',
  ];
  const bgCache = {};
  let running = false, paused = false, testRun = false, acc = 0, lastT = 0, f = 0;
  let KEYS = {}, room = Rooms.A, talked = false, state = 'play', line = 0, rock = null, gateOpen = false, solvedAt = 0;
  let toast = '', toastT = 0, sonTried = 0, roomT = 0, doneT = 0;

  function say(text, frames) { toast = text; toastT = frames || 180; }

  function enterRoom(r, fromCheckpoint) {
    room = r; roomT = 0; gateOpen = false; solvedAt = 0; sonTried = 0;
    dadP.x = r.start.dad[0]; dadP.y = r.start.dad[1]; sonP.x = r.start.son[0]; sonP.y = r.start.son[1];
    rock = r.rock ? { x: r.rock.col * T + 1, y: OY + r.rock.row * T + 1, w: 14, h: 14 } : null;
    if (!bgCache[r.id]) bgCache[r.id] = drawBg(r);
    if (r.id === 'B' && !fromCheckpoint && !testRun) hooks.onCheckpoint();
  }

  // ---------- collision ----------
  function solidTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    const ch = room.grid[ty][tx];
    return ch === 'T' || ch === 'W';
  }
  function gateRect() {
    const g = room.gate; if (!g) return null;
    return { x: g.col * T, y: OY + g.rows[0] * T, w: T, h: g.rows.length * T };
  }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function solidsAt(r, ignoreRock) {                      // does a rectangle hit anything solid?
    const x0 = Math.floor(r.x / T), x1 = Math.floor((r.x + r.w - 0.01) / T);
    const y0 = Math.floor((r.y - OY) / T), y1 = Math.floor((r.y + r.h - OY - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidTile(tx, ty)) return true;
    const g = gateRect(); if (g && !gateOpen && overlap(r, g)) return true;
    if (room.id === 'A' && room.npc) {
      const n = npcBox(); if (overlap(r, n.body) || overlap(r, n.cart)) return true;
    }
    if (!ignoreRock && rock && overlap(r, rock)) return true;
    return false;
  }
  function npcPos() { return { x: room.npc.col * T + 8, y: OY + room.npc.row * T + 14 }; }
  function npcBox() {
    const p = npcPos();
    return { body: { x: p.x - 5, y: p.y - 6, w: 10, h: 6 }, cart: { x: p.x + 12, y: p.y - 12, w: 28, h: 12 } };
  }
  const feet = p => ({ x: p.x - 4, y: p.y - 6, w: 8, h: 6 });

  function maxX() { return room.id === 'A' && !talked ? 286 : 317; }

  function move(p, dx, dy) {
    const r = feet(p);
    r.x += dx; r.y += dy;
    if (r.x + r.w > maxX() + 4 && dx > 0) return;
    if (rock && overlap(r, rock) && !solidsAt(r, true)) {
      if (p === dadP) {                                    // Dad is strong: push the rock
        if (rock.locked) return;
        const nr = { x: rock.x + dx, y: rock.y + dy, w: rock.w, h: rock.h };
        const blocked = solidsAt(nr, true) || overlap(nr, feet(sonP));
        if (blocked) return;
        rock.x = nr.x; rock.y = nr.y;
        // The rock clicks into the plate when it gets close, so it can't be pushed past it.
        if (room.plate) {
          const pr = plateRect();
          const cx = pr.x + pr.w / 2, cy = pr.y + pr.h / 2;
          if (Math.abs(rock.x + rock.w / 2 - cx) < 6 && Math.abs(rock.y + rock.h / 2 - cy) < 6) {
            rock.x = cx - rock.w / 2; rock.y = cy - rock.h / 2; rock.locked = true;
          }
        }
      } else {
        sonTried++; return;                               // the son is too small to push it
      }
    }
    if (solidsAt(r)) return;
    p.x += dx; p.y += dy;
  }

  // ---------- rules ----------
  function plateRect() { const p = room.plate; return { x: p.col * T + 2, y: OY + p.row * T + 2, w: 12, h: 12 }; }
  function plateOn() {
    if (!room.plate) return { rock: false, player: false };
    const pr = plateRect();
    const inside = (cx, cy) => cx > pr.x && cx < pr.x + pr.w && cy > pr.y && cy < pr.y + pr.h;
    return {
      rock: !!rock && inside(rock.x + rock.w / 2, rock.y + rock.h / 2),
      player: players.some(p => inside(p.x, p.y - 3)),
    };
  }
  function nearNpc(p) { const n = npcPos(); return Math.abs(p.x - (n.x + 6)) < 26 && Math.abs(p.y - n.y) < 20; }

  function update() {
    if (!running || paused) return;
    f++; roomT++;
    if (toastT > 0) toastT--;
    if (state === 'talk' || state === 'end') return;

    for (const p of players) {
      let dx = 0, dy = 0;
      if (KEYS[p.keys.left]) dx -= 1.3;
      if (KEYS[p.keys.right]) dx += 1.3;
      if (KEYS[p.keys.up]) dy -= 1.3;
      if (KEYS[p.keys.down]) dy += 1.3;
      if (dx) move(p, dx, 0);
      if (dy) move(p, 0, dy);
      p.y = Math.min(OY + ROWS * T - 2, p.y);
    }
    if (sonTried > 0 && f % 2 === 0) sonTried = Math.max(0, sonTried - 1);
    if (sonTried > 25) { say('Too heavy for you! Dad is strong. Dad, push the rock!', 150); sonTried = 0; }
    if (!talked && room.id === 'A' && players.some(p => p.x > maxX() - 2)) say('Talk to the Fishmonger first!', 120);

    if (room.id === 'A') {
      const edge = players.map(p => p.x >= 300);
      if (talked && edge[0] && edge[1]) { enterRoom(Rooms.B, false); say('The old bridge. The gate is shut tight!', 200); return; }
      if (talked && (edge[0] !== edge[1])) say('Wait for your partner at the right edge!', 60);
    } else {
      const on = plateOn();
      const wasOpen = gateOpen;
      gateOpen = on.rock || on.player || gateOpen && rock && plateOn().rock;
      if (gateOpen && !wasOpen) say(on.rock ? 'Clunk! The rock holds the plate down.' : 'The plate is pressed. The gate opens!', 150);
      if (!gateOpen && wasOpen && !on.rock) say('The gate shut again. Something heavy would hold the plate!', 150);
      if (!solvedAt && gateOpen && players.every(p => p.x > room.goalCol * T + 6)) {
        solvedAt = f; state = 'end'; doneT = 0;
      }
      if (!solvedAt && roomT === 900 && !gateOpen) say('Hint: the plate opens the gate while something stands on it.', 400);
    }
  }

  // ---------- input ----------
  function onKeyDown(e) {
    if (!running) return;
    if (PREVENT.includes(e.code)) e.preventDefault();
    KEYS[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { paused = !paused; return; }
    if (paused) return;
    if (e.code === 'KeyR' && state === 'play') { enterRoom(room, true); say('Puzzle reset.', 90); return; }
    const who = players.find(p => p.act.includes(e.code));
    if (!who) return;
    if (state === 'talk') { line++; if (line >= LINES.length) { state = 'play'; talked = true; say('New goal: go east to the old bridge!', 240); } return; }
    if (state === 'end') { if (doneT > 60) { running = false; hooks.onExit(); } return; }
    if (room.id === 'A' && nearNpc(who)) {
      if (!talked) { state = 'talk'; line = 0; }
      else say('Go east to the old bridge, friends! Both of you, to the edge.', 150);
    }
  }
  function onKeyUp(e) { KEYS[e.code] = false; }
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  // ---------- drawing ----------
  function wrap(text, maxW) {
    const words = text.split(' '), out = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (scene.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    if (cur) out.push(cur);
    return out;
  }
  function box(x, y, w, h, alpha) { scene.fillStyle = 'rgba(0,0,0,' + (alpha || 0.65) + ')'; scene.fillRect(x, y, w, h); }
  function centered(text, y, color) { scene.fillStyle = color || '#fffbe0'; scene.textAlign = 'center'; scene.fillText(text, 160, y); scene.textAlign = 'left'; }

  function drawWater() {
    scene.fillStyle = 'rgba(255,255,255,0.35)';
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      if (room.grid[ty][tx] !== 'W') continue;
      const ox = ((f / 3 + tx * 5 + ty * 3) % 14) | 0;
      scene.fillRect(tx * T + ox, OY + ty * T + 5, 4, 1);
      scene.fillRect(tx * T + (ox + 7) % 14, OY + ty * T + 12, 3, 1);
    }
  }

  function drawHints() {
    scene.font = '8px monospace';
    const early = roomT < 600 || (room.id === 'A' && !talked);
    const boxes = [];
    for (const p of players) {
      const nearTalk = room.id === 'A' && state === 'play' && nearNpc(p);
      if (!early && !nearTalk) continue;
      const l1 = 'MOVE: ' + p.label, l2 = (nearTalk && !talked ? 'TALK: ' : 'ACTION: ') + p.actName;
      const w = Math.max(l1.length, l2.length) * 4.8 + 8;
      // Dad's hint sits left of his head and the son's right of his, so they rarely cover each other.
      let x = p.big ? p.x + 14 - w : p.x - 14;
      x = Math.round(Math.min(318 - w, Math.max(2, x)));
      let y = Math.round(p.y - (p.big ? 50 : 42));
      const other = boxes[0];
      if (other && x < other.x + other.w && x + w > other.x && Math.abs(y - other.y) < 22) y = other.y - 22;   // lift it above the other hint
      boxes.push({ x, y, w });
      box(x, y, w, 20);
      scene.fillStyle = '#fffbe0'; scene.fillText(l1, x + 4, y + 8);
      scene.fillStyle = nearTalk ? (f % 30 < 15 ? '#ffffff' : '#ffe36e') : '#ffd34d'; scene.fillText(l2, x + 4, y + 17);
    }
  }

  function render() {
    scene.drawImage(bgCache[room.id], 0, 0);
    drawWater();
    const items = [];
    if (room.plate) { const pr = plateRect(); plate(scene, pr.x - 2, pr.y - 2, plateOn().rock || plateOn().player); }
    if (room.gate) { const g = gateRect(); gate(scene, g.x, g.y, g.h, gateOpen); }
    if (room.id === 'A') {
      const n = npcPos();
      items.push({ y: n.y, draw: () => fishmonger(scene, n.x, n.y) });
      items.push({ y: n.y + 1, draw: () => cart(scene, n.x + 12, n.y + 2) });
      if (!talked) items.push({ y: 999, draw: () => { scene.fillStyle = '#ffe36e'; scene.font = '12px monospace'; scene.textAlign = 'center'; scene.fillText('!', n.x, n.y - 34 - (f % 40 < 20 ? 0 : 2)); scene.textAlign = 'left'; } });
    }
    if (rock) items.push({ y: rock.y + rock.h, draw: () => { shadow(scene, rock.x + 7, rock.y + 12, 14); sphere(scene, rock.x + 7, rock.y + 7, 8, 7, ROCK); } });
    for (const p of players) items.push({ y: p.y, draw: () => p.sprite(scene, Math.round(p.x), Math.round(p.y)) });
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    drawHints();

    // objective banner
    scene.font = '8px monospace';
    let goal = room.id === 'A' ? (talked ? 'Goal: both walk to the right edge' : 'Goal: talk to the Stinky Fishmonger') : (gateOpen ? 'Goal: both go through the gate' : 'Goal: open the gate to the bridge');
    const gw = scene.measureText(goal).width + 12;
    box(160 - gw / 2, 4, gw, 12); centered(goal, 13, '#ffe36e');
    scene.fillStyle = 'rgba(255,255,255,0.6)'; scene.font = '7px monospace';
    scene.fillText('Esc: pause' + (room.id === 'B' ? '   R: reset puzzle' : ''), 4, 176);
    scene.font = '8px monospace';

    if (toastT > 0 && state === 'play') {
      const lines = wrap(toast, 280); const h = lines.length * 10 + 6;
      box(160 - 142, 150 - (h - 16), 284, h);
      lines.forEach((t, i) => centered(t, 160 - (h - 16) + 8 + i * 10 - 6 + 6, '#fffbe0'));
    }
    if (state === 'talk') {
      box(10, 112, 300, 62, 0.8);
      scene.fillStyle = '#ffe36e'; scene.fillText('Stinky Fishmonger', 18, 124);
      scene.fillStyle = '#fffbe0';
      wrap(LINES[line], 284).forEach((t, i) => scene.fillText(t, 18, 137 + i * 10));
      scene.fillStyle = f % 40 < 20 ? '#ffe36e' : '#a08a3a'; scene.textAlign = 'right';
      scene.fillText('press ACTION: ' + (line < LINES.length - 1 ? 'next' : 'got it!'), 304, 168); scene.textAlign = 'left';
    }
    if (state === 'end') {
      doneT++;
      box(0, 0, 320, 180, 0.6);
      scene.font = '12px monospace'; centered('Puzzle solved!', 60, '#ffe36e');
      scene.font = '9px monospace';
      centered('The gate is open. The old bridge is just ahead.', 82);
      centered("That's all for now. Next up: fix the bridge", 96);
      centered('for the Fishmonger!', 108);
      if (doneT > 60) centered('Press ACTION to go back to the menu', 134, '#ffe36e');
      scene.font = '8px monospace';
    }
    if (paused) {
      box(0, 0, 320, 180, 0.6);
      scene.font = '12px monospace'; centered('PAUSED', 70);
      scene.font = '9px monospace'; centered('Esc or P to keep playing', 90);
      centered(talked || room.id === 'B' ? 'Goal: ' + (room.id === 'A' ? 'walk both players to the right edge' : 'open the gate and get to the bridge') : 'Goal: talk to the Stinky Fishmonger', 112, '#ffe36e');
      scene.font = '8px monospace';
    }
  }

  function loop(t) {
    if (!running) return;
    acc += Math.min(100, t - lastT); lastT = t;
    const STEP = 1000 / 60;
    while (acc >= STEP) { update(); acc -= STEP; }
    render();
    requestAnimationFrame(loop);
  }

  return {
    hooks,
    // fromCheckpoint starts at the old bridge, with the quest already taken.
    start(fromCheckpoint, test) {
      testRun = !!test; KEYS = {}; paused = false; state = 'play'; line = 0; f = 0; toastT = 0;
      talked = !!fromCheckpoint;
      enterRoom(fromCheckpoint ? Rooms.B : Rooms.A, true);
      if (!fromCheckpoint) say('Walk up to the Fishmonger and press your ACTION key.', 300);
      running = true; acc = 0; lastT = performance.now();
      requestAnimationFrame(loop);
    },
    stop() { running = false; },
    // for tests and screenshots
    _debug: {
      step(n) { for (let i = 0; i < n; i++) update(); render(); },
      state: () => ({ room: room.id, talked, state, gateOpen, dad: [dadP.x, dadP.y], son: [sonP.x, sonP.y], rock: rock && [rock.x, rock.y] }),
      key(code, down) { onKeyDown({ code, repeat: false, preventDefault() {} }); if (!down) onKeyUp({ code }); },
      hold(code, on) { KEYS[code] = on; },
      put(who, x, y) { (who === 'dad' ? dadP : sonP).x = x; (who === 'dad' ? dadP : sonP).y = y; },
    },
  };
})();
