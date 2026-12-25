// Chapter One content: the rooms, characters and puzzles of stages 1 to 6 and 8
// (stage 7, the raft run, lives in raft.js). This file is data only; adventure.js runs it.
//
// Tiles:  . grass   T tree (solid)   W water (solid)   g narrow gap (only the son fits)
//         # cave wall (solid)   , cave floor   C chasm (nobody can cross it without the grappling hook)
// Things in a room ("ents") are placed by tile (col, row). See adventure.js for what each type does.
// New this round: slime (patrols from tile a to tile b), secret (a loose stone found by swiping), post (hook anchor),
// rune and mural (a colour-order puzzle).
const Chapter1 = (() => {
  const TILE = 16, OY = 2, COLS = 20, ROWS = 11;
  const px = c => c * TILE + 8, py = r => OY + r * TILE + 14;

  // Build a grid: a filled room with a border, then a function that changes tiles.
  function grid(fill, border, build) {
    const g = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1 ? border : fill)));
    const set = (c, r, ch) => { g[r][c] = ch; };
    const rect = (c0, r0, c1, r1, ch) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] = ch; };
    build({ set, rect });
    return g.map(r => r.join(''));
  }
  const trees = (set, list) => list.forEach(([c, r]) => set(c, r, 'T'));
  const at = (c, r) => ({ dad: [px(c), py(r)], son: [px(c), py(r + 1)] });
  const start = (dc, dr, sc, sr) => ({ dad: [px(dc), py(dr)], son: [px(sc), py(sr)] });

  // ---------------------------------------------------------------- Stage 1
  const s1A = {
    id: 'A', name: 'The Village Riverbank',
    grid: grid('.', 'T', ({ set, rect }) => {
      trees(set, [[5, 1], [14, 1], [11, 3], [5, 7], [3, 9], [14, 9]]);
      rect(19, 4, 19, 6, '.');
    }),
    start: start(2, 5, 3, 6),
    ents: [
      { t: 'shop', col: 7, row: 1 },
      { t: 'slime', id: 'sl0', a: [14, 2], b: [14, 8], speed: 0.3 },
      { t: 'hidden', id: 'hd1', col: 0, rows: [8, 9], to: 'SG', msg: 'Rustle! The leaves part. There is a secret path!' },
      { t: 'npc', id: 'fm', kind: 'fishmonger', name: 'Stinky Fishmonger', col: 9, row: 5, cart: true,
        talk: s => s.flags.quest ? { lines: ['Go east to the old bridge, friends! Both of you, to the edge of the screen.'] } : {
          lines: [
            'Ahoy, neighbors! I am the Stinky Fishmonger, and these are the best fish in the whole village!',
            'But the storm washed out the bridge, and my cart is stuck on this side of the river!',
            'Could you two help me fix it? Head east to the old bridge and see what you can find.',
          ], done: api => { api.flag('quest'); api.toast('New goal: go east to the old bridge!'); },
        } },
      { t: 'exit', zone: [18, 4, 19, 6], to: 'B', need: s => s.flags.quest, msg: 'Talk to the Fishmonger first!' },
    ],
    goal: s => s.flags.quest ? 'Goal: both walk to the right edge' : 'Goal: talk to the Stinky Fishmonger',
    intro: 'Walk up to the Fishmonger and press your ACTION key.',
  };
  const s1B = {
    id: 'B', name: 'The Old Bridge',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(11, 1, 11, 3, 'T'); rect(11, 7, 11, 9, 'T'); rect(16, 1, 19, 9, 'W');
      trees(set, [[3, 2], [3, 8]]);
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'rock', col: 3, row: 5 },
      { t: 'bell', col: 2, row: 9 },
      { t: 'slime', id: 'sl1', a: [5, 2], b: [9, 2], speed: 0.35 },
      { t: 'slime', id: 'sl2', a: [5, 8], b: [5, 3], speed: 0.3 },
      { t: 'plate', id: 'p1', col: 7, row: 5 },
      { t: 'gate', id: 'g1', col: 11, rows: [4, 5, 6], by: ['p1'] },
      { t: 'exit', zone: [12, 4, 15, 6], to: 'C' },
    ],
    goal: s => s.gateOpen.g1 ? 'Goal: both go through the gate' : 'Goal: open the gate to the bridge',
    intro: 'Slimes! Dad swings his sword (ACTION). Son can bonk them to sleep. Dad can push that rock!',
    hint: 'Hint: the plate opens the gate while something stands on it.',
  };
  const s1C = {
    id: 'C', name: 'The Broken Bridge',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(8, 1, 11, 9, 'W'); set(2, 1, 'g'); set(1, 2, 'T'); set(2, 2, 'T');
      trees(set, [[3, 7], [15, 7], [3, 9], [15, 9], [16, 2]]);
    }),
    start: start(2, 5, 2, 4),
    ents: [
      { t: 'pile', col: 4, row: 5 },
      { t: 'build', tiles: [[8, 4], [9, 4], [10, 4], [11, 4], [8, 5], [9, 5], [10, 5], [11, 5], [8, 6], [9, 6], [10, 6], [11, 6]], at: [[6, 4], [6, 5], [6, 6], [7, 4], [7, 5], [7, 6]], need: 'carry', id: 'bridge' },
      { t: 'pickup', id: 'sock', col: 1, row: 1 },
      { t: 'npc', id: 'fm2', kind: 'fishmonger', name: 'Stinky Fishmonger', col: 14, row: 5, cart: true, talk: s => s.flags.bridge ? {
        lines: [
          'You fixed the bridge! My cart can cross at last!',
          'Thank you, thank you! Here, take my fishing net. It scoops up all sorts of things.',
          'Be careful, though. I hear the river has some very grumpy fish.',
        ], done: api => { api.grant('net'); api.helped('fishmonger'); api.complete(); },
      } : { lines: ['Hurry, hurry! There must be planks around somewhere!'] } },
    ],
    goal: s => s.flags.bridge ? 'Goal: cross the bridge and talk to the Fishmonger' : (s.carry ? 'Goal: carry the planks to the river bank' : 'Goal: fix the bridge. Find the planks!'),
    intro: "The bridge is gone! There's a pile of planks on this side.",
  };

  // ---------------------------------------------------------------- Stage 2
  const s2D = {
    id: 'D', name: 'The Plank River',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(7, 1, 9, 9, 'W'); trees(set, [[3, 2], [4, 8], [14, 2], [15, 8], [13, 5]]);
      rect(19, 4, 19, 6, '.');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'crate', col: 8, a: 1, b: 9, speed: 0.022, phase: 0.0 },
      { t: 'crate', col: 8, a: 1, b: 9, speed: 0.018, phase: 0.45, hat: true },
      { t: 'crate', col: 8, a: 1, b: 9, speed: 0.026, phase: 0.75 },
      { t: 'build', tiles: [[7, 4], [8, 4], [9, 4], [7, 5], [8, 5], [9, 5], [7, 6], [8, 6], [9, 6]], at: [[5, 4], [5, 5], [5, 6], [6, 4], [6, 5], [6, 6]], need: 'planks:3', id: 'bridge2' },
      { t: 'exit', zone: [18, 4, 19, 6], to: 'done', need: s => s.flags.bridge2, msg: 'Fix the bridge first!' },
    ],
    goal: s => s.flags.bridge2 ? 'Goal: both cross to the right edge' : 'Goal: scoop up 3 planks (' + (s.planks || 0) + ' of 3)',
    intro: 'Crates are floating by! Stand at the water and press ACTION to scoop one with the net.',
  };

  // ---------------------------------------------------------------- Stage 3
  const s3E = {
    id: 'E', name: "The Baker's Storehouse",
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(10, 1, 10, 9, 'T'); rect(10, 4, 10, 6, '.');
      set(17, 1, 'g'); set(18, 1, '.'); set(18, 2, 'T'); set(17, 2, '.');
      trees(set, [[3, 3], [3, 8], [6, 9], [13, 8], [15, 3]]);
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'npc', id: 'baker', kind: 'baker', name: 'Baker', col: 5, row: 5, talk: s => {
        if (s.flags.flour) {
          const l = ['My flour! You two are wonderful.', 'Take this shovel, it is perfect for digging.', "Wasn't there a dirt mound by the old bridge? I bet something is buried there!"];
          if (s.inv.collectibles.includes('rolling-pin')) l.splice(1, 0, 'And you found my rolling pin! Hooray!');
          return { lines: l, done: api => { api.grant('shovel'); api.helped('baker'); api.complete(); } };
        }
        if (s.flags.quest3) return { lines: ['The lever opens the storehouse door, but only for a few seconds! Flour is at the far end.'] };
        return { lines: [
          'Oh, thank goodness! I am the Baker. My flour is locked in the storehouse, and the storm broke the door.',
          'The lever opens it, but only for a few seconds! Can you fetch my flour sack?',
          'Little one, I lost my rolling pin in there too. Maybe you can squeeze into a tiny spot?',
        ], done: api => { api.flag('quest3'); } };
      } },
      { t: 'lever', id: 'l1', col: 7, row: 2, gate: 'g2', secs: 6 },
      { t: 'lever', id: 'l2', col: 13, row: 2, gate: 'g2', secs: 6 },
      { t: 'gate', id: 'g2', col: 10, rows: [4, 5, 6], by: [] },
      { t: 'pickup', id: 'flour', col: 17, row: 5, flag: 'flour', label: 'a sack of flour' },
      { t: 'pickup', id: 'rolling-pin', col: 18, row: 1 },
    ],
    goal: s => s.flags.flour ? 'Goal: bring the flour back to the Baker' : (s.flags.quest3 ? 'Goal: open the door and get the flour' : 'Goal: talk to the Baker'),
    intro: 'Talk to the Baker, then press ACTION by a lever to open the door.',
  };

  // ---------------------------------------------------------------- Stage 4
  const s4F = {
    id: 'F', name: 'The Old Bridge Meadow',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(16, 1, 19, 3, 'W'); rect(16, 7, 19, 9, 'W'); trees(set, [[3, 2], [3, 8], [7, 8], [12, 2], [12, 9], [10, 5]]);
      rect(19, 4, 19, 6, '.');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'hidden', id: 'hd4', col: 0, rows: [1, 2], to: 'GB', msg: 'Creak! A little door was hiding in the trees!' },
      { t: 'mound', id: 'm1', col: 5, row: 3, real: true },
      { t: 'mound', id: 'm2', col: 5, row: 8, joke: 'Just a worm. Wiggle wiggle!' },
      { t: 'mound', id: 'm3', col: 8, row: 6, joke: 'Only a rubber boot. Squelch.' },
      { t: 'secret', id: 's4', col: 2, row: 9, msg: 'Click! The loose stone was a hidden switch. Something shiny popped out!' },
      { t: 'pickup', id: 'golden-fish', col: 1, row: 8, hidden: 's4' },
      { t: 'npc', id: 'fm3', kind: 'fishmonger', name: 'Stinky Fishmonger', col: 14, row: 3, cart: false, talk: s => ({
        lines: s.flags.lantern ? ['An old lantern! That might light up the dark cave past the water.', 'My grandpa said a loose stone by the south trees hides a golden fish. Swipe at things that glint!'] : ['The storm buried all kinds of things! Try the shovel on the sparkly spots. The little one is the best digger.'],
      }) },
      { t: 'exit', zone: [18, 4, 19, 6], to: 'L', need: s => s.flags.lantern, msg: 'Dig up the sparkly spot first!' },
    ],
    goal: s => s.flags.lantern ? 'Goal: head to the cave (right edge)' : 'Goal: dig the sparkly mound (Son: ACTION)',
    intro: 'Back at the old bridge meadow. Something sparkles in the dirt!',
  };


  // ---------------------------------------------------------------- Stage 4, second room (the locked shed)
  const s4L = {
    id: 'L', name: 'The Locked Shed',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(13, 1, 13, 9, 'T'); rect(13, 4, 13, 6, '.'); rect(19, 4, 19, 6, '.');
      trees(set, [[3, 2], [3, 8], [9, 9], [16, 2], [16, 8]]);
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'mound', id: 'mk', col: 5, row: 3, real: true, key: true },
      { t: 'mound', id: 'mj1', col: 5, row: 8, joke: 'Just a worm. It waves at you.' },
      { t: 'mound', id: 'mj2', col: 8, row: 6, joke: 'A very old teaspoon. Fancy!' },
      { t: 'slime', id: 'sl4', a: [10, 2], b: [10, 8], speed: 0.3 },
      { t: 'door', id: 'shed', col: 13, rows: [4, 5, 6] },
      { t: 'pickup', id: 'old-compass', col: 16, row: 5 },
      { t: 'exit', zone: [17, 4, 18, 6], to: 'done', need: s => s.flags.shed, msg: 'The shed door is locked. Find a key!' },
    ],
    goal: s => s.flags.shed ? 'Goal: both go through the shed door' : ((s.keys || 0) > 0 ? 'Goal: take the key to the locked door' : 'Goal: dig for a key (Son: ACTION)'),
    intro: 'A locked door! Keys are buried nearby. Son digs, then ACTION at the door with the key.',
    hint: 'Hint: the little one digs the sparkly mounds. One of them hides a key.',
  };

  // ---------------------------------------------------------------- Stage 5 (dark cave)
  const s5G = {
    id: 'G', name: 'The Dark Cave', dark: 40,
    grid: grid(',', '#', ({ set, rect }) => {
      rect(1, 3, 4, 3, '#'); set(2, 3, 'g');                   // the chamber only the son can reach
      rect(5, 1, 5, 3, '#');
      rect(9, 1, 9, 9, '#'); rect(9, 5, 9, 7, ',');
      rect(17, 1, 17, 9, '#'); rect(17, 5, 17, 7, ',');
      set(13, 2, '#'); set(13, 8, '#'); set(7, 8, '#');
      rect(18, 4, 18, 8, ',');
    }),
    start: start(2, 6, 3, 6),
    ents: [
      { t: 'hidden', id: 'hd5', col: 0, rows: [8, 9], to: 'GG', msg: 'Crumble! The cracked wall falls away. Something glitters inside!' },
      { t: 'plate', id: 'p1', col: 2, row: 1, latch: true },
      { t: 'pickup', id: 'potato-rock', col: 4, row: 1 },
      { t: 'pickup', id: 'hook', tool: 'hook', col: 2, row: 2, msg: 'A chest! A grappling hook! Son: press ACTION by a glowing post to zip across. The rope stays for Dad.' },
      { t: 'gate', id: 'g1', col: 9, rows: [5, 6, 7], by: ['p1'], latch: true },
      { t: 'rock', col: 11, row: 6 },
      { t: 'bell', col: 11, row: 2 },
      { t: 'plate', id: 'p2', col: 15, row: 6, latch: true },
      { t: 'gate', id: 'g2', col: 17, rows: [5, 6, 7], by: ['p2'], latch: true },
      { t: 'exit', zone: [18, 5, 18, 7], to: 'J' },
    ],
    goal: s => !s.gateOpen.g1 ? 'Goal: Son squeezes through the gap to the plate' : (!s.gateOpen.g2 ? 'Goal: Dad pushes the rock onto the far plate' : 'Goal: both go through the second gate'),
    intro: 'Your lantern lights the way. There is a tiny gap in the wall. Only the little one fits!',
    hint: 'Hint: the son can squeeze through the narrow gap. Dad can push the rock.',
  };


  // ---------------------------------------------------------------- Stage 5, second room (the chasm)
  const s5J = {
    id: 'J', name: 'The Chasm', dark: 100,
    grid: grid(',', '#', ({ set, rect }) => {
      rect(6, 1, 7, 9, 'C'); rect(12, 1, 13, 9, 'C');
      rect(16, 1, 16, 9, '#'); rect(16, 4, 16, 6, ',');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'post', col: 8, row: 5, from: [4, 3, 5, 7], land: [9, 5], home: [5, 5], back: [8, 3, 9, 7] },
      { t: 'post', col: 14, row: 5, from: [10, 3, 11, 7], land: [15, 5], home: [11, 5], back: [14, 3, 15, 7] },
      { t: 'plate', id: 'px', col: 10, row: 2, latch: true },
      { t: 'gate', id: 'gx', col: 16, rows: [4, 5, 6], by: ['px'], latch: true },
      { t: 'slime', id: 'sj1', a: [8, 7], b: [11, 7], speed: 0.35, purple: true },
      { t: 'slime', id: 'sj2', a: [15, 1], b: [15, 3], speed: 0.3, purple: true },
      { t: 'secret', id: 's5', col: 10, row: 9, msg: 'Crack! A loose rock was a hidden switch. A crystal glows!' },
      { t: 'pickup', id: 'glow-crystal', col: 11, row: 9, hidden: 's5' },
      { t: 'exit', zone: [17, 4, 18, 6], to: 'M' },
    ],
    goal: s => s.gateOpen.gx ? 'Goal: hook across, then both go through the door' : 'Goal: hook across the gaps and step on the plate',
    intro: 'A deep chasm! Son throws the hook at a glowing post. The rope stays tied for Dad too!',
    hint: 'Hint: press ACTION at either end of a tied rope to cross. It works both ways.',
  };


  // ---------------------------------------------------------------- Stage 5, third room (push and pull blocks)
  const s5M = {
    id: 'M', name: 'The Block Hall',
    grid: grid(',', '#', ({ set, rect }) => {
      rect(8, 1, 8, 9, '#'); rect(8, 4, 8, 6, ',');
      rect(15, 1, 15, 9, '#'); rect(15, 4, 15, 6, ',');
      set(11, 3, '#'); set(11, 7, '#');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'bell', col: 3, row: 2 },
      { t: 'bell', col: 10, row: 2 },
      { t: 'block', id: 'bA', col: 5, row: 5, who: 'dad' },
      { t: 'block', id: 'bB', col: 14, row: 9, who: 'any' },
      { t: 'plate', id: 'pa', col: 12, row: 5, latch: true },
      { t: 'plate', id: 'pb', col: 14, row: 2, latch: true },
      { t: 'slime', id: 'sm1', a: [10, 8], b: [13, 8], speed: 0.3, purple: true },
      { t: 'gate', id: 'gm', col: 15, rows: [4, 5, 6], by: ['pa', 'pb'], mode: 'blocks', latch: true },
      { t: 'exit', zone: [16, 4, 18, 6], to: 'done' },
    ],
    goal: s => s.gateOpen.gm ? 'Goal: both go through the door' : 'Goal: put a block on each plate (hold ACTION)',
    intro: 'Blocks! HOLD ACTION next to one to grab it. Walk to push or pull. Cover both plates!',
    hint: 'Hint: the stone block is Dad\'s. The wooden box is stuck in a corner: pull it out.',
  };

  // ---------------------------------------------------------------- Stage 6 (hidden tunnel)
  const s6H = {
    id: 'H', name: 'The Hidden Tunnel', dark: 44,
    grid: grid(',', '#', ({ set, rect }) => {
      rect(10, 1, 10, 9, '#'); rect(10, 4, 10, 6, ',');
      set(6, 4, '#'); set(6, 6, '#'); set(14, 3, '#'); set(14, 7, '#');
    }),
    start: start(7, 5, 7, 6),
    ents: [
      { t: 'plate', id: 'tp1', col: 3, row: 2, twin: true },
      { t: 'plate', id: 'tp2', col: 3, row: 8, twin: true },
      { t: 'gate', id: 'gh', col: 10, rows: [4, 5, 6], by: ['tp1', 'tp2'], mode: 'all', latch: true },
      { t: 'exit', zone: [17, 4, 18, 6], to: 'K' },
    ],
    goal: s => s.gateOpen.gh ? 'Goal: both go through the hidden door' : 'Goal: stand on both plates at the same time',
    intro: 'A wall with strange marks. Two plates, two heroes!',
    hint: 'Hint: one of you on each plate, both at the same time.',
  };


  const s6K = {
    id: 'K', name: 'The Rune Hall', dark: 100,
    grid: grid(',', '#', ({ set, rect }) => {
      rect(13, 1, 13, 9, '#'); rect(13, 4, 13, 6, ',');
      set(8, 2, '#'); set(8, 8, '#'); set(11, 3, '#'); set(11, 7, '#');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'mural', col: 8, row: 1, order: ['red', 'green', 'blue'], gate: 'gk' },
      { t: 'rune', id: 'r1', color: 'blue', col: 10, row: 9 },
      { t: 'rune', id: 'r2', color: 'red', col: 6, row: 9 },
      { t: 'rune', id: 'r3', color: 'green', col: 12, row: 1 },
      { t: 'slime', id: 'sk1', a: [5, 4], b: [11, 4], speed: 0.4, purple: true },
      { t: 'slime', id: 'sk2', a: [11, 6], b: [5, 6], speed: 0.4, purple: true },
      { t: 'gate', id: 'gk', col: 13, rows: [4, 5, 6], by: [], latch: true },
      { t: 'exit', zone: [15, 4, 18, 6], to: 'N' },
    ],
    goal: s => s.gateOpen.gk ? 'Goal: both go through the stone door' : 'Goal: press the runes in the order of the picture',
    intro: 'A picture of three colours is on the wall. Press the glowing runes in that order!',
    hint: 'Hint: watch out for slimes, and look at the picture again.',
  };


  const s6N = {
    id: 'N', name: "The Slime King's Lair", dark: 110,
    grid: grid(',', '#', ({ set, rect }) => {
      set(7, 3, '#'); set(7, 7, '#'); set(11, 2, '#'); set(11, 8, '#');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'boss', id: 'king', kind: 'king', name: 'Slime King', a: [5, 5], b: [14, 5], hp: 3, speed: 0.4, flag: 'kingDown', reward: 'slime-crown' },
      { t: 'exit', zone: [17, 4, 18, 6], to: 'done', need: s => s.flags.kingDown, msg: 'The Slime King blocks the way!' },
    ],
    goal: s => s.flags.kingDown ? 'Goal: both walk to the right edge' : 'Goal: Son bonks the king, then Dad swings!',
    intro: 'The Slime King! Son: bonk him to make him dizzy. Then Dad: swing your sword!',
    hint: 'Hint: when a red circle shows, step out of it. It lands after two seconds.',
  };

  const s8P = {
    id: 'P', name: 'The Crab on the Road',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(1, 1, 18, 1, 'W'); rect(1, 9, 18, 9, 'W'); rect(19, 4, 19, 6, '.');
      set(7, 3, 'T'); set(7, 7, 'T'); set(11, 3, 'T'); set(11, 7, 'T');
    }),
    start: start(2, 5, 2, 6),
    ents: [
      { t: 'boss', id: 'crab', kind: 'crab', name: 'Giant Crab', a: [5, 5], b: [14, 5], hp: 3, speed: 0.5, flag: 'crabDown' },
      { t: 'exit', zone: [18, 4, 19, 6], to: 'I', need: s => s.flags.crabDown, msg: 'A giant crab blocks the road!' },
    ],
    goal: s => s.flags.crabDown ? 'Goal: both walk to the right edge' : 'Goal: Son bonks the crab, then Dad swings!',
    intro: 'A giant crab on the road to the village! Same trick: Son bonks, Dad swings.',
    hint: 'Hint: watch for the red circle. It always gives you two seconds.',
  };

  // ---------------------------------------------------------------- Stage 8
  const s8I = {
    id: 'I', name: 'The Village Gate',
    grid: grid('.', 'T', ({ set, rect }) => {
      rect(14, 1, 14, 9, 'T'); rect(14, 3, 14, 7, '.');
      trees(set, [[3, 2], [3, 8], [8, 2], [8, 9], [17, 2], [17, 8]]);
    }),
    start: start(10, 5, 10, 6),
    ents: [
      { t: 'npc', id: 'fm4', kind: 'fishmonger', name: 'Stinky Fishmonger', col: 5, row: 4, cart: false,
        mark: s => s.inv.collectibles.includes('fishing-hat') && !s.flags.hatBack && !(s.inv.quests || []).includes('lost-things'),
        talk: s => {
          if (s.inv.collectibles.includes('fishing-hat') && !s.flags.hatBack) return { lines: ["My grandfather's hat! You found it! I thought it was lost forever.", 'Thank you, friends! The Baker lost something in the storm too.'], done: api => { api.flag('hatBack'); api.toast("Side quest: Grandpa's hat is home!"); if (api.flagged('pinBack')) { api.collect('village-medal'); api.questDone('lost-things'); api.toast('Side quest complete! You got the Village Medal!', 300); } } };
          if (s.flags.hatBack || (s.inv.quests || []).includes('lost-things')) return { lines: ['Thank you again for finding my grandfather\'s hat!'] };
          return { lines: ['The whole village is cheering! Pull the great gate open together, friends!', "Side quest: the storm washed things away. I miss my grandfather's hat. Look for one while you explore!"] };
        } },
      { t: 'npc', id: 'baker2', kind: 'baker', name: 'Baker', col: 6, row: 7, cart: false,
        mark: s => s.inv.collectibles.includes('rolling-pin') && !s.flags.pinBack && !(s.inv.quests || []).includes('lost-things'),
        talk: s => {
          if (s.inv.collectibles.includes('rolling-pin') && !s.flags.pinBack) return { lines: ['My rolling pin! Oh, bless you both! The bread will be perfect now.', 'The Fishmonger is missing something too, you know.'], done: api => { api.flag('pinBack'); api.toast('Side quest: the rolling pin is home!'); if (api.flagged('hatBack')) { api.collect('village-medal'); api.questDone('lost-things'); api.toast('Side quest complete! You got the Village Medal!', 300); } } };
          if (s.flags.pinBack || (s.inv.quests || []).includes('lost-things')) return { lines: ['Thank you again for my rolling pin!'] };
          return { lines: ['Bread for everyone! Stand by the gate and both press ACTION at the same time!', 'Side quest: I lost my rolling pin in the storm. Dig and squeeze around for it!'] };
        } },
      { t: 'tug', id: 'gate8', col: 14, rows: [3, 4, 5, 6, 7], at: [[12, 4], [12, 5], [12, 6], [13, 4], [13, 5], [13, 6]] },
      { t: 'exit', zone: [15, 3, 18, 7], to: 'finish' },
    ],
    goal: s => s.flags.gate8 ? 'Goal: walk through the village gate' : 'Goal: pull the gate! Both press ACTION together',
    intro: 'The village gate! It is big and heavy. You will need to pull it together.',
  };

  // ---------------------------------------------------------------- hidden rooms
  // Swipe at a suspicious spot on an edge to open one. The way back is always open, and the room you left stays as it was.
  const hiddenRoom = (id, name, fill, border, extra, item, itemCol, itemRow, build) => Object.assign({
    id, name, hidden: true,
    grid: grid(fill, border, g => { g.rect(19, 4, 19, 6, fill); build(g); }),
    start: start(16, 5, 16, 6),
    ents: [
      { t: 'pickup', id: item, col: itemCol, row: itemRow },
      { t: 'exit', zone: [18, 4, 19, 6], to: 'back' },
    ],
    goal: s => s.inv && s.inv.collectibles.includes(item) ? 'Goal: both head back (right edge)' : 'Goal: a secret room! Look around',
  }, extra);
  const sSG = hiddenRoom('SG', 'The Secret Garden', '.', 'T', { music: 'garden', glitter: [[4, 2], [12, 8], [14, 3], [7, 7]], intro: 'A secret garden! Nobody has been here in ages.' },
    'bottle-message', 8, 5, ({ set, rect }) => { rect(3, 4, 5, 6, 'W'); trees(set, [[3, 2], [10, 2], [11, 8], [15, 8], [6, 9]]); });
  const sGB = hiddenRoom('GB', "The Gnome's Burrow", ',', '#', { music: 'garden', glitter: [[6, 3], [13, 7]], intro: "A tiny burrow. A gnome lives here, but they're out for lunch." },
    'wind-up-frog', 4, 5, ({ set, rect }) => { rect(1, 1, 2, 3, '#'); rect(1, 7, 2, 9, '#'); set(8, 3, '#'); set(8, 7, '#'); set(12, 2, '#'); set(12, 8, '#'); });
  const sGG = hiddenRoom('GG', 'The Glittering Grotto', ',', '#', { dark: 100, music: 'garden', glitter: [[3, 2], [5, 8], [9, 1], [12, 9], [15, 2], [7, 4], [11, 6]], intro: 'A glittering grotto! The crystals twinkle all around you.' },
    'singing-shell', 4, 5, ({ set, rect }) => { rect(7, 1, 9, 2, 'W'); rect(9, 8, 11, 9, 'W'); set(13, 3, '#'); set(13, 7, '#'); });

  const stages = {
    1: { name: "Fishmonger's Bridge", start: 'A', checkpoint: 'B', cpFlags: { quest: true }, rooms: { A: s1A, B: s1B, C: s1C, SG: sSG } },
    2: { name: 'Net Fishing', start: 'D', rooms: { D: s2D } },
    3: { name: "The Baker's Flour", start: 'E', rooms: { E: s3E } },
    4: { name: 'Digging', start: 'F', rooms: { F: s4F, L: s4L, GB: sGB } },
    5: { name: 'The Cave', start: 'G', rooms: { G: s5G, J: s5J, M: s5M, GG: sGG } },
    6: { name: 'The Hidden Tunnel', start: 'H', rooms: { H: s6H, K: s6K, N: s6N } },
    8: { name: 'The Village Gate', start: 'P', rooms: { P: s8P, I: s8I } },
  };

  // What each collectible is, with its silly description (shown on the collectibles page).
  const COLLECTIBLES = {
    'sock': { name: 'A lonely sock', text: 'It has been lost since the storm. Its partner is probably a fish now.' },
    'duck': { name: 'Rubber duck with a tiny crown', text: 'Its name is King Quackers the Third. It does not squeak. It rules.' },
    'potato-rock': { name: 'A rock that looks like a potato', text: 'Is it a rock? Is it a potato? The cave will never tell.' },
    'fishing-hat': { name: "The fishmonger's grandfather's hat", text: 'It smells like a thousand fish. Grandpa wore it with pride.' },
    'rolling-pin': { name: "The baker's lost rolling pin", text: 'It has been missing for years. Several loaves are very relieved.' },
    'golden-fish': { name: 'Goldie the golden fish', text: 'Solid gold and very smug. It has never once been in a river.' },
    'old-compass': { name: 'A compass that points to snacks', text: 'It never points north. It always points at the nearest cookie.' },
    'village-medal': { name: 'The Village Medal', text: 'Awarded to two heroes who brought everyone their lost things.' },
    'slime-crown': { name: "The Slime King's crown", text: 'A little sticky, very shiny. It fits the rubber duck perfectly.' },
    'glow-crystal': { name: 'A crystal that glows when you sing', text: 'It does not actually glow when you sing. But try it anyway.' },
    'bottle-message': { name: 'A message in a bottle', text: 'It says: "If you find this, you are very good at finding things."' },
    'wind-up-frog': { name: 'A wind-up frog', text: 'Wind it up and it hops twice, then pretends to be asleep.' },
    'singing-shell': { name: 'A shell that hums', text: 'Hold it to your ear. It hums a song the fish made up.' },
  };

  return { TILE, OY, COLS, ROWS, px, py, grid, stages, COLLECTIBLES };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Chapter1;
