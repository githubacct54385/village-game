// Options (difficulty, music, sounds, keyboard sides) and the raft run's difficulty tables.
// Options are kept apart from the save file, so they are not part of export and import.
const Options = (() => {
  const KEY = 'villageGame.options';
  const LEVELS = ['easy', 'normal', 'hard'];
  const DEFAULT = 'easy';   // gentle by default: a first-time 6-year-old plays with a parent

  // Raft run numbers. Speeds are pixels per game step (60 steps a second).
  // warn is the notice before a fish arrives, in steps. The spec requires at least 2 seconds (120 steps).
  const RAFT = {
    easy:   { fishSpeed: 0.5, rapidsSpeed: 0.75, warn: 150, reachX: 46, reachY: 28, spawn: 140, rapidsSpawn: 100 },
    normal: { fishSpeed: 0.6, rapidsSpeed: 0.9,  warn: 130, reachX: 42, reachY: 26, spawn: 120, rapidsSpawn: 80 },
    hard:   { fishSpeed: 0.9, rapidsSpeed: 1.3,  warn: 120, reachX: 28, reachY: 18, spawn: 100, rapidsSpawn: 65 },
  };

  // The two halves of the keyboard. Dad has the right half and the son the left, unless the family swaps them.
  const SIDES = {
    left: { keys: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' }, act: ['KeyE'], label: 'WASD', actName: 'E', mode: 'KeyQ', modeName: 'Q' },
    right: { keys: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }, act: ['ShiftRight', 'Slash'], label: 'ARROWS', actName: 'R-SHIFT or /', mode: 'Enter', modeName: 'ENTER' },
  };

  function clean(v) { return LEVELS.includes(v) ? v : DEFAULT; }
  // Everything stored, with anything odd replaced by the default.
  function read() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* blocked or damaged: use the defaults */ }
    const own = k => !!raw && typeof raw === 'object' && Object.prototype.hasOwnProperty.call(raw, k) ? raw[k] : undefined;
    return { difficulty: clean(own('difficulty')), music: own('music') !== false, sounds: own('sounds') !== false, swap: own('swap') === true };
  }
  function write(change) {
    try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), change))); return true; } catch (e) { return false; }
  }
  const difficulty = () => read().difficulty;
  const setDifficulty = level => write({ difficulty: clean(level) });
  // key = 'music', 'sounds' or 'swap'
  const flip = key => (['music', 'sounds', 'swap'].includes(key) ? write({ [key]: !read()[key] }) : false);
  // Which keys 'dad' or 'son' uses right now.
  const controls = who => SIDES[(who === 'dad') !== read().swap ? 'right' : 'left'];

  function raft(level) { return RAFT[clean(level === undefined ? difficulty() : level)]; }

  return { LEVELS, DEFAULT, RAFT, difficulty, setDifficulty, raft, clean, read, flip, controls };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Options;
