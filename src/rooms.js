// Stage 1 rooms, as plain data. Each row is 20 tiles of 16 pixels (a 320 by 176 room).
//   T = tree (solid)   W = water (solid)   . = grass
// The fishmonger, rock, plate and gate are placed in tile coordinates (column, row).
const Rooms = (() => {
  const A = {
    id: 'A',
    name: 'The Village Riverbank',
    grid: [
      'TTTTTTTTTTTTTTTTTTTT',
      'T....T........T...TT',
      'T..................T',
      'T..........T.......T',
      'T...................',
      'T...................',
      'T...................',
      'T....T.............T',
      'T..................T',
      'T..T..........T...TT',
      'TTTTTTTTTTTTTTTTTTTT',
    ],
    npc: { col: 9, row: 5 },          // the Stinky Fishmonger; his cart is just to the right
    start: { dad: [40, 90], son: [60, 100] },
  };
  const B = {
    id: 'B',
    name: 'The Old Bridge',
    grid: [
      'TTTTTTTTTTTTTTTTTTTT',
      'T..........T....WWWW',
      'T..T.......T....WWWW',
      'T..........T....WWWW',
      'T...............WWWW',
      'T...............WWWW',
      'T...............WWWW',
      'T..........T....WWWW',
      'T..T.......T....WWWW',
      'T..........T....WWWW',
      'TTTTTTTTTTTTTTTTTTTT',
    ],
    rock: { col: 3, row: 5 },         // heavy: only Dad can push it
    plate: { col: 7, row: 5 },
    gate: { col: 11, rows: [4, 5, 6] },
    goalCol: 12,                      // both players east of this column solves the puzzle
    start: { dad: [30, 84], son: [30, 112] },
  };
  return { A, B, COLS: 20, ROWS: 11, TILE: 16, OY: 2 };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Rooms;
