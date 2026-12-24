// The list of stages in Chapter One. Only stages marked ready can be played so far .
// "grants" is what the family would normally have by the time they reach that stage.
// The test menu (?test) uses it so a stage can be tried on its own.
const Stages = (() => {
  const LIST = [
    { id: 1, name: "Fishmonger's Bridge", ready: true, hasCheckpoint: true, grants: { tools: [], helped: [] } },
    { id: 2, name: 'Net Fishing', ready: true, grants: { tools: ['net'], helped: ['fishmonger'] } },
    { id: 3, name: "The Baker's Flour", ready: true, grants: { tools: ['net'], helped: ['fishmonger'] } },
    { id: 4, name: 'Digging', ready: true, grants: { tools: ['net', 'shovel'], helped: ['fishmonger', 'baker'] } },
    { id: 5, name: 'The Cave', ready: true, grants: { tools: ['net', 'shovel', 'lantern'], helped: ['fishmonger', 'baker'] } },
    { id: 6, name: 'The Hidden Tunnel', ready: true, grants: { tools: ['net', 'shovel', 'lantern', 'hook'], helped: ['fishmonger', 'baker'] } },
    { id: 7, name: 'Raft Run', ready: true, hasCheckpoint: true, grants: { tools: ['net', 'shovel', 'lantern', 'hook'], helped: ['fishmonger', 'baker'] } },
    { id: 8, name: 'The Village Gate', ready: true, grants: { tools: ['net', 'shovel', 'lantern', 'hook'], helped: ['fishmonger', 'baker'] } },
  ];
  const byId = id => LIST.find(s => s.id === id) || null;
  // The first stage that can be played, for New Game.
  const firstPlayable = () => LIST.find(s => s.ready);
  return { LIST, byId, firstPlayable };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Stages;
