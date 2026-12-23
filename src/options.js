// Options (difficulty) and the raft run's difficulty tables.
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

  function clean(v) { return LEVELS.includes(v) ? v : DEFAULT; }
  function difficulty() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      return clean(raw && raw.difficulty);
    } catch (e) { return DEFAULT; }
  }
  function setDifficulty(level) {
    try { localStorage.setItem(KEY, JSON.stringify({ difficulty: clean(level) })); return true; } catch (e) { return false; }
  }
  function raft(level) { return RAFT[clean(level === undefined ? difficulty() : level)]; }

  return { LEVELS, DEFAULT, RAFT, difficulty, setDifficulty, raft, clean };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Options;
