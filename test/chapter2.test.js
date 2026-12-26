// Plays Chapter Two from the first room to the last with the real engine (no browser: the drawing calls do nothing).
// The walkers only ever take steps the game's own collision allows, so a passing run means the chapter can be finished.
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
  for (const f of ['art', 'scenery', 'sound', 'save', 'options', 'shop', 'stages', 'map', 'pause', 'chapter1', 'chapter2', 'chests', 'scarabs', 'puzzles', 'adventure']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), box, { filename: f + '.js' });
  }
  return vm.runInContext('({ Adventure, Stages, Chapter1 })', box);
}

const DAD = 'ShiftRight', SON = 'KeyE', MOOD = 'Enter';
const T = 16, OY = 2;

function game(stageId) {
  const { Adventure, Stages } = load();
  const done = { completed: false, finished: null };
  Adventure.hooks.onComplete = () => { done.completed = true; };
  Adventure.hooks.onFinish = id => { done.finished = id; };
  Adventure.start(stageId, false, false, { tools: [...Stages.byId(stageId).grants.tools], helped: [], collectibles: [], quests: [] });
  const d = Adventure._debug;
  d.step(1);
  const at = who => d.state()[who];

  // Walk to a tile, moving 4 pixels at a time and only where the collision says a player fits.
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
  const go = (who, c, r) => assert.ok(walk(who, c, r), who + ' can reach ' + c + ',' + r + ' in room ' + d.state().room);
  const cant = (who, c, r) => assert.equal(walk(who, c, r), false, who + ' must not reach ' + c + ',' + r + ' yet in room ' + d.state().room);
  const press = code => { d.key(code); d.step(40); };
  const talk = code => { d.key(code); for (let i = 0; i < 8 && d.state().mode === 'talk'; i++) d.key(code); d.step(2); };
  const flag = k => assert.ok(d.state().flags[k], k + ' happened in room ' + d.state().room + ' (' + d.state().toast + ')');
  const mood = m => { if (d.state().hammer !== m) d.key(MOOD); assert.equal(d.state().hammer, m); };
  const both = (c, r, r2) => { go('dad', c, r); go('son', c, r2 === undefined ? r : r2); d.step(3); };
  const calm = () => { for (let i = 0; i < 900 && ['puff', 'wave'].includes(d.state().boss.state); i++) d.step(1); };
  const inRoom = id => assert.equal(d.state().room, id);
  return { d, done, calm, at, go, cant, press, talk, flag, mood, both, inRoom };
}

test('stage 9: the mountain folk, the hammer head, cracked rocks, the hook and a key', () => {
  const g = game(9);
  g.cant('dad', 17, 5);
  g.go('dad', 9, 4); g.talk(DAD); g.flag('askedHammer');
  g.go('son', 6, 8); g.press(SON); g.flag('hammerHead');
  g.go('dad', 9, 4); g.talk(DAD);
  assert.ok(g.d.state().inv.tools.includes('hammer'));
  g.go('dad', 15, 5); g.press(DAD); g.flag('r1');
  g.both(17, 5, 6); g.inRoom('V2');
  g.go('dad', 5, 5); g.press(DAD); g.flag('r2');
  g.cant('dad', 13, 5); g.cant('son', 13, 5);
  g.go('son', 9, 5); g.press(SON); g.press(SON === 'KeyE' && g.at('son')[0] < 200 ? SON : 'KeyQ');
  assert.ok(g.at('son')[0] > 190, 'the son crossed the chasm');
  g.go('son', 14, 8); g.press(SON); assert.equal(g.d.state().keys, 1);
  g.go('dad', 9, 5); g.press(DAD); assert.ok(g.at('dad')[0] > 190, 'Dad followed along the rope');
  g.go('dad', 15, 5); g.press(DAD); g.flag('d1');
  g.both(17, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 10: lantern, fire hammer, torches, the little cubby and a key', () => {
  const g = game(10);
  g.cant('son', 8, 5);
  g.go('dad', 5, 5); g.press(DAD); assert.ok(!g.d.state().flags.gl1, 'the lantern is the son\'s job');
  g.go('son', 5, 5); g.press(SON); g.flag('gl1');
  g.go('dad', 10, 5); g.mood('ice'); g.press(DAD); assert.ok(!g.d.state().flags.i1, 'ice does not melt ice');
  g.mood('fire'); g.press(DAD); g.flag('i1');
  g.go('dad', 14, 3); g.press(DAD); g.flag('to1');
  g.go('dad', 14, 7); g.press(DAD); g.flag('to2');
  g.both(17, 5, 6); g.inRoom('T2');
  g.cant('son', 9, 1);
  g.go('dad', 6, 5); g.press(DAD); g.flag('w1');
  g.cant('dad', 9, 1);
  g.go('son', 9, 1); g.press(SON); assert.equal(g.d.state().keys, 1);
  g.go('son', 13, 6); g.go('dad', 14, 5); g.press(DAD); g.flag('d2');
  g.both(17, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

// Dad grabs the stone block from one side and walks it along until it reaches a spot.
function haul(g, standC, standR, key, axis, target) {
  g.go('dad', standC, standR);
  g.d.hold(DAD, true); g.d.step(2);
  assert.ok(g.d.state().grab[0], 'Dad grabbed the block from ' + standC + ',' + standR);
  g.d.hold(key, true);
  for (let i = 0; i < 300 && Math.abs(g.d.state().blocks[0][axis] - target) > 1; i++) g.d.step(1);
  g.d.hold(key, false); g.d.hold(DAD, false); g.d.step(2);
  assert.ok(Math.abs(g.d.state().blocks[0][axis] - target) <= 1, 'the block got there: ' + g.d.state().blocks[0]);
}

test('stage 11: freeze the lava, topple a rock, hook across, net planks and push the block', () => {
  const g = game(11);
  g.cant('dad', 8, 5);
  g.go('dad', 4, 5); g.press(DAD); assert.ok(!g.d.state().flags.fz1, 'fire cannot freeze');
  g.mood('ice'); g.press(DAD); g.flag('fz1');
  g.cant('son', 12, 5);
  g.go('dad', 8, 5); g.press(DAD); g.flag('pl1');
  g.cant('son', 17, 5);
  g.go('son', 13, 5); g.press(SON);
  g.go('dad', 13, 5); g.press(DAD);
  assert.ok(g.at('dad')[0] > 260 && g.at('son')[0] > 260, 'both are over the last lava river');
  g.both(18, 5, 6); g.inRoom('R2');
  g.cant('dad', 8, 5);
  for (let i = 0; i < 3; i++) {
    g.go('son', 5, 5);
    for (let n = 0; n < 900 && g.d.state().planks === i; n++) { g.d.key(SON); g.d.step(2); }
    assert.equal(g.d.state().planks, i + 1, g.d.state().toast + " | " + JSON.stringify([g.d.state().son, g.d.state().room, g.d.state().inv.tools]));
  }
  g.press(SON); g.flag('br11');
  const top = OY + 3 * T + 1;
  haul(g, 11, 7, 'ArrowUp', 1, top);                    // from below, push it up to the plate's row
  assert.ok(g.d.state().gateOpen.gb, 'the plate opens the door');
  g.both(17, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 12: Big Ember is splashed and hammered three times, then the boots cross the crust', () => {
  const g = game(12);
  g.both(18, 5, 6); g.inRoom('E1');
  g.go('son', 3, 4); g.press(SON); g.press(SON);
  assert.ok(g.d.state().water, 'scooped water: ' + g.d.state().toast);
  g.mood('ice');
  for (let hit = 0; hit < 3; hit++) {
    g.go('son', 3, 4); g.press(SON); assert.ok(g.d.state().water);
    g.calm();                                                   // ride out a fire wave if he is in the middle of one
    g.d.bossPut(150, 95); g.d.put('son', 120, 95); g.d.put('dad', 185, 95);
    g.d.key(DAD); assert.equal(g.d.state().boss.hp, 3 - hit, 'no hit while he is hot');
    g.d.step(45); g.d.put('son', 120, 95); g.d.bossPut(150, 95); g.d.key(SON);
    assert.equal(g.d.state().boss.state, 'stun', g.d.state().toast);
    g.d.put('dad', 185, 95); g.d.key(DAD); g.d.step(45);
    assert.equal(g.d.state().boss.hp, 2 - hit, g.d.state().toast);
  }
  g.flag('emberDown');
  g.both(18, 5, 6); g.inRoom('E2');
  g.cant('dad', 17, 5);
  g.go('son', 6, 5); g.d.step(3);
  assert.ok(g.d.state().inv.tools.includes('boots'));
  g.both(17, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('Big Ember\'s fire wave bounces heroes in the open, and Dad\'s ice wall shelters both', () => {
  const g = game(12);
  g.both(18, 5, 6); g.inRoom('E1');
  const puff = () => { for (let i = 0; i < 2000 && g.d.state().boss.state !== 'puff'; i++) g.d.step(1); assert.equal(g.d.state().boss.state, 'puff'); };
  const ride = () => { for (let i = 0; i < 900 && ['puff', 'wave'].includes(g.d.state().boss.state); i++) g.d.step(1); };
  const stand = () => { g.d.put('dad', 40, 60); g.d.put('son', 52, 60); };
  puff(); stand(); ride();
  assert.notEqual(g.at('son').join(), '52,60', 'the wave reached them');
  g.mood('ice');
  puff(); stand(); g.d.key(DAD);
  assert.ok(g.d.state().boss.dome, g.d.state().toast);
  ride();
  assert.equal(g.at('dad').join(), '40,60'); assert.equal(g.at('son').join(), '52,60');
  assert.equal(g.d.state().boss.hp, 3, 'sheltering does not hurt him');
});

test('lava spouts stay clear of where players arrive and leave', () => {
  const { Stages, Chapter1 } = load();
  let spouts = 0;
  for (const id of [9, 10, 11, 12, 13]) for (const r of Object.values(Chapter1.stages[id].rooms)) for (const e of r.ents.filter(x => x.t === 'geyser')) {
    spouts++;
    assert.equal(r.grid[e.row][e.col], '.', r.id);
    for (const [x, y] of [r.start.dad, r.start.son]) assert.ok(Math.hypot(x - (e.col * T + 8), y - 3 - (OY + e.row * T + 8)) > 14, r.id + ' spout on a start spot');
  }
  assert.ok(spouts >= 6 && Stages);
});

test('stage 13: boots, both hammer moods, hook, shovel and the last gate', () => {
  const g = game(13);
  g.go('dad', 6, 5); g.press(DAD); g.flag('i3');
  g.go('dad', 8, 5); g.mood('ice'); g.press(DAD); g.flag('fz3');
  g.go('son', 11, 8); g.press(SON); assert.equal(g.d.state().keys, 1);
  g.go('dad', 12, 5); g.press(DAD); g.flag('d3');
  g.go('dad', 15, 5); g.press(DAD); assert.ok(!g.d.state().flags.w3);
  g.mood('fire'); g.press(DAD); g.flag('w3');
  g.both(17, 5, 6); g.inRoom('H2');
  g.cant('dad', 8, 5);
  g.go('son', 4, 5); g.press(SON); g.go('dad', 4, 5); g.press(DAD);
  g.go('son', 9, 8); g.press(SON);
  assert.ok(g.d.state().inv.collectibles.includes('stone-spoon'));
  g.go('dad', 13, 5); g.go('son', 13, 6); g.d.key(DAD); g.d.key(SON); g.d.step(2); g.flag('gate13');
  g.both(16, 5, 6);
  assert.equal(g.d.state().mode, 'finish');
  g.d.step(70); g.d.key(DAD);
  assert.equal(g.done.finished, 13);
});
