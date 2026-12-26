const test = require('node:test');
const assert = require('node:assert/strict');
const Save = require('../src/save.js');

function good() { return Object.assign(Save.blank(), { tools: ['net', 'shovel'], helped: ['fishmonger'], collectibles: ['sock'], checkpoint: 1, best: 12 }); }
function file(data, over) { return JSON.stringify(Object.assign({ game: 'village-game', version: 1, data, checksum: null }, over)); }
// Builds a file with a correct checksum for arbitrary (possibly bad) data, by borrowing the checksum of a good one.
function exported(data) { return JSON.parse(Save.exportText(data)); }

test('export then import gives back the same save', () => {
  const d = good();
  const r = Save.parseFile(Save.exportText(d));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, d);
});

test('a brand new save is valid', () => {
  assert.equal(Save.validate(Save.blank()).ok, true);
});

test('accidental damage is caught by the checksum', () => {
  const t = Save.exportText(good()).replace('"best": 12', '"best": 13');
  const r = Save.parseFile(t);
  assert.equal(r.ok, false);
  assert.match(r.error, /damaged/);
});

test('files over the size cap are refused', () => {
  assert.equal(Save.parseFile(' '.repeat(100 * 1024 + 1) + Save.exportText(good())).ok, false);
  assert.equal(Save.parseFile('x'.repeat(5e6)).ok, false);
});

test('random text, empty text and non-strings are refused', () => {
  for (const bad of ['', 'hello', '{', '[]', 'null', '42', '"str"', undefined, null, 42, {}, []]) {
    assert.equal(Save.parseFile(bad).ok, false, String(bad));
  }
});

test('files from other games or unknown versions are refused', () => {
  const e = exported(good());
  assert.equal(Save.parseFile(JSON.stringify({ ...e, game: 'other' })).ok, false);
  for (const v of [0, 6, 99, '2', '1', null]) assert.equal(Save.parseFile(JSON.stringify({ ...e, version: v })).ok, false);
  assert.equal(Save.parseFile(JSON.stringify({ game: 'village-game', data: e.data, checksum: e.checksum })).ok, false);
});

test('unknown extra fields are refused, never copied', () => {
  const d = { ...good(), name: 'Sam', email: 'a@b.c' };
  assert.equal(Save.validate(d).ok, false);
  const e = exported(good()); e.data.extra = 1;
  assert.equal(Save.parseFile(JSON.stringify(e)).ok, false);
});

test('missing fields are refused', () => {
  const d = good(); delete d.tools;
  assert.equal(Save.validate(d).ok, false);
});

test('wrong types are refused', () => {
  const cases = [
    { chapter: '1' }, { chapter: 1.5 }, { stage: null }, { stage: [7] }, { tools: 'net' }, { tools: { 0: 'net' } },
    { helped: [1] }, { collectibles: [null] }, { checkpoint: true }, { checkpoint: '1' }, { best: '5' }, { best: NaN }, { best: Infinity },
  ];
  for (const c of cases) assert.equal(Save.validate({ ...good(), ...c }).ok, false, JSON.stringify(c));
});

test('values out of range are refused', () => {
  for (const c of [{ chapter: 0 }, { chapter: 5 }, { stage: 0 }, { stage: 29 }, { checkpoint: 2 }, { checkpoint: -1 }, { best: -1 }, { best: 10000 }, { best: Number.MAX_SAFE_INTEGER }]) {
    assert.equal(Save.validate({ ...good(), ...c }).ok, false, JSON.stringify(c));
  }
});

test('items must come from the fixed lists, with no repeats', () => {
  assert.equal(Save.validate({ ...good(), tools: ['bomb'] }).ok, false);
  assert.equal(Save.validate({ ...good(), tools: ['net', 'net'] }).ok, false);
  assert.equal(Save.validate({ ...good(), helped: ['stranger'] }).ok, false);
  assert.equal(Save.validate({ ...good(), collectibles: ['<img src=x onerror=alert(1)>'] }).ok, false);
  assert.equal(Save.validate({ ...good(), collectibles: Array(1000).fill('sock') }).ok, false);
});

test('HTML or script text in any field is refused', () => {
  const evil = '<script>alert(1)</script>';
  for (const k of ['tools', 'helped', 'collectibles']) assert.equal(Save.validate({ ...good(), [k]: [evil] }).ok, false, k);
  for (const k of ['chapter', 'stage', 'checkpoint', 'best']) assert.equal(Save.validate({ ...good(), [k]: evil }).ok, false, k);
});

test('a __proto__ or constructor key cannot pollute anything', () => {
  const e = exported(good());
  const text = JSON.stringify(e).replace('"chapter"', '"__proto__": {"polluted": true}, "chapter"');
  const r = Save.parseFile(text);
  assert.equal(r.ok, false);
  assert.equal({}.polluted, undefined);
  assert.equal(Save.validate(JSON.parse('{"__proto__": {"x": 1}, "constructor": 1}')).ok, false);
});

test('a valid import returns only the known fields', () => {
  const r = Save.parseFile(Save.exportText(good()));
  assert.deepEqual(Object.keys(r.data).sort(), ['best', 'bought', 'chapter', 'checkpoint', 'chests', 'coins', 'collectibles', 'helped', 'quests', 'scarabs', 'stage', 'tools', 'worn']);
});

test('an exported save holds game progress only', () => {
  const out = JSON.parse(Save.exportText(good()));
  assert.deepEqual(Object.keys(out).sort(), ['checksum', 'data', 'game', 'version']);
  assert.equal(JSON.stringify(out).includes('@'), false);
});

test('the checksum changes when progress changes', () => {
  const a = exported(good()).checksum, b = exported({ ...good(), best: 13 }).checksum;
  assert.notEqual(a, b);
});

test('a saved game that fails validation is ignored instead of crashing', () => {
  global.localStorage = { getItem: () => '{"chapter":"oops"}', setItem() {} };
  assert.equal(Save.load(), null);
  global.localStorage = { getItem: () => 'not json', setItem() {} };
  assert.equal(Save.load(), null);
  global.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(Save.load(), null);
  assert.equal(Save.write(good()), false);
  delete global.localStorage;
});

test('finished side quests are saved, exported and imported', () => {
  const d = { ...good(), quests: ['lost-things'] };
  const r = Save.parseFile(Save.exportText(d));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.quests, ['lost-things']);
});

test('quest list only accepts known quests, once each', () => {
  for (const q of [['bad'], ['lost-things', 'lost-things'], 'lost-things', [1], [null], ['<script>']]) assert.equal(Save.validate({ ...good(), quests: q }).ok, false, JSON.stringify(q));
  assert.equal(Save.validate({ ...good(), quests: undefined }).ok, false);
});

test('old version 1 save files still import, with no quests finished', () => {
  const { quests, coins, bought, worn, chests, scarabs, ...v1 } = good();
  const FIELDS_V1 = ['chapter', 'stage', 'tools', 'helped', 'collectibles', 'checkpoint', 'best'];
  let h = 0x811c9dc5; const text = JSON.stringify(FIELDS_V1.map(k => v1[k]));
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  const old = JSON.stringify({ game: 'village-game', version: 1, data: v1, checksum: h.toString(16) });
  const r = Save.parseFile(old);
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.quests, []);
  assert.deepEqual(r.data.tools, ['net', 'shovel']);
  // a version 1 file may not smuggle in a quests field, and a damaged one is still caught
  assert.equal(Save.parseFile(JSON.stringify({ game: 'village-game', version: 1, data: { ...v1, quests: ['lost-things'] }, checksum: h.toString(16) })).ok, false);
  assert.equal(Save.parseFile(old.replace('"best":12', '"best":13')).ok, false);
});

test('the quest list is part of the checksum', () => {
  const a = exported(good()).checksum, b = exported({ ...good(), quests: ['lost-things'] }).checksum;
  assert.notEqual(a, b);
});

test('Chapter Three progress exports and imports', () => {
  const d = Object.assign(Save.blank(), { chapter: 3, stage: 19, checkpoint: 1, tools: ['hammer', 'boots', 'launcher'], helped: ['mitten', 'frosty', 'pim', 'moss'], collectibles: ['snow-globe', 'lonely-mitten', 'tiny-sled'], quests: ['lost-things', 'pims-face'] });
  const r = Save.parseFile(Save.exportText(d));
  assert.equal(r.ok, true, r.error);
  assert.deepEqual(r.data, d);
  assert.equal(Save.validate({ ...d, stage: 29 }).ok, false);
  assert.equal(Save.validate({ ...d, chapter: 5 }).ok, false);
});
