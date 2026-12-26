// The puzzle pieces of Chapter Four (and the golden sun marks hidden back in Chapters One to Three).
// adventure.js owns the players and the room; this file owns the rules and the pictures of these things:
//   seal     a stone door that opens for good once every flag in `needs` is set
//   turner   something ACTION turns a quarter at a time (statue, ring crank); `match` watches a group of them
//   spinner  a ring that turns while both heroes stand on its two plates
//   sunspot  a shaft of light: the son stands in it and his Sun Mirror sends a beam, ACTION turns the aim
//   mirror, gem, sunmark   the beam bounces off mirrors, lights gems and wakes golden suns
//   weight, scale          carry numbered stones to make both sides the same
//   pit, lamp              a dark floor whose safe tiles only show while a partner stands still at a lamp
//   pipe, flow             stone channels that are turned to lead the water to a wheel
//   choice   one of the answers to a riddle
//   boulder  it rolls after you, and only ever bumps
// Nothing here can be spoiled for good: everything turns round again, goes back, or waits.
const Puzzles = (() => {
  const T = 16, OY = 2, COLS = 20, ROWS = 11;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];            // up, right, down, left
  const PICS = ['sun', 'cat', 'fish', 'eye'];
  const GOLDS = ['#fff2a0', '#f0c53c', '#a8801a', '#2b1d14'];
  const STONES = ['#f0dcb0', '#cfae74', '#8f7244', '#2b1d14'];
  const cx = c => c * T + 8, cy = r => OY + r * T + 8;
  const key = (c, r) => c + ',' + r;

  function sparkle(ctx, x, y, t) {
    const k = Math.floor(t / 8) % 4;
    ctx.fillStyle = '#fffbe0'; ctx.fillRect(x, y - k, 1, 1 + k * 2); ctx.fillRect(x - k, y, 1 + k * 2, 1);
  }

  // ---------------------------------------------------------------- channels
  // A board is just the path the water should take. Each stone's shape and right way round come from it.
  function pipesOf(path) {
    const side = (a, b) => DIRS.findIndex(([dx, dy]) => a[0] + dx === b[0] && a[1] + dy === b[1]);
    return path.map((p, i) => {
      const from = i ? side(p, path[i - 1]) : 3, to = i < path.length - 1 ? side(p, path[i + 1]) : 1;
      const straight = (from + 2) % 4 === to;
      // a straight stone at turn r joins r and r+2; a bent one joins r and r+1
      const rot = straight ? from % 2 : (from + 1) % 4 === to ? from : to;
      return { col: p[0], row: p[1], shape: straight ? 'I' : 'L', solved: rot };
    });
  }
  const openings = (shape, rot) => shape === 'I' ? [rot % 4, (rot + 2) % 4] : [rot % 4, (rot + 1) % 4];

  // ---------------------------------------------------------------- the engine's side
  function make(E) {
    const room = () => E.room(), rt = () => E.rt(), s = () => E.s();
    const ents = t => room().ents.filter(e => e.t === t);
    const flag = k => !!s().flags[k];
    const near = (p, e, dx, dy) => Math.abs(p.x - cx(e.col)) < (dx || 20) && Math.abs(p.y - 3 - cy(e.row)) < (dy || 18);
    const hasMirror = () => E.hasTool('mirror');
    const who = p => p.who;
    const scarabFound = id => s().inv.scarabs.includes(id);

    // Set up what belongs to this visit to the room.
    function enter() {
      const r = rt();
      r.turn = {}; r.mirror = {}; r.aim = 0; r.pan = []; r.held = {}; r.round = 0; r.pipe = {}; r.fixed = {}; r.lit = r.lit || {};
      for (const e of ents('turner')) r.turn[e.id] = flag(e.group) ? e.want : e.start;
      for (const e of ents('spinner')) { r.turn[e.id] = flag(e.group) ? e.want : e.start; r.spin = 0; }
      for (const e of ents('mirror')) r.mirror[e.id] = e.o;
      for (const e of ents('flow')) pipesOf(e.path).forEach((q, i) => {
        r.pipe[key(q.col, q.row)] = flag(e.flag) ? q.solved : (q.solved + 1 + (i * 5) % 3) % 4;
      });
      r.boulder = null; r.safe = {};
      const b = ents('boulder')[0];
      if (b) r.boulder = { x: -40, wait: b.delay, warned: false };
      r.beam = []; r.source = null;
    }

    const sealRects = () => ents('seal').filter(e => !flag(e.id)).map(e => ({ x: e.col * T, y: OY + e.rows[0] * T, w: T, h: e.rows.length * T }));
    // Things that stand on the floor and cannot be walked through.
    function solidRects() {
      const out = [];
      for (const e of room().ents) {
        if (['turner', 'mirror', 'gem', 'choice', 'landmark', 'scale', 'sunmark', 'painting'].includes(e.t) && !e.flat) out.push({ x: e.col * T + 3, y: OY + e.row * T + 6, w: 10, h: 9 });
      }
      return out;
    }

    // ------------------------------------------------------------ the sunbeam
    const spotUnder = p => ents('sunspot').find(e => Math.abs(p.x - cx(e.col)) < 10 && Math.abs(p.y - 3 - cy(e.row)) < 10);
    function beamStops(c, r) {
      const ch = (rt().grid[r] || [])[c];
      if (ch === undefined || ch === '#' || ch === 'T') return true;
      const x = c * T, y = OY + r * T;
      return E.doorRects().some(g => g.x < x + T && g.x + g.w > x && g.y < y + T && g.y + g.h > y);
    }
    // Walk the beam tile by tile from a starting tile. Returns the corners, and every tile it crosses.
    function trace(col, row, dir) {
      const pts = [[cx(col), cy(row)]], tiles = [];
      let c = col, r = row, d = dir;
      for (let i = 0; i < 60; i++) {
        c += DIRS[d][0]; r += DIRS[d][1];
        if (beamStops(c, r)) { pts.push([cx(c) - DIRS[d][0] * 8, cy(r) - DIRS[d][1] * 8]); break; }
        tiles.push(key(c, r));
        const m = ents('mirror').find(e => e.col === c && e.row === r);
        const block = rt().blocks.find(b => b.mirror !== undefined && Math.floor((b.x + 7) / T) === c && Math.floor((b.y + 7 - OY) / T) === r);
        const o = m ? rt().mirror[m.id] : block ? block.mirror : null;
        if (o === null) continue;
        pts.push([cx(c), cy(r)]);
        d = o === 0 ? [1, 0, 3, 2][d] : [3, 2, 1, 0][d];       // 0 is "/", 1 is "\"
      }
      return { pts, tiles };
    }
    function updateBeam() {
      const r = rt(), son = E.sonP, spot = hasMirror() && spotUnder(son);
      r.beam = []; r.source = null;
      if (!spot) return;
      if (r.source !== spot.id && r.aimAt !== spot.id) { r.aimAt = spot.id; r.aim = spot.aim || 0; }
      r.source = spot.id;
      if (spot.reveals && !flag(spot.reveals)) { s().flags[spot.reveals] = true; Sound.play('secret'); E.say(spot.msg, 300); }
      const beam = trace(spot.col, spot.row, r.aim);
      r.beam = beam.pts;
      for (const g of ents('gem')) if (!flag(g.id) && (!g.after || flag(g.after)) && beam.tiles.includes(key(g.col, g.row))) {
        s().flags[g.id] = true; Sound.play('right'); E.burst(cx(g.col), cy(g.row), '#ffe36e', 24); E.say(g.msg || 'The sun gem wakes up!', 200);
      }
      for (const m of ents('sunmark')) if (!scarabFound(m.scarab) && beam.tiles.includes(key(m.col, m.row))) {
        E.scarab(m.scarab); Sound.play('secret'); E.burst(cx(m.col), cy(m.row), '#ffe36e', 40); E.say(m.msg + ' A golden scarab! (' + s().inv.scarabs.length + ' of 6)', 300);
        if (s().inv.scarabs.length === 6) E.say('All six golden scarabs! The golden pharaoh outfit is yours. Look in the Silly Shop.', 360);
      }
    }

    // ------------------------------------------------------------ rules that run every step
    function occupied(id) {
      const pl = ents('plate').find(p => p.id === id);
      return [E.dadP, E.sonP].find(p => Math.abs(p.x - cx(pl.col)) < 8 && Math.abs(p.y - 3 - cy(pl.row)) < 8);
    }
    function update() {
      const r = rt(), f = E.f();
      updateBeam();
      for (const e of ents('spinner')) {
        if (flag(e.group)) continue;
        const a = occupied(e.plates[0]), b = occupied(e.plates[1]);
        if (a && b && a !== b) {
          if (++r.spin >= 100) { r.spin = 40; r.turn[e.id] = (r.turn[e.id] + 1) % 4; Sound.play('scrape'); E.say('The middle ring turns: ' + PICS[r.turn[e.id]].toUpperCase() + '. Step off when it is right!', 120); }
        } else r.spin = 0;
      }
      for (const e of ents('match')) if (!flag(e.id) && e.of.every(id => {
        const t = room().ents.find(x => x.id === id && (x.t === 'turner' || x.t === 'spinner'));
        return r.turn[id] === t.want;
      }) && (!e.stepOff || !ents('spinner').some(sp => occupied(sp.plates[0]) && occupied(sp.plates[1])))) {
        s().flags[e.id] = true; Sound.play('solved'); E.say(e.msg, 260);
      }
      for (const e of ents('seal')) if (!flag(e.id) && e.needs.every(flag)) {
        s().flags[e.id] = true; Sound.play('gate'); E.burst(cx(e.col), cy(e.rows[0]) + 8, '#ffe36e', 24); if (e.msg) E.say(e.msg, 240);
      }
      for (const e of ents('pit')) updatePit(e);
      for (const e of ents('flow')) if (!flag(e.flag) && flows(e)) {
        s().flags[e.flag] = true; Sound.play('solved'); Sound.play('splash'); E.say(e.msg || 'The water rushes down and turns the wheel!', 260);
      }
      if (r.boulder) updateBoulder(ents('boulder')[0], f);
    }

    // ------------------------------------------------------------ the hidden path
    const inZone = (p, z) => { const c = Math.floor(p.x / T), r = Math.floor((p.y - 3 - OY) / T); return c >= z[0] && c <= z[2] && r >= z[1] && r <= z[3]; };
    function lampLit() {
      return ents('lamp').some(l => [E.dadP, E.sonP].some(p => Math.abs(p.x - cx(l.col)) < 9 && Math.abs(p.y - 3 - cy(l.row)) < 9 && !(p.moving > 0)));
    }
    function updatePit(e) {
      const r = rt(), safe = new Set(e.safe.map(([c, row]) => key(c, row)));
      for (const p of [E.dadP, E.sonP]) {
        if (!inZone(p, e.zone)) { r.safe[p.who] = [p.x, p.y]; continue; }
        const at = key(Math.floor(p.x / T), Math.floor((p.y - 3 - OY) / T));
        if (safe.has(at)) { if (Options.difficulty() !== 'hard') r.safe[p.who] = [p.x, p.y]; continue; }
        const back = r.safe[p.who] || [cx(1), cy(5)];
        E.burst(p.x, p.y - 4, '#8a7a5a', 16); Sound.play('poof');
        p.x = back[0]; p.y = back[1]; p.kb = null;
        E.say(lampLit() ? 'Whoops! Stay on the glowing tiles.' : 'Whoops! Someone stand STILL on a lamp to show the safe tiles.', 200);
      }
    }

    // ------------------------------------------------------------ the water
    function flows(e) {
      const r = rt(), stones = pipesOf(e.path);
      let [c, row] = e.path[0], from = 3;
      for (let i = 0; i < stones.length + 1; i++) {
        const q = stones.find(x => x.col === c && x.row === row);
        if (!q || (e.fix && e.fix.at === stones.indexOf(q) && !r.fixed[key(c, row)])) return false;
        const open = openings(q.shape, r.pipe[key(c, row)]);
        if (!open.includes(from)) return false;
        const to = open.find(d => d !== from), last = e.path[e.path.length - 1];
        if (c === last[0] && row === last[1] && to === 1) return true;
        c += DIRS[to][0]; row += DIRS[to][1]; from = (to + 2) % 4;
      }
      return false;
    }
    // The stone nearest to a player, if one is within reach.
    function stoneBy(p) {
      let best = null, bd = 14;
      for (const e of ents('flow')) if (!flag(e.flag)) pipesOf(e.path).forEach((q, i) => {
        const d = Math.hypot(p.x - cx(q.col), p.y - 3 - cy(q.row));
        if (d < bd) { bd = d; best = { e, q, i }; }
      });
      return best;
    }

    // ------------------------------------------------------------ the boulder
    function updateBoulder(b, f) {
      const r = rt(), bo = r.boulder;
      if (bo.wait > 0) {
        if (--bo.wait === 180) { Sound.play('warn'); E.say('RUMBLE... the boulder is coming! Keep moving to the right!', 180); }
        if (bo.wait < 180) E.shake(3);
        return;
      }
      bo.x += b.speed * ({ easy: 0.8, normal: 1, hard: 1.3 }[Options.difficulty()] || 1);
      if (f % 20 === 0) { Sound.play('thunk', 0.3); E.shake(5); }
      const caught = [E.dadP, E.sonP].filter(p => !p.zip && p.x < bo.x + 30);
      if (caught.length) {
        Sound.play('hurt'); for (const p of caught) { p.kb = { vx: 2.4, vy: 0, t: 14 }; p.hurtT = 70; p.grab = null; }
        bo.x = -40; bo.wait = b.delay; E.say('Bump! The boulder rolls back for another run. You can do it!', 220);
      }
      if (bo.x > 380) { bo.x = -40; bo.wait = b.delay; }
    }

    // ------------------------------------------------------------ ACTION
    // Returns true if a puzzle piece used the key.
    function act(p) {
      const r = rt(), me = p === E.dadP ? E.dadP : E.sonP;
      // the son in a shaft of light turns his mirror
      const spot = p === E.sonP && spotUnder(p);
      if (spot) {
        if (!hasMirror()) { E.say('A warm shaft of light. It would love to meet a mirror...', 200); return true; }
        r.aim = (r.aim + 1) % 4; r.aimAt = spot.id; Sound.play('click'); return true;
      }
      for (const m of ents('sunmark')) if (near(p, m, 24, 22) && !scarabFound(m.scarab)) {
        E.say(hasMirror() ? 'A golden sun! Son: stand in the shaft of light and aim your mirror here.' : 'A golden sun is carved here. Something that shines might wake it, one day.', 260); return true;
      }
      for (const e of ents('turner')) if (near(p, e, 22, 20)) {
        if (flag(e.group)) { E.say('It is just right. No need to move it.', 140); return true; }
        if (e.who && e.who !== who(me)) { E.say(e.who === 'dad' ? 'Too heavy! Dad can turn this one.' : 'A tiny handle. Son can turn this one.', 180); return true; }
        r.turn[e.id] = (r.turn[e.id] + 1) % 4; Sound.play('scrape');
        if (e.linked && Options.difficulty() === 'hard') r.turn[e.linked] = (r.turn[e.linked] + 1) % 4;
        return true;
      }
      for (const e of ents('mirror')) if (near(p, e, 22, 20)) { r.mirror[e.id] = 1 - r.mirror[e.id]; Sound.play('click'); return true; }
      for (const e of ents('scale')) if (near(p, e, 30, 24)) return useScale(e, p);
      for (const e of ents('weight')) if (!r.pan.includes(e.n) && !Object.values(r.held).includes(e.n) && near(p, e, 14, 14) && !flag(e.flag)) {
        if (e.who && e.who !== p.who) { E.say(e.who === 'dad' ? 'Oof, too heavy! That one is for Dad.' : 'That little one is for Son to carry.', 180); return true; }
        r.held[p.who] = e.n; Sound.play('item'); E.say(p.name + ' picked up the ' + e.n + '. Take it to the scale!', 180); return true;
      }
      for (const e of ents('choice')) if (near(p, e, 22, 20) && !flag(e.step) && (!e.after || flag(e.after))) {
        if (e.lit && !flag(e.lit)) { E.say('Three pharaohs, all the same... Dad, light the big torch and look again.', 240); return true; }
        if (e.right) { s().flags[e.step] = true; Sound.play('solved'); E.burst(cx(e.col), cy(e.row), '#ffe36e', 24); E.say(e.yes, 280); }
        else { Sound.play('wrong'); E.say(e.no, 240); }
        return true;
      }
      for (const e of ents('painting')) if (near(p, e, 22, 24)) { Sound.play('talk'); E.say(e.text, 360); return true; }
      for (const e of ents('landmark')) if (e.say && near(p, e, 22, 22)) { E.say(e.say, 220); return true; }
      const st = stoneBy(p);
      if (st) return turnStone(st, p);
      return false;
    }
    function useScale(e, p) {
      const r = rt();
      if (flag(e.flag)) { E.say('Perfectly balanced.', 120); return true; }
      const n = r.held[p.who];
      if (!n) {
        if (!r.pan.length) { E.say('Carry a stone here. Make the right side the same as the left!', 220); return true; }
        r.pan = []; Sound.play('thunk'); E.say('You tip the stones off. They go back to their places.', 180); return true;
      }
      delete r.held[p.who]; r.pan.push(n); Sound.play('thunk');
      const sum = r.pan.reduce((a, b) => a + b, 0), want = e.targets[r.round];
      if (sum > want) { r.pan = []; Sound.play('wrong'); E.say('CLANK! ' + sum + ' is too many. We need ' + want + '. The stones hop home.', 240); }
      else if (sum < want) E.say(sum + ' so far. We need ' + want + '.', 180);
      else {
        r.round++; r.pan = []; r.held = {};
        if (r.round >= e.targets.length) { r.round = e.targets.length - 1; r.pan = [want]; s().flags[e.flag] = true; Sound.play('victory'); E.say('BALANCED! All three! The great door rumbles.', 260); }
        else { Sound.play('solved'); E.say('DING! Both sides are ' + want + '. Now make ' + e.targets[r.round] + '!', 260); }
      }
      return true;
    }
    function turnStone({ e, q, i }, p) {
      const r = rt(), k = key(q.col, q.row);
      if (e.fix && e.fix.at === i && !r.fixed[k]) {
        const need = { dig: ['son', 'shovel', 'The groove is full of sand. Son can DIG it out.'], net: ['son', 'net', 'Weeds clog it. Son can scoop them with the net.'], ice: ['dad', 'hammer', 'This stone is cracked. Dad can freeze the crack with ICE.'] }[e.fix.kind];
        if (p.who !== need[0] || !E.hasTool(need[1])) { E.say(need[2], 220); return true; }
        if (e.fix.kind === 'ice' && s().hammer !== 'ice') { Sound.play('clang'); E.say('Switch the hammer to ICE with ' + E.dadP.modeName + '.', 220); return true; }
        r.fixed[k] = true; Sound.play(e.fix.kind === 'dig' ? 'dig' : e.fix.kind === 'net' ? 'splash' : 'right'); E.burst(cx(q.col), cy(q.row), '#bff0ff', 16); E.say('Fixed! Now turn the stones so the water can flow.', 220); return true;
      }
      r.pipe[k] = (r.pipe[k] + 1) % 4; Sound.play('scrape'); return true;
    }

    // ------------------------------------------------------------ pictures
    function picture(ctx, id, x, y, k) {
      const z = k || 1;
      ctx.save(); ctx.translate(x, y); ctx.scale(z, z);
      if (id === 'sun') { oval(ctx, 0, 0, 3, 3, '#f0b020'); for (let i = 0; i < 8; i++) oval(ctx, Math.cos(i * 0.785) * 4.6, Math.sin(i * 0.785) * 4.6, 0.8, 0.8, '#f0b020'); }
      else if (id === 'cat') { poly(ctx, [[-4, -5], [-1, -2], [-4, 0]], '#3a2a50'); poly(ctx, [[4, -5], [1, -2], [4, 0]], '#3a2a50'); oval(ctx, 0, 1, 4, 3.6, '#3a2a50'); oval(ctx, -1.6, 0.4, 0.8, 1, '#ffe36e'); oval(ctx, 1.6, 0.4, 0.8, 1, '#ffe36e'); }
      else if (id === 'fish') { oval(ctx, -1, 0, 4, 2.6, '#2a70b0'); poly(ctx, [[2, 0], [6, -3], [6, 3]], '#2a70b0'); oval(ctx, -3, -0.6, 0.7, 0.7, '#ffffff'); }
      else { oval(ctx, 0, 0, 5, 2.8, '#2b1d14'); oval(ctx, 0, 0, 4, 2, '#ffffff'); oval(ctx, 0, 0, 1.6, 1.8, '#2a7a5a'); }
      ctx.restore();
    }
    function landmarkArt(ctx, e, x, y, f) {
      const G = ['#8fd06a', '#4f9d50', '#2f7244', '#2b1d14'];
      shadow(ctx, x, y + 6, 16);
      switch (e.look) {
        case 'cactus': rect(ctx, x - 2.5, y - 16, 5, 22, G); rect(ctx, x - 8, y - 9, 4, 8, G); rect(ctx, x - 6, y - 4, 5, 3, G); rect(ctx, x + 4, y - 13, 4, 9, G); rect(ctx, x + 1, y - 7, 5, 3, G); oval(ctx, x, y - 17, 2, 1.6, '#ff8fb0'); break;
        case 'bush': for (const [dx, dy] of [[-5, -3], [0, -8], [5, -4], [-2, -1]]) { ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + dx - 2, y + dy - 3); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx + 2, y + dy - 3); ctx.stroke(); } break;
        case 'bones': for (let i = 0; i < 4; i++) { ctx.strokeStyle = '#f4f0e0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x - 7 + i * 4.5, y + 4, 6 - i * 0.7, Math.PI, Math.PI * 1.75); ctx.stroke(); } sphere(ctx, x - 9, y + 2, 3, 2.6, ['#ffffff', '#f0ead8', '#b8b0a0', OUT]); break;
        case 'camel': sphere(ctx, x, y - 1, 9, 6, STONES); sphere(ctx, x - 1, y - 7, 4.5, 4.5, STONES); rect(ctx, x + 5, y - 12, 4, 10, STONES); sphere(ctx, x + 9, y - 13, 4, 3, STONES); ctx.fillStyle = OUT; ctx.fillRect(x + 9, y - 14, 1, 1); break;
        case 'rock': sphere(ctx, x, y - 2, 9, 8, STONES); sphere(ctx, x + 4, y + 2, 5, 4, STONES); break;
        case 'spike': poly(ctx, [[x - 8, y + 6], [x - 2, y - 15], [x + 3, y - 4], [x + 8, y + 6]], '#2b1d14'); poly(ctx, [[x - 6.6, y + 5], [x - 2, y - 12.6], [x + 2.6, y - 3], [x + 6.6, y + 5]], '#cfae74'); break;
        case 'comb': rect(ctx, x - 11, y - 9, 22, 6, ['#ffc0d8', '#e86a9a', '#a83a6a', OUT]); for (let i = -9; i <= 9; i += 4) rect(ctx, x + i - 1, y - 4, 2.6, 10, ['#ffc0d8', '#e86a9a', '#a83a6a', OUT]); break;
        case 'pot': sphere(ctx, x, y, 7, 6, ['#e8a070', '#c06a40', '#804020', OUT]); rect(ctx, x - 4, y - 9, 8, 4, ['#e8a070', '#c06a40', '#804020', OUT]); break;
        case 'tallstone': { const d = e.shadow || [0, -1]; for (let i = 1; i <= 8; i++) oval(ctx, x + d[0] * i * 5, y + 4 + d[1] * i * 4, 5 - i * 0.3, 3 - i * 0.2, 'rgba(60,40,10,0.35)'); rect(ctx, x - 4, y - 20, 8, 26, STONES); break; }
        case 'pyramid': {
          const gone = e.fake && s().flags.seenTrue;
          if (gone) break;
          ctx.globalAlpha = e.fake ? 0.78 + 0.18 * Math.sin(f / 9) : 1;
          poly(ctx, [[x - 14, y + 6], [x, y - 16], [x + 14, y + 6]], '#2b1d14'); poly(ctx, [[x - 12.6, y + 5], [x, y - 14.4], [x + 12.6, y + 5]], '#e8c878'); poly(ctx, [[x, y - 14.4], [x + 12.6, y + 5], [x + 2, y + 5]], '#b8944c');
          ctx.globalAlpha = 1; break;
        }
        case 'well': sphere(ctx, x, y, 9, 6, STONES); oval(ctx, x, y - 2, 6, 3, '#3a8fd0'); rect(ctx, x - 9, y - 16, 2.5, 15, WOOD_DARK); rect(ctx, x + 6.5, y - 16, 2.5, 15, WOOD_DARK); rect(ctx, x - 10, y - 19, 20, 4, WOOD); break;
        case 'palm': rect(ctx, x - 2, y - 18, 4, 24, WOOD); for (const [dx, dy] of [[-10, -17], [10, -17], [-7, -24], [7, -24], [0, -26]]) { poly(ctx, [[x, y - 19], [x + dx * 0.6, y + dy - 1], [x + dx * 1.1, y + dy + 4], [x + dx * 0.5, y + dy + 3]], '#3f8d4c'); } break;
        case 'wheel': { const spin = flag(e.flag) ? f / 12 : 0; sphere(ctx, x, y - 4, 9, 9, WOOD); ctx.strokeStyle = '#43280f'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(x, y - 4); ctx.lineTo(x + Math.cos(spin + i * 1.571) * 9, y - 4 + Math.sin(spin + i * 1.571) * 9); } ctx.stroke(); break; }
        case 'jar': sphere(ctx, x, y - 1, 7, 7, ['#8fd8f8', '#3a8fd0', '#1f5a9a', OUT]); rect(ctx, x - 3, y - 12, 6, 6, ['#8fd8f8', '#3a8fd0', '#1f5a9a', OUT]); break;
        case 'drum': rect(ctx, x - 8, y - 7, 16, 12, ['#ff9a9a', '#e0484a', '#9a1f24', OUT]); oval(ctx, x, y - 7, 8, 3, '#f4ead0'); break;
        case 'chair': rect(ctx, x - 6, y - 16, 3, 22, WOOD); rect(ctx, x - 6, y - 3, 13, 3, WOOD); rect(ctx, x + 4, y - 1, 3, 7, WOOD); break;
        case 'towel': rect(ctx, x - 7, y - 10, 14, 14, ['#ffffff', '#f0f0ff', '#b8b8d8', OUT]); ctx.fillStyle = '#e0484a'; ctx.fillRect(x - 6, y - 6, 12, 2); ctx.fillRect(x - 6, y - 1, 12, 2); break;
        case 'fishbowl': sphere(ctx, x, y - 2, 8, 8, ['#e8ffff', '#a8e4f8', '#5aa8d0', OUT]); picture(ctx, 'fish', x, y - 1); break;
        default: sphere(ctx, x, y, 6, 6, STONES);
      }
    }
    function draw(ctx, items, f) {
      const r = rt();
      for (const e of ents('pit')) {
        const lit = lampLit(), safe = new Set(e.safe.map(([c, row]) => key(c, row)));
        for (let c = e.zone[0]; c <= e.zone[2]; c++) for (let row = e.zone[1]; row <= e.zone[3]; row++) {
          const x = c * T, y = OY + row * T;
          pill(ctx, x + 0.6, y + 0.6, T - 1.2, T - 1.2, 2, '#4a3a58'); pill(ctx, x + 2, y + 2, T - 4, T - 4, 2, '#5c4a6c');
          picture(ctx, PICS[(c * 7 + row * 3) % 4], x + 8, y + 8, 0.7);
          if (lit && safe.has(key(c, row))) { pill(ctx, x + 1, y + 1, T - 2, T - 2, 3, 'rgba(255,230,90,' + (0.55 + 0.2 * Math.sin(f / 8)).toFixed(2) + ')'); }
        }
      }
      for (const l of ents('lamp')) { const x = cx(l.col), y = cy(l.row); oval(ctx, x, y + 2, 9, 6, '#2b1d14'); oval(ctx, x, y + 1, 7.6, 5, '#f0c53c'); picture(ctx, 'sun', x, y + 1, 0.8); }
      for (const e of ents('flow')) pipesOf(e.path).forEach((q, i) => {
        const x = q.col * T, y = OY + q.row * T, broken = e.fix && e.fix.at === i && !r.fixed[key(q.col, q.row)] && !flag(e.flag);
        pill(ctx, x + 0.5, y + 0.5, T - 1, T - 1, 3, '#8f7244'); pill(ctx, x + 1.5, y + 1.5, T - 3, T - 3, 2.4, '#e0c890');
        const wet = flag(e.flag) ? '#3a9fe0' : '#7a5a30';
        for (const d of openings(q.shape, r.pipe[key(q.col, q.row)])) { const [dx, dy] = DIRS[d]; ctx.fillStyle = wet; ctx.fillRect(x + 5.5 + Math.min(0, dx) * 5.5, y + 5.5 + Math.min(0, dy) * 5.5, 5 + Math.abs(dx) * 5.5, 5 + Math.abs(dy) * 5.5); }
        if (broken) { if (e.fix.kind === 'dig') { sphere(ctx, x + 8, y + 9, 6, 4, STONES); } else if (e.fix.kind === 'net') { for (const d of [-3, 0, 3]) oval(ctx, x + 8 + d, y + 8 + Math.abs(d) * 0.5, 2.2, 4, '#3f8d4c'); } else { ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + 8, y + 9); ctx.lineTo(x + 7, y + 11); ctx.lineTo(x + 13, y + 14); ctx.stroke(); } sparkle(ctx, x + 12, y + 3, f); }
      });
      for (const e of ents('flow')) { const a = e.path[0], b = e.path[e.path.length - 1]; rect(ctx, a[0] * T - 6, OY + a[1] * T + 4, 6, 8, ['#8fd8f8', '#3a8fd0', '#1f5a9a', OUT]); rect(ctx, b[0] * T + T, OY + b[1] * T + 4, 6, 8, flag(e.flag) ? ['#8fd8f8', '#3a8fd0', '#1f5a9a', OUT] : STONES); }
      for (const p of [E.dadP, E.sonP]) { const st = stoneBy(p); if (st) { const x = st.q.col * T, y = OY + st.q.row * T; ctx.strokeStyle = '#ffe36e'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1); } }
      for (const e of ents('sunspot')) {
        const x = cx(e.col), y = cy(e.row);
        ctx.fillStyle = 'rgba(255,240,150,0.28)'; ctx.fillRect(x - 6, y - 40, 12, 40);
        oval(ctx, x, y + 2, 9, 6, 'rgba(255,225,90,' + (0.55 + 0.15 * Math.sin(f / 12)).toFixed(2) + ')'); glow(ctx, x, y, 18, '255,220,90', 0.5);
      }
      for (const e of ents('seal')) if (!flag(e.id)) {
        const x = e.col * T, y = OY + e.rows[0] * T, h = e.rows.length * T;
        rect(ctx, x, y, T, h, STONES); picture(ctx, e.pic || 'eye', x + 8, y + h / 2, 1.1);
      }
      for (const e of ents('turner')) { const x = cx(e.col), y = cy(e.row) + 2, v = r.turn[e.id]; items.push({ y: y + 6, draw: () => {
        shadow(ctx, x, y + 6, 14);
        if (e.look === 'cat') {
          const [dx, dy] = DIRS[v], big = e.who === 'dad' ? 1.25 : 1;
          rect(ctx, x - 6 * big, y, 12 * big, 6, STONES); sphere(ctx, x, y - 4, 5 * big, 6 * big, STONES);
          const hx = x + dx * 3, hy = y - 11 * big + dy * 2; poly(ctx, [[hx - 4, hy - 6], [hx - 1, hy - 3], [hx - 4, hy]], '#8f7244'); poly(ctx, [[hx + 4, hy - 6], [hx + 1, hy - 3], [hx + 4, hy]], '#8f7244');
          sphere(ctx, hx, hy, 4.5, 4, STONES);
          if (v !== 0) { oval(ctx, hx - 1.6 + dx * 1.6, hy + dy * 1.4, 0.8, 1, OUT); oval(ctx, hx + 1.6 + dx * 1.6, hy + dy * 1.4, 0.8, 1, OUT); }
          poly(ctx, [[x + dx * 12 - dy * 3, y + 3 + dy * 8 + dx * 3], [x + dx * 16, y + 3 + dy * 12], [x + dx * 12 + dy * 3, y + 3 + dy * 8 - dx * 3]], '#ffe36e');
        } else { rect(ctx, x - 2, y - 2, 4, 9, WOOD_DARK); sphere(ctx, x, y - 6, 7, 7, WOOD); picture(ctx, PICS[v], x, y - 6, 0.9); }
      } }); }
      for (const e of ents('wanted')) { const x = e.col * T, y = OY + e.row * T - 2; items.push({ y: y, draw: () => {
        panel(ctx, x - 6, y, 16 * e.arrows.length + 8, 18);
        e.arrows.forEach((d, i) => { const ax = x + 6 + i * 16, ay = y + 9, [dx, dy] = DIRS[d]; poly(ctx, [[ax + dx * 6, ay + dy * 6], [ax - dy * 4 - dx * 3, ay + dx * 4 - dy * 3], [ax + dy * 4 - dx * 3, ay - dx * 4 - dy * 3]], '#ffe36e'); });
      } }); }
      for (const e of ents('rings')) items.push({ y: 1, draw: () => {
        const x = cx(e.wc), y = OY + e.wr * T + 8;
        for (const [rad, c] of [[24, '#8f7244'], [17, '#cfae74'], [10, '#f0dcb0']]) { oval(ctx, x, y, rad + 0.8, rad + 0.8, OUT); oval(ctx, x, y, rad, rad, c); }
        e.ids.forEach((id, i) => { const rad = [20.5, 13.5, 4.5][i], turn = r.turn[id]; for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + k * Math.PI / 2; if (i === 2 && k) continue; picture(ctx, PICS[(turn + k) % 4], x + Math.cos(a) * (i === 2 ? 0 : rad), y + Math.sin(a) * (i === 2 ? 0 : rad), i === 2 ? 0.9 : 0.6); } });
        poly(ctx, [[x - 4, y - 31], [x + 4, y - 31], [x, y - 25]], '#ffe36e');
        panel(ctx, x + 30, y - 25, 24, 50);
        e.clues.forEach((c, i) => { const yy = y - 16 + i * 16; if (flag(c)) picture(ctx, PICS[e.want[i]], x + 42, yy, 1); else label(ctx, '?', x + 42, yy + 3, '#fffbe0'); });
      } });
      for (const e of ents('mirror')) { const x = cx(e.col), y = cy(e.row), o = r.mirror[e.id]; items.push({ y: y + 7, draw: () => { rect(ctx, x - 5, y + 3, 10, 5, WOOD); mirrorFace(ctx, x, y - 1, o); } }); }
      for (const b of r.blocks) if (b.mirror !== undefined) items.push({ y: b.y + b.h + 1, draw: () => mirrorFace(ctx, b.x + 7, b.y + 5, b.mirror) });
      for (const e of ents('gem')) { const x = cx(e.col), y = cy(e.row), on = flag(e.id); items.push({ y: y + 7, draw: () => { rect(ctx, x - 5, y + 2, 10, 6, STONES); sphere(ctx, x, y - 3, 4.5, 5.5, on ? GOLDS : ['#c8d8e8', '#7a90a8', '#4a5a70', OUT]); if (on) { glow(ctx, x, y - 3, 16, '255,220,90', 0.7); sparkle(ctx, x, y - 10, f); } } }); }
      for (const e of ents('sunmark')) { const x = cx(e.col), y = cy(e.row), open = scarabFound(e.scarab); items.push({ y: y + 7, draw: () => {
        const look = e.look;
        shadow(ctx, x, y + 7, 14);
        if (look === 'snowman') { snowmanArt(ctx, x, y + 7, 'dot', true, f); if (!open) { ctx.fillStyle = 'rgba(170,230,255,0.6)'; ctx.fillRect(x - 9, y - 18, 18, 26); } }
        else if (look === 'crystal') { sphere(ctx, x, y - 2, 4.5, 8, open ? ['#ffffff', '#8fe8ff', '#3a80b0', OUT] : ['#9a9ab0', '#5a5a70', '#33334a', OUT]); }
        else if (look === 'box') { rect(ctx, x - 7, y - 4, 14, 10, open ? GOLDS : ['#8ab0c8', '#5a80a0', '#38587a', OUT]); }
        else if (look === 'bridge') { for (let i = 0; i < 3; i++) rect(ctx, x - 7 + i * 5, y + 1, 4, 6, open ? WOOD : STONES); }
        else { rect(ctx, x - 7, y - 10, 14, 17, STONES); if (open) pill(ctx, x - 4, y - 6, 8, 13, 3, '#1a1024'); }
        if (!open) { picture(ctx, 'sun', x, y - (look === 'bridge' ? 8 : 2), 1); if (f % 80 < 20) sparkle(ctx, x + 7, y - 10, f); }
        else scarabArt(ctx, x, y - 14 + Math.sin(f / 10) * 1.5);
      } }); }
      for (const e of ents('landmark')) items.push({ y: cy(e.row) + 7, draw: () => landmarkArt(ctx, e, cx(e.col), cy(e.row), f) });
      for (const e of ents('choice')) if ((!e.after || flag(e.after)) && !flag(e.step)) { const x = cx(e.col), y = cy(e.row); items.push({ y: y + 7, draw: () => {
        if (e.look === 'pharaoh') { if (e.right && flag(e.lit)) oval(ctx, x + 9, y + 8, 11, 3.5, 'rgba(0,0,0,0.6)'); pharaohArt(ctx, x, y + 7, f, false, 0, false, !(e.right && flag(e.lit))); }
        else landmarkArt(ctx, e, x, y, f);
      } }); }
      for (const e of ents('painting')) items.push({ y: OY + e.row * T, draw: () => {
        const x = cx(e.col), y = cy(e.row);
        rect(ctx, x - 12, y - 10, 24, 17, GOLDS); ctx.fillStyle = '#f4e0b0'; ctx.fillRect(x - 10, y - 8, 20, 13);
        picture(ctx, ['cat', 'eye', 'sun', 'fish'][e.n - 1], x, y - 1.5, 1); label(ctx, String(e.n), x + 7, y + 4, '#5a3a1a');
      } });
      for (const e of ents('scale')) { const x = cx(e.col), y = cy(e.row); items.push({ y: y + 7, draw: () => {
        const sum = r.pan.reduce((a, b) => a + b, 0), want = e.targets[r.round], tilt = flag(e.flag) ? 0 : Math.max(-5, Math.min(5, (sum - want) * 1.4));
        rect(ctx, x - 3, y - 14, 6, 22, GOLDS); ctx.strokeStyle = '#a8801a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 24, y - 12 - tilt); ctx.lineTo(x + 24, y - 12 + tilt); ctx.stroke();
        for (const [dx, v, dt] of [[-24, want, -tilt], [24, sum, tilt]]) { oval(ctx, x + dx, y - 6 + dt, 10, 3.5, '#a8801a'); panel(ctx, x + dx - 9, y - 26 + dt, 18, 13); label(ctx, String(v), x + dx, y - 16.5 + dt, '#ffe36e'); }
      } }); }
      for (const e of ents('weight')) if (!r.pan.includes(e.n) && !Object.values(r.held).includes(e.n) && !flag(e.flag)) { const x = cx(e.col), y = cy(e.row); items.push({ y: y + 4, draw: () => weightArt(ctx, x, y + 2, e.n) }); }
      for (const p of [E.dadP, E.sonP]) if (r.held[p.who]) items.push({ y: p.y + 1, draw: () => weightArt(ctx, p.x, p.y - 33, r.held[p.who]) });
      if (r.beam.length > 1) items.push({ y: 998, draw: () => {
        for (const [w, c] of [[5, 'rgba(255,220,90,0.35)'], [1.8, '#fff6b0']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(r.beam[0][0], r.beam[0][1] - 4); for (const [x, y] of r.beam.slice(1)) ctx.lineTo(x, y - 4); ctx.stroke(); }
      } });
      if (r.boulder && r.boulder.x > -30) items.push({ y: 997, draw: () => {
        const x = r.boulder.x, y = OY + 5 * T + 8, a = x / 30;
        oval(ctx, x + 4, y + 34, 34, 8, 'rgba(0,0,0,0.3)'); sphere(ctx, x, y, 36, 36, ['#d8c098', '#a88a5a', '#6a5434', OUT]);
        for (let i = 0; i < 6; i++) oval(ctx, x + Math.cos(a + i * 1.05) * 22, y + Math.sin(a + i * 1.05) * 22, 4, 4, '#7a6240');
      } });
    }
    function mirrorFace(ctx, x, y, o) {
      ctx.lineCap = 'round';
      for (const [w, c] of [[5, '#2b1d14'], [3.4, '#f0c53c'], [1.6, '#e8ffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - 6, y + (o ? -6 : 6)); ctx.lineTo(x + 6, y + (o ? 6 : -6)); ctx.stroke(); }
      ctx.lineCap = 'butt';
    }
    function weightArt(ctx, x, y, n) {
      const k = 3.5 + n * 0.9; sphere(ctx, x, y, k + 1.5, k, STONES);
      for (let i = 0; i < n; i++) oval(ctx, x + (i % 2 ? 2 : -2) * (n > 1 ? 1 : 0), y - 1.5 + Math.floor(i / 2) * 3, 1.1, 1.1, OUT);
    }
    function scarabArt(ctx, x, y) { sphere(ctx, x, y, 4, 5, GOLDS); ctx.fillStyle = OUT; ctx.fillRect(x - 0.4, y - 3, 0.8, 7); for (const d of [-1, 1]) for (const k of [-2, 1, 3]) ctx.fillRect(x + d * 4 - (d < 0 ? 2 : 0), y + k, 2, 0.8); }

    // What to say in the message strip when a player is by something.
    function prompt() {
      for (const p of [E.dadP, E.sonP]) {
        if (p === E.sonP && hasMirror() && spotUnder(p)) return ['Son: press ' + p.actName + ' to turn the sunbeam', '#ffe36e'];
        if (stoneBy(p)) return [p.name + ': press ' + p.actName + ' to turn this stone', '#ffe36e'];
        if (ents('turner').some(e => near(p, e, 22, 20) && !flag(e.group))) return [p.name + ': press ' + p.actName + ' to turn it', '#ffe36e'];
        if (ents('mirror').some(e => near(p, e, 22, 20))) return [p.name + ': press ' + p.actName + ' to flip the mirror', '#ffe36e'];
      }
      return null;
    }
    const held = () => rt().held;
    return { enter, update, act, draw, prompt, solidRects, sealRects, held };
  }

  return { make, pipesOf, openings, DIRS, PICS };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Puzzles;
