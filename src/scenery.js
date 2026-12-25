// The painted world: ground, water, lava, rock walls and trees, plus the weather that drifts over them.
// Everything here is only looks. What is solid is decided in adventure.js from the room's tiles.
const Scenery = (() => {
  const T = 16, OY = 2, COLS = 20, ROWS = 11;
  // A steady "random" number for a spot, so a room always looks the same.
  const noise = (a, b, c) => { let n = (a * 374761393 + b * 668265263 + (c || 0) * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const themeOf = (room, g) => ['mountain', 'tundra', 'desert', 'tomb'].includes(room.theme) ? room.theme : (room.dark || g[0][0] === '#') ? 'cave' : 'village';
  const at = (g, x, y) => (g[y] || [])[x];

  const GROUND = {
    village: { base: '#74b553', patch: ['rgba(150,208,96,0.33)', 'rgba(66,142,70,0.26)'], speck: ['#5a9c42', '#98d26c', '#4f9040'] },
    mountain: { base: '#a98a70', patch: ['rgba(214,180,140,0.3)', 'rgba(110,70,66,0.24)'], speck: ['#866a58', '#c9ab8c', '#76594c'] },
    tundra: { base: '#dcebf6', patch: ['rgba(255,255,255,0.55)', 'rgba(130,170,212,0.22)'], speck: ['#b4cde4', '#ffffff', '#c2d8ec'] },
    desert: { base: '#e8c988', patch: ['rgba(255,236,180,0.45)', 'rgba(196,148,82,0.24)'], speck: ['#c9a460', '#f6e2ac', '#d4b070'] },
    tomb: { base: '#8d7452', patch: ['rgba(196,166,112,0.28)', 'rgba(60,40,26,0.24)'], speck: ['#705a3e', '#b0946a', '#66503a'] },
    cave: { base: '#3b3a52', patch: ['rgba(98,100,150,0.2)', 'rgba(20,18,40,0.3)'], speck: ['#2a2940', '#565574', '#23223a'] },
  };
  const WALL = {
    village: ['#8f93ab', '#6c6f8a', '#4a4b66', '#25243a'],
    mountain: ['#c4936f', '#94674f', '#684536', '#2e1c1c'],
    tundra: ['#e8f8ff', '#a0c4e0', '#6a90b8', '#2e486c'],
    desert: ['#f0d8a0', '#cfa868', '#9a7440', '#4a3418'],
    tomb: ['#d8b878', '#a8885a', '#6e5636', '#2e2012'],
    cave: ['#77769c', '#54536f', '#38374f', '#181728'],
  };

  function ground(x2, theme, seed) {
    const G = GROUND[theme];
    x2.fillStyle = G.base; x2.fillRect(0, 0, 320, 180);
    for (let i = 0; i < 90; i++) {
      const x = noise(seed, i, 1) * 320, y = noise(seed, i, 2) * 180, r = 9 + noise(seed, i, 3) * 22;
      oval(x2, x, y, r, r * 0.55, G.patch[i % 2]);
    }
    for (let i = 0; i < 520; i++) {
      const x = noise(seed, i, 4) * 320, y = noise(seed, i, 5) * 180, c = G.speck[i % 3];
      if (theme === 'village') poly(x2, [[x - 1.2, y], [x - 0.9, y - 2.2], [x - 0.2, y - 0.6], [x + 0.2, y - 3], [x + 0.7, y - 0.6], [x + 1.4, y - 2], [x + 1.2, y]], c);
      else oval(x2, x, y, 0.5 + noise(seed, i, 6), 0.4 + noise(seed, i, 7) * 0.6, c);
    }
  }
  function flower(x2, x, y, color) {
    oval(x2, x, y + 2, 1.8, 0.7, 'rgba(20,50,20,0.25)');
    for (let k = 0; k < 5; k++) oval(x2, x + Math.cos(k * 1.257) * 1.3, y + Math.sin(k * 1.257) * 1.3, 1.05, 1.05, color);
    oval(x2, x, y, 0.8, 0.8, '#ffc928');
  }
  function pebble(x2, x, y, r, c) { oval(x2, x + 0.4, y + 0.8, r, r * 0.6, 'rgba(0,0,0,0.25)'); oval(x2, x, y, r, r * 0.72, c[1]); oval(x2, x - r * 0.3, y - r * 0.25, r * 0.45, r * 0.28, c[0]); }

  // Small things lying about on open floor.
  function litter(x2, theme, x, y, tx, ty, seed) {
    const n = noise(seed, tx, ty), dx = x + 4 + noise(seed, ty, tx) * 8, dy = y + 5 + noise(seed + 9, tx, ty) * 7;
    if (theme === 'village') {
      if (n > 0.86) { const c = ['#fff6d0', '#ff9ab8', '#c9aaff', '#ffe36e'][(tx + ty) % 4]; flower(x2, dx, dy, c); if (n > 0.93) flower(x2, dx + 4, dy + 3, c); }
      else if (n < 0.04) pebble(x2, dx, dy, 2.2, ['#d4d7de', '#9a9ea8']);
    } else if (theme === 'mountain') {
      if (n > 0.9) pebble(x2, dx, dy, 1.6 + noise(seed, tx + 3, ty) * 1.8, ['#cfae92', '#80604e']);
      else if (n < 0.05) for (let k = -2; k <= 2; k++) poly(x2, [[dx + k - 0.5, dy + 2], [dx + k * 1.8, dy - 3 + Math.abs(k)], [dx + k + 0.5, dy + 2]], '#72934a');
    } else if (theme === 'desert') {
      if (n > 0.92) pebble(x2, dx, dy, 1.4 + noise(seed, tx + 3, ty) * 1.6, ['#f0d8a0', '#a8844c']);
      else if (n < 0.05) { x2.strokeStyle = 'rgba(160,116,56,0.5)'; x2.lineWidth = 0.8; x2.beginPath(); x2.moveTo(dx - 6, dy); x2.quadraticCurveTo(dx, dy - 3, dx + 6, dy); x2.stroke(); }
    } else if (theme === 'tomb') {
      x2.fillStyle = 'rgba(50,32,16,0.2)'; x2.fillRect(x, y, T, 0.7); x2.fillRect(x + ((ty % 2) * 8), y, 0.7, T);
      if (n > 0.93) pebble(x2, dx, dy, 1.6, ['#d8b878', '#6e5636']);
    } else if (theme === 'tundra') {
      if (n > 0.93) { oval(x2, dx, dy, 4, 2.2, '#f8fdff'); oval(x2, dx + 1, dy + 0.8, 3, 1.2, '#c4dcf0'); }
      else if (n < 0.03) for (let k = -1; k <= 1; k++) poly(x2, [[dx + k - 0.4, dy + 2], [dx + k * 2.4, dy - 2.5], [dx + k + 0.4, dy + 2]], '#8a9a78');
    } else {
      if (n > 0.9) pebble(x2, dx, dy, 1.5 + noise(seed, tx + 3, ty) * 2, ['#7a7a9e', '#4a4a66']);
      else if (n < 0.035) { glow(x2, dx, dy - 2, 8, '110,230,255', 0.35); for (const [ox, h] of [[-2, 4], [0, 6], [2.2, 3]]) poly(x2, [[dx + ox - 1.2, dy + 1], [dx + ox, dy + 1 - h], [dx + ox + 1.2, dy + 1]], '#8feaff'); }
    }
  }

  function water(x2, g, tx, ty, x, y) {
    const wet = (a, b) => { const c = at(g, a, b); return c === undefined || c === 'W'; };
    const deep = x2.createLinearGradient ? x2.createLinearGradient(0, OY, 0, 180) : null;
    if (deep) { deep.addColorStop(0, '#3794d6'); deep.addColorStop(1, '#2670ba'); }
    x2.fillStyle = deep || '#3184ca'; x2.fillRect(x, y, T, T);
    const n = !wet(tx, ty - 1), s = !wet(tx, ty + 1), w = !wet(tx - 1, ty), e = !wet(tx + 1, ty);
    x2.fillStyle = 'rgba(150,225,245,0.45)';                            // shallows
    if (w) x2.fillRect(x, y, 4.5, T); if (e) x2.fillRect(x + T - 4.5, y, 4.5, T); if (s) x2.fillRect(x, y + T - 4, T, 4);
    if (n) { x2.fillStyle = '#7a5a3a'; x2.fillRect(x, y, T, 3.5); x2.fillStyle = '#4e3a2a'; x2.fillRect(x, y + 2.6, T, 1.2); }
    const foam = '#e6f7ff';
    for (let k = 0; k < 4; k++) {
      const u = k * 4 + 2;
      if (w) oval(x2, x + 0.6, y + u, 1.4, 2.2, foam); if (e) oval(x2, x + T - 0.6, y + u, 1.4, 2.2, foam);
      if (s) oval(x2, x + u, y + T - 0.6, 2.2, 1.4, foam); if (n) oval(x2, x + u, y + 4, 2.2, 0.8, foam);
    }
  }
  function lava(x2, x, y, hot, tx, ty) {
    x2.fillStyle = hot ? '#d8440f' : '#2e2024'; x2.fillRect(x, y, T, T);
    if (hot) {
      for (let k = 0; k < 2; k++) oval(x2, x + 3 + noise(tx, ty, k) * 10, y + 4 + noise(ty, tx, k) * 8, 4 + noise(ty, tx, k + 2) * 3, 2 + noise(tx, ty, k + 2) * 2, k ? '#ef6412' : '#b82c0c');
      if (noise(tx, ty, 9) > 0.6) { const cx = x + 4 + noise(tx, ty, 10) * 8, cy = y + 4 + noise(tx, ty, 11) * 8; oval(x2, cx, cy, 3.4, 2.2, '#5a1c10'); oval(x2, cx - 0.6, cy - 0.5, 2, 1.1, '#7a2a14'); }
      return;
    }
    const mx = x + 6 + noise(tx, ty, 1) * 4, my = y + 6 + noise(tx, ty, 2) * 4;   // cooled crust with glowing seams
    x2.strokeStyle = '#e8601c'; x2.lineWidth = 0.9; x2.beginPath();
    for (const [ex, ey] of [[x, y + 3 + noise(tx, ty, 3) * 8], [x + 3 + noise(tx, ty, 4) * 9, y], [x + T, y + 4 + noise(tx, ty, 5) * 8], [x + 4 + noise(tx, ty, 6) * 8, y + T]]) { x2.moveTo(mx, my); x2.lineTo(ex, ey); }
    x2.stroke();
    oval(x2, mx - 3, my - 3, 2, 1.2, 'rgba(255,255,255,0.08)');
  }
  function chasm(x2, g, tx, ty, x, y) {
    const open = (a, b) => at(g, a, b) !== undefined && at(g, a, b) !== 'C';
    x2.fillStyle = '#07070f'; x2.fillRect(x, y, T, T);
    if (open(tx, ty - 1)) {                                              // you can see down the far wall
      x2.fillStyle = '#2b2740'; x2.fillRect(x, y, T, 9);
      for (let k = 0; k < 4; k++) poly(x2, [[x + k * 4, y], [x + k * 4 + 4, y], [x + k * 4 + 2, y + 6 + noise(tx, ty, k) * 6]], k % 2 ? '#3d3858' : '#332f4a');
      x2.fillStyle = '#8c86a8'; x2.fillRect(x, y, T, 1.4);
    }
    x2.fillStyle = '#4a4664';
    if (open(tx - 1, ty)) x2.fillRect(x, y, 2, T);
    if (open(tx + 1, ty)) x2.fillRect(x + T - 2, y, 2, T);
    if (open(tx, ty + 1)) { x2.fillStyle = '#7c769a'; x2.fillRect(x, y + T - 2, T, 2); }
    oval(x2, x + 3 + noise(tx, ty, 8) * 10, y + 11, 3, 1.2, 'rgba(110,110,170,0.14)');
  }
  function planks(x2, x, y, tx, ty) {
    x2.fillStyle = '#4a2e18'; x2.fillRect(x, y, T, T);
    for (let k = 0; k < 2; k++) {
      const py = y + 0.8 + k * 7.6;
      pill(x2, x - 0.2, py, T + 0.4, 6.8, 1.2, (tx + k) % 2 ? '#b98048' : '#a87040');
      x2.fillStyle = 'rgba(255,230,180,0.35)'; x2.fillRect(x + 1, py + 0.7, T - 2, 0.8);
      x2.fillStyle = 'rgba(70,40,15,0.45)'; x2.fillRect(x + 3 + noise(tx, ty, k) * 6, py + 3.4, 5, 0.6);
      oval(x2, x + 2, py + 3.4, 0.6, 0.6, '#3a2412'); oval(x2, x + T - 2, py + 3.4, 0.6, 0.6, '#3a2412');
    }
  }
  function ice(x2, x, y, tx, ty) {
    pill(x2, x, y, T, T, 2.5, '#5aa8d0'); pill(x2, x + 0.6, y + 0.6, T - 1.2, T - 1.2, 2, '#a8e4f8');
    poly(x2, [[x + 2, y + 9], [x + 8, y + 2], [x + 11, y + 2], [x + 2, y + 12]], 'rgba(255,255,255,0.6)');
    x2.fillStyle = '#ffffff'; x2.fillRect(x + 4 + noise(tx, ty, 1) * 8, y + 7 + noise(tx, ty, 2) * 6, 3, 0.8);
  }
  function wall(x2, g, theme, tx, ty, x, y) {
    const c = WALL[theme], same = (a, b) => at(g, a, b) === '#' || at(g, a, b) === undefined;
    const face = !same(tx, ty + 1);
    x2.fillStyle = c[1]; x2.fillRect(x, y, T, T);
    for (let k = 0; k < 4; k++) oval(x2, x + 2 + noise(tx, ty, k) * 12, y + 2 + noise(ty, tx, k + 4) * (face ? 5 : 12), 2.5 + noise(tx, k, ty) * 2, 1.8, k % 2 ? c[0] : c[2]);
    if (face) {                                                          // the front of the cliff, facing the players
      x2.fillStyle = c[2]; x2.fillRect(x, y + 8, T, 8);
      for (let k = 0; k < 3; k++) { const bx = x + k * 5.4 + noise(tx, ty, k + 11); pill(x2, bx, y + 8.6 + noise(ty, k, tx) * 1.5, 4.6, 6, 1.4, c[1]); x2.fillStyle = c[0]; x2.fillRect(bx + 0.8, y + 9.4 + noise(ty, k, tx) * 1.5, 2.4, 0.7); }
      x2.fillStyle = c[0]; x2.fillRect(x, y + 7.2, T, 1.2);
      x2.fillStyle = c[3]; x2.fillRect(x, y + T - 1, T, 1);
    }
    x2.fillStyle = c[3];
    if (!same(tx - 1, ty)) x2.fillRect(x, y, 1, T);
    if (!same(tx + 1, ty)) x2.fillRect(x + T - 1, y, 1, T);
    if (!same(tx, ty - 1)) { x2.fillRect(x, y, T, 1); x2.fillStyle = c[0]; x2.fillRect(x + 1, y + 1, T - 2, 1.2); }
  }
  function gap(x2, theme, x, y) {
    const cave = theme === 'cave';
    pill(x2, x + 4.5, y + 0.5, 7, 15, 3.5, OUT);
    pill(x2, x + 5.5, y + 1.5, 5, 13, 2.5, cave ? '#0e0e18' : '#241810');
    for (let k = 0; k < 5; k++) for (const d of [-1, 1]) {
      const cx = x + 8 + d * 5, cy = y + 2 + k * 3;
      if (cave) pebble(x2, cx, cy, 2.4, ['#8a8aa8', '#55556e']);
      else { oval(x2, cx, cy, 3, 2.4, '#2d6b3a'); oval(x2, cx - 0.6, cy - 0.6, 1.8, 1.3, '#5fae5a'); }
    }
  }

  function tree(x2, cx, by, seed) {
    const n = noise(seed, cx | 0, by | 0), s = 0.92 + n * 0.22;
    const c = [['#8fd06a', '#4f9d50', '#2f7244'], ['#a4d862', '#66a844', '#3c7a3a'], ['#74c48a', '#3c8f5e', '#24634a']][(noise(seed, by | 0, cx | 0) * 3) | 0];
    pill(x2, cx - 2.6, by - 9, 5.2, 10, 1.5, '#33200f'); pill(x2, cx - 1.8, by - 9, 3.6, 9.2, 1, '#7a5230'); x2.fillStyle = '#9a6c40'; x2.fillRect(cx - 1.2, by - 8, 1, 7);
    const blobs = [[-5, -10, 6.5], [5, -10, 6.5], [0, -13, 8.5], [-3, -18, 6.5], [3.5, -19, 5.5], [0, -22, 4.5]];
    for (const [dx, dy, r] of blobs) oval(x2, cx + dx * s, by + dy * s, r * s + 0.8, r * s * 0.9 + 0.8, '#17351f');
    for (const [dx, dy, r] of blobs) oval(x2, cx + dx * s, by + dy * s, r * s, r * s * 0.9, c[2]);
    for (const [dx, dy, r] of blobs) oval(x2, cx + dx * s - 1, by + dy * s - 1.2, r * s * 0.74, r * s * 0.62, c[1]);
    for (const [dx, dy] of [[-4, -19], [0, -23], [-6, -12], [1, -15], [4, -20]]) oval(x2, cx + dx * s, by + dy * s, 1.7, 1.1, c[0]);
    if (n > 0.86) for (const [dx, dy] of [[-4, -11], [3, -16], [5, -9]]) { oval(x2, cx + dx, by + dy, 1.4, 1.4, '#d8363c'); oval(x2, cx + dx - 0.4, by + dy - 0.4, 0.5, 0.5, '#ffb0a0'); }
  }

  // A hump of rock and sand at the edge of the desert.
  function dune(x2, cx, by, seed) {
    const n = noise(seed, cx | 0, by | 0), s = 0.85 + n * 0.3;
    oval(x2, cx, by - 6, 10 * s + 0.8, 8 * s + 0.8, '#6a4a20'); oval(x2, cx, by - 6, 10 * s, 8 * s, '#b98c4c'); oval(x2, cx - 2, by - 8, 7 * s, 5 * s, '#d9b470'); oval(x2, cx - 3, by - 10, 3 * s, 1.8 * s, '#f4dca0');
  }

  // A pine with snow on its branches.
  function pine(x2, cx, by, seed) {
    const s = 0.9 + noise(seed, cx | 0, by | 0) * 0.2;
    pill(x2, cx - 1.8, by - 6, 3.6, 7, 1, '#5e3a1e');
    for (const [dy, w, h] of [[-4, 10, 11], [-10, 8, 10], [-16, 6, 9]]) {
      poly(x2, [[cx - w * s - 0.8, by + dy + 0.6], [cx, by + dy - h * s - 1], [cx + w * s + 0.8, by + dy + 0.6]], '#173a3a');
      poly(x2, [[cx - w * s, by + dy], [cx, by + dy - h * s], [cx + w * s, by + dy]], '#2f6a5e');
      poly(x2, [[cx - w * s * 0.55, by + dy - h * s * 0.45], [cx, by + dy - h * s], [cx + w * s * 0.55, by + dy - h * s * 0.45], [cx + 1.5, by + dy - h * s * 0.55], [cx - 1.5, by + dy - h * s * 0.4]], '#f4fbff');
    }
  }

  // The whole room that never moves, painted once when you walk in (and again when a tile changes).
  function paint(room, g) {
    const c = document.createElement('canvas'), x2 = hiRes(c);
    const theme = themeOf(room, g), seed = room.id.charCodeAt(0) * 17 + room.id.length;
    ground(x2, theme, seed);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const ch = g[ty][tx], x = tx * T, y = OY + ty * T;
      if (ch === 'W') water(x2, g, tx, ty, x, y);
      else if (ch === 'V' || ch === 'L') lava(x2, x, y, ch === 'V', tx, ty);
      else if (ch === 'f') ice(x2, x, y, tx, ty);
      else if (ch === '#') wall(x2, g, theme, tx, ty, x, y);
      else if (ch === 'C') chasm(x2, g, tx, ty, x, y);
      else if (ch === 'b') planks(x2, x, y, tx, ty);
      else if (ch === 'g') gap(x2, theme, x, y);
      else if (ch !== 'T') {
        litter(x2, theme, x, y, tx, ty, seed);
        x2.fillStyle = 'rgba(10,8,30,0.18)';                             // the shade a wall throws
        if (at(g, tx, ty - 1) === '#') x2.fillRect(x, y, T, 4);
        if (at(g, tx - 1, ty) === '#') x2.fillRect(x, y, 3, T);
      }
    }
    const trees = [];
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) if (g[ty][tx] === 'T') trees.push([tx * T + 8, OY + ty * T + 15]);
    for (const [x, y] of trees) oval(x2, x + 3, y - 1, 11, 4.5, 'rgba(10,35,25,0.3)');
    for (const [x, y] of trees) (theme === 'tundra' ? pine : theme === 'desert' ? dune : tree)(x2, x + (noise(seed, x, y) - 0.5) * 2, y, seed);
    // light that never changes is painted in here, so it costs nothing while playing
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      if (g[ty][tx] === 'V' && (tx + ty) % 2) glow(x2, tx * T + 8, OY + ty * T + 8, 22, '255,120,30', 0.22);
      if (g[ty][tx] === 'L') glow(x2, tx * T + 8, OY + ty * T + 8, 13, '255,100,20', 0.09);
    }
    if (theme === 'village') glow(x2, 40, -10, 190, '255,226,150', 0.14);      // warm sun from the top left
    if (theme === 'mountain') glow(x2, 270, -30, 210, '255,130,60', 0.16);
    return c;
  }

  // The parts of the ground that move: ripples and glints on water, bubbles and heat on lava.
  function animate(ctx, g, f) {
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const ch = g[ty][tx], x = tx * T, y = OY + ty * T;
      if (ch === 'W') {
        ctx.strokeStyle = 'rgba(215,242,255,0.5)'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          const u = (f / 3.5 + noise(tx, ty, k) * 40) % 12, wy = y + 5 + k * 7 + Math.sin(f / 30 + tx + k) * 0.8;
          ctx.beginPath(); ctx.moveTo(x + u, wy); ctx.quadraticCurveTo(x + u + 2, wy - 1.4, x + u + 4, wy); ctx.stroke();
        }
        const tw = (f + noise(ty, tx, 7) * 300) % 180;
        if (tw < 20) { const r = Math.sin(tw / 20 * Math.PI) * 1.8, sx = x + 3 + noise(tx, ty, 9) * 10, sy = y + 3 + noise(tx, ty, 10) * 10; ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - r, sy - 0.3, r * 2, 0.6); ctx.fillRect(sx - 0.3, sy - r, 0.6, r * 2); }
      } else if (ch === 'V') {
        if (at(g, tx - 1, ty) !== 'V' || at(g, tx + 1, ty) !== 'V') {        // a bright rim where the lava meets rock
          const edge = 'rgba(255,205,80,' + (0.6 + 0.2 * Math.sin(f / 18 + ty)).toFixed(2) + ')';
          ctx.fillStyle = edge; if (at(g, tx - 1, ty) !== 'V') ctx.fillRect(x, y, 1.4, T); if (at(g, tx + 1, ty) !== 'V') ctx.fillRect(x + T - 1.4, y, 1.4, T);
        }
        for (let k = 0; k < 2; k++) oval(ctx, x + 4 + k * 7 + Math.sin(f / 40 + tx * 2 + ty + k) * 3, y + 5 + k * 6, 3.4, 1.7, 'rgba(255,200,60,' + (0.3 + 0.2 * Math.sin(f / 22 + tx + ty * 2 + k * 3)).toFixed(2) + ')');
        const b = (f + noise(tx, ty, 3) * 200) % 150;
        if (b < 36) { const bx = x + 3 + noise(tx, ty, 4) * 10, by = y + 4 + noise(tx, ty, 5) * 8, r = b / 14; oval(ctx, bx, by, r, r * 0.8, '#ffb020'); oval(ctx, bx - r * 0.3, by - r * 0.3, r * 0.4, r * 0.3, '#fff2a0'); }
      }
    }
    ctx.lineCap = 'butt';
  }

  // Weather and light over the whole room. Every position comes from the clock, so there is nothing to keep track of.
  function ambience(ctx, room, g, f) {
    const theme = themeOf(room, g);
    if (theme === 'village') {
      for (let i = 0; i < 3; i++) {                                      // cloud shadows drifting by
        const x = ((f * 0.12 + i * 150) % 460) - 70, y = 30 + i * 55;
        oval(ctx, x, y, 46, 20, 'rgba(20,50,90,0.07)'); oval(ctx, x + 26, y - 8, 30, 17, 'rgba(20,50,90,0.07)');
      }
      for (let i = 0; i < 7; i++) {                                      // falling leaves
        const u = (f * (0.18 + noise(i, 1) * 0.14) + noise(i, 2) * 220) % 220 - 20;
        const x = noise(i, 3) * 320 + Math.sin(f / 37 + i) * 14 + u * 0.3;
        ctx.save(); ctx.translate(x % 320, u); ctx.rotate(Math.sin(f / 23 + i * 2) * 1.2);
        oval(ctx, 0, 0, 2.1, 1.1, i % 3 ? '#b7dd6c' : '#f2b84a'); ctx.restore();
      }
    } else if (theme === 'mountain') {
      for (let i = 0; i < 26; i++) {                                     // embers rising
        const u = (f * (0.2 + noise(i, 1) * 0.35) + noise(i, 2) * 200) % 200, x = noise(i, 3) * 320 + Math.sin(f / 26 + i) * 6, y = 188 - u;
        ctx.globalAlpha = Math.min(1, (200 - u) / 70);
        ctx.fillStyle = i % 3 ? '#ffb340' : '#ffe08a'; ctx.fillRect(x, y, 1.1, 1.1);
        if (i % 4 === 0) glow(ctx, x, y, 5, '255,140,40', 0.5);
        ctx.globalAlpha = 1;
      }
    } else if (theme === 'tundra') {
      for (let i = 0; i < 40; i++) {                                     // falling snow
        const u = (f * (0.18 + noise(i, 1) * 0.3) + noise(i, 2) * 200) % 200 - 10;
        const x = (noise(i, 3) * 320 + Math.sin(f / 40 + i) * 8 + 320) % 320;
        oval(ctx, x, u, 0.6 + noise(i, 4) * 0.7, 0.6 + noise(i, 4) * 0.7, 'rgba(255,255,255,0.9)');
      }
    } else if (theme === 'desert') {
      for (let i = 0; i < 22; i++) {                                     // blowing sand
        const x = (noise(i, 3) * 320 + f * (0.5 + noise(i, 1) * 0.6)) % 340 - 10, y = noise(i, 2) * 180 + Math.sin(f / 30 + i) * 3;
        ctx.fillStyle = 'rgba(255,238,190,0.7)'; ctx.fillRect(x, y, 2.4, 0.7);
      }
    } else if (theme === 'tomb') {
      for (let i = 0; i < 14; i++) {                                     // slow golden dust
        const u = (f * (0.08 + noise(i, 1) * 0.08) + noise(i, 2) * 190) % 190;
        ctx.globalAlpha = 0.35; oval(ctx, noise(i, 3) * 320 + Math.sin(f / 45 + i) * 9, u - 5, 0.7, 0.7, '#ffe6a0'); ctx.globalAlpha = 1;
      }
    } else {
      const frost = room.id.charAt(0) === 'T';                           // the frosty tunnels snow a little
      for (let i = 0; i < 24; i++) {
        const u = (f * (0.1 + noise(i, 1) * (frost ? 0.3 : 0.08)) + noise(i, 2) * 190) % 190;
        const x = noise(i, 3) * 320 + Math.sin(f / 45 + i) * 9;
        ctx.globalAlpha = frost ? 0.8 : 0.25; oval(ctx, x, u - 5, frost ? 0.9 : 0.6, frost ? 0.9 : 0.6, frost ? '#e8fbff' : '#c8c8ee'); ctx.globalAlpha = 1;
      }
    }
  }
  return { paint, animate, ambience, themeOf, noise };
})();
