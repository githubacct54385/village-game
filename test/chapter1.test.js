const test = require('node:test');
const assert = require('node:assert/strict');
const Chapter1 = require('../src/chapter1.js');
require('../src/chapter2.js');   // adds Chapter Two's rooms, so the room checks cover them too
require('../src/chapter3.js');   // and Chapter Three's
require('../src/chapter4.js');   // and Chapter Four's
const Stages = require('../src/stages.js');
const Save = require('../src/save.js');

const { COLS, ROWS, OY, TILE } = Chapter1;
const rooms = [];
for (const [sid, st] of Object.entries(Chapter1.stages)) for (const r of Object.values(st.rooms)) rooms.push({ sid: +sid, st, r });

const tileOf = (x, y) => [Math.floor(x / TILE), Math.floor((y - OY) / TILE)];

test('every stage with story content is in the stage list and marked ready', () => {
  for (const sid of Object.keys(Chapter1.stages)) assert.equal(Stages.byId(+sid).ready, true, 'stage ' + sid);
  for (const s of Stages.LIST) if (s.id !== 7 && !s.sled) assert.ok(Chapter1.stages[s.id], 'stage ' + s.id + ' has content');
});

test('rooms are 20 by 11 and use only known tiles', () => {
  for (const { r } of rooms) {
    assert.equal(r.grid.length, ROWS, r.id);
    for (const row of r.grid) { assert.equal(row.length, COLS, r.id); assert.match(row, /^[TW.g#,bCVLf]+$/, r.id); }
  }
});

test('every stage names a start room, and the checkpoint room exists', () => {
  for (const [sid, st] of Object.entries(Chapter1.stages)) {
    assert.ok(st.rooms[st.start], 'stage ' + sid);
    if (st.checkpoint) assert.ok(st.rooms[st.checkpoint]);
  }
});

test('the players start on open ground', () => {
  for (const { r } of rooms) for (const [x, y] of [r.start.dad, r.start.son]) {
    const [c, row] = tileOf(x, y - 3);
    assert.ok(!'TW#g'.includes(r.grid[row][c]), r.id + ' start ' + x + ',' + y);
  }
});

test('things are placed inside the room and not inside walls', () => {
  for (const { r } of rooms) for (const e of r.ents) {
    const cells = [];
    if (e.col !== undefined && e.row !== undefined) cells.push([e.col, e.row]);
    if (['gate', 'tug', 'door', 'wall', 'gloom'].includes(e.t)) for (const row of e.rows) cells.push([e.col, row]);
    if (e.t === 'slime' || e.t === 'boss') cells.push(e.a, e.b);
    if (e.t === 'post') cells.push(e.land);
    for (const [c, row] of cells) {
      assert.ok(c >= 0 && c < COLS && row >= 0 && row < ROWS, r.id + ' ' + e.t);
      if (e.t !== 'crate') assert.ok(!'TWCV#'.includes(r.grid[row][c]), r.id + ' ' + e.t + ' at ' + c + ',' + row + ' is on ' + r.grid[row][c]);
    }
  }
});

test('slime routes are straight lines over open ground', () => {
  for (const { r } of rooms) for (const e of r.ents.filter(x => x.t === 'slime')) {
    assert.ok(e.a[0] === e.b[0] || e.a[1] === e.b[1], r.id + ' ' + e.id + ' goes along one row or column');
    const [c0, c1] = [Math.min(e.a[0], e.b[0]), Math.max(e.a[0], e.b[0])], [r0, r1] = [Math.min(e.a[1], e.b[1]), Math.max(e.a[1], e.b[1])];
    for (let c = c0; c <= c1; c++) for (let row = r0; row <= r1; row++) assert.ok(!'TWC#g'.includes(r.grid[row][c]), r.id + ' ' + e.id + ' crosses ' + c + ',' + row);
    assert.ok((e.speed || 0.3) <= 0.45, 'slimes stay slow enough to see coming');
  }
});

test('grappling posts land on open ground and start on open ground', () => {
  for (const { r } of rooms) for (const e of r.ents.filter(x => x.t === 'post')) {
    const [lc, lr] = e.land;
    assert.ok(!'TWC#g'.includes(r.grid[lr][lc]), r.id + ' landing spot');
    const [c0, r0, c1, r1] = e.from;
    assert.ok(c1 >= c0 && r1 >= r0);
    for (let c = c0; c <= c1; c++) for (let row = r0; row <= r1; row++) assert.ok(!'TWC#g'.includes(r.grid[row][c]), r.id + ' hook spot ' + c + ',' + row);
  }
});

test('boss routes are open straight lines, with a warning that lasts over two seconds', () => {
  let bosses = 0;
  for (const { r } of rooms) for (const e of r.ents.filter(x => x.t === 'boss')) {
    bosses++;
    assert.equal(e.a[1], e.b[1], r.id + ' boss walks along one row');
    for (let c = e.a[0]; c <= e.b[0]; c++) assert.ok(!'TWC#g'.includes(r.grid[e.a[1]][c]), r.id + ' boss path ' + c);
    assert.ok(e.hp >= 1 && e.hp <= 4 && e.speed <= 0.6);
    assert.ok(r.ents.some(x => x.t === 'exit' && x.need), r.id + ' the way on stays closed until the boss is beaten');
  }
  assert.ok(bosses >= 2);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'adventure.js'), 'utf8');
  const tt = +src.match(/bo\.tt = (\d+)/)[1];
  assert.ok(tt >= 120, 'the slam warning is at least 2 seconds (60 steps per second)');
});

test('locked doors have a key to find, and blocks have plates and enough of them', () => {
  for (const { r } of rooms) {
    const doors = r.ents.filter(e => e.t === 'door');
    if (doors.length) assert.ok(r.ents.some(e => (e.t === 'mound' && e.key) || (e.t === 'npc' && /api\.key\(\)/.test(e.talk))), r.id + ' a key is buried somewhere, or a villager gives one');
    const blocks = r.ents.filter(e => e.t === 'block'), plates = r.ents.filter(e => e.t === 'plate');
    if (blocks.length) assert.ok(blocks.length >= plates.length, r.id + ' enough blocks for the plates');
    for (const b of blocks) assert.ok(['dad', 'any'].includes(b.who));
  }
});

test('the map has a spot for every stage', () => {
  const GameMap = require('../src/map.js');
  assert.deepEqual(Object.keys(GameMap.NODES).map(Number).sort(), Stages.LIST.map(s => s.id).sort());
});

test('every grappling rope can be crossed back again, so nobody gets stranded', () => {
  const inside = ([c, row], [c0, r0, c1, r1]) => c >= c0 && c <= c1 && row >= r0 && row <= r1;
  for (const { r } of rooms) for (const e of r.ents.filter(x => x.t === 'post')) {
    assert.ok(e.home && e.back, r.id + ' post has a way back');
    assert.ok(inside(e.home, e.from), r.id + ' coming back lands where you can cross again');
    assert.ok(inside(e.land, e.back), r.id + ' you can grab the rope where you landed');
    const [c0, r0, c1, r1] = e.back;
    for (let c = c0; c <= c1; c++) for (let row = r0; row <= r1; row++) assert.ok(!'TWC#g'.includes(r.grid[row][c]), r.id + ' back spot ' + c + ',' + row);
  }
});

test('every room with a rock or block has a bell to put it back, so no reset is needed', () => {
  for (const { r } of rooms) if (r.ents.some(e => e.t === 'rock' || e.t === 'block')) {
    const bells = r.ents.filter(e => e.t === 'bell');
    assert.ok(bells.length, r.id + ' needs a bell');
    for (const b of bells) assert.ok(!r.ents.some(e => e !== b && e.col === b.col && e.row === b.row), r.id + ' bell spot is free');
  }
});

test('the reset key only works in test runs and is never shown to players', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'adventure.js'), 'utf8');
  assert.match(src, /e\.code === 'KeyR' && mode === 'play' && testRun/);
  assert.match(src, /testRun \? '   R: reset \(test\)' : ''/);
});

test('ids used by gates, plates and levers match up', () => {
  for (const { r } of rooms) {
    const plates = r.ents.filter(e => e.t === 'plate').map(e => e.id);
    const gates = r.ents.filter(e => e.t === 'gate').map(e => e.id);
    for (const g of r.ents.filter(e => e.t === 'gate')) for (const p of g.by) assert.ok(plates.includes(p), r.id + ' gate ' + g.id + ' needs plate ' + p);
    for (const l of r.ents.filter(e => e.t === 'lever')) assert.ok(gates.includes(l.gate), r.id + ' lever ' + l.id);
    for (const m of r.ents.filter(e => e.t === 'mural')) {
      assert.ok(gates.includes(m.gate), r.id + ' mural gate');
      const colours = r.ents.filter(e => e.t === 'rune').map(e => e.color);
      assert.deepEqual([...colours].sort(), [...m.order].sort(), r.id + ' every colour in the picture has one rune');
    }
    for (const sec of r.ents.filter(e => e.t === 'secret')) assert.ok(r.ents.some(e => e.hidden === sec.id), r.id + ' secret ' + sec.id + ' reveals something');
    assert.equal(new Set(r.ents.filter(e => e.id).map(e => e.id)).size, r.ents.filter(e => e.id).length, r.id + ' duplicate ids');
  }
});

test('every collectible is in the save list and has a description', () => {
  for (const id of Object.keys(Chapter1.COLLECTIBLES)) assert.ok(Save.COLLECTIBLES.includes(id), id);
  for (const id of Save.COLLECTIBLES) assert.ok(Chapter1.COLLECTIBLES[id].name && Chapter1.COLLECTIBLES[id].text, id);
  const placed = new Set();
  for (const { r } of rooms) for (const e of r.ents) if (e.t === 'pickup' && Chapter1.COLLECTIBLES[e.id]) placed.add(e.id);
  placed.add('duck'); placed.add('stone-spoon'); placed.add('fishing-hat'); placed.add('village-medal'); placed.add('slime-crown'); placed.add('lonely-mitten'); placed.add('tiny-sled'); placed.add('cat-whistle');   // found by digging and by net, not lying on the ground
  assert.deepEqual([...placed].sort(), Save.COLLECTIBLES.slice().sort());
});

// Walk the room as one player would, with every gate open and every build spot built.
function reach(r, who) {
  const open = (c, row) => {
    if (c < 0 || row < 0 || c >= COLS || row >= ROWS) return false;
    const ch = r.grid[row][c];
    const covered = e => (e.t === 'build' || e.t === 'freeze' || e.t === 'pillar' || e.t === 'bridge') && e.tiles.some(([a, b]) => a === c && b === row);
    if (ch === 'V') return r.ents.some(covered);
    if (ch === 'g') return who === 'son';
    if (ch === 'W') return r.ents.some(covered);
    return !'T#'.includes(ch);
  };
  const [sc, sr] = tileOf(...(who === 'dad' ? r.start.dad : r.start.son).map((v, i) => (i ? v - 3 : v)));
  const seen = new Set([sc + ',' + sr]), q = [[sc, sr]];
  const posts = r.ents.filter(e => e.t === 'post');
  for (;;) {
    while (q.length) {
      const [c, row] = q.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [c + dc, row + dr], k = n.join(',');
        if (!seen.has(k) && open(...n)) { seen.add(k); q.push(n); }
      }
    }
    let grew = false;                                // the grappling hook jumps from a hook spot to the landing spot
    for (const po of posts) {
      const [c0, r0, c1, r1] = po.from, k = po.land.join(',');
      let can = false;
      for (let c = c0; c <= c1; c++) for (let row = r0; row <= r1; row++) if (seen.has(c + ',' + row)) can = true;
      if (can && !seen.has(k)) { seen.add(k); q.push(po.land.slice()); grew = true; }
    }
    if (!grew) break;
  }
  return seen;
}

test('both players can reach every exit, and the son can reach what only he can', () => {
  for (const { r } of rooms) {
    const dad = reach(r, 'dad'), son = reach(r, 'son');
    for (const e of r.ents.filter(x => x.t === 'exit')) {
      const [c0, r0, c1, r1] = e.zone;
      for (let c = c0; c <= c1; c++) for (let row = r0; row <= r1; row++) {
        assert.ok(dad.has(c + ',' + row), r.id + ' dad reaches exit ' + c + ',' + row);
        assert.ok(son.has(c + ',' + row), r.id + ' son reaches exit ' + c + ',' + row);
      }
    }
    for (const e of r.ents.filter(x => x.t === 'pickup' || x.t === 'mound' || x.t === 'lever' || x.t === 'npc')) {
      assert.ok(son.has(e.col + ',' + e.row), r.id + ' son reaches ' + e.t + ' ' + (e.id || ''));
    }
  }
});

test('some places really are son-only', () => {
  const nooks = [];
  for (const { r } of rooms) for (const e of r.ents.filter(x => x.t === 'pickup' || x.t === 'plate')) {
    if (!reach(r, 'dad').has(e.col + ',' + e.row)) nooks.push(r.id + ':' + e.id);
  }
  assert.ok(nooks.length >= 3, 'son-only places: ' + nooks.join(', '));
});

test('dialogue lines fit the screen box', () => {
  const s = { flags: { quest: true, bridge: true, flour: true, quest3: true, lantern: true }, inv: { collectibles: ['rolling-pin'] } };
  for (const { r } of rooms) for (const n of r.ents.filter(e => e.t === 'npc')) {
    for (const flags of [{}, s.flags]) {
      const t = n.talk({ flags, inv: s.inv });
      assert.ok(t.lines.length >= 1 && t.lines.length <= 4);
      for (const l of t.lines) assert.ok(l.length <= 130, n.id + ': ' + l);
    }
  }
});

test('goal banners fit across the screen (320 pixels is about 60 characters)', () => {
  const combos = [{}, { quest: true }, { bridge: true }, { bridge2: true }, { quest3: true }, { quest3: true, flour: true }, { lantern: true }, { gate8: true }];
  for (const { r } of rooms) for (const flags of combos) for (const open of [{}, { g1: true, g2: true, gh: true, gx: true, gk: true }]) {
    for (const carry of [false, true]) {
      const g = r.goal({ flags, gateOpen: open, planks: 2, carry });
      assert.ok(g.length <= 56, r.id + ': ' + g);
    }
  }
});

test('intro and hint messages are short enough for the message box', () => {
  for (const { r } of rooms) for (const t of [r.intro, r.hint]) if (t) assert.ok(t.length <= 150, r.id + ': ' + t);
});

test('every hidden room can be found, holds a treasure and has an open way back', () => {
  let n = 0;
  for (const { st, r } of rooms) for (const h of r.ents.filter(e => e.t === 'hidden')) {
    n++;
    const to = st.rooms[h.to];
    assert.ok(to && to.hidden, r.id + ' leads to a hidden room in the same stage');
    assert.ok(h.col === 0 || h.col === COLS - 1, 'the way in is on an edge');
    for (const row of h.rows) assert.ok(!'TW#gC'.includes(r.grid[row][h.col === 0 ? 1 : COLS - 2]), r.id + ' you can stand next to it');
    assert.ok(to.ents.some(e => e.t === 'pickup' && Chapter1.COLLECTIBLES[e.id]), to.id + ' has a collectible');
    assert.ok(to.ents.some(e => e.t === 'exit' && e.to === 'back' && !e.need), to.id + ' the way back is never locked');
  }
  assert.equal(n, 5);
});
