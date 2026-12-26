// Golden sun marks hidden back in Chapters One to Three. Only the Sun Mirror (Chapter Four) wakes them.
// Each is a shaft of light to stand in and a sun to aim at. They are optional: nothing in a story needs them.
// Each gives a golden scarab, and all six give the golden pharaoh outfit. This file adds them to the rooms.
const Scarabs = (() => {
  const C = typeof Chapter1 !== 'undefined' ? Chapter1 : require('./chapter1.js');
  if (typeof module !== 'undefined' && typeof Chapter1 === 'undefined') { require('./chapter2.js'); require('./chapter3.js'); }
  const LIST = [
    { id: 's1-dig', stage: 4, room: 'F', sun: [14, 5], mark: [14, 8], look: 'door', msg: 'The sun door swings open on a tiny buried room.' },
    { id: 's1-runes', stage: 6, room: 'K', sun: [3, 2], mark: [3, 6], look: 'door', msg: 'A hidden way shimmers in the blank wall.' },
    { id: 's2-tunnel', stage: 10, room: 'T1', sun: [2, 3], mark: [2, 7], look: 'crystal', msg: 'The dim crystal blazes with light.' },
    { id: 's2-home', stage: 13, room: 'H2', sun: [13, 2], mark: [13, 8], look: 'bridge', msg: 'An unseen bridge glitters into view.' },
    { id: 's3-village', stage: 14, room: 'N1', sun: [10, 4], mark: [15, 4], look: 'snowman', msg: 'The ice melts away. An old friend says thank you!' },
    { id: 's3-lake', stage: 16, room: 'K1', sun: [17, 2], mark: [17, 8], look: 'box', msg: 'A sunken treasure box rises up.' },
  ];
  // Stages that still hide a sun this family can wake.
  const waiting = (tools, found) => tools.includes('mirror') ? [...new Set(LIST.filter(x => !found.includes(x.id)).map(x => x.stage))] : [];

  for (const x of LIST) {
    if (!C.stages[x.stage]) continue;                       // a test may load only some chapters
    const room = C.stages[x.stage].rooms[x.room];
    room.ents.push({ t: 'sunspot', id: 'sun-' + x.id, col: x.sun[0], row: x.sun[1] });
    room.ents.push({ t: 'sunmark', scarab: x.id, col: x.mark[0], row: x.mark[1], look: x.look, msg: x.msg });
  }
  return { LIST, waiting };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Scarabs;
