// Plays Chapter Three from the first room to the last with the real engine (no browser: the drawing calls do nothing).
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
  for (const f of ['art', 'scenery', 'sound', 'save', 'options', 'shop', 'stages', 'map', 'pause', 'chapter1', 'chapter2', 'chapter3', 'chapter4', 'chests', 'scarabs', 'puzzles', 'adventure', 'sled']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), box, { filename: f + '.js' });
  }
  return vm.runInContext('({ Adventure, Sled, Stages, Chapter1, Save })', box);
}

const DAD = 'ShiftRight', SON = 'KeyE', MOOD = 'Enter';
const OY = 2, T = 16;

function game(stageId) {
  const { Adventure, Stages, Save } = load();
  const done = { completed: false, finished: null, got: [] };
  Adventure.hooks.onComplete = () => { done.completed = true; };
  Adventure.hooks.onFinish = id => { done.finished = id; };
  Adventure.hooks.onCollect = id => { done.got.push(id); };
  Adventure.hooks.onGrant = (kind, id) => { done.got.push(id); };
  Adventure.start(stageId, false, false, { tools: [...Stages.byId(stageId).grants.tools], helped: [], collectibles: [], quests: [] });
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
  return { d, done, at, go, cant, press, talk, flag, mood, both, inRoom, scoop, Save };
}

test('stage 14: scarves, the launcher, the bells, the secret room, Pim\'s side quest and the ice tower gate', () => {
  const g = game(14);
  g.go('dad', 6, 3); g.talk(DAD);
  g.cant('dad', 18, 1);
  g.go('son', 18, 1); g.press(SON); g.flag('yarn');
  g.go('dad', 6, 3); g.talk(DAD); g.flag('scarves');
  g.cant('son', 3, 8);
  g.go('dad', 8, 8); g.press(DAD); g.flag('sn1');
  g.go('son', 3, 8); g.press(SON);
  assert.ok(g.d.state().inv.tools.includes('launcher'));
  g.both(18, 5, 6); g.inRoom('N2');

  g.cant('dad', 13, 5);
  g.go('son', 8, 2); g.d.key(SON); g.d.step(2);
  assert.ok(!g.d.state().flags.tgA, 'no snowballs yet');
  g.scoop(6, 6);
  g.go('son', 8, 2); g.press(SON); g.flag('tgA');
  g.go('son', 8, 8); g.press(SON); g.flag('tgB'); g.flag('brN');
  g.scoop(6, 6);
  g.go('son', 2, 2); g.press(SON); g.flag('tgI');
  g.go('son', 2, 3); g.flag('icicle');
  g.go('dad', 5, 4); g.talk(DAD); g.flag('towerKey'); assert.equal(g.d.state().keys, 1);

  g.go('son', 14, 7); g.press(SON); g.flag('pimHat');
  g.go('son', 12, 3); g.flag('pimEyes');
  g.cant('dad', 1, 9);
  g.go('son', 1, 9); g.flag('pimNose');
  g.go('son', 5, 4); g.talk(SON);
  assert.ok(g.d.state().inv.quests.includes('pims-face'));

  g.go('dad', 1, 2); g.mood('ice'); g.press(DAD); assert.ok(!g.d.state().flags.hdN, 'ice does not melt snow');
  g.mood('fire'); g.press(DAD); g.flag('hdN');
  g.both(0, 2, 3); g.inRoom('SNOW');
  g.go('son', 8, 5); g.d.step(3);
  assert.ok(g.d.state().inv.collectibles.includes('snow-globe'));
  g.both(18, 5, 6); g.inRoom('N2'); g.flag('brN');

  g.go('dad', 15, 5); g.press(DAD); g.flag('dN');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
  // everything handed out must be accepted by the save file
  const save = Object.assign(g.Save.blank(), { chapter: 3, stage: 15, tools: g.d.state().inv.tools.slice(), helped: g.d.state().inv.helped.slice(), collectibles: g.d.state().inv.collectibles.slice(), quests: g.d.state().inv.quests.slice() });
  const check = g.Save.validate(JSON.parse(JSON.stringify(save)));
  assert.ok(check.ok, check.error);
});

test('stage 15: three harness pieces, the reindeer, the carrot, the map', () => {
  const g = game(15);
  g.cant('son', 11, 8);
  g.go('son', 6, 8); g.press(SON); g.flag('glQ');
  g.go('son', 11, 8); g.flag('harness1');
  g.cant('dad', 9, 1);
  g.go('son', 9, 1); g.flag('harness3');
  g.cant('dad', 18, 2); g.cant('son', 18, 2);
  g.go('son', 13, 3); g.press(SON);
  assert.ok(g.at('son')[0] > 270, 'the son crossed the gully');
  g.go('dad', 13, 3); g.press(DAD);
  assert.ok(g.at('dad')[0] > 270, 'Dad followed along the rope');
  g.go('son', 18, 2); g.flag('harness2');
  g.go('son', 17, 3); g.press(SON); assert.ok(g.at('son')[0] < 250, 'and back again');
  g.go('son', 2, 9); g.press(SON); g.flag('carrot');
  g.go('dad', 17, 3); g.press(DAD);                       // back over the rope
  g.go('dad', 5, 6); g.talk(DAD); g.talk(DAD); g.flag('hooked'); g.flag('fed');
  assert.ok(g.d.state().inv.collectibles.includes('tiny-sled'));
  g.go('dad', 13, 3); g.press(DAD);
  g.go('son', 13, 3); g.press(SON);
  g.both(18, 5, 6); g.inRoom('Q2');

  g.go('son', 5, 5); g.press(SON); g.flag('glM');
  g.scoop(8, 7);
  g.go('son', 9, 5); g.press(SON); g.flag('brM');
  g.go('son', 14, 2); g.d.step(3); g.flag('cocoa');
  g.go('dad', 14, 8); g.talk(DAD); g.flag('gotMap');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

// Dad grabs a block from the left and pushes it: on the ice it slides on by itself.
function shove(g, block, r) {
  g.go('dad', 4, r);
  g.d.hold(DAD, true); g.d.step(2);
  assert.ok(g.d.state().grab[0], 'Dad grabbed the block in row ' + r);
  g.d.hold('ArrowRight', true); g.d.step(30); g.d.hold('ArrowRight', false); g.d.hold(DAD, false);
  g.d.step(120);
  assert.ok(Math.abs(g.d.state().blocks[block][0] + 7 - (13 * T + 8)) < 6, 'the block slid to the plate: ' + g.d.state().blocks[block]);
}

test('stage 16: freeze the lake, pay the toll, slide the blocks (and the bell brings them back)', () => {
  const g = game(16);
  g.cant('dad', 9, 5);
  g.go('dad', 4, 5); g.mood('fire'); g.press(DAD); assert.ok(!g.d.state().flags.fzK);
  g.mood('ice'); g.press(DAD); g.flag('fzK');
  g.go('son', 11, 5);
  for (let n = 0; n < 1500 && !g.d.state().flags.fish; n++) { g.d.key(SON); g.d.step(2); }
  g.flag('fish');
  g.cant('dad', 16, 5);
  g.go('dad', 9, 3); g.talk(DAD); g.flag('floated'); g.flag('brK');
  g.both(18, 5, 6); g.inRoom('K2');

  shove(g, 0, 3);
  assert.ok(!g.d.state().gateOpen.gK);
  g.go('son', 2, 8); g.press(SON);
  assert.equal(g.d.state().blocks[0][0], 5 * T + 1, 'the bell put the block back');
  shove(g, 0, 3); shove(g, 1, 7);
  assert.ok(g.d.state().gateOpen.gK, 'both plates open the door');
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'complete');
});

test('stage 19: the wrong piece gets a complaint, the right ones finish the chapter', () => {
  const g = game(19);
  const pieces = { 'nose-tiny': [6, 4], 'eye-black': [14, 6], 'nose-orange': [10, 6], 'eye-purple': [3, 5], 'nose-long': [11, 4], 'eye-blue': [7, 6] };
  const faces = [['mitten', 'nose-orange', 4, 3], ['frosty', 'eye-black', 8, 3], ['pim', 'eye-blue', 12, 3], ['moss', 'nose-long', 5, 8], ['dot', 'eye-purple', 9, 8], ['tuck', 'nose-tiny', 13, 8]];
  g.go('dad', ...pieces['eye-blue']); g.press(DAD);
  assert.equal(g.d.state().hands.dad, 'eye-blue');
  g.go('dad', 4, 3); g.press(DAD);
  assert.match(g.d.state().toast, /not my nose/);
  assert.equal(g.d.state().hands.dad, 'eye-blue', 'still in his hand');
  g.go('dad', ...pieces['nose-orange']); g.press(DAD);
  assert.equal(g.d.state().hands.dad, 'nose-orange', 'swapped');
  assert.ok(!g.d.state().flags['taken_eye-blue'], 'the old piece went back');
  for (const [who, piece, c, r] of faces) {
    if (g.d.state().hands.dad !== piece) { g.go('dad', ...pieces[piece]); g.press(DAD); }
    assert.equal(g.d.state().hands.dad, piece);
    g.go('dad', c, r); g.press(DAD); g.flag('face_' + who);
  }
  g.both(18, 5, 6);
  assert.equal(g.d.state().mode, 'finish');
  g.d.step(70); g.d.key(DAD);
  assert.equal(g.done.finished, 19);
});

function sledGame(stageId) {
  const { Sled } = load();
  const done = { completed: null, checkpoint: null };
  Sled.hooks.onComplete = id => { done.completed = id; };
  Sled.hooks.onCheckpoint = id => { done.checkpoint = id; };
  Sled.start(stageId, false, false, { tools: ['launcher'], collectibles: [], quests: [] });
  const d = Sled._debug;
  d.step(40); d.key(DAD);
  assert.equal(d.state().state, 'play');
  return { d, done };
}

test('stage 17: going over the edge only goes back a short way, and the ride can be finished', () => {
  const { d, done } = sledGame(17);
  d.step(900);
  const before = d.state().dist;
  d.put(80, 8); d.step(1);
  assert.equal(d.state().state, 'fall');
  d.step(140);
  assert.equal(d.state().state, 'play');
  assert.ok(d.state().dist < before && d.state().dist > before - 300);
  // steer down the middle, on the far side of any crack, throwing all the way
  for (let i = 0; i < 12000 && d.state().state === 'play'; i++) {
    const hole = d.holes().find(h => h.x > 50 && h.x < 130);
    d.put(80, hole ? d.middle(hole.x) - Math.sign(hole.y - d.middle(hole.x)) * 22 : d.middle(80));
    if (i % 30 === 0) d.key(SON);
    d.step(1);
  }
  assert.equal(d.state().state, 'won', d.state().toast);
  assert.equal(done.checkpoint, 17);
  d.step(70); d.key(DAD);
  assert.equal(done.completed, 17);
});

test('stage 18: six pieces off the Snow Giant, then the rope, then the yeti', () => {
  const { d, done } = sledGame(18);
  d.put(20, 170); d.key(SON); d.step(40);
  assert.equal(d.state().knocked, 0, 'not from the wrong place');
  for (let i = 0; i < 6; i++) {
    const to = d.driveTo();
    d.put(to.x, to.y); d.step(25); d.put(to.x, to.y); d.key(SON); d.step(40);
    assert.equal(d.state().knocked, i + 1, d.state().toast);
  }
  d.put(20, 170); d.key(SON); d.step(40);
  assert.equal(d.state().state, 'play', 'the rope does not reach from far away');
  d.put(100, 96); d.key(SON); d.step(80);
  assert.equal(d.state().state, 'ending');
  for (let i = 0; i < 3; i++) { d.step(40); d.key(DAD); }
  assert.equal(d.state().state, 'won');
  d.step(70); d.key(DAD);
  assert.equal(done.completed, 18);
});
