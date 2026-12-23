const test = require('node:test');
const assert = require('node:assert/strict');
const Rooms = require('../src/rooms.js');

const solid = (room, col, row) => ['T', 'W'].includes((room.grid[row] || '')[col] || 'T');
const tileOf = (x, y) => [Math.floor(x / Rooms.TILE), Math.floor((y - Rooms.OY) / Rooms.TILE)];

test('rooms are 20 by 11 tiles and use only known tiles', () => {
  for (const r of [Rooms.A, Rooms.B]) {
    assert.equal(r.grid.length, Rooms.ROWS, r.id);
    for (const row of r.grid) { assert.equal(row.length, Rooms.COLS, r.id); assert.match(row, /^[TW.]+$/); }
  }
});

test('players start on open ground', () => {
  for (const r of [Rooms.A, Rooms.B]) {
    for (const [x, y] of [r.start.dad, r.start.son]) {
      const [c, row] = tileOf(x, y - 3);
      assert.equal(solid(r, c, row), false, r.id + ' start ' + x + ',' + y);
    }
  }
});

test('room A has an open way east and the Fishmonger stands on open ground', () => {
  const A = Rooms.A;
  assert.ok([4, 5, 6].every(row => A.grid[row][Rooms.COLS - 1] === '.'));
  assert.equal(solid(A, A.npc.col, A.npc.row), false);
  assert.equal(solid(A, A.npc.col + 1, A.npc.row), false);
  assert.equal(solid(A, A.npc.col + 2, A.npc.row), false);
});

test('the puzzle can be solved: rock, plate and gate are in one row with a clear path', () => {
  const B = Rooms.B;
  assert.equal(B.rock.row, B.plate.row);
  assert.ok(B.gate.rows.includes(B.plate.row));
  assert.ok(B.rock.col < B.plate.col && B.plate.col < B.gate.col);
  for (let c = B.rock.col; c <= B.plate.col; c++) assert.equal(solid(B, c, B.rock.row), false, 'column ' + c);
  // the gate fills the whole opening in the wall
  const wallRows = [];
  for (let r = 0; r < Rooms.ROWS; r++) if (B.grid[r][B.gate.col] === 'T') wallRows.push(r);
  for (let r = 0; r < Rooms.ROWS; r++) {
    if (!B.gate.rows.includes(r)) assert.equal(B.grid[r][B.gate.col], 'T', 'wall row ' + r);
    else assert.equal(B.grid[r][B.gate.col], '.', 'gate row ' + r);
  }
});

test('the area past the gate is reachable only through the gate', () => {
  const B = Rooms.B;
  assert.ok(B.goalCol > B.gate.col);
  const open = (c, r) => !solid(B, c, r);
  // flood fill from the start without crossing the gate column
  const seen = new Set(); const [sc, sr] = tileOf(B.start.dad[0], B.start.dad[1] - 3);
  const stack = [[sc, sr]];
  while (stack.length) {
    const [c, r] = stack.pop(); const k = c + ',' + r;
    if (seen.has(k) || !open(c, r) || c === B.gate.col) continue;
    seen.add(k);
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  assert.equal(seen.has(B.goalCol + ',' + B.plate.row), false);
  assert.equal(seen.has(B.plate.col + ',' + B.plate.row), true);
});
