// Plays Chapter Four from the first room to the last with the real engine (no browser: the drawing calls do nothing).
// The walkers only ever take steps the game's own collision allows, so a passing run means the chapter can be finished.
// The last test wakes the six golden suns hidden back in Chapters One to Three.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load() {
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 40 }), set: (t, k, v) => { t[k] = v; return true; } });
  const canvas = () => ({ width: 320, height: 180, getContext: () => ctx });
  const store = {};
  const box = vm.createContext({
    document: { getElementById: canvas, createElement: canvas, addEventListener() {} },
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    performance: { now: () => 0 }, requestAnimationFrame() {}, Math,
  });
  for (const f of ['art', 'scenery', 'sound', 'save', 'options', 'shop', 'stages', 'map', 'pause', 'chapter1', 'chapter2', 'chapter3', 'chapter4', 'chests', 'scarabs', 'puzzles', 'adventure', 'sled']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), box, { filename: f + '.js' });
  }
  return vm.runInContext('({ Adventure, Stages, Chapter1, Save, Puzzles, Scarabs })', box);
}

const DAD = 'ShiftRight', SON = 'KeyE', MOOD = 'Enter';
const OY = 2, T = 16;

function game(stageId, extra) {
  const { Adventure, Stages, Save, Puzzles } = load();
  const done = { completed: false, finished: null, got: [] };
  Adventure.hooks.onComplete = () => { done.completed = true; };
  Adventure.hooks.onFinish = id => { done.finished = id; };
  Adventure.hooks.onCollect = id => { done.got.push(id); };
  Adventure.hooks.onGrant = (kind, id) => { done.got.push(id); };
  Adventure.start(stageId, false, false, { tools: [...Stages.byId(stageId).grants.tools, ...(extra || [])], helped: [], collectibles: [], quests: [], scarabs: [] });
  const d = Adventure._debug;
  d.step(1);
  const at = who => d.state()[who];

  function walk(who, c, r) {
    d.killEnemies();
    const goal = [c * T + 8, OY + r * T + 11], start = at(who), room = d.state().room;
    const seen = new Map([[start.join(), null]]), queue = [start];
    let end = null;
    while (queue.length && !end) {
      const p = queue.shift();
      if (Math.abs(p[0] - goal[0]) <= 4 && Math.abs(p[1] - goal[1]) <= 4) { end = p; break; }
      for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
        const n = [p[0] + dx, p[1] + dy];
        if (!seen.has(n.join()) && !d.blocked(who, ...n) && !d.blocked(who, p[0] + dx / 2, p[1] + dy / 2)) { seen.set(n.join(), p); queue.push(n); }
      }
    }
    if (!end) return false;
    const way = [];
    for (let p = end; p; p = seen.get(p.join())) way.unshift(p);
    for (const p of way) { d.put(who, ...p); d.step(1); if (d.state().room !== room || d.state().mode !== 'play') break; }
    return true;
  }
  const where = () => ' in room ' + d.state().room + ' (' + d.state().toast + ')';
  const go = (who, c, r) => assert.ok(walk(who, c, r), who + ' can reach ' + c + ',' + r + where());
  const cant = (who, c, r) => assert.equal(walk(who, c, r), false, who + ' must not reach ' + c + ',' + r + where());
  const press = code => { d.key(code); d.step(60); };
  const talk = code => { d.key(code); for (let i = 0; i < 8 && d.state().mode === 'talk'; i++) d.key(code); d.step(2); };
  const flag = k => assert.ok(d.state().flags[k], k + ' happened' + where());
  const mood = m => { if (d.state().hammer !== m) d.key(MOOD); assert.equal(d.state().hammer, m); };
  const both = (c, r, r2) => { go('dad', c, r); go('son', c, r2 === undefined ? r : r2); d.step(3); };
  const inRoom = id => assert.equal(d.state().room, id);
  const scoop = (c, r) => { go('son', c, r); d.key(SON); d.step(2); assert.equal(d.state().ammo, 5, 'scooped' + where()); };
  // press until something is true (turning things round, aiming a beam)
  const until = (code, done_, n) => { for (let i = 0; i < (n || 4) && !done_(); i++) press(code); assert.ok(done_(), code + ' got there' + where()); };
  const has = k => !!d.state().flags[k];
  return { d, done, at, go, cant, press, talk, flag, mood, both, inRoom, scoop, until, has, Save, Puzzles };
}

test('stage 20: the three cats, the Sun Mirror and the three golden bells', () => {
  const g = game(20);
  g.go('son', 13, 4); g.d.step(3); assert.ok(!g.d.state().inv.tools.includes('mirror'), 'the chest is shut');
  g.go('son', 7, 8); g.press(SON);
  g.go('dad', 10, 9); g.press(DAD); g.press(DAD);
  g.go('son', 13, 8); g.press(SON); g.press(SON); g.flag('statues');
  g.go('son', 13, 3); g.d.step(3);
  assert.ok(g.d.state().inv.tools.includes('mirror'));
  g.go('son', 16, 9); g.press(SON); g.flag('bellDig');
  g.cant('dad', 18, 1);
  g.go('son', 18, 1); g.d.step(3); g.flag('bellGap');
  g.scoop(4, 7);
  g.go('son', 17, 5); g.press(SON); g.flag('tgG');
  g.go('son', 15, 3); g.d.step(3); g.flag('bellSnow');
  g.go('son', 5, 9); g.talk(SON);
  assert.ok(g.d.state().inv.quests.includes('mews-bells'));
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 21: a wrong turn goes back to the start, and the clued way reaches the pyramid', () => {
  const g = game(21);
  const way = { left: () => g.both(0, 5, 6), ahead: () => { g.go('dad', 9, 0); g.go('son', 10, 0); g.d.step(3); }, right: () => g.both(19, 5, 6) };
  way.right(); g.inRoom('D1');
  g.go('dad', 13, 8); g.talk(DAD); g.flag('clue1');
  way.left(); g.inRoom('D2');
  way.ahead(); g.inRoom('D1');
  way.left(); g.go('dad', 6, 8); g.talk(DAD); g.flag('clue2');
  way.right(); g.inRoom('D3');
  g.go('dad', 6, 8); g.talk(DAD); g.flag('clue3');
  way.ahead(); g.inRoom('D4');
  g.go('son', 5, 9); g.press(SON); g.flag('clue4');
  way.left(); g.inRoom('D5');
  way.right(); g.inRoom('D5');
  assert.equal(g.d.state().mode, 'play', 'not before the mirror has shown the real one');
  g.go('son', 10, 6); g.d.step(3); g.flag('seenTrue');
  way.right();
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 22: three pieces of the pattern and three rings', () => {
  const g = game(22);
  g.cant('dad', 18, 5);
  g.go('son', 8, 9); g.press(SON); g.flag('clueOuter');
  g.cant('son', 1, 1);
  g.go('dad', 4, 2); g.mood('fire'); g.press(DAD); g.flag('vines');
  g.go('son', 1, 1); g.d.step(3); g.flag('clueMiddle');
  g.cant('son', 15, 1);
  g.go('son', 12, 2); g.press(SON);
  g.go('son', 15, 1); g.d.step(3); g.flag('clueInner');
  g.go('son', 14, 3); g.press(SON); assert.ok(g.at('son')[0] < 220, 'back across the gap');
  g.go('dad', 6, 7); g.press(DAD); g.press(DAD);
  g.cant('dad', 1, 8);
  g.go('son', 1, 9); g.press(SON); g.press(SON);
  g.go('dad', 8, 7); g.go('son', 12, 7);
  g.d.step(165);
  g.go('dad', 8, 6); g.d.step(3); g.flag('ringsDone'); g.flag('ringDoor');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 23: sunbeams, the mirror block, the ice pillar and the tiny treasure room', () => {
  const g = game(23);
  g.cant('dad', 18, 5);
  g.go('son', 5, 7); g.until(SON, () => g.has('g1'));
  g.both(18, 5, 6); g.inRoom('B2');
  g.go('son', 4, 8); g.until(SON, () => g.d.state().flags.g2 || g.d.state().flags.g2 === undefined, 4);
  g.go('dad', 3, 2); g.press(DAD);
  g.go('dad', 12, 5);
  g.d.hold(DAD, true); g.d.step(2); assert.ok(g.d.state().grab[0], 'Dad holds the mirror block');
  g.d.hold('ArrowUp', true);
  for (let i = 0; i < 80 && g.d.state().blocks[0][1] > OY + 2 * T + 1; i++) g.d.step(1);
  g.d.hold('ArrowUp', false); g.d.hold(DAD, false); g.d.step(3);
  g.go('son', 4, 8); g.until(SON, () => g.has('g2'));
  g.go('dad', 1, 8); g.press(DAD); g.flag('hdB');
  g.both(0, 8, 9); g.inRoom('BS');
  g.go('son', 6, 5); g.d.step(3);
  assert.ok(g.d.state().inv.collectibles.includes('tiny-pyramid'));
  g.both(18, 5, 6); g.inRoom('B2');
  g.both(18, 5, 6); g.inRoom('B3');
  g.go('son', 3, 5); g.press(SON); assert.ok(!g.has('g3') && !g.has('g4'), 'the ice stops the light');
  g.go('dad', 7, 5); g.mood('fire'); g.press(DAD); g.flag('icep');
  g.go('son', 3, 5); g.until(SON, () => g.has('g3'));
  g.go('dad', 13, 6); g.press(DAD);
  g.d.step(3); g.flag('g4'); g.flag('d3');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 24: the scale takes 3, then 5, then 7', () => {
  const g = game(24);
  const spots = { 1: [3, 8], 2: [6, 8], 3: [12, 8], 4: [14, 8] };
  const carry = (who, n) => { const code = who === 'dad' ? DAD : SON; g.go(who, ...spots[n]); g.press(code); g.go(who, 9, 5); g.press(code); };
  g.go('son', 12, 8); g.press(SON); assert.match(g.d.state().toast, /too heavy/i);
  carry('dad', 4); assert.match(g.d.state().toast, /too many/);
  carry('dad', 3);
  carry('dad', 4); carry('son', 1);
  carry('dad', 4); carry('dad', 3);
  g.flag('balanced'); g.flag('dS');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

// Walk the hidden path a few pixels at a time, never leaving a safe tile.
function cross(g, who, tiles) {
  let [x, y] = g.at(who);
  for (const [c, r] of tiles) {
    const tx = c * T + 8, ty = OY + r * T + 11;
    while (x !== tx || y !== ty) { x += Math.sign(tx - x) * Math.min(4, Math.abs(tx - x)); y += Math.sign(ty - y) * Math.min(4, Math.abs(ty - y)); g.d.put(who, x, y); g.d.step(1); }
    assert.equal(g.at(who).join(), [tx, ty].join(), who + ' stayed on the path at ' + c + ',' + r);
  }
}
test('stage 25: a wrong tile only goes back, and both can cross the hidden path', () => {
  const g = game(25);
  const safe = [[5, 5], [6, 5], [7, 5], [7, 4], [7, 3], [8, 3], [9, 3], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [11, 7], [12, 7], [12, 6], [12, 5], [13, 5], [14, 5], [15, 5]];
  g.go('dad', 4, 5);
  g.d.put('dad', 5 * T + 8, OY + 2 * T + 11); g.d.step(1);
  assert.ok(g.at('dad')[0] < 5 * T, 'sent back off the pit');
  g.go('son', 3, 3); g.d.step(3);
  cross(g, 'dad', safe);
  g.go('dad', 16, 7); g.d.step(3);
  g.go('son', 4, 5); cross(g, 'son', safe);
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 26: the water reaches all three wheels', () => {
  const g = game(26);
  const PATHS = {
    W1: [[[6, 5], [6, 4], [6, 3], [7, 3], [8, 3], [9, 3], [9, 4], [9, 5], [10, 5], [11, 5]], 4, 'son'],
    W2: [[[4, 3], [5, 3], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [7, 7], [8, 7], [9, 7], [9, 6], [9, 5], [10, 5], [11, 5], [12, 5]], 8, 'son'],
    W3: [[[3, 7], [4, 7], [4, 6], [4, 5], [4, 4], [4, 3], [5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [8, 5], [9, 5], [9, 6], [9, 7], [10, 7], [11, 7], [11, 6], [11, 5], [12, 5]], 12, 'dad'],
  };
  for (const [id, [path, broken, fixer]] of Object.entries(PATHS)) {
    g.inRoom(id);
    g.cant('dad', 18, 5);
    path.forEach(([c, r], i) => {
      const who = i === broken ? fixer : 'son', code = who === 'dad' ? DAD : SON;
      g.go(who, c, r);
      if (i === broken) { if (fixer === 'dad') g.mood('ice'); g.press(code); }
      for (let n = (3 - (i * 5) % 3) % 4; n > 0; n--) g.press(code);
    });
    g.d.step(3); g.flag('flow' + id); g.flag('d' + id);
    g.both(18, 5, 6);
  }
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 27: four riddles, the sun inside the tomb, and the pharaoh\'s tantrum', () => {
  const g = game(27);
  g.go('son', 4, 9); g.press(SON); assert.match(g.d.state().toast, /drum/);
  g.go('son', 8, 9); g.press(SON); g.flag('q1');
  g.go('son', 12, 7); g.press(SON); g.flag('q2');
  g.go('son', 7, 5); g.press(SON); assert.ok(!g.has('q3'), 'too dim to see a shadow');
  g.go('dad', 14, 4); g.mood('fire'); g.press(DAD); g.flag('tch');
  g.go('son', 7, 5); g.press(SON); g.flag('q3');
  g.go('dad', 2, 2); g.press(DAD);
  g.go('dad', 17, 2); g.press(DAD);
  g.go('son', 2, 7); g.until(SON, () => g.has('q4'));
  for (let i = 0; i < 12 && !g.has('pharaohDown'); i++) {
    const near = (who, dx) => { const b = g.d.state().boss; g.d.put(who, b.x + dx, b.y + 2); };
    near('son', -16); g.d.key(SON); g.d.step(2);
    near('dad', 16); g.d.key(DAD); g.d.step(45);
  }
  g.flag('pharaohDown');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 28: hook, smash, freeze, squeeze, burn and pull, all ahead of the boulder', () => {
  const g = game(28);
  g.cant('son', 12, 5);
  g.go('son', 7, 5); g.d.key(SON); g.d.step(30);
  g.go('dad', 7, 5); g.d.key(DAD); g.d.step(30);
  assert.ok(g.at('dad')[0] > 10 * T && g.at('son')[0] > 10 * T, 'both across the chasm');
  g.go('dad', 13, 5); g.d.key(DAD); g.d.step(2); g.flag('er');
  g.both(18, 5, 6); g.inRoom('E2');
  g.go('dad', 5, 5); g.mood('ice'); g.d.key(DAD); g.d.step(2); g.flag('fzE');
  g.cant('dad', 12, 1);
  g.go('son', 12, 1); g.d.step(3);
  g.both(18, 5, 6); g.inRoom('E3');
  g.go('dad', 5, 5); g.mood('fire'); g.d.key(DAD); g.d.step(2); g.flag('ew');
  g.go('dad', 11, 4); g.go('son', 11, 6); g.d.key(DAD); g.d.key(SON); g.d.step(2); g.flag('gTug');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'finish');
  g.d.step(70); g.d.key(DAD);
  assert.equal(g.done.finished, 28);
  const save = Object.assign(g.Save.blank(), { chapter: 4, stage: 28, tools: g.d.state().inv.tools.slice() });
  const check = g.Save.validate(JSON.parse(JSON.stringify(save)));
  assert.ok(check.ok, check.error);
});

test('the six golden suns in Chapters One to Three can each be woken with the Sun Mirror', () => {
  const { Scarabs } = load();
  assert.equal(Scarabs.LIST.length, 6);
  for (const x of Scarabs.LIST) {
    const g = game(x.stage, ['mirror']);
    g.d.room(x.room); g.d.step(2); g.d.killEnemies();
    if (x.id === 's2-home') { g.go('son', 3, 5); g.press(SON); }          // over the gap on the hook rope
    if (x.id === 's3-lake') { g.go('dad', 4, 5); g.mood('ice'); g.press(DAD);           // across the frozen lake, then pay the toll for the raft
      g.go('son', 11, 5); for (let n = 0; n < 1500 && !g.has('fish'); n++) { g.d.key(SON); g.d.step(2); }
      g.go('dad', 9, 3); g.talk(DAD); g.flag('brK'); }
    g.go('son', ...x.sun);
    g.until(SON, () => g.d.state().inv.scarabs.includes(x.id));
  }
});
