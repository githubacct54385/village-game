// Save system: localStorage plus JSON export/import with strict validation.
const Save = (() => {
  const KEY = 'villageGame.save';
  const VERSION = 1;
  const MAX_BYTES = 100 * 1024;
  const TOOLS = ['net', 'shovel', 'hook', 'sword', 'lantern'];
  const VILLAGERS = ['fishmonger', 'baker', 'goat'];
  const COLLECTIBLES = ['sock', 'duck', 'potato-rock', 'fishing-hat', 'rolling-pin', 'golden-fish', 'glow-crystal', 'old-compass', 'village-medal', 'slime-crown'];
  const FIELDS = ['chapter', 'stage', 'tools', 'helped', 'collectibles', 'checkpoint', 'best'];

  function blank() {
    return { chapter: 1, stage: 1, tools: [], helped: [], collectibles: [], checkpoint: 0, best: 0 };
  }

  // FNV-1a checksum. Catches accidental damage, not deliberate tampering.
  function checksum(data) {
    const text = JSON.stringify(FIELDS.map(k => data[k]));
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
    if (!isInt(data.chapter, 1, 1)) return { ok: false, error: 'Unknown chapter.' };
    if (!isInt(data.stage, 1, 8)) return { ok: false, error: 'Unknown stage.' };
    if (!isList(data.tools, TOOLS)) return { ok: false, error: 'Bad tool list.' };
    if (!isList(data.helped, VILLAGERS)) return { ok: false, error: 'Bad villager list.' };
    if (!isList(data.collectibles, COLLECTIBLES)) return { ok: false, error: 'Bad collectibles list.' };
    if (!isInt(data.checkpoint, 0, 1)) return { ok: false, error: 'Bad checkpoint.' };
    if (!isInt(data.best, 0, 9999)) return { ok: false, error: 'Bad score.' };
    return { ok: true, data: Object.fromEntries(FIELDS.map(k => [k, data[k]])) };
  }

  function parseFile(text) {
    if (typeof text !== 'string' || text.length > MAX_BYTES) return { ok: false, error: 'File is too big to be a save.' };
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: 'That is not a save file.' }; }
    if (!obj || typeof obj !== 'object' || obj.game !== 'village-game') return { ok: false, error: 'That is not a Village Game save.' };
    if (obj.version !== VERSION) return { ok: false, error: 'This save is from a different version.' };
    const v = validate(obj.data);
    if (!v.ok) return v;
    if (obj.checksum !== checksum(v.data)) return { ok: false, error: 'This save looks damaged (checksum mismatch).' };
    return v;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const v = validate(JSON.parse(raw));
      return v.ok ? v.data : null;
    } catch (e) { return null; }
  }
  function write(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }
  function exportText(data) {
    return JSON.stringify({ game: 'village-game', version: VERSION, data, checksum: checksum(data) }, null, 2);
  }

  return { blank, load, write, validate, parseFile, exportText, TOOLS, COLLECTIBLES };
})();

// Lets the tests load this file in Node. Browsers ignore it.
if (typeof module !== 'undefined' && module.exports) module.exports = Save;
