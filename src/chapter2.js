// Chapter Two content: Cinder Mountain (stages 9 to 13). Data only; adventure.js runs it.
// It adds its stages and collectibles to Chapter1, so the engine has one list to read.
//
// New tiles:  V hot lava (solid; the ice hammer can freeze marked spots)   L cooled lava (needs the lava boots)
// New things: wall (kind rock = smash, ice = melt with fire, wood = burn with fire), gloom (lantern chases it off),
// torch (light with fire), freeze (ice the lava), pillar (knock over to make a bridge), spring (dig, then scoop water),
// geyser (a lava spout: bubbles for over two seconds, then bursts and bounces anyone standing on it; no harm done).
(() => {
  const C = typeof Chapter1 !== 'undefined' ? Chapter1 : require('./chapter1.js');
  const { COLS, ROWS, px, py, grid } = C;
  const start = (dc, dr, sc, sr) => ({ dad: [px(dc), py(dr)], son: [px(sc), py(sr)] });
  const here = start(2, 5, 2, 6);
  // A rock wall down one column with a three-tile doorway in the middle. Put something in the doorway to close it.
  const divider = (g, col) => { g.rect(col, 1, col, ROWS - 2, '#'); g.rect(col, 4, col, 6, '.'); };
  const room = (id, name, build, ents, extra) => Object.assign({
    id, name, theme: 'mountain', start: here, ents,
    grid: grid('.', '#', g => { build(g); }),
  }, extra);
  const has = (s, t) => !!(s.inv && s.inv.tools && s.inv.tools.includes(t));
  const block = (c0, c1) => { const out = []; for (let c = c0; c <= c1; c++) for (let r = 4; r <= 6; r++) out.push([c, r]); return out; };
  const spots = c => [[c, 4], [c, 5], [c, 6]];
  // Pools of hot lava to walk around and look at. Each is [left, top, right, bottom].
  const pools = (g, list) => list.forEach(([c0, r0, c1, r1]) => g.rect(c0, r0, c1, r1, 'V'));
  const spout = (col, row) => ({ t: 'geyser', col, row });          // bubbles, then bursts: step away
  const dad = () => (typeof Options !== 'undefined' ? Options.controls('dad') : { actName: 'ACTION', modeName: 'ENTER' });

  // ---------------------------------------------------------------- Stage 9: the mountain folk and the hammer
  const v1 = room('V1', 'Cinder Village', g => { divider(g, 16); g.rect(19, 4, 19, 6, '.'); [[2, 1], [7, 1], [12, 1], [2, 9]].forEach(([c, r]) => g.set(c, r, '#')); pools(g, [[9, 1, 10, 1], [14, 1, 15, 2], [14, 8, 15, 9], [3, 9, 4, 9], [8, 9, 9, 9], [18, 1, 18, 2], [18, 8, 18, 9]]); }, [
    { t: 'shop', col: 12, row: 9 },
    { t: 'npc', id: 'pip', kind: 'pip', name: 'Pip', col: 4, row: 3, talk: s => ({ lines: s.flags.r1
      ? ['WOW! You SMASHED it! Can I have a piece? No? Okay! Bye! Come back! Bye!']
      : ['Hi! Hi! I am Pip! Are you from DOWN THERE? Is it true you have bridges now?', 'Big Ember woke up and he is SO grumpy. Grandma Flint will know what to do!'] }) },
    { t: 'npc', id: 'flint', kind: 'flint', name: 'Grandma Flint', col: 9, row: 3,
      mark: s => !has(s, 'hammer') && (!s.flags.askedHammer || s.flags.hammerHead),
      talk: s => {
        if (has(s, 'hammer')) return { lines: ['That hammer has two moods. FIRE melts and burns. ICE freezes. It smashes rock either way.', 'Now scoot. Those cracked rocks will not smash themselves.'] };
        if (s.flags.hammerHead) return { lines: ['My hammer head! You found it. Hmph. Not bad for flatlanders.', 'I will fix the handle... there. The Fire and Ice Hammer. Big fella, you carry it.', 'FIRE melts and burns. ICE freezes. Press your switch key to change its mood.'],
          done: api => { api.grant('hammer'); api.helped('flint'); api.toast('Dad got the Fire and Ice Hammer! ' + dad().modeName + ' switches fire and ice.', 360); } };
        return { lines: ['Hmph. Visitors. I am Grandma Flint, and I am VERY busy.', 'My hammer head flew off into the ash. My knees are too old to dig.', 'Find it, little digger, and the hammer is yours.'], done: api => { api.flag('askedHammer'); } };
      } },
    { t: 'npc', id: 'bo', kind: 'bo', name: 'Sleepy Bo', col: 13, row: 7, talk: s => ({ lines: ['*yaaawn* I guard the path. Very hard. Mostly with my eyes closed.', s.flags.r1 ? 'Oh. The rocks are gone. Good guarding, me.' : 'Those cracked rocks fell last night. *yawn* Wake me when somebody smashes them.'] }) },
    { t: 'mound', id: 'mh', col: 6, row: 8, real: true, gives: 'hammerHead', found: 'Son dug up a heavy hammer head! Take it to Grandma Flint.' },
    { t: 'mound', id: 'mj9', col: 11, row: 8, joke: 'A toasted sock. Still warm!' },
    { t: 'wall', id: 'r1', kind: 'rock', col: 16, rows: [4, 5, 6] },
    { t: 'exit', zone: [17, 4, 19, 6], to: 'V2' },
  ], {
    goal: s => s.flags.r1 ? 'Goal: both walk to the right edge' : has(s, 'hammer') ? 'Goal: Dad smashes the cracked rocks' : s.flags.hammerHead ? 'Goal: take the hammer head to Grandma Flint' : s.flags.askedHammer ? 'Goal: Son digs up the hammer head' : 'Goal: talk to Grandma Flint',
    intro: 'Cinder Village, high on the mountain! The mountain folk have something to say.',
  });
  const v2 = room('V2', 'The Rocky Path', g => {
    divider(g, 6); g.rect(10, 1, 11, 9, 'C'); divider(g, 16);
    g.set(3, 1, 'g'); g.set(3, 2, '#'); g.set(2, 2, '#'); g.set(1, 2, '#');          // a nook only the son fits
    pools(g, [[1, 8, 2, 9], [4, 9, 5, 9], [8, 1, 9, 2], [8, 8, 9, 9], [12, 1, 13, 1], [12, 9, 13, 9], [17, 1, 18, 2], [17, 8, 18, 9]]);
  }, [
    spout(3, 6), spout(4, 4), spout(15, 5),
    { t: 'pickup', id: 'warm-pebble', col: 1, row: 1 },
    { t: 'wall', id: 'r2', kind: 'rock', col: 6, rows: [4, 5, 6] },
    { t: 'post', col: 12, row: 5, from: [7, 3, 9, 7], land: [13, 5], home: [9, 5], back: [12, 3, 13, 7] },
    { t: 'mound', id: 'mk9', col: 14, row: 8, real: true, key: true },
    { t: 'mound', id: 'mj8', col: 14, row: 2, joke: 'A very surprised beetle.' },
    { t: 'door', id: 'd1', col: 16, rows: [4, 5, 6] },
    { t: 'exit', zone: [17, 4, 18, 6], to: 'done' },
  ], {
    goal: s => s.flags.d1 ? 'Goal: both go through the door' : s.keys > 0 ? 'Goal: take the key to the locked door' : s.flags.r2 ? 'Goal: hook across and dig up a key' : 'Goal: Dad smashes the cracked rocks',
    intro: 'Smash, swing and dig! You need all of your tools to get up this path.',
    hint: 'Hint: Dad smashes, Son hooks across the gap, then Son digs for the key.',
  });

  // ---------------------------------------------------------------- Stage 10: frozen tunnels
  const t1 = room('T1', 'The Dark Tunnel', g => { divider(g, 6); divider(g, 11); divider(g, 16); pools(g, [[2, 1, 3, 2], [2, 8, 3, 9], [8, 1, 9, 1], [8, 9, 9, 9], [18, 1, 18, 2], [18, 8, 18, 9]]); }, [
    { t: 'gloom', id: 'gl1', col: 6, rows: [4, 5, 6] },
    { t: 'wall', id: 'i1', kind: 'ice', col: 11, rows: [4, 5, 6] },
    { t: 'torch', id: 'to1', col: 14, row: 2 },
    { t: 'torch', id: 'to2', col: 14, row: 8 },
    { t: 'gate', id: 'tg', col: 16, rows: [4, 5, 6], by: [], torches: ['to1', 'to2'], latch: true },
    { t: 'exit', zone: [17, 4, 18, 6], to: 'T2' },
  ], {
    dark: 80, theme: 'cave',
    goal: s => !s.flags.gl1 ? 'Goal: Son shines the lantern at the shadows' : !s.flags.i1 ? 'Goal: Dad melts the ice with FIRE' : !s.gateOpen.tg ? 'Goal: light both torches with FIRE' : 'Goal: both go through the door',
    intro: 'Shy shadows hide in the dark. The little one has the lantern!',
    hint: 'Hint: the hammer must be in FIRE mode to melt ice and light torches.',
  });
  const t2 = room('T2', 'The Frosty Cellar', g => {
    divider(g, 7); divider(g, 15);
    g.set(12, 1, 'g'); g.set(12, 2, '#'); g.set(11, 2, '#'); g.set(10, 2, '#'); g.set(9, 2, '#'); g.set(8, 2, '#');   // the son's cubby
    pools(g, [[3, 1, 4, 2], [3, 8, 4, 9], [11, 9, 12, 9], [17, 1, 18, 2], [17, 8, 18, 9]]);
  }, [
    { t: 'wall', id: 'w1', kind: 'wood', col: 7, rows: [4, 5, 6] },
    { t: 'mound', id: 'mk10', col: 9, row: 1, real: true, key: true },
    { t: 'slime', id: 'ic1', a: [10, 4], b: [10, 8], speed: 0.3, elem: 'ice' },
    { t: 'slime', id: 'ic2', a: [13, 8], b: [13, 4], speed: 0.3, elem: 'ice' },
    { t: 'door', id: 'd2', col: 15, rows: [4, 5, 6] },
    { t: 'exit', zone: [16, 4, 18, 6], to: 'done' },
  ], {
    dark: 80, theme: 'cave',
    goal: s => !s.flags.w1 ? 'Goal: Dad burns the wooden wall with FIRE' : s.flags.d2 ? 'Goal: both go through the door' : s.keys > 0 ? 'Goal: take the key to the locked door' : 'Goal: Son squeezes in and digs for a key',
    intro: 'Ice slimes! Fire beats ice. Son can still bonk them to sleep.',
    hint: 'Hint: there is a tiny gap at the top. The key is inside.',
  });

  // ---------------------------------------------------------------- Stage 11: the lava river
  const r1 = room('R1', 'The Lava River', g => { g.rect(5, 1, 6, 9, 'V'); g.rect(10, 1, 11, 9, 'V'); g.rect(14, 1, 15, 9, 'V'); g.rect(19, 4, 19, 6, '.'); pools(g, [[2, 1, 3, 1], [2, 9, 3, 9], [18, 1, 18, 2], [18, 8, 18, 9]]); }, [
    spout(3, 3), spout(3, 7),
    { t: 'freeze', id: 'fz1', at: spots(4), tiles: block(5, 6) },
    { t: 'pillar', id: 'pl1', col: 9, row: 5, tiles: block(10, 11) },
    { t: 'slime', id: 'fi1', a: [8, 2], b: [8, 8], speed: 0.3, elem: 'fire' },
    { t: 'post', col: 16, row: 5, from: [12, 3, 13, 7], land: [17, 5], home: [13, 5], back: [16, 3, 18, 7] },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'R2' },
  ], {
    goal: s => !s.flags.fz1 ? 'Goal: Dad freezes the lava with ICE' : !s.flags.pl1 ? 'Goal: Dad knocks over the tall rock' : 'Goal: hook over, then both walk right',
    intro: 'A river of lava! Switch the hammer to ICE and freeze a way across.',
    hint: 'Hint: stand by the blue sparkles with the hammer in ICE mode.',
  });
  const r2 = room('R2', 'The Hot Spring', g => { g.rect(6, 1, 7, 9, 'W'); divider(g, 15); g.rect(9, 1, 13, 1, 'V'); g.rect(9, 9, 13, 9, 'V'); pools(g, [[2, 1, 4, 1], [2, 9, 4, 9], [17, 1, 18, 2], [17, 8, 18, 9]]); }, [
    spout(3, 4), spout(4, 7),
    { t: 'crate', id: 'k1', col: 6, a: 1, b: 9, speed: 0.022, phase: 0.0 },
    { t: 'crate', id: 'k2', col: 6, a: 1, b: 9, speed: 0.018, phase: 0.45 },
    { t: 'crate', id: 'k3', col: 6, a: 1, b: 9, speed: 0.026, phase: 0.75 },
    { t: 'build', id: 'br11', tiles: block(6, 7), at: [...spots(4), ...spots(5)], need: 'planks:3' },
    { t: 'block', id: 'bk', col: 11, row: 6, who: 'dad' },
    { t: 'plate', id: 'pa', col: 11, row: 3, latch: true },
    { t: 'bell', col: 9, row: 8 },
    { t: 'slime', id: 'fi2', a: [13, 2], b: [13, 8], speed: 0.3, elem: 'fire' },
    { t: 'gate', id: 'gb', col: 15, rows: [4, 5, 6], by: ['pa'], mode: 'blocks', latch: true },
    { t: 'exit', zone: [16, 4, 18, 6], to: 'done' },
  ], {
    goal: s => !s.flags.br11 ? 'Goal: net 3 planks and build (' + (s.planks || 0) + ' of 3)' : s.gateOpen.gb ? 'Goal: both go through the door' : 'Goal: put the stone block on the plate',
    intro: 'Crates are bobbing in the hot spring. Time for the net!',
    hint: 'Hint: Dad holds ACTION by the stone block to push or pull it.',
  });

  // ---------------------------------------------------------------- Stage 12: Big Ember
  const e1 = room('E1', "Big Ember's Crater", g => { g.rect(1, 1, 18, 1, 'V'); g.rect(1, 9, 18, 9, 'V'); g.rect(19, 4, 19, 6, '.'); }, [
    { t: 'spring', id: 'sp1', col: 3, row: 3 },
    { t: 'spring', id: 'sp2', col: 16, row: 7 },
    { t: 'boss', id: 'ember', kind: 'ember', name: 'Big Ember', a: [6, 5], b: [13, 5], hp: 3, speed: 0.35, flag: 'emberDown' },
    { t: 'exit', zone: [18, 4, 19, 6], to: 'E2', need: s => s.flags.emberDown, msg: 'Big Ember is in the way!' },
  ], {
    music: 'boss',
    goal: s => s.flags.emberDown ? 'Goal: both walk to the right edge' : 'Goal: dig a spring, splash him, ICE smash!',
    intro: 'BIG EMBER! He is made of lava! Son: dig up a spring and net some water.',
    hint: 'Hint: when he puffs up, make an ice wall. To beat him: splash, then ICE smash.',
  });
  const e2 = room('E2', 'The Treasure Cave', g => { g.rect(9, 1, 12, 9, 'L'); g.rect(19, 4, 19, 6, '.'); pools(g, [[2, 1, 3, 2], [2, 8, 3, 9], [14, 1, 15, 1], [14, 9, 15, 9], [17, 1, 18, 2], [17, 8, 18, 9]]); }, [
    { t: 'pickup', id: 'boots', tool: 'boots', col: 6, row: 5, msg: 'THE LAVA BOOTS! Now you can both walk across cooled lava!' },
    { t: 'pickup', id: 'ember-marshmallow', col: 10, row: 2 },
    { t: 'exit', zone: [16, 4, 19, 6], to: 'done' },
  ], {
    dark: 100, theme: 'cave',
    goal: s => has(s, 'boots') ? 'Goal: walk across the cooled lava' : 'Goal: open the treasure',
    intro: "Big Ember's treasure cave! Something is glowing in the middle.",
  });

  // ---------------------------------------------------------------- Stage 13: the way home
  const h1 = room('H1', 'The Way Home', g => {
    g.rect(3, 1, 5, 9, 'L'); divider(g, 7); g.rect(9, 1, 10, 9, 'V'); divider(g, 13); divider(g, 16);
    pools(g, [[1, 1, 2, 1], [1, 9, 2, 9], [14, 1, 15, 2], [14, 8, 15, 9], [18, 1, 18, 2], [18, 8, 18, 9]]);
  }, [
    spout(15, 4), spout(15, 6),
    { t: 'wall', id: 'i3', kind: 'ice', col: 7, rows: [4, 5, 6] },
    { t: 'freeze', id: 'fz3', at: spots(8), tiles: block(9, 10) },
    { t: 'mound', id: 'mk13', col: 11, row: 8, real: true, key: true },
    { t: 'slime', id: 'fi3', a: [12, 2], b: [12, 8], speed: 0.3, elem: 'fire' },
    { t: 'door', id: 'd3', col: 13, rows: [4, 5, 6] },
    { t: 'wall', id: 'w3', kind: 'wood', col: 16, rows: [4, 5, 6] },
    { t: 'exit', zone: [17, 4, 18, 6], to: 'H2' },
  ], {
    goal: s => !s.flags.i3 ? 'Goal: cross in your boots and melt the ice' : !s.flags.fz3 ? 'Goal: freeze the lava with ICE' : !s.flags.d3 ? (s.keys > 0 ? 'Goal: take the key to the locked door' : 'Goal: Son digs for a key') : !s.flags.w3 ? 'Goal: burn the wooden wall with FIRE' : 'Goal: both walk to the right',
    intro: 'Home time! Use everything you have learned.',
    hint: 'Hint: fire for ice and wood. Ice for lava.',
  });
  const h2 = room('H2', 'Cinder Village Party', g => { g.rect(5, 1, 6, 9, 'C'); divider(g, 14); g.rect(9, 1, 12, 1, 'L'); pools(g, [[1, 1, 2, 1], [1, 9, 2, 9], [12, 9, 13, 9], [16, 1, 18, 1], [16, 9, 18, 9]]); }, [
    { t: 'post', col: 7, row: 5, from: [2, 3, 4, 7], land: [8, 5], home: [4, 5], back: [7, 3, 9, 7] },
    { t: 'mound', id: 'ms', col: 9, row: 8, real: true, item: 'stone-spoon', found: 'Son dug up the stone spoon Grandma Flint lost in 1962!' },
    { t: 'npc', id: 'flint2', kind: 'flint', name: 'Grandma Flint', col: 11, row: 3, talk: () => ({ lines: ['Big Ember is napping in a bucket of snow. Hmph. Nicely done.', 'Ring the great bell with me, both of you, so the whole mountain hears!'] }) },
    { t: 'npc', id: 'pip2', kind: 'pip', name: 'Pip', col: 9, row: 3, talk: () => ({ lines: ['You did it you did it YOU DID IT! Can I wear the boots? Just one boot?'] }) },
    { t: 'npc', id: 'bo2', kind: 'bo', name: 'Sleepy Bo', col: 11, row: 8, talk: () => ({ lines: ['*yaaawn* Did I miss it? I will clap later.'] }) },
    { t: 'tug', id: 'gate13', col: 14, rows: [4, 5, 6], at: [...spots(12), ...spots(13)] },
    { t: 'exit', zone: [15, 3, 18, 7], to: 'finish' },
  ], {
    goal: s => s.flags.gate13 ? 'Goal: walk through to the party' : 'Goal: pull together! Both press ACTION',
    intro: 'One last gap, and one last big gate. The whole village is waiting!',
  });

  const stages = {
    9: { name: 'Cinder Mountain', start: 'V1', rooms: { V1: v1, V2: v2 } },
    10: { name: 'The Frosty Tunnels', start: 'T1', rooms: { T1: t1, T2: t2 } },
    11: { name: 'The Lava River', start: 'R1', rooms: { R1: r1, R2: r2 } },
    12: { name: 'Big Ember', start: 'E1', rooms: { E1: e1, E2: e2 } },
    13: { name: 'The Way Home', start: 'H1', rooms: { H1: h1, H2: h2 },
      finale: { title: 'Chapter Two complete!', lines: ['Big Ember is cooling off, the mountain folk are', 'having a party, and you have boots that walk', 'on lava. Thank you, heroes!'] } },
  };
  Object.assign(C.stages, stages);
  Object.assign(C.COLLECTIBLES, {
    'warm-pebble': { name: 'A pet rock that stays warm', text: 'It likes naps and being held. It has no legs, so walks are short.' },
    'ember-marshmallow': { name: 'The perfectly toasted marshmallow', text: 'Golden on every side. Nobody is brave enough to eat it.' },
    'stone-spoon': { name: "Grandma Flint's stone spoon", text: 'Missing since 1962. She says the soup never tasted right without it.' },
  });
})();
