const test = require('node:test');
const assert = require('node:assert/strict');
const Options = require('../src/options.js');
const Stages = require('../src/stages.js');

function fakeStorage(initial) {
  const m = new Map(initial ? [['villageGame.options', initial]] : []);
  global.localStorage = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}
test.afterEach(() => { delete global.localStorage; });

test('the default difficulty is easy', () => {
  fakeStorage();
  assert.equal(Options.difficulty(), 'easy');
});

test('a chosen difficulty is remembered', () => {
  fakeStorage();
  for (const l of Options.LEVELS) { Options.setDifficulty(l); assert.equal(Options.difficulty(), l); }
});

test('bad stored values fall back to the default', () => {
  for (const bad of ['not json', '{"difficulty":"nightmare"}', '{"difficulty":7}', 'null', '[]', '{"__proto__":{"difficulty":"hard"}}']) {
    fakeStorage(bad);
    assert.equal(Options.difficulty(), 'easy', bad);
  }
  fakeStorage();
  Options.setDifficulty('<script>');
  assert.equal(Options.difficulty(), 'easy');
});

test('blocked storage does not crash', () => {
  global.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(Options.difficulty(), 'easy');
  assert.equal(Options.setDifficulty('hard'), false);
});

test('easy is gentler than normal, and normal is gentler than hard', () => {
  const { easy, normal, hard } = Options.RAFT;
  assert.ok(easy.fishSpeed < normal.fishSpeed && normal.fishSpeed < hard.fishSpeed);
  assert.ok(easy.rapidsSpeed < normal.rapidsSpeed && normal.rapidsSpeed < hard.rapidsSpeed);
  assert.ok(easy.reachX > normal.reachX && normal.reachX > hard.reachX);
  assert.ok(easy.spawn > normal.spawn && normal.spawn > hard.spawn);
});

test('every difficulty gives at least 2 seconds of warning', () => {
  for (const [name, d] of Object.entries(Options.RAFT)) assert.ok(d.warn >= 120, name);
});

test('stages are numbered 1 to 28 and New Game has somewhere to start', () => {
  assert.deepEqual(Stages.LIST.map(s => s.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
  assert.ok(Stages.firstPlayable());
  assert.equal(Stages.byId(7).name, 'Raft Run');
  assert.equal(Stages.byId(99), null);
});

test('stage grants only use known tools and villagers', () => {
  const Save = require('../src/save.js');
  for (const s of Stages.LIST) {
    const r = Save.validate({ ...Save.blank(), tools: s.grants.tools, helped: s.grants.helped });
    assert.equal(r.ok, true, 'stage ' + s.id);
  }
});

test('sides start as Dad on the right and Son on the left, and swapping trades them', () => {
  fakeStorage();
  assert.equal(Options.controls('dad').label, 'ARROWS');
  assert.equal(Options.controls('son').label, 'WASD');
  Options.flip('swap');
  assert.equal(Options.controls('dad').label, 'WASD');
  assert.deepEqual(Options.controls('son').act, ['ShiftRight', 'Slash']);
});

test('changing one setting keeps the others', () => {
  fakeStorage('{"difficulty":"hard"}');
  Options.flip('music');
  Options.flip('swap');
  assert.deepEqual(Options.read(), { difficulty: 'hard', music: false, sounds: true, swap: true });
  Options.setDifficulty('normal');
  assert.equal(Options.read().swap, true);
});

test('odd stored settings fall back to sound on and sides not swapped', () => {
  for (const bad of ['{"music":"no","swap":"yes"}', 'null', '7', '{"__proto__":{"swap":true}}']) {
    fakeStorage(bad);
    assert.deepEqual(Options.read(), { difficulty: 'easy', music: true, sounds: true, swap: false }, bad);
  }
});
