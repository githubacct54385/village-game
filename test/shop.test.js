const test = require('node:test');
const assert = require('node:assert/strict');
const Chapter1 = require('../src/chapter1.js');
require('../src/chapter2.js');
require('../src/chapter3.js');
require('../src/chapter4.js');
require('../src/scarabs.js');
global.Options = require('../src/options.js');
global.Sound = { play() {} };
const Save = require('../src/save.js');
const { Wallet, Shop } = require('../src/shop.js');

test('the shop and the save file agree on what is for sale', () => {
  for (const [slot, ids] of Object.entries(Save.SLOTS)) assert.deepEqual(Wallet.ITEMS.filter(i => i.slot === slot).map(i => i.id), ids, slot);
  assert.equal(Wallet.ITEMS.length, Object.values(Save.SLOTS).flat().length);
});

test('buying takes coins once, and one thing is worn per slot', () => {
  let written = null;
  Wallet.load({ coins: 40, bought: [], worn: [] }, p => { written = p; });
  assert.equal(Wallet.choose('son', 'crown'), 'poor');
  assert.equal(Wallet.choose('son', 'party'), 'bought');
  assert.equal(Wallet.choose('son', 'propeller'), 'bought');
  assert.equal(Wallet.coins(), 15);
  assert.deepEqual(Wallet.outfit('son'), { hat: 'propeller' });
  assert.deepEqual(Wallet.outfit('dad'), {}, 'Dad did not get the hat');
  assert.equal(Wallet.choose('son', 'party'), 'on');
  assert.equal(Wallet.choose('son', 'party'), 'off');
  assert.equal(Wallet.coins(), 15, 'changing clothes is free');
  assert.equal(Save.validate(Object.assign(Save.blank(), written)).ok, true);
});

test('coins and shop things survive export and import', () => {
  const d = Object.assign(Save.blank(), { coins: 77, bought: ['dad:redcape', 'son:redcape'], worn: ['son:redcape'] });
  const r = Save.parseFile(Save.exportText(d));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, d);
});

test('older saves load with an empty purse', () => {
  const { coins, bought, worn, chests, scarabs, ...v2 } = Save.blank();
  const text = JSON.stringify(v2);
  global.localStorage = { getItem: () => text, setItem() {} };
  assert.deepEqual(Save.load(), Save.blank());
  delete global.localStorage;
});

test('made-up coins and clothes are refused', () => {
  for (const bad of [{ coins: -1 }, { coins: 10000 }, { coins: '5' }, { bought: ['dad:jetpack'] }, { bought: ['dad:party', 'dad:party'] },
    { worn: ['dad:party'] }, { bought: ['dad:party', 'dad:crown'], worn: ['dad:party', 'dad:crown'] }]) {
    assert.equal(Save.validate(Object.assign(Save.blank(), bad)).ok, false, JSON.stringify(bad));
  }
});

test('every room in every chapter has coins, on open ground', () => {
  for (const [sid, st] of Object.entries(Chapter1.stages)) for (const r of Object.values(st.rooms)) {
    const spots = Wallet.spots(r);
    assert.ok(spots.length >= 2, 'stage ' + sid + ' room ' + r.id + ' has ' + spots.length);
    for (const [c, row] of spots) assert.ok(!'TW#CVgL'.includes(r.grid[row][c]));
  }
});

test('each chapter starts with a shop stall', () => {
  for (const sid of [1, 9, 14]) { const st = Chapter1.stages[sid]; assert.ok(st.rooms[st.start].ents.some(e => e.t === 'shop'), 'stage ' + sid); }
});

test('each player shops with their own keys, and buying asks twice', () => {
  Wallet.load({ coins: 25 }, null); Shop.open();
  const son = Options.controls('son'), dad = Options.controls('dad');
  Shop.key(son.act[0]); assert.equal(Wallet.coins(), 25, 'first press only asks');
  Shop.key(son.act[0]); assert.equal(Wallet.coins(), 15);
  assert.equal(Wallet.wearing('son', 'party'), true);
  Shop.key(dad.keys.down); Shop.key(dad.act[0]); Shop.key(dad.act[0]);
  assert.equal(Wallet.wearing('dad', 'propeller'), true);
  Shop.key(dad.keys.up); Shop.key(dad.keys.up);
  assert.equal(Shop.key(dad.act[0]), true, 'the last row closes the shop');
  assert.equal(Shop.key('Escape'), true);
});

// The real engine, with drawing that does nothing.
function engine() {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 40 }), set: (t, k, v) => { t[k] = v; return true; } });
  const canvas = () => ({ width: 320, height: 180, getContext: () => ctx });
  const box = vm.createContext({
    document: { getElementById: canvas, createElement: canvas, addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} }, performance: { now: () => 0 }, requestAnimationFrame() {}, Math,
  });
  for (const f of ['art', 'scenery', 'sound', 'save', 'options', 'shop', 'stages', 'map', 'pause', 'chapter1', 'chapter2', 'chapter3', 'chapter4', 'chests', 'scarabs', 'puzzles', 'adventure']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), box, { filename: f + '.js' });
  }
  return vm.runInContext('({ Adventure, Wallet })', box);
}

test('in play: a coin is picked up once, a slime pays once, and a stall opens the shop for every chapter', () => {
  for (const stage of [1, 9, 14]) {
    const { Adventure, Wallet } = engine();
    Wallet.load(null, null);
    Adventure.start(stage, false, false, { tools: [], helped: [], collectibles: [], quests: [] });
    const d = Adventure._debug;
    d.step(1);
    const [x, y] = d.state().coins[0], before = d.state().coins.length;
    d.put('dad', x, y + 4); d.step(2); d.step(2);
    assert.equal(Wallet.coins(), 1, 'stage ' + stage);
    assert.equal(d.state().coins.length, before - 1);
    const stall = { 1: [7, 1], 9: [12, 9], 14: [13, 1] }[stage];
    d.tile('son', stall[0], stall[1] + (stall[1] > 5 ? -1 : 1)); d.step(1);
    d.key('KeyE');
    assert.equal(d.state().paused, true, 'stage ' + stage);
    assert.equal(d.state().menu.page, 'shop');
    d.key('Escape');
    assert.equal(d.state().paused, false);
  }
  const { Adventure, Wallet } = engine();
  Wallet.load(null, null);
  Adventure.start(1, false, false, { tools: [], helped: [], collectibles: [], quests: [] });
  const d = Adventure._debug;
  d.step(1);
  const foe = d.state().enemies[0];
  d.put('son', foe.x - 14, foe.y); d.key('KeyE');
  const paid = Wallet.coins();
  assert.ok(paid >= 1, 'a bonked slime pays');
  d.step(20);
  d.put('dad', foe.x - 14, foe.y); d.key('ShiftRight');
  assert.equal(d.state().enemies[0].state, 'dead');
  assert.equal(Wallet.coins(), paid, 'the same slime does not pay twice');
});
