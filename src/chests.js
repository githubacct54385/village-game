// Treasure chests hidden back in Chapters One and Two. Each one needs something the family earns later.
// A chest is sealed by one or more steps, done in order. When the last one is done it can be opened, once ever.
// They are optional side treasure: nothing in the story needs them. This file adds them to the rooms.
// drift = a snow drift so the son can fill the launcher near a chest that needs a snowball.
const Chests = (() => {
  const C = typeof Chapter1 !== 'undefined' ? Chapter1 : require('./chapter1.js');
  if (typeof module !== 'undefined' && typeof Chapter1 === 'undefined') require('./chapter2.js');
  const PAY = 25;
  const LIST = [
    { id: 'c1-river', stage: 1, room: 'A', col: 2, row: 2, steps: ['ice'] },
    { id: 'c1-cave', stage: 5, room: 'G', col: 7, row: 1, steps: ['bell'], drift: [6, 6] },
    { id: 'c1-baker', stage: 3, room: 'E', col: 2, row: 8, steps: ['cold'] },
    { id: 'c2-village', stage: 9, room: 'V1', col: 6, row: 1, steps: ['campfire'], drift: [6, 4] },
    { id: 'c2-tunnel', stage: 10, room: 'T1', col: 5, row: 1, steps: ['icicle', 'rock'], drift: [1, 4] },
    { id: 'c2-spring', stage: 11, room: 'R2', col: 1, row: 3, steps: ['frost'] },
  ];
  // What the family must own before a step can be done. Owning the launcher means they have Mitten's scarves too.
  const NEEDS = { ice: ['hammer'], bell: ['launcher'], cold: ['launcher', 'shovel'], campfire: ['launcher'], icicle: ['launcher'], rock: ['hammer'], frost: ['launcher', 'hammer'] };
  const needs = c => [...new Set(c.steps.flatMap(s => NEEDS[s]))];
  const openable = (c, tools) => needs(c).every(t => tools.includes(t));
  // Stages that still hide a chest this family has the tools for.
  const waiting = (tools, opened) => [...new Set(LIST.filter(c => !opened.includes(c.id) && openable(c, tools)).map(c => c.stage))];

  for (const c of LIST) {
    const room = C.stages[c.stage].rooms[c.room];
    room.ents.push({ t: 'chest', id: c.id, col: c.col, row: c.row, steps: c.steps });
    if (c.drift) room.ents.push({ t: 'drift', col: c.drift[0], row: c.drift[1] });
  }
  // A villager at the start of a chapter passes on the news once there is something to go and find.
  const gossip = (stage, roomId, npcId, chapter, line) => {
    const npc = C.stages[stage].rooms[roomId].ents.find(e => e.id === npcId), talk = npc.talk;
    npc.talk = s => {
      const said = talk(s), inv = s.inv || {};
      const some = LIST.some(c => chapter.includes(c.stage) && !(inv.chests || []).includes(c.id) && openable(c, inv.tools || []));
      return some ? Object.assign({}, said, { lines: said.lines.concat([line]) }) : said;
    };
  };
  gossip(1, 'A', 'fm', [1, 3, 5], 'Psst! Your new tools could open old treasure chests. Try the river, the storehouse and the cave!');
  gossip(9, 'V1', 'pip', [9, 10, 11], 'Ooh! Treasure chests! Here, in the frosty tunnels, and by the lava river! Snow and ice open them!');

  return { LIST, PAY, needs, openable, waiting };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Chests;
