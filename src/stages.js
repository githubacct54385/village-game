// The list of stages: 1 to 8 are Chapter One, 9 to 13 are Chapter Two, 14 to 19 are Chapter Three, 20 to 28 are Chapter Four. Only stages marked ready can be played so far .
// "grants" is what the family would normally have by the time they reach that stage.
// The test menu (?test) uses it so a stage can be tried on its own.
const Stages = (() => {
  // What the family has by a Chapter Two stage: everything from Chapter One, plus what is listed.
  const two = extra => ({ tools: ['net', 'shovel', 'lantern', 'hook'].concat(extra), helped: ['fishmonger', 'baker'] });
  const three = extra => two(['hammer', 'boots'].concat(extra));
  const four = extra => three(['launcher'].concat(extra));
  const desert = (id, name, extra) => ({ id, name, ready: true, grants: four(extra === undefined ? ['mirror'] : extra) });
  const LIST = [
    { id: 1, name: "Fishmonger's Bridge", ready: true, hasCheckpoint: true, grants: { tools: [], helped: [] } },
    { id: 2, name: 'Net Fishing', ready: true, grants: { tools: ['net'], helped: ['fishmonger'] } },
    { id: 3, name: "The Baker's Flour", ready: true, grants: { tools: ['net'], helped: ['fishmonger'] } },
    { id: 4, name: 'Digging', ready: true, grants: { tools: ['net', 'shovel'], helped: ['fishmonger', 'baker'] } },
    { id: 5, name: 'The Cave', ready: true, grants: { tools: ['net', 'shovel', 'lantern'], helped: ['fishmonger', 'baker'] } },
    { id: 6, name: 'The Hidden Tunnel', ready: true, grants: { tools: ['net', 'shovel', 'lantern', 'hook'], helped: ['fishmonger', 'baker'] } },
    { id: 7, name: 'Raft Run', ready: true, hasCheckpoint: true, grants: { tools: ['net', 'shovel', 'lantern', 'hook'], helped: ['fishmonger', 'baker'] } },
    { id: 8, name: 'The Village Gate', ready: true, grants: { tools: ['net', 'shovel', 'lantern', 'hook'], helped: ['fishmonger', 'baker'] } },
    { id: 9, name: 'Cinder Mountain', ready: true, grants: two([]) },
    { id: 10, name: 'The Frosty Tunnels', ready: true, grants: two(['hammer']) },
    { id: 11, name: 'The Lava River', ready: true, grants: two(['hammer']) },
    { id: 12, name: 'Big Ember', ready: true, grants: two(['hammer']) },
    { id: 13, name: 'The Way Home', ready: true, grants: two(['hammer', 'boots']) },
    { id: 14, name: 'Snowdrop Village', ready: true, grants: three([]) },
    { id: 15, name: 'The Whispering Pines', ready: true, grants: three(['launcher']) },
    { id: 16, name: 'The Frozen Lake', ready: true, grants: three(['launcher']) },
    { id: 17, name: 'The Cliff Ride', ready: true, sled: 'ride', hasCheckpoint: true, grants: three(['launcher']) },
    { id: 18, name: 'The Snow Giant', ready: true, sled: 'giant', grants: three(['launcher']) },
    { id: 19, name: 'Faces for Everyone', ready: true, grants: three(['launcher']) },
    desert(20, 'Palm Hollow', []), desert(21, 'The Lost Dunes'), desert(22, 'The Ring Door'), desert(23, 'The Hall of Sunbeams'),
    desert(24, 'The Scale Room'), desert(25, 'The Hidden Path'), desert(26, 'The Water Steps'), desert(27, "The Pharaoh's Court"),
    desert(28, 'The Great Boulder Escape'),
  ];
  const byId = id => LIST.find(s => s.id === id) || null;
  // The first stage that can be played, for New Game.
  const firstPlayable = () => LIST.find(s => s.ready);
  return { LIST, byId, firstPlayable };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Stages;
