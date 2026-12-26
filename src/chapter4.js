// Chapter Four content: the pharaoh's mystery (stages 20 to 28). Data only; adventure.js runs it, and the
// puzzle pieces (sunbeams, rings, scales, channels...) are in puzzles.js.
// The river at home has run dry: Pharaoh Zahur's old spell is drinking it until somebody outsmarts him.
(() => {
  const C = typeof Chapter1 !== 'undefined' ? Chapter1 : require('./chapter1.js');
  const { COLS, ROWS, px, py, grid } = C;
  const start = (dc, dr, sc, sr) => ({ dad: [px(dc), py(dr)], son: [px(sc), py(sr)] });
  const keys = who => (typeof Options !== 'undefined' ? Options.controls(who) : { actName: 'ACTION', modeName: 'ENTER' });
  const count = (s, list) => list.filter(k => s.flags[k]).length;
  const has = (s, t) => !!(s.inv && s.inv.tools && s.inv.tools.includes(t));
  const doorway = g => g.rect(COLS - 1, 4, COLS - 1, 6, '.');
  const divider = (g, col) => { g.rect(col, 1, col, ROWS - 2, '#'); g.rect(col, 4, col, 6, '.'); };
  const room = (id, name, theme, build, ents, extra) => Object.assign({
    id, name, theme, start: start(2, 5, 2, 6), ents,
    grid: grid('.', theme === 'desert' ? 'T' : '#', g => build(g)),
  }, extra);
  const seal = (id, needs, msg, col) => ({ t: 'seal', id, col: col || 16, rows: [4, 5, 6], needs, msg });
  const exit = (to, need, msg) => ({ t: 'exit', zone: [18, 4, 19, 6], to, need, msg });
  const painting = (n, col, row, words) => ({ t: 'painting', n, col, row, text: 'Wall painting ' + n + ' of 4: ' + words });

  // ---------------------------------------------------------------- Stage 20: Palm Hollow
  const BELLS = ['bellDig', 'bellGap', 'bellSnow'];
  const h1 = room('H1', 'Palm Hollow', 'desert', g => {
    doorway(g);
    g.rect(16, 1, 18, 2, '#'); g.set(16, 1, 'g'); g.set(17, 1, '.'); g.set(18, 1, '.');   // a nook only the son fits
  }, [
    { t: 'shop', col: 2, row: 1 },
    { t: 'landmark', look: 'palm', col: 6, row: 1 }, { t: 'landmark', look: 'palm', col: 13, row: 1 },
    { t: 'npc', id: 'beetle', kind: 'beetle', name: 'Golden Beetle', col: 4, row: 4, talk: () => ({ lines: ['Bzz! Your river ran dry because Pharaoh Zahur\'s old spell is drinking it.', 'Only someone cleverer than him can stop it. His pyramid is out in the dunes.', 'Get the Sun Mirror from Baba Tuk first. Bzz!'] }) },
    { t: 'npc', id: 'tuk0', kind: 'tuk', name: 'Baba Tuk', col: 9, row: 2,
      talk: s => ({ lines: has(s, 'mirror') ? ['Take good care of my mirror. Zizi is waiting out in the dunes.'] : s.flags.statues ? ['The chest is open! Go on, take it.'] : ['*yawn* The Sun Mirror is in my chest. The lid only opens when my three cats face the right way.', 'Look at the picture by the well. Dad turns the big cat, the little one turns the small cats.'] }) },
    { t: 'landmark', look: 'well', col: 10, row: 5 },
    { t: 'wanted', col: 9, row: 3, arrows: [1, 2, 3] },
    { t: 'turner', id: 'catA', look: 'cat', who: 'son', col: 7, row: 7, start: 0, want: 1, group: 'statues' },
    { t: 'turner', id: 'catB', look: 'cat', who: 'dad', col: 10, row: 8, start: 0, want: 2, group: 'statues' },
    { t: 'turner', id: 'catC', look: 'cat', who: 'son', col: 13, row: 7, start: 1, want: 3, group: 'statues' },
    { t: 'match', id: 'statues', of: ['catA', 'catB', 'catC'], msg: 'CLICK! All three cats face right. Baba Tuk\'s chest pops open!' },
    { t: 'pickup', id: 'mirror', tool: 'mirror', hidden: 'statues', col: 13, row: 3, msg: 'THE SUN MIRROR! Son: stand in a shaft of light to send a sunbeam.' },
    { t: 'npc', id: 'mews0', kind: 'mews', name: 'Mews', col: 5, row: 8,
      mark: s => count(s, BELLS) === 3 && !s.flags.mewsDone,
      talk: s => {
        if (count(s, BELLS) === 3 && !s.flags.mewsDone) return { lines: ['My three golden bells! I knew you were clever. Not as clever as ME.', 'Here, have my cat whistle. Only cats can hear it. You are not cats.'], done: api => { api.flag('mewsDone'); api.questDone('mews-bells'); api.helped('mews'); api.collect('cat-whistle'); api.toast('Side quest done: the three golden bells!', 300); } };
        return { lines: s.flags.mewsDone ? ['Jingle. I look magnificent.'] : ['I have lost three golden bells. ' + count(s, BELLS) + ' of 3 found.', 'One is buried, one fell somewhere tiny, and one is stuck to a hanging gong.'] };
      } },
    { t: 'mound', id: 'mBell', col: 16, row: 8, real: true, gives: 'bellDig', found: 'Son dug up a little golden bell!' },
    { t: 'pickup', id: 'bell-gap', flag: 'bellGap', col: 18, row: 1, msg: 'A little golden bell!' },
    { t: 'drift', col: 3, row: 7 },
    { t: 'target', id: 'tgG', col: 17, row: 3 },
    { t: 'pickup', id: 'bell-snow', flag: 'bellSnow', hidden: 'tgG', col: 15, row: 3, msg: 'DING! The third golden bell drops down!' },
    exit('done', s => has(s, 'mirror'), 'Not yet! You need the Sun Mirror. Turn the three cats to open the chest.'),
  ], {
    goal: s => has(s, 'mirror') ? 'Goal: both walk to the right edge' : s.flags.statues ? 'Goal: take the Sun Mirror' : 'Goal: turn the cats to match the arrows',
    intro: 'Palm Hollow! Captain Frosty lent you a bucket of snow that never melts.',
    hint: 'Hint: the yellow arrows show which way each cat should look, left to right.',
  });

  // ---------------------------------------------------------------- Stage 21: the Lost Dunes
  // Three ways on from every screen. The right one is always the same, and the clues never name a direction.
  const DUNE_CLUES = [
    ['clue1', 'Zizi: "Start where the thirsty things grow."'],
    ['clue2', 'Baba Tuk: "Turn right at the camel that never moves."'],
    ['clue3', 'Mews: "Go past the thing with teeth that never eats."'],
    ['clue4', 'Tablet: "Walk the way the tall stone\'s shadow points."'],
    ['seenTrue', 'Only the real pyramid shows in the Sun Mirror.'],
  ];
  const ZONES = { left: [0, 4, 0, 6], ahead: [8, 0, 11, 0], right: [19, 4, 19, 6] };
  const MARKS = { left: [2, 3], ahead: [7, 2], right: [17, 3] };
  function dune(n, right, looks, ents, extra) {
    const ways = Object.keys(ZONES).map(way => ({ t: 'exit', zone: ZONES[way], to: way !== right ? 'D1' : n < 5 ? 'D' + (n + 1) : 'done', wrong: way !== right }));
    if (n === 5) { const good = ways.find(w => !w.wrong); good.need = s => s.flags.seenTrue; good.msg = 'Three pyramids! Which is real? Son: look with the Sun Mirror first.'; }
    const marks = Object.keys(MARKS).map((way, i) => ({ t: 'landmark', look: looks[i], col: MARKS[way][0], row: MARKS[way][1], fake: n === 5 && way !== right }));
    return room('D' + n, 'The Lost Dunes', 'desert', g => { g.rect(0, 4, 0, 6, '.'); g.rect(8, 0, 11, 0, '.'); g.rect(19, 4, 19, 6, '.'); g.rect(8, 10, 11, 10, '.'); }, [...marks, ...ents, ...ways], Object.assign({
      start: start(9, 8, 10, 8),
      goal: () => 'Lost Dunes, turn ' + n + ' of 5: left, ahead or right?',
    }, extra));
  }
  const clue = (flag, text) => ({ lines: [text, 'You can read your clues again from the pause menu.'], done: api => { api.flag(flag); } });
  const dunes = {
    D1: dune(1, 'left', ['cactus', 'bush', 'bones'], [
      { t: 'npc', id: 'zizi', kind: 'zizi', name: 'Zizi', col: 13, row: 7, mark: s => !s.flags.clue1,
        talk: () => clue('clue1', 'My map says: "Start where the thirsty things grow." Wrong turns blow you back to me!') },
    ], { intro: 'The dunes all look the same... Talk to Zizi before you pick a way.', hintLost: 'Mews whispers: "Which of these plants is full of water?"' }),
    D2: dune(2, 'right', ['rock', 'spike', 'camel'], [
      { t: 'npc', id: 'tuk1', kind: 'tuk', name: 'Baba Tuk', col: 6, row: 7, mark: s => !s.flags.clue2,
        talk: () => clue('clue2', '*snore* ...turn right... at the camel that never moves... *snore*') },
    ], { hintLost: 'Mews whispers: "One of those rocks is shaped like somebody with a long neck."' }),
    D3: dune(3, 'ahead', ['pot', 'comb', 'bones'], [
      { t: 'npc', id: 'mews1', kind: 'mews', name: 'Mews', col: 6, row: 7, mark: s => !s.flags.clue3,
        talk: () => clue('clue3', 'Listen well: "Go past the thing with teeth that never eats." I am very wise.') },
    ], { hintLost: 'Mews sighs: "You use it on your hair, silly."' }),
    D4: dune(4, 'left', ['rock', 'rock', 'rock'], [
      { t: 'landmark', look: 'tallstone', col: 10, row: 5, shadow: [-1, 0], say: 'A tall stone. Its long shadow points one way...' },
      { t: 'mound', id: 'mTab', col: 5, row: 8, real: true, gives: 'clue4', found: 'A stone tablet! "Walk the way the tall stone\'s shadow points."' },
    ], { intro: 'Something flat and hard is buried near your feet. Son: dig at the sparkle!', hintLost: 'Mews whispers: "Look at the dark shape on the sand by the tall stone."' }),
    D5: dune(5, 'right', ['pyramid', 'pyramid', 'pyramid'], [
      { t: 'sunspot', id: 'spD', col: 10, row: 6, reveals: 'seenTrue', msg: 'The mirror flashes! Two pyramids were only mirages. Head for the real one!' },
    ], { intro: 'Three pyramids? Surely there is only one. Son: stand in the light with your mirror.', hintLost: 'Mews whispers: "Stand in the sunbeam first. Mirages hate mirrors."' }),
  };

  // ---------------------------------------------------------------- Stage 22: the Ring Door
  const RINGS = ['ringOut', 'ringMid', 'ringIn'], CLUES = ['clueOuter', 'clueMiddle', 'clueInner'];
  const r1 = room('R1', 'The Ring Door', 'tomb', g => {
    doorway(g); divider(g, 16);
    g.rect(6, 1, 10, 3, '#');                                        // the great ring door picture
    g.rect(1, 7, 3, 7, '#'); g.set(3, 8, '#'); g.set(3, 9, 'g');     // the nook with the inner crank
    g.rect(3, 1, 3, 3, '#'); g.set(3, 2, '.'); g.rect(1, 3, 2, 3, '#');   // a corner hidden behind dry vines
    g.rect(13, 1, 13, 3, 'C'); g.rect(13, 4, 15, 4, 'C');            // a ledge across a gap
  }, [
    { t: 'rings', wc: 7, wr: 2, ids: RINGS, clues: CLUES, want: [0, 1, 2] },
    { t: 'turner', id: 'ringOut', look: 'ring', who: 'dad', col: 6, row: 6, start: 2, want: 0, group: 'ringsDone', linked: 'ringMid' },
    { t: 'turner', id: 'ringIn', look: 'ring', who: 'son', col: 1, row: 8, start: 0, want: 2, group: 'ringsDone' },
    { t: 'plate', id: 'rp1', col: 8, row: 7 }, { t: 'plate', id: 'rp2', col: 12, row: 7 },
    { t: 'spinner', id: 'ringMid', plates: ['rp1', 'rp2'], col: 10, row: 5, start: 3, want: 1, group: 'ringsDone' },
    { t: 'match', id: 'ringsDone', of: RINGS, stepOff: true, msg: 'GRRRIND... the three rings line up! The door slides open!' },
    { t: 'mound', id: 'mRing', col: 8, row: 9, real: true, gives: 'clueOuter', found: 'A piece of the pattern: the OUTER ring shows the SUN.' },
    { t: 'wall', id: 'vines', kind: 'wood', col: 3, rows: [2] },
    { t: 'pickup', id: 'ring-bit-mid', flag: 'clueMiddle', col: 1, row: 1, msg: 'A piece of the pattern: the MIDDLE ring shows the CAT.' },
    { t: 'post', col: 14, row: 2, from: [11, 1, 12, 3], land: [14, 3], home: [12, 3], back: [14, 1, 15, 3] },
    { t: 'pickup', id: 'ring-bit-in', flag: 'clueInner', col: 15, row: 1, msg: 'A piece of the pattern: the INNER ring shows the FISH.' },
    seal('ringDoor', ['ringsDone'], null),
    exit('done'),
  ], {
    goal: s => !s.flags.ringsDone ? (count(s, CLUES) < 3 ? 'Goal: find the pattern (' + count(s, CLUES) + ' of 3) and turn the rings' : 'Goal: turn the rings to match the pattern') : 'Goal: both go through the door',
    intro: 'Three stone rings guard the door. Dig, burn and hook to find which pictures go on top.',
    hint: 'Hint: the middle ring turns while you BOTH stand on a plate. Step off when it is right.',
  });

  // ---------------------------------------------------------------- Stage 23: the Hall of Sunbeams
  const b1 = room('B1', 'The First Sunbeam', 'tomb', g => { doorway(g); divider(g, 16); }, [
    { t: 'sunspot', id: 'sp1', col: 5, row: 7 },
    { t: 'gem', id: 'g1', col: 13, row: 7 },
    painting(1, 9, 2, 'Pharaoh Zahur had the most beautiful garden in the desert.'),
    seal('d1', ['g1'], 'The sun door grinds open!'),
    exit('B2'),
  ], { goal: s => s.flags.g1 ? 'Goal: both walk to the right edge' : 'Goal: aim a sunbeam at the gem', intro: 'Son: stand in the light and press ACTION to turn your beam.', hint: 'Hint: turn the beam until it points at the gem.' });
  const b2 = room('B2', 'Round the Corner', 'tomb', g => { doorway(g); divider(g, 16); g.rect(0, 8, 0, 9, '#'); }, [
    { t: 'hidden', id: 'hdB', col: 0, rows: [8, 9], to: 'BS', msg: 'Crumble! The cracked wall falls away. A tiny treasure room!' },
    { t: 'sunspot', id: 'sp2', col: 4, row: 8 },
    { t: 'mirror', id: 'm1', col: 4, row: 2, o: 1 },
    { t: 'block', id: 'bm', col: 12, row: 4, who: 'dad', mirror: 1 },
    { t: 'gem', id: 'g2', col: 12, row: 8 },
    { t: 'bell', col: 7, row: 5 },
    seal('d2', ['g2'], 'The second sun door opens!'),
    exit('B3'),
  ], { goal: s => s.flags.g2 ? 'Goal: both walk to the right edge' : 'Goal: send the beam round two corners', intro: 'One mirror flips. The other rides on a stone block that Dad can push.', hint: 'Hint: flip the far mirror, then Dad pushes the block UP until it lines up with that mirror.' });
  const b3 = room('B3', 'The Ice Pillar', 'tomb', g => { doorway(g); divider(g, 16); }, [
    { t: 'sunspot', id: 'sp3', col: 3, row: 5 },
    { t: 'wall', id: 'icep', kind: 'ice', col: 8, rows: [5] },
    { t: 'mirror', id: 'm3', col: 13, row: 5, o: 0 },
    { t: 'gem', id: 'g3', col: 13, row: 2 },
    { t: 'gem', id: 'g4', col: 13, row: 8 },
    seal('d3', ['g3', 'g4'], 'Both gems are awake! The last sun door opens!'),
    exit('done'),
  ], { goal: s => s.flags.d3 ? 'Goal: both walk to the right edge' : 'Goal: wake BOTH gems', intro: 'An ice pillar blocks the light. And there are two gems...', hint: 'Hint: Dad melts the ice with FIRE, then flips the mirror to reach the other gem.' });
  const bs = {
    id: 'BS', name: 'The Tiny Treasure Room', theme: 'tomb', hidden: true, music: 'garden', glitter: [[4, 2], [9, 8], [13, 3], [6, 6]],
    grid: grid('.', '#', g => { g.rect(19, 4, 19, 6, '.'); }),
    start: start(16, 5, 16, 6),
    ents: [{ t: 'pickup', id: 'tiny-pyramid', col: 6, row: 5 }, { t: 'exit', zone: [18, 4, 19, 6], to: 'back' }],
    goal: s => s.inv && s.inv.collectibles.includes('tiny-pyramid') ? 'Goal: both head back (right edge)' : 'Goal: a secret room! Look around',
  };

  // ---------------------------------------------------------------- Stage 24: the Scale Room
  const sc = room('S1', 'The Scale Room', 'tomb', g => { doorway(g); divider(g, 16); }, [
    { t: 'scale', col: 9, row: 4, targets: [3, 5, 7], flag: 'balanced' },
    { t: 'weight', n: 1, who: 'son', col: 3, row: 8, flag: 'balanced' },
    { t: 'weight', n: 2, who: 'son', col: 6, row: 8, flag: 'balanced' },
    { t: 'weight', n: 3, who: 'dad', col: 12, row: 8, flag: 'balanced' },
    { t: 'weight', n: 4, who: 'dad', col: 14, row: 8, flag: 'balanced' },
    { t: 'slime', id: 'sS', a: [2, 2], b: [2, 6], speed: 0.25 },
    painting(2, 14, 2, 'He loved riddles, but nobody could ever beat him.'),
    seal('dS', ['balanced'], null),
    exit('done'),
  ], {
    goal: s => s.flags.balanced ? 'Goal: both walk to the right edge' : 'Goal: make both sides of the scale the same',
    intro: 'A giant scale! Carry stones to it until the right side matches the left.',
    hint: 'Hint: count the dots. With empty hands, ACTION at the scale tips the stones off.',
  });

  // ---------------------------------------------------------------- Stage 25: the Hidden Path
  const SAFE = [[5, 5], [6, 5], [7, 5], [7, 4], [7, 3], [8, 3], [9, 3], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [11, 7], [12, 7], [12, 6], [12, 5], [13, 5], [14, 5]];
  const p1 = room('P1', 'The Hidden Path', 'tomb', g => { doorway(g); }, [
    { t: 'pit', zone: [5, 1, 14, 9], safe: SAFE },
    { t: 'lamp', col: 3, row: 3 },
    { t: 'lamp', col: 16, row: 7 },
    painting(3, 2, 2, 'Before his long sleep: "Keep my garden green until someone cleverer wakes me."'),
    exit('done'),
  ], {
    dark: 100,
    goal: () => 'Goal: stand still on a lamp to light the way',
    intro: 'A floor full of traps! Son: stand still on the lamp. Dad: follow the glowing tiles.',
    hint: 'Hint: when one has crossed, stand on the far lamp to light the way for the other.',
  });

  // ---------------------------------------------------------------- Stage 26: the Water Steps
  const water = (id, name, to, path, fix, extra, more) => room(id, name, 'tomb', g => { doorway(g); divider(g, 16); }, [
    { t: 'flow', path, fix, flag: 'flow' + id },
    { t: 'landmark', look: 'wheel', col: 15, row: 2, flag: 'flow' + id, flat: true },
    ...more,
    seal('d' + id, ['flow' + id], 'The wheel creaks round and lifts the gate!'),
    exit(to),
  ], Object.assign({ goal: s => s.flags['flow' + id] ? 'Goal: both walk to the right edge' : 'Goal: turn the stones so water reaches the wheel' }, extra));
  const w1 = water('W1', 'The First Step', 'W2', [[6, 5], [6, 4], [6, 3], [7, 3], [8, 3], [9, 3], [9, 4], [9, 5], [10, 5], [11, 5]], { at: 4, kind: 'dig' }, { intro: 'Stand on a stone and press ACTION to turn it. Lead the water from left to right.' }, []);
  const w2 = water('W2', 'The Second Step', 'W3', [[4, 3], [5, 3], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [7, 7], [8, 7], [9, 7], [9, 6], [9, 5], [10, 5], [11, 5], [12, 5]], { at: 8, kind: 'net' }, {}, [{ t: 'slime', id: 'sW', a: [14, 6], b: [14, 9], speed: 0.25 }]);
  const w3 = water('W3', 'The Top Step', 'done', [[3, 7], [4, 7], [4, 6], [4, 5], [4, 4], [4, 3], [5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [8, 5], [9, 5], [9, 6], [9, 7], [10, 7], [11, 7], [11, 6], [11, 5], [12, 5]], { at: 12, kind: 'ice' }, { hint: 'Hint: the cracked stone needs the ICE hammer before it can carry water.' }, [painting(4, 14, 8, 'The seal cracked, and now the spell is drinking your river!')]);

  // ---------------------------------------------------------------- Stage 27: the Pharaoh's Court
  const choice = (step, after, look, col, row, right, words) => Object.assign({ t: 'choice', step, after, look, col, row, right, flat: true }, right ? { yes: words } : { no: words });
  const c1 = room('C1', "The Pharaoh's Court", 'tomb', g => { doorway(g); }, [
    { t: 'npc', id: 'zahur', kind: 'pharaoh', name: 'Pharaoh Zahur', col: 16, row: 4,
      mark: s => !s.flags.q4,
      talk: s => ({ lines: !s.flags.q1 ? ['WHO wakes me? You? Cleverer than ME? Ha!', 'Riddle one: "I have a neck but no head. What am I?" Stand by the right thing.']
        : !s.flags.q2 ? ['Lucky guess. Riddle two: "What gets wetter the more it dries?"']
          : !s.flags.q3 ? ['Hmph! Which one of these is the REAL me? Only the real one has a shadow.', 'It is a bit dim in here for shadows. Heh.']
            : !s.flags.q4 ? ['NOBODY can do this: make the sun rise inside my tomb!'] : ['ARGH! Too clever! TOO CLEVER!'] }) },
    choice('q1', null, 'drum', 4, 8, false, 'BOOM. A drum has no neck. The pharaoh giggles.'),
    choice('q1', null, 'jar', 8, 8, true, 'A JAR! A neck and no head. "Grr. Talk to me for the next one."'),
    choice('q1', null, 'chair', 12, 8, false, 'A chair has legs and no neck at all. Try again!'),
    choice('q2', 'q1', 'rock', 4, 6, false, 'A rock is not very good at drying anything. Try again!'),
    choice('q2', 'q1', 'fishbowl', 8, 6, false, 'The fish says: "I am ALWAYS this wet." Try again!'),
    choice('q2', 'q1', 'towel', 12, 6, true, 'A TOWEL! "Stop that! Stop being right!" Talk to him again.'),
    { t: 'torch', id: 'tch', col: 14, row: 3 },
    Object.assign(choice('q3', 'q2', 'pharaoh', 4, 4, false, 'POOF! It was made of sand. No shadow, see?'), { lit: 'tch' }),
    Object.assign(choice('q3', 'q2', 'pharaoh', 7, 4, true, 'THE REAL ONE! "How did you KNOW?" One dare left. Talk to him.'), { lit: 'tch' }),
    Object.assign(choice('q3', 'q2', 'pharaoh', 10, 4, false, 'POOF! Only sand. Look for the shadow.'), { lit: 'tch' }),
    { t: 'sunspot', id: 'spC', col: 2, row: 7 },
    { t: 'mirror', id: 'mcA', col: 2, row: 1, o: 1 },
    { t: 'mirror', id: 'mcB', col: 17, row: 1, o: 0 },
    { t: 'gem', id: 'q4', col: 17, row: 8, after: 'q3', msg: 'THE SUN RISES IN THE TOMB! The pharaoh is FURIOUS!' },
    { t: 'boss', id: 'zahurFight', kind: 'pharaoh', name: 'Pharaoh Zahur', a: [5, 5], b: [13, 5], hp: 3, speed: 0.35, flag: 'pharaohDown', after: 'q4' },
    exit('done', s => s.flags.pharaohDown, 'Not until you have outsmarted the pharaoh!'),
  ], {
    goal: s => !s.flags.q1 ? 'Riddle 1 of 4: "a neck but no head"' : !s.flags.q2 ? 'Riddle 2 of 4: "wetter the more it dries"' : !s.flags.q3 ? (s.flags.tch ? 'Riddle 3 of 4: find the one with a shadow' : 'Riddle 3 of 4: Dad lights the big torch') : !s.flags.q4 ? 'Dare: make the sun rise (light the gem)' : !s.flags.pharaohDown ? 'Son flashes him with the mirror, then Dad swings!' : 'Goal: both walk to the right edge',
    intro: 'The Pharaoh\'s Court. Dad, talk to him and read his riddle out loud!',
    hint: 'Hint: for the dare, stand in the light on the left and flip the two top mirrors.',
  });

  // ---------------------------------------------------------------- Stage 28: the Great Boulder Escape
  const tunnel = (id, to, build, ents, extra) => room(id, 'The Great Boulder Escape', 'tomb', g => {
    g.rect(1, 1, 18, 2, '#'); g.rect(1, 8, 18, 9, '#'); g.rect(19, 3, 19, 7, '.'); build(g);
  }, [
    { t: 'boulder', delay: 480, speed: 0.32 },
    ...ents,
    { t: 'exit', zone: [18, 3, 19, 7], to },
  ], Object.assign({ start: start(3, 4, 3, 6), goal: () => 'Goal: get out! Both to the right edge', music: 'boss' }, extra));
  const e1 = tunnel('E1', 'E2', g => { g.rect(8, 3, 9, 7, 'C'); }, [
    { t: 'post', col: 10, row: 5, from: [6, 3, 7, 7], land: [11, 5], home: [7, 5], back: [10, 3, 11, 7] },
    { t: 'wall', id: 'er', kind: 'rock', col: 14, rows: [3, 4, 5, 6, 7] },
  ], { intro: 'RUMBLE! A giant boulder! Hook across, then smash through!' });
  const e2 = tunnel('E2', 'E3', g => { g.rect(6, 3, 7, 7, 'V'); g.set(11, 2, 'g'); g.set(11, 1, '.'); g.set(12, 1, '.'); g.rect(9, 3, 9, 7, 'L'); }, [
    { t: 'freeze', id: 'fzE', at: [[5, 4], [5, 5], [5, 6]], tiles: [6, 7].flatMap(c => [3, 4, 5, 6, 7].map(r => [c, r])) },
    { t: 'plate', id: 'lv', col: 12, row: 1 },
    { t: 'gate', id: 'gE', col: 14, rows: [3, 4, 5, 6, 7], by: ['lv'], latch: true },
  ], { intro: 'Lava! Freeze it with ICE. Then somebody small has to reach that switch.' });
  const e3 = tunnel('E3', 'finish', () => {}, [
    { t: 'wall', id: 'ew', kind: 'wood', col: 6, rows: [3, 4, 5, 6, 7] },
    { t: 'tug', id: 'gTug', col: 13, rows: [3, 4, 5, 6, 7], at: [[11, 4], [11, 5], [11, 6], [12, 4], [12, 5], [12, 6]] },
  ], { intro: 'Nearly out! Burn the boards, then pull the last gate TOGETHER.' });

  Object.assign(C.stages, {
    20: { name: 'Palm Hollow', start: 'H1', rooms: { H1: h1 } },
    21: { name: 'The Lost Dunes', start: 'D1', rooms: dunes, clues: DUNE_CLUES },
    22: { name: 'The Ring Door', start: 'R1', rooms: { R1: r1 } },
    23: { name: 'The Hall of Sunbeams', start: 'B1', rooms: { B1: b1, B2: b2, B3: b3, BS: bs } },
    24: { name: 'The Scale Room', start: 'S1', rooms: { S1: sc } },
    25: { name: 'The Hidden Path', start: 'P1', rooms: { P1: p1 } },
    26: { name: 'The Water Steps', start: 'W1', rooms: { W1: w1, W2: w2, W3: w3 } },
    27: { name: "The Pharaoh's Court", start: 'C1', rooms: { C1: c1 } },
    28: { name: 'The Great Boulder Escape', start: 'E1', rooms: { E1: e1, E2: e2, E3: e3 },
      finale: { title: 'Chapter Four complete!', lines: ['The river rushes home! "Fine," says the pharaoh,', '"you ARE clever. Will you come back', 'for riddle night?" Thank you, heroes!'] } },
  });
  Object.assign(C.COLLECTIBLES, {
    'cat-whistle': { name: 'A cat whistle', text: 'When you blow it, nothing happens. Every cat for miles looks annoyed.' },
    'tiny-pyramid': { name: 'A pyramid the size of a biscuit', text: 'A very tiny mummy lives in it. Do not disturb before lunch.' },
  });
})();
