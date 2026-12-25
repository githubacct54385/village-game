// Plays every hidden treasure chest with the real engine: no tools, then with the tools earned later.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Save = require('../src/save.js');
const Chests = require('../src/chests.js');

function load() {
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 40 }), set: (t, k, v) => { t[k] = v; return true; } });
  const canvas = () => ({ width: 320, height: 180, getContext: () => ctx });
  const box = vm.createContext({
    document: { getElementById: canvas, createElement: canvas, addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} }, performance: { now: () => 0 }, requestAnimationFrame() {}, Math,
  });
  for (const f of ['art', 'scenery', 'sound', 'save', 'options', 'shop', 'stages', 'map', 'pause', 'chapter1', 'chapter2', 'chapter3', 'chapter4', 'chests', 'scarabs', 'puzzles', 'adventure']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), box, { filename: f + '.js' });
  }
  return vm.runInContext('({ Adventure, Wallet, Chapter1 })', box);
}
const DAD = 'ShiftRight', SON = 'KeyE', MOOD = 'Enter';
const T = 16, OY = 2;
const LATER = ['net', 'shovel', 'lantern', 'hook', 'hammer', 'boots', 'launcher'];

// Start the chest's stage, in the chest's room, with the given tools.
function visit(chest, tools, opened) {
  const { Adventure, Wallet } = load();
  const granted = [];
  Adventure.hooks.onGrant = (kind, id) => granted.push(kind + ':' + id);
  Wallet.load(null, null);
  Adventure.start(chest.stage, false, false, { tools: tools.slice(), helped: [], collectibles: [], quests: [], chests: opened || [] });
  const d = Adventure._debug;
  d.room(chest.room); d.step(1); d.killEnemies();
  // Walk there, only where the game's own collision allows.
  function walk(who, c, r) {
    const goal = [c * T + 8, OY + r * T + 11], start = d.state()[who];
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
    assert.ok(end, who + ' can walk to ' + c + ',' + r + ' for ' + chest.id);
    d.put(who, ...end); d.step(1);
  }
  const beside = who => walk(who, chest.col, chest.row + 1);
  const press = code => { d.key(code); d.step(70); };
  return { d, Wallet, granted, walk, beside, press };
}

// What a returning family does at each chest.
function solve(chest, g) {
  for (const step of chest.steps) {
    if (step === 'bell' || step === 'campfire' || step === 'icicle') {
      g.walk('son', chest.drift[0], chest.drift[1] + 1); g.press(SON);
      assert.equal(g.d.state().ammo, 5, 'scooped at the drift for ' + chest.id);
      // throw from wherever there is a clear line: under the chest is always one
      g.beside('son'); g.press(SON);
    } else if (step === 'cold') { g.beside('son'); g.press(SON); }
    else {
      g.beside('dad');
      if (step === 'frost' && g.d.state().hammer !== 'ice') g.d.key(MOOD);
      g.press(DAD);
    }
    assert.ok(g.d.state().flags[chest.id + '_' + step], chest.id + ': ' + step + ' (' + g.d.state().toast + ')');
  }
}

test('the save file knows every chest, and each one is in a room on open ground', () => {
  assert.deepEqual(Chests.LIST.map(c => c.id), Save.CHESTS);
  const { Chapter1, Wallet } = load();
  for (const c of Chests.LIST) {
    const room = Chapter1.stages[c.stage].rooms[c.room];
    for (const [col, row] of [[c.col, c.row], c.drift].filter(Boolean)) {
      assert.ok(!'TW#CVgL'.includes(room.grid[row][col]), c.id + ' is on open ground');
      assert.ok(!Wallet.spots(room).some(([x, y]) => x === col && y === row), c.id + ' has no coin under it');
    }
  }
});

for (const chest of Chests.LIST) {
  test(chest.id + ': stays shut without the tools, opens once with them', () => {
    const early = visit(chest, ['net', 'shovel', 'lantern', 'hook']);
    early.beside('dad'); early.press(DAD); early.beside('son'); early.press(SON);
    assert.equal(early.d.state().inv.chests.length, 0);
    assert.equal(early.Wallet.coins(), 0);

    const g = visit(chest, LATER);
    solve(chest, g);
    assert.deepEqual([...g.d.state().inv.chests], [chest.id]);
    assert.deepEqual(g.granted, ['chest:' + chest.id]);
    assert.equal(g.Wallet.coins(), Chests.PAY);

    const again = visit(chest, LATER, [chest.id]);
    again.beside('son'); again.press(SON); again.beside('dad'); again.press(DAD);
    assert.equal(again.Wallet.coins(), 0, 'a chest pays only once');
    assert.equal(again.granted.length, 0);
  });
}

test('the chapter list only marks treasure the family can actually get', () => {
  assert.deepEqual(Chests.waiting(['net', 'shovel'], []), []);
  assert.deepEqual(Chests.waiting(['hammer'], []), [1]);
  assert.deepEqual(Chests.waiting(LATER, []), [1, 5, 3, 9, 10, 11]);
  assert.deepEqual(Chests.waiting(LATER, Save.CHESTS), []);
});

test('open chests and outfits survive export and import, and version 3 saves still load', () => {
  const d = Object.assign(Save.blank(), { coins: 9, bought: ['son:knight'], worn: ['son:knight'], chests: ['c1-river', 'c2-spring'] });
  assert.deepEqual(Save.parseFile(Save.exportText(d)).data, d);
  assert.equal(Save.validate(Object.assign(Save.blank(), { chests: ['c9-moon'] })).ok, false);
  const { chests, scarabs, ...v3 } = Save.blank();
  const sum = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
  const old = Save.parseFile(JSON.stringify({ game: 'village-game', version: 3, data: v3, checksum: sum(JSON.stringify(Object.values(v3))) }));
  assert.equal(old.ok, true, old.error);
  assert.deepEqual(old.data.chests, []);
});
