// Music and sound effects, all made in code with the Web Audio API: no sound files and no downloads.
// Browsers only allow sound after a key press or click, so nothing starts before the first one.
// Without Web Audio (or in the tests) every call quietly does nothing.
const Sound = (() => {
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);       // MIDI note number to frequency

  // Music: one step is `step` seconds. Each list is MIDI notes, 0 is a rest, and the lists loop.
  const TRACKS = {
    village: { step: 0.24, lead: 'triangle', vol: 0.5,
      tune: [76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 76, 74, 72, 0, 0, 0, 76, 0, 79, 0, 84, 81, 79, 0, 74, 76, 77, 74, 72, 0, 0, 0],
      bass: [48, 0, 55, 0, 48, 0, 55, 0, 43, 0, 55, 0, 48, 0, 55, 0, 45, 0, 57, 0, 41, 0, 53, 0, 43, 0, 55, 0, 48, 0, 55, 0] },
    cave: { step: 0.38, lead: 'sine', vol: 0.55,
      tune: [69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 0, 0, 0, 0, 0, 0, 69, 0, 0, 72, 0, 0, 77, 0, 76, 0, 0, 0, 0, 0, 0, 0],
      bass: [45, 0, 0, 0, 52, 0, 0, 0, 50, 0, 0, 0, 52, 0, 0, 0, 45, 0, 0, 0, 52, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0] },
    boss: { step: 0.15, lead: 'square', vol: 0.22,
      tune: [64, 0, 0, 0, 67, 0, 66, 0, 64, 0, 0, 0, 0, 0, 0, 0, 64, 0, 0, 0, 67, 0, 69, 0, 70, 0, 69, 0, 67, 0, 0, 0],
      bass: [40, 40, 0, 40, 43, 0, 40, 0, 40, 40, 0, 40, 46, 0, 45, 0] },
    raft: { step: 0.17, lead: 'triangle', vol: 0.45,
      tune: [72, 76, 79, 76, 74, 0, 77, 0, 76, 79, 84, 79, 77, 0, 74, 0],
      bass: [48, 0, 55, 0, 50, 0, 57, 0, 48, 0, 55, 0, 43, 0, 55, 0] },
    mountain: { step: 0.26, lead: 'triangle', vol: 0.5,
      tune: [69, 0, 72, 74, 76, 0, 74, 72, 69, 0, 67, 0, 69, 0, 0, 0, 76, 0, 79, 76, 74, 0, 72, 74, 76, 74, 72, 67, 69, 0, 0, 0],
      bass: [45, 0, 52, 0, 45, 0, 52, 0, 43, 0, 50, 0, 45, 0, 52, 0] },
    desert: { step: 0.27, lead: 'triangle', vol: 0.5,
      tune: [74, 0, 75, 78, 79, 0, 78, 75, 74, 0, 0, 0, 72, 74, 75, 0, 79, 0, 81, 82, 81, 79, 78, 0, 79, 78, 75, 72, 74, 0, 0, 0],
      bass: [50, 0, 57, 0, 50, 0, 57, 0, 43, 0, 55, 0, 50, 0, 57, 0] },
    tundra: { step: 0.32, lead: 'sine', vol: 0.55,
      tune: [79, 0, 83, 0, 86, 0, 84, 83, 79, 0, 0, 0, 81, 0, 79, 0, 76, 0, 79, 0, 81, 0, 83, 81, 79, 0, 0, 0, 0, 0, 0, 0],
      bass: [43, 0, 0, 0, 50, 0, 0, 0, 40, 0, 0, 0, 47, 0, 0, 0, 36, 0, 0, 0, 43, 0, 0, 0, 38, 0, 0, 0, 45, 0, 0, 0] },
    sleigh: { step: 0.18, lead: 'triangle', vol: 0.45, bells: [1, 0, 1, 1],
      tune: [76, 76, 76, 0, 76, 76, 76, 0, 76, 79, 72, 74, 76, 0, 0, 0, 77, 77, 77, 77, 77, 76, 76, 0, 79, 79, 77, 74, 72, 0, 0, 0],
      bass: [48, 0, 55, 0, 48, 0, 55, 0, 41, 0, 53, 0, 43, 0, 55, 0] },
    garden: { step: 0.3, lead: 'sine', vol: 0.6,
      tune: [84, 0, 88, 0, 91, 0, 88, 0, 86, 0, 89, 0, 93, 0, 0, 0],
      bass: [60, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 67, 0, 0, 0] },
  };

  // Effects: a list of [from Hz, to Hz, seconds, wave, volume, delay] tones; 'noise' as the wave is a hiss.
  const seq = (notes, len, wave, vol, gap) => notes.map((m, i) => [hz(m), hz(m), len, wave || 'square', vol || 0.25, i * (gap || len)]);
  const FX = {
    swing: [[2400, 500, 0.12, 'noise', 0.5]],
    bonk: [[300, 90, 0.16, 'triangle', 0.7]],
    pop: [[500, 1100, 0.09, 'square', 0.3], [900, 200, 0.14, 'noise', 0.4, 0.05]],
    hit: [[220, 60, 0.2, 'sawtooth', 0.45], [1500, 300, 0.12, 'noise', 0.5]],
    clang: [[1250, 1180, 0.18, 'square', 0.2], [1870, 1800, 0.14, 'square', 0.15]],
    slam: [[120, 35, 0.45, 'sawtooth', 0.6], [600, 80, 0.4, 'noise', 0.7]],
    warn: seq([76, 76], 0.1, 'square', 0.2, 0.22),
    hurt: [[520, 180, 0.22, 'square', 0.25]],
    scrape: [[380, 260, 0.14, 'noise', 0.35]],
    click: [[900, 600, 0.05, 'square', 0.3]],
    gate: [[90, 200, 0.4, 'sawtooth', 0.25], [300, 700, 0.35, 'noise', 0.3]],
    hook: [[400, 1300, 0.24, 'sawtooth', 0.18]],
    thunk: [[180, 60, 0.14, 'triangle', 0.8], [800, 200, 0.08, 'noise', 0.4]],
    dig: [[700, 150, 0.14, 'noise', 0.6], [500, 120, 0.14, 'noise', 0.5, 0.14]],
    splash: [[1800, 300, 0.3, 'noise', 0.5]],
    bell: [[1046, 1040, 0.9, 'sine', 0.45], [1568, 1560, 0.7, 'sine', 0.25], [2637, 2630, 0.4, 'sine', 0.1]],
    talk: [[620, 700, 0.05, 'square', 0.14]],
    locked: seq([48, 45], 0.1, 'square', 0.25),
    wrong: seq([58, 52], 0.16, 'sawtooth', 0.22),
    right: seq([79, 86], 0.1, 'triangle', 0.4),
    item: seq([76, 79, 83, 88], 0.09, 'triangle', 0.4),
    tool: seq([67, 72, 76, 79], 0.13, 'square', 0.25).concat([[hz(84), hz(84), 0.55, 'square', 0.28, 0.52], [hz(76), hz(76), 0.55, 'triangle', 0.4, 0.52]]),
    solved: seq([72, 76, 79, 84], 0.1, 'triangle', 0.4),
    secret: seq([79, 78, 75, 69, 68, 76, 80, 84], 0.11, 'square', 0.2),
    victory: seq([72, 72, 72, 76, 79, 76, 79, 84], 0.13, 'square', 0.25).concat(seq([60, 67, 72], 0.5, 'triangle', 0.35, 0.35)),
    stepGrass: [[1200, 700, 0.05, 'noise', 0.1]],
    stepStone: [[2600, 1800, 0.035, 'noise', 0.1]],
    stepWood: [[220, 130, 0.05, 'triangle', 0.22]],
    stepSnow: [[900, 300, 0.08, 'noise', 0.16]],
    throw: [[700, 1500, 0.12, 'noise', 0.35]],
    poof: [[900, 150, 0.18, 'noise', 0.5]],
    whistle: [[900, 1800, 0.28, 'sine', 0.4], [1800, 1200, 0.3, 'sine', 0.35, 0.3]],
  };

  let ac = null, fxOut = null, musicOut = null, hiss = null, timer = null, wanted = null, playing = null, step = 0, nextAt = 0;
  const last = {};
  const opts = () => (typeof Options !== 'undefined' ? Options.read() : { music: true, sounds: true });

  function setup() {
    const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctx) return false;
    if (!ac) {
      ac = new Ctx();
      fxOut = ac.createGain(); fxOut.gain.value = 0.5; fxOut.connect(ac.destination);
      musicOut = ac.createGain(); musicOut.gain.value = 0.16; musicOut.connect(ac.destination);   // music sits well under the effects
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(schedule, 80);
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }

  function tone(out, from, to, len, wave, vol, at) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    g.connect(out);
    let src;
    if (wave === 'noise') {
      src = ac.createBufferSource(); src.buffer = hiss;
      const band = ac.createBiquadFilter(); band.type = 'bandpass';
      band.frequency.setValueAtTime(from, at); band.frequency.exponentialRampToValueAtTime(to, at + len);
      src.connect(band); band.connect(g);
    } else {
      src = ac.createOscillator(); src.type = wave;
      src.frequency.setValueAtTime(from, at); src.frequency.exponentialRampToValueAtTime(to, at + len);
      src.connect(g);
    }
    src.start(at); src.stop(at + len + 0.02);
  }

  // Queue the notes that are due in the next quarter of a second.
  function schedule() {
    const track = opts().music ? TRACKS[wanted] : null;
    if (!ac || ac.state !== 'running' || !track) { playing = null; return; }
    if (playing !== wanted) { playing = wanted; step = 0; nextAt = ac.currentTime + 0.05; }
    if (nextAt < ac.currentTime) nextAt = ac.currentTime;
    while (nextAt < ac.currentTime + 0.25) {
      const m = track.tune[step % track.tune.length], b = track.bass[step % track.bass.length];
      if (m) tone(musicOut, hz(m), hz(m), track.step * 1.7, track.lead, track.vol, nextAt);
      if (b) tone(musicOut, hz(b), hz(b), track.step * 1.5, 'triangle', 0.6, nextAt);
      if (track.bells && track.bells[step % track.bells.length]) tone(musicOut, 3520, 3480, 0.09, 'square', 0.07, nextAt);
      step++; nextAt += track.step;
    }
  }

  // gap = shortest time in seconds before the same effect may sound again
  function play(name, gap) {
    if (!ac || ac.state !== 'running' || !FX[name] || !opts().sounds) return;
    const now = ac.currentTime;
    if (now - (last[name] === undefined ? -9 : last[name]) < (gap === undefined ? 0.06 : gap)) return;
    last[name] = now;
    for (const [from, to, len, wave, vol, delay] of FX[name]) tone(fxOut, from, to, len, wave, vol, now + (delay || 0));
  }

  // Which tune should be going. null is silence.
  const music = name => { wanted = TRACKS[name] ? name : null; };

  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', setup);
    document.addEventListener('pointerdown', setup);
    document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  }

  return { TRACKS, FX, play, music, wanted: () => wanted };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Sound;
