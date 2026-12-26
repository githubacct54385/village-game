// Save system: localStorage plus JSON export/import with strict validation.
const Save = (() => {
  const KEY = 'villageGame.save';
  const VERSION = 5;            // 2 added the finished side quests, 3 the coins and shop, 4 the treasure chests, 5 Chapter Four's golden scarabs. Older files still load.
  const MAX_BYTES = 100 * 1024;
  const TOOLS = ['net', 'shovel', 'hook', 'sword', 'lantern', 'hammer', 'boots', 'launcher', 'mirror'];
  const VILLAGERS = ['fishmonger', 'baker', 'goat', 'flint', 'mitten', 'frosty', 'pim', 'moss', 'mews'];
  const COLLECTIBLES = ['sock', 'duck', 'potato-rock', 'fishing-hat', 'rolling-pin', 'golden-fish', 'glow-crystal', 'old-compass', 'village-medal', 'slime-crown', 'bottle-message', 'wind-up-frog', 'singing-shell', 'warm-pebble', 'ember-marshmallow', 'stone-spoon', 'snow-globe', 'lonely-mitten', 'tiny-sled', 'cat-whistle', 'tiny-pyramid'];
  const QUESTS = ['lost-things', 'pims-face', 'mews-bells'];
  const FIELDS_V1 = ['chapter', 'stage', 'tools', 'helped', 'collectibles', 'checkpoint', 'best'];
  const FIELDS_V2 = FIELDS_V1.concat(['quests']);
  const FIELDS_V3 = FIELDS_V2.concat(['coins', 'bought', 'worn']);
  const FIELDS_V4 = FIELDS_V3.concat(['chests']);
  const FIELDS = FIELDS_V4.concat(['scarabs']);
  const BY_VERSION = { 1: FIELDS_V1, 2: FIELDS_V2, 3: FIELDS_V3, 4: FIELDS_V4, 5: FIELDS };
  const SCARABS = ['s1-dig', 's1-runes', 's2-tunnel', 's2-home', 's3-village', 's3-lake'];
  const CHESTS = ['c1-river', 'c1-cave', 'c1-baker', 'c2-village', 'c2-tunnel', 'c2-spring'];
  // Silly shop things, by where they are worn. An owned thing is written 'dad:party' or 'son:party'.
  const SLOTS = { hat: ['party', 'propeller', 'chicken', 'crown'], cape: ['redcape', 'rainbowcape'], boots: ['pinkboots', 'bananaboots'], trail: ['sparkles', 'snowtrail', 'bubbles'], suit: ['dragonsuit', 'snowsuit', 'knight', 'goldsuit'] };
  const COSMETICS = ['dad', 'son'].flatMap(who => Object.values(SLOTS).flat().map(id => who + ':' + id));
  const slotOf = key => key.split(':')[0] + ':' + Object.keys(SLOTS).find(s => SLOTS[s].includes(key.split(':')[1]));

  function blank() {
    return { chapter: 1, stage: 1, tools: [], helped: [], collectibles: [], checkpoint: 0, best: 0, quests: [], coins: 0, bought: [], worn: [], chests: [], scarabs: [] };
  }

  // An older save has no quests, coins or chests yet. Anything that is not exactly an older shape is left alone to fail validation.
  function upgrade(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
    const keys = Object.keys(data);
    const old = [FIELDS_V1, FIELDS_V2, FIELDS_V3, FIELDS_V4].find(f => keys.length === f.length && f.every(k => keys.includes(k)));
    if (!old) return data;
    const full = blank();
    for (const k of old) full[k] = data[k];
    return full;
  }

  // FNV-1a checksum. Catches accidental damage, not deliberate tampering.
  function checksum(data, fields) {
    const text = JSON.stringify((fields || FIELDS).map(k => data[k]));
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16);
  }

  const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  const isList = (a, allowed) =>
    Array.isArray(a) && a.length <= allowed.length && a.every(x => allowed.includes(x)) && new Set(a).size === a.length;

  // Returns {ok:true, data} or {ok:false, error}. Never runs or inserts anything from the file.
  function validate(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'Save data is not an object.' };
    const keys = Object.keys(data);
    if (keys.length !== FIELDS.length || !FIELDS.every(k => keys.includes(k))) return { ok: false, error: 'Save has unexpected fields.' };
    if (!isInt(data.chapter, 1, 4)) return { ok: false, error: 'Unknown chapter.' };
    if (!isInt(data.stage, 1, 28)) return { ok: false, error: 'Unknown stage.' };
    if (!isList(data.tools, TOOLS)) return { ok: false, error: 'Bad tool list.' };
    if (!isList(data.helped, VILLAGERS)) return { ok: false, error: 'Bad villager list.' };
    if (!isList(data.collectibles, COLLECTIBLES)) return { ok: false, error: 'Bad collectibles list.' };
    if (!isList(data.quests, QUESTS)) return { ok: false, error: 'Bad quest list.' };
    if (!isInt(data.checkpoint, 0, 1)) return { ok: false, error: 'Bad checkpoint.' };
    if (!isInt(data.best, 0, 9999)) return { ok: false, error: 'Bad score.' };
    if (!isInt(data.coins, 0, 9999)) return { ok: false, error: 'Bad coin count.' };
    if (!isList(data.bought, COSMETICS)) return { ok: false, error: 'Bad shop list.' };
    if (!isList(data.worn, data.bought) || new Set(data.worn.map(slotOf)).size !== data.worn.length) return { ok: false, error: 'Bad outfit.' };
    if (!isList(data.chests, CHESTS)) return { ok: false, error: 'Bad chest list.' };
    if (!isList(data.scarabs, SCARABS)) return { ok: false, error: 'Bad scarab list.' };
    return { ok: true, data: Object.fromEntries(FIELDS.map(k => [k, data[k]])) };
  }

  function parseFile(text) {
    if (typeof text !== 'string' || text.length > MAX_BYTES) return { ok: false, error: 'File is too big to be a save.' };
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: 'That is not a save file.' }; }
    if (!obj || typeof obj !== 'object' || obj.game !== 'village-game') return { ok: false, error: 'That is not a Village Game save.' };
    const fields = [1, 2, 3, 4, VERSION].includes(obj.version) ? BY_VERSION[obj.version] : null;
    if (!fields) return { ok: false, error: 'This save is from a different version.' };
    // An old file may only hold what its own version had.
    if (obj.version !== VERSION && obj.data && typeof obj.data === 'object' && Object.keys(obj.data).some(k => !fields.includes(k))) return { ok: false, error: 'Save has unexpected fields.' };
    const v = validate(obj.version === VERSION ? obj.data : upgrade(obj.data));
    if (!v.ok) return v;
    if (obj.checksum !== checksum(v.data, fields)) return { ok: false, error: 'This save looks damaged (checksum mismatch).' };
    return v;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const v = validate(upgrade(JSON.parse(raw)));
      return v.ok ? v.data : null;
    } catch (e) { return null; }
  }
  function write(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }
  function exportText(data) {
    return JSON.stringify({ game: 'village-game', version: VERSION, data, checksum: checksum(data) }, null, 2);
  }

  return { blank, load, write, validate, parseFile, exportText, TOOLS, COLLECTIBLES, QUESTS, SLOTS, COSMETICS, CHESTS, SCARABS };
})();

// Lets the tests load this file in Node. Browsers ignore it.
if (typeof module !== 'undefined' && module.exports) module.exports = Save;
