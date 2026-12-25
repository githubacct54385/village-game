// Chapter Three content: Snowdrop, the village of snowmen (stages 14 to 16 and 19). Data only; adventure.js runs it.
// Stage 17 (the sled ride) and stage 18 (the Snow Giant) are in sled.js.
//
// New things: drift (the son scoops snowballs), target (hit it with a snowball), bridge (appears once its flags are set),
// fish crates (net them), snowman (an npc with a face that can be missing pieces), piece (a face piece to put back).
// Ice tiles (f) make a pushed block slide until something stops it.
(() => {
  const C = typeof Chapter1 !== 'undefined' ? Chapter1 : require('./chapter1.js');
  const { COLS, ROWS, px, py, grid } = C;
  const start = (dc, dr, sc, sr) => ({ dad: [px(dc), py(dr)], son: [px(sc), py(sr)] });
  const here = start(2, 4, 2, 5);
  const divider = (g, col) => { g.rect(col, 1, col, ROWS - 2, '#'); g.rect(col, 4, col, 6, '.'); };
  const doorway = g => g.rect(COLS - 1, 4, COLS - 1, 6, '.');
  const room = (id, name, build, ents, extra, border) => Object.assign({
    id, name, theme: 'tundra', start: here, ents,
    grid: grid('.', border || 'T', g => { build(g); }),
  }, extra);
  const has = (s, t) => !!(s.inv && s.inv.tools && s.inv.tools.includes(t));
  const block = (c0, c1) => { const out = []; for (let c = c0; c <= c1; c++) for (let r = 4; r <= 6; r++) out.push([c, r]); return out; };
  const spots = c => [[c, 4], [c, 5], [c, 6]];
  const keys = who => (typeof Options !== 'undefined' ? Options.controls(who) : { actName: 'ACTION', modeName: 'ENTER' });
  const count = (s, list) => list.filter(k => s.flags[k]).length;

  // ---------------------------------------------------------------- Stage 14: Snowdrop village
  const n1 = room('N1', 'Snowdrop Village', g => {
    doorway(g);
    g.rect(1, 6, 6, 6, '#');                                        // the old snow shed (bottom left)
    g.set(17, 1, 'g'); g.set(17, 2, '#'); g.set(18, 2, '#');        // a nook only the son fits
  }, [
    { t: 'shop', col: 13, row: 1 },
    { t: 'npc', id: 'mitten', kind: 'snowman', look: 'mitten', name: 'Mitten', col: 6, row: 2,
      mark: s => !s.flags.scarves,
      talk: s => s.flags.scarves ? { lines: ['Those scarves suit you! Now you will not freeze out there.'] }
        : s.flags.yarn ? { lines: ['RED YARN! Click, click, click, knit, knit, knit...', 'Two warm scarves! One big, one small. Off you go!'], done: api => { api.flag('scarves'); api.helped('mitten'); api.toast('You got warm scarves! Now you can cross the blizzard.', 300); } }
          : { lines: ['Oh, my nose! Gone! The Yeti took it in the night. Everybody\'s faces are going missing!', 'You will freeze out there. Bring me red yarn and I will knit you scarves.', 'My yarn rolled into a tiny gap, up in the corner. Too small for a grown-up!'] } },
    { t: 'npc', id: 'frosty0', kind: 'snowman', look: 'frosty', name: 'Captain Frosty', col: 10, row: 2, talk: () => ({ lines: ['ATTENTION! I have lost ONE EYE and I am not happy about it!', 'The Yeti is building a GIANT out of snow. With OUR faces on it!', 'If it wakes up, the northern lights freeze forever. Dismissed!'] }) },
    { t: 'npc', id: 'moss0', kind: 'snowman', look: 'moss', name: 'Old Moss', col: 13, row: 8, talk: s => ({ lines: has(s, 'launcher') ? ['*yawn* A snowball launcher. Scoop from a drift, then let fly.'] : ['*yawn* The old snowball launcher is under the snow in that shed.', 'A wall of snow is in the way. Something hot would melt it...'] }) },
    { t: 'wall', id: 'sn1', kind: 'snow', col: 7, rows: [7, 8, 9] },
    { t: 'mound', id: 'mL', col: 3, row: 8, real: true, tool: 'launcher', found: 'Son dug up the SNOWBALL LAUNCHER! Scoop snow at a drift, then press ACTION to throw.' },
    { t: 'pickup', id: 'yarn', flag: 'yarn', col: 18, row: 1, msg: 'A ball of red yarn! Take it to Mitten.' },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'N2', need: s => s.flags.scarves && has(s, 'launcher'), msg: 'Not yet! You need warm scarves AND the snowball launcher.' },
  ], {
    goal: s => !s.flags.scarves ? (s.flags.yarn ? 'Goal: take the yarn to Mitten' : 'Goal: talk to Mitten, then get the yarn') : !has(s, 'launcher') ? 'Goal: melt into the shed and dig' : 'Goal: both walk to the right edge',
    intro: 'Snowdrop, the village of snowmen! But something is wrong with their faces...',
    hint: 'Hint: Dad melts the snow wall with FIRE. Then Son digs.',
  });
  // Pim's missing things are the side quest.
  const PIM = ['pimHat', 'pimNose', 'pimEyes'];
  const n2 = room('N2', 'The Frozen Pond', g => {
    doorway(g); g.rect(9, 1, 10, 9, 'W'); divider(g, 16);
    g.set(3, 9, 'g'); g.set(3, 8, '#'); g.set(2, 8, '#'); g.set(1, 8, '#');   // another little nook
  }, [
    { t: 'npc', id: 'pim', kind: 'snowman', look: 'pim', name: 'Pim', col: 5, row: 3,
      mark: s => (s.flags.icicle && !s.flags.towerKey) || (count(s, PIM) === 3 && !s.flags.pimDone),
      talk: s => {
        if (count(s, PIM) === 3 && !s.flags.pimDone) return { lines: ['My beret! My nose! My button eyes! I look like ME again!', 'Please take this. It has been waiting for a friend.'], done: api => { api.flag('pimDone'); api.questDone('pims-face'); api.helped('pim'); api.collect('lonely-mitten'); api.toast('Side quest done: Pim has a face again!', 300); } };
        if (s.flags.icicle && !s.flags.towerKey) return { lines: ['A shiny blue icicle! The best carving ice there is!', 'Here is the key to the old ice tower gate.'], done: api => { api.flag('towerKey'); api.key(); api.helped('pim'); api.toast('You got the ice tower key!', 260); } };
        const found = count(s, PIM);
        return { lines: s.flags.pimDone ? ['I feel so handsome.'] : s.flags.towerKey ? ['(shy wave) Have you seen my beret, my nose or my eyes? ' + found + ' of 3 so far.']
          : ['(very quietly) Hello... The Yeti dropped my beret, nose and button eyes around here.', 'I carve ice. If you knock down that shiny blue icicle, I will give you a key.', 'Stand by the drift, scoop snow, and throw a snowball at it!'] };
      } },
    { t: 'drift', col: 6, row: 7 },
    { t: 'target', id: 'tgI', col: 2, row: 1, look: 'icicle' },
    { t: 'pickup', id: 'icicle', flag: 'icicle', hidden: 'tgI', col: 2, row: 3, msg: 'A shiny blue icicle! Take it to Pim.' },
    { t: 'target', id: 'tgA', col: 13, row: 2 },
    { t: 'target', id: 'tgB', col: 13, row: 8 },
    { t: 'bridge', id: 'brN', needs: ['tgA', 'tgB'], tiles: block(9, 10), ch: 'f', msg: 'DING DING! The pond freezes into a path!' },
    { t: 'mound', id: 'mHat', col: 14, row: 7, real: true, gives: 'pimHat', found: 'Son dug up a little beret. It must be Pim\'s!' },
    { t: 'pickup', id: 'button-eyes', flag: 'pimEyes', col: 12, row: 3, msg: 'Two button eyes! They must be Pim\'s.' },
    { t: 'pickup', id: 'carrot', flag: 'pimNose', col: 1, row: 9, msg: 'A carrot nose! It must be Pim\'s.' },
    { t: 'hidden', id: 'hdN', col: 0, rows: [2, 3], to: 'SNOW', fire: true, msg: 'Whoosh! The snow melts. There is a secret room!' },
    { t: 'door', id: 'dN', col: 16, rows: [4, 5, 6] },
    { t: 'exit', zone: [17, 4, 19, 6], to: 'done' },
  ], {
    goal: s => !s.flags.brN ? 'Goal: hit both bells with snowballs' : s.flags.dN ? 'Goal: both walk right' : s.keys > 0 ? 'Goal: open the ice tower gate' : s.flags.icicle ? 'Goal: take the icicle to Pim' : 'Goal: knock down the icicle for Pim',
    intro: 'Little bells hang across the pond. Son: scoop snow at the drift and throw!',
    hint: 'Hint: scoop at the drift, then face the pond and press ACTION.',
  });
  const snowRoom = room('SNOW', 'The Snow Room', g => { g.rect(19, 4, 19, 6, '.'); }, [
    { t: 'pickup', id: 'snow-globe', col: 8, row: 5 },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'back' },
  ], { hidden: true, goal: () => 'Goal: look around, then walk out to the right', intro: 'A secret room, all sparkly and quiet.' }, '#');

  // ---------------------------------------------------------------- Stage 15: the Whispering Pines and the reindeer
  const HARNESS = ['harness1', 'harness2', 'harness3'];
  const q1 = room('Q1', 'The Whispering Pines', g => {
    doorway(g); g.rect(15, 1, 16, 9, 'C');
    g.rect(8, 6, 13, 6, '#'); g.rect(13, 7, 13, 9, '#');            // a shadowy den (bottom)
    g.set(8, 1, 'g'); g.set(8, 2, '#'); g.set(9, 2, '#'); g.set(10, 2, '#'); g.set(10, 1, '#');   // a squeeze for the son
    [[5, 1], [3, 8]].forEach(([c, r]) => g.set(c, r, 'T'));
  }, [
    { t: 'npc', id: 'jingle', kind: 'reindeer', name: 'Jingle the Reindeer', col: 5, row: 5,
      mark: s => (count(s, HARNESS) === 3 && !s.flags.hooked) || (s.flags.carrot && !s.flags.fed),
      talk: s => {
        if (s.flags.carrot && !s.flags.fed) return { lines: ['*sniff sniff* CRUNCH! Jingle trots into the pines...', '...and comes back with a tiny wooden sled!'], done: api => { api.flag('fed'); api.collect('tiny-sled'); } };
        if (count(s, HARNESS) === 3 && !s.flags.hooked) return { lines: ['You clip the straps, the collar and the bells onto Jingle.', 'JINGLE JINGLE! Jingle is ready to pull the sled!'], done: api => { api.flag('hooked'); api.toast('The reindeer is hooked up! Walk on to the right.', 300); } };
        return { lines: s.flags.hooked ? ['Jingle jingle! (Ready when you are.)'] : ['Snort! (The Yeti scared Jingle, and the harness flew everywhere.)', 'You have found ' + count(s, HARNESS) + ' of 3 harness pieces.'] };
      } },
    { t: 'gloom', id: 'glQ', col: 7, rows: [7, 8, 9] },
    { t: 'pickup', id: 'harness', flag: 'harness1', col: 11, row: 8, msg: 'The harness straps! (one piece)' },
    { t: 'pickup', id: 'collar', flag: 'harness2', col: 18, row: 2, msg: 'The reindeer collar! (one piece)' },
    { t: 'pickup', id: 'sleigh-bells', flag: 'harness3', col: 9, row: 1, msg: 'The sleigh bells! (one piece)' },
    { t: 'mound', id: 'mCar', col: 2, row: 9, real: true, gives: 'carrot', found: 'Son dug up a crunchy carrot. Somebody might like that!' },
    { t: 'post', col: 14, row: 3, from: [12, 1, 14, 5], land: [17, 3], home: [14, 3], back: [17, 1, 18, 5] },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'Q2', need: s => s.flags.hooked, msg: 'Jingle first! Find the harness and hook up the reindeer.' },
  ], {
    goal: s => s.flags.hooked ? 'Goal: both walk to the right edge' : count(s, HARNESS) === 3 ? 'Goal: hook up Jingle the reindeer' : 'Goal: find the harness (' + count(s, HARNESS) + ' of 3)',
    intro: 'The pines are whispering. Jingle the reindeer needs a harness!',
    hint: 'Hint: the lantern, the tiny gap and the hook each lead to one piece.',
  });
  const q2 = room('Q2', "Old Moss's Den", g => { doorway(g); divider(g, 6); g.rect(10, 1, 11, 9, 'C'); }, [
    { t: 'gloom', id: 'glM', col: 6, rows: [4, 5, 6] },
    { t: 'torch', id: 'toM', col: 8, row: 2 },
    { t: 'drift', col: 8, row: 8 },
    { t: 'target', id: 'tgM', col: 13, row: 5 },
    { t: 'bridge', id: 'brM', needs: ['tgM'], tiles: block(10, 11), ch: 'b', msg: 'DING! A rope bridge drops down!' },
    { t: 'pickup', id: 'cocoa', flag: 'cocoa', col: 14, row: 2, msg: 'Iced cocoa! Old Moss loves that.' },
    { t: 'npc', id: 'moss', kind: 'snowman', look: 'moss', name: 'Old Moss', col: 15, row: 8,
      mark: s => s.flags.cocoa && !s.flags.gotMap,
      talk: s => s.flags.gotMap ? { lines: ['The lake, then the cliffs, then the Giant\'s cave. *yawn*'] }
        : s.flags.cocoa ? { lines: ['*slurp* Ahhh. Iced cocoa. I am awake!', 'Here, a map from my mail bag. It shows the way to the Giant\'s cave.'], done: api => { api.flag('gotMap'); api.helped('moss'); api.toast('You got a map of the tundra!', 260); } }
          : { lines: ['*yaaawn* I have a map... but I am too sleepy to find it.', 'Iced cocoa would wake me up.'] } },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'done', need: s => s.flags.gotMap, msg: 'You need the map first! Wake Old Moss.' },
  ], {
    dark: 85,
    goal: s => !s.flags.glM ? 'Goal: chase off the shadows' : !s.flags.brM ? 'Goal: hit the far bell with a snowball' : !s.flags.gotMap ? (s.flags.cocoa ? 'Goal: give Old Moss the cocoa' : 'Goal: find the iced cocoa') : 'Goal: both walk to the right edge',
    intro: 'Old Moss naps in here. It is very dark, and very chilly.',
  });

  // ---------------------------------------------------------------- Stage 16: the frozen lake
  const k1 = room('K1', 'The Frozen Lake', g => { doorway(g); g.rect(5, 1, 7, 9, 'W'); g.rect(12, 1, 14, 9, 'W'); }, [
    { t: 'freeze', id: 'fzK', at: spots(4), tiles: block(5, 7), water: true },
    { t: 'npc', id: 'frosty', kind: 'snowman', look: 'frosty', name: 'Captain Frosty', col: 9, row: 2,
      mark: s => s.flags.fish && !s.flags.floated,
      talk: s => s.flags.floated ? { lines: ['All aboard! Well. All a-WALK. Across you go.'] }
        : s.flags.fish ? { lines: ['A FRESH FISH! Magnificent! I salute you!', 'As promised: I shall push my big ice raft across. ALL ABOARD!'], done: api => { api.flag('floated'); api.helped('frosty'); } }
          : { lines: ['HALT! This lake is MY lake. Nobody crosses without paying the toll.', 'The toll is ONE FRESH FISH. Use your net!'] } },
    { t: 'crate', id: 'fish1', fish: true, col: 12, a: 1, b: 9, speed: 0.012, phase: 0.1 },
    { t: 'crate', id: 'fish2', fish: true, col: 12, a: 1, b: 9, speed: 0.01, phase: 1.1 },
    { t: 'bridge', id: 'brK', needs: ['floated'], tiles: block(12, 14), ch: 'b', msg: 'The ice raft floats across. Climb on over!' },
    { t: 'slime', id: 'ic1', a: [16, 2], b: [16, 8], speed: 0.3, elem: 'ice' },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'K2' },
  ], {
    goal: s => !s.flags.fzK ? 'Goal: Dad freezes the water with ICE' : !s.flags.floated ? (s.flags.fish ? 'Goal: give the fish to the Captain' : 'Goal: net a fish for the Captain') : 'Goal: both walk to the right edge',
    intro: 'A great big lake! The ice hammer can freeze a path.',
    hint: 'Hint: stand by the sparkles with the hammer in ICE mode.',
  });
  const k2 = room('K2', 'The Slippery Ice', g => {
    doorway(g); g.rect(6, 1, 13, 9, 'f'); divider(g, 16); g.set(14, 3, '#'); g.set(14, 7, '#');
  }, [
    { t: 'block', id: 'b1', col: 5, row: 3, who: 'dad' },
    { t: 'block', id: 'b2', col: 5, row: 7, who: 'dad' },
    { t: 'plate', id: 'p1', col: 13, row: 3 },
    { t: 'plate', id: 'p2', col: 13, row: 7 },
    { t: 'bell', col: 2, row: 9 },
    { t: 'gate', id: 'gK', col: 16, rows: [4, 5, 6], by: ['p1', 'p2'], mode: 'blocks', latch: true },
    { t: 'exit', zone: [17, 4, 19, 6], to: 'done' },
  ], {
    goal: s => s.gateOpen.gK ? 'Goal: both go through the door' : 'Goal: slide both blocks onto the plates',
    intro: 'Slippery! A pushed block slides until something stops it.',
    hint: 'Hint: Dad holds ACTION by a block and pushes it to the right.',
  });

  // ---------------------------------------------------------------- Stage 19: putting the faces back
  // Each snowman is missing one piece. `no` is what they say when you try the wrong one.
  const FACES = [
    { id: 'mitten', name: 'Mitten', col: 4, row: 2, piece: 'nose-orange', clue: 'My nose was a nice ORANGE carrot, not too long, not too short.', no: 'Hey! That is not my nose! Why are you putting that on ME?', yes: 'My nose! Ahh... CHOO! It works!' },
    { id: 'frosty', name: 'Captain Frosty', col: 8, row: 2, piece: 'eye-black', clue: 'I am missing one eye. BLACK as coal, like my other one!', no: 'OUTRAGEOUS! That is the WRONG PIECE, sailor!', yes: 'Two eyes! Now I can salute in the right direction!' },
    { id: 'pim', name: 'Pim', col: 12, row: 2, piece: 'eye-blue', clue: '(quietly) one of my eyes is... a round BLUE button.', no: '(very politely) um... that one is not mine... it tickles.', yes: '(tiny happy squeak) I can see you!' },
    { id: 'moss', name: 'Old Moss', col: 4, row: 8, piece: 'nose-long', clue: '*yawn* My nose is the LONG one. Very long. Good for sniffing letters.', no: '*yawn* I may be sleepy, but THAT is not my nose.', yes: 'There is my sniffer. *sniiiff* Somebody has mail.' },
    { id: 'dot', name: 'Dot', col: 8, row: 8, piece: 'eye-purple', clue: 'I have one PURPLE button eye. Find me its twin!', no: 'Hey, that is the wrong colour! I look ridiculous!', yes: 'PURPLE! Both of them! Fabulous!' },
    { id: 'tuck', name: 'Little Tuck', col: 12, row: 8, piece: 'nose-tiny', clue: 'My nose is teeny tiny, because I am teeny tiny!', no: 'Hee hee! That one is silly! It is not mine!', yes: 'My nosey! Boop!' },
  ];
  const allFixed = s => FACES.every(f => s.flags['face_' + f.id]);
  const f1 = room('F1', 'Faces for Everyone', g => { doorway(g); }, [
    ...FACES.map(f => ({ t: 'npc', id: 'face_' + f.id, kind: 'snowman', look: f.id, name: f.name, col: f.col, row: f.row, wants: f.piece,
      yes: f.yes, no: f.no,
      mark: s => !s.flags['face_' + f.id],
      talk: s => ({ lines: [s.flags['face_' + f.id] ? 'Thank you! I feel like myself again.' : f.clue] }) })),
    ...[['nose-tiny', 6, 4], ['eye-black', 14, 6], ['nose-orange', 10, 6], ['eye-purple', 3, 5], ['nose-long', 11, 4], ['eye-blue', 7, 6]]
      .map(([piece, col, row]) => ({ t: 'piece', id: piece, col, row })),
    { t: 'npc', id: 'yeti', kind: 'yeti', name: 'The Yeti', col: 16, row: 2, talk: s => ({ lines: allFixed(s) ? ['Everybody looks so nice. Can I stay for the party?'] : ['I am sorry I took the faces. I only wanted to make a friend.', 'Now I have lots! Can you help give the pieces back?'] }) },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'finish', need: allFixed, msg: 'Some snowmen are still missing a piece!' },
  ], {
    goal: s => allFixed(s) ? 'Goal: both walk right to the party' : 'Goal: give back the faces (' + FACES.filter(f => s.flags['face_' + f.id]).length + ' of ' + FACES.length + ')',
    intro: 'ACTION picks up a piece. ACTION by a snowman tries it on. Ask them for clues!',
  });

  Object.assign(C.stages, {
    14: { name: 'Snowdrop Village', start: 'N1', rooms: { N1: n1, N2: n2, SNOW: snowRoom } },
    15: { name: 'The Whispering Pines', start: 'Q1', rooms: { Q1: q1, Q2: q2 } },
    16: { name: 'The Frozen Lake', start: 'K1', rooms: { K1: k1, K2: k2 } },
    19: { name: 'Faces for Everyone', start: 'F1', rooms: { F1: f1 },
      finale: { title: 'Chapter Three complete!', lines: ['Every snowman has a face again, the northern', 'lights are dancing, and the Yeti has made', 'lots of friends. Thank you, heroes!'] } },
  });
  Object.assign(C.COLLECTIBLES, {
    'snow-globe': { name: 'A snow globe', text: 'Shake it. There is a tiny village inside, and it looks familiar.' },
    'lonely-mitten': { name: 'A mitten with no partner', text: 'Pim kept it safe. The lonely sock would like to meet it.' },
    'tiny-sled': { name: 'A tiny wooden sled', text: 'Just the right size for a very brave mouse.' },
  });
})();
