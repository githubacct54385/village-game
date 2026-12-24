const OUT = '#2b1d14';
const SKIN = ['#ffd9a8', '#f2c28f', '#c98f5e', OUT];
const HAIR = ['#8a5a32', '#5a3a22', '#34200f', OUT];
const SHIRT = ['#5b8fc4', '#2f5d8a', '#1d3d5e', OUT];
const PANTS = ['#8a6040', '#6b4a2e', '#452d1a', OUT];
const BOOT = ['#7a5035', '#4a3020', '#2a1a10', OUT];
const HOOD = ['#7fcc86', '#4f9d5a', '#2d6b3a', OUT];
const NAVY = ['#56678f', '#3b4a6b', '#222d44', OUT];
const WOOD = ['#c58a52', '#9a6234', '#5e3a1e', OUT];
const WOOD_DARK = ['#8a5a32', '#6a4424', '#43280f', OUT];
const ROPE = ['#f2dca0', '#c9a866', '#8a6a34', OUT];
const MEAN = ['#8fe0a8', '#2f8a6a', '#173f30', OUT];
const ROCK = ['#d4d7de', '#8c8f98', '#4f535a', OUT];
const LEAF1 = ['#9be08a', '#4f9d5a', '#2d6b3a', OUT];
const RED = ['#ff9a9a', '#e0484a', '#9a1f24', OUT];

// ---------- pixel helpers ----------
function sphere(ctx, cx, cy, rx, ry, c) {
  for (let py = Math.floor(cy - ry - 1); py <= Math.ceil(cy + ry + 1); py++)
    for (let px = Math.floor(cx - rx - 1); px <= Math.ceil(cx + rx + 1); px++) {
      const dx = (px + 0.5 - cx) / rx, dy = (py + 0.5 - cy) / ry, d = dx * dx + dy * dy;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d);
      const L = -0.45 * dx - 0.55 * dy + 0.7 * z;
      ctx.fillStyle = d > 0.8 ? c[3] : L > 0.6 ? c[0] : L > 0.25 ? c[1] : c[2];
      ctx.fillRect(px, py, 1, 1);
    }
}
function rect(ctx, x, y, w, h, c) {
  for (let py = y; py < y + h; py++)
    for (let px = x; px < x + w; px++) {
      const edge = px === x || px === x + w - 1 || py === y + h - 1;
      let col = px < x + 2 ? c[0] : px > x + w - 3 ? c[2] : c[1];
      if (py === y && !edge) col = c[0];
      ctx.fillStyle = edge ? c[3] : col;
      ctx.fillRect(px, py, 1, 1);
    }
}
function shadow(ctx, x, y, w) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - w / 2, y, w, 2); }

function dad(ctx, x, y) {
  shadow(ctx, x, y, 14);
  rect(ctx, x - 4, y - 7, 3, 7, PANTS); rect(ctx, x + 1, y - 7, 3, 7, PANTS);
  rect(ctx, x - 5, y - 2, 4, 2, BOOT); rect(ctx, x + 1, y - 2, 4, 2, BOOT);
  rect(ctx, x - 5, y - 18, 10, 11, SHIRT);
  rect(ctx, x - 7, y - 17, 2, 8, SHIRT); rect(ctx, x + 5, y - 17, 2, 8, SHIRT);
  sphere(ctx, x - 6, y - 8, 1.2, 1.2, SKIN); sphere(ctx, x + 6, y - 8, 1.2, 1.2, SKIN);
  sphere(ctx, x, y - 24, 5.5, 5, HAIR);
  sphere(ctx, x, y - 21, 4.5, 4.5, SKIN);
  sphere(ctx, x, y - 18, 3, 2, HAIR);
  ctx.fillStyle = OUT; ctx.fillRect(x - 2, y - 21, 1, 1); ctx.fillRect(x + 2, y - 21, 1, 1);
}
function son(ctx, x, y) {
  shadow(ctx, x, y, 10);
  rect(ctx, x - 3, y - 6, 2, 6, NAVY); rect(ctx, x + 1, y - 6, 2, 6, NAVY);
  rect(ctx, x - 4, y - 2, 3, 2, BOOT); rect(ctx, x + 1, y - 2, 3, 2, BOOT);
  sphere(ctx, x, y - 15, 5, 5, HOOD);
  rect(ctx, x - 4, y - 13, 8, 8, HOOD);
  rect(ctx, x - 6, y - 12, 2, 6, HOOD); rect(ctx, x + 4, y - 12, 2, 6, HOOD);
  sphere(ctx, x, y - 16, 3.8, 3.8, SKIN);
  sphere(ctx, x, y - 19, 4.2, 3.5, HAIR);
  ctx.fillStyle = OUT; ctx.fillRect(x - 1, y - 16, 1, 1); ctx.fillRect(x + 1, y - 16, 1, 1);
}

// Meaner fish: green-black, spiky back, red eye, angry brow, teeth
function meanFish(ctx, x, y, size, fd) {
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = MEAN[3];
    ctx.fillRect(Math.round(x - fd * size * 0.3 + i * fd * 3 - 1), Math.round(y - size * 0.5 - 2), 1, 2);
  }
  sphere(ctx, x, y, size, size * 0.5, MEAN);
  sphere(ctx, x - fd * size, y, size * 0.35, size * 0.5, MEAN);
  const ex = Math.round(x + fd * (size * 0.45));
  ctx.fillStyle = '#ff4d4d'; ctx.fillRect(ex, Math.round(y - 1), 2, 2);
  ctx.fillStyle = OUT; ctx.fillRect(ex - fd, Math.round(y - 2), 3, 1);
  ctx.fillStyle = '#fffbe0';
  const mx = Math.round(x + fd * (size - 2));
  ctx.fillRect(mx, Math.round(y + 1), 1, 2);
  ctx.fillRect(mx - fd * 2, Math.round(y + 1), 1, 2);
}

// ---------- combat and creatures ----------
const SLIME_GREEN = ['#c8f8b0', '#5fcf6a', '#2f8f45', OUT];
const SLIME_PURPLE = ['#e2c8ff', '#9a6ad8', '#5a3a8a', OUT];

// A sword (Dad) or stick (Son) swing: an arc of light plus the weapon. prog runs from 0 to 1.
// (x, y) is the middle of the swinger, (fx, fy) the way they face.
function swingArt(ctx, x, y, fx, fy, prog, kind) {
  const base = Math.atan2(fy, fx), start = base - 1.4, e = 1 - Math.pow(1 - prog, 2), cur = start + 2.8 * e;
  const trail = kind === 'dad' ? ['#ffffff', '#cfe4f2', '#8fb4cc'] : ['#fff2a0', '#f0c53c', '#c19a5a'];
  const pt = (a, r) => [Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.75)];
  for (let k = 0; k < 10; k++) {
    const a = cur - k * 0.16;
    if (a < start) break;
    const [px, py] = pt(a, 15);
    ctx.globalAlpha = Math.max(0, 1 - k / 10) * (prog > 0.85 ? (1 - prog) / 0.15 : 1);
    ctx.fillStyle = trail[k < 3 ? 0 : k < 6 ? 1 : 2];
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.globalAlpha = 1;
  const len = kind === 'dad' ? 18 : 12;
  for (let r = 4; r <= len; r++) {
    const [px, py] = pt(cur, r);
    ctx.fillStyle = r < 7 ? '#5e3a1e' : r === 7 ? '#f0c53c' : kind === 'dad' ? (r % 3 ? '#f0f4f8' : '#9fb8cc') : '#9a6234';
    ctx.fillRect(px, py, 2, 2);
  }
}

// A friendly-looking slime. asleep slimes stop wobbling and close their eyes.
function slimeArt(ctx, x, y, t, pal, asleep) {
  const b = asleep ? 0 : Math.sin(t / 7), rx = 7.5 + b * 0.9, ry = 5.5 - b * 0.9;
  shadow(ctx, x, y, 14);
  sphere(ctx, x, y - ry, rx, ry, pal);
  ctx.fillStyle = '#ffffff';
  if (asleep) { ctx.fillStyle = OUT; ctx.fillRect(Math.round(x - 4), Math.round(y - ry), 3, 1); ctx.fillRect(Math.round(x + 1), Math.round(y - ry), 3, 1); }
  else {
    ctx.fillRect(Math.round(x - 4), Math.round(y - ry - 2), 3, 3); ctx.fillRect(Math.round(x + 1), Math.round(y - ry - 2), 3, 3);
    ctx.fillStyle = OUT; ctx.fillRect(Math.round(x - 3), Math.round(y - ry - 1), 1, 2); ctx.fillRect(Math.round(x + 2), Math.round(y - ry - 1), 1, 2);
  }
}

// ---------- mini-bosses ----------
const CRAB = ['#ffc8a0', '#e8643a', '#9a2f14', OUT];
function bossStars(ctx, x, y, t) {
  for (let i = 0; i < 3; i++) { const a = t / 9 + i * 2.1; ctx.fillStyle = '#ffe36e'; ctx.fillRect(Math.round(x + Math.cos(a) * 11), Math.round(y + Math.sin(a) * 3), 2, 2); }
}
// The Slime King: a big slime with a crown. stunned = dizzy eyes and stars, jump = how high he is in the air.
function kingArt(ctx, x, y, t, stunned, jump, flash) {
  const b = stunned ? 0 : Math.sin(t / 9), rx = 17 + b * 1.2, ry = 12 - b * 1.2, yy = y - jump;
  shadow(ctx, x, y, 34 - jump * 0.3);
  sphere(ctx, x, yy - ry, rx, ry, flash ? ['#ffffff', '#ffffff', '#dddddd', OUT] : SLIME_GREEN);
  rect(ctx, x - 7, yy - ry * 2 - 3, 14, 4, ['#fff2a0', '#f0c53c', '#a8801a', OUT]);
  for (const dx of [-7, -1, 5]) rect(ctx, x + dx, yy - ry * 2 - 7, 3, 4, ['#fff2a0', '#f0c53c', '#a8801a', OUT]);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 8), Math.round(yy - ry - 4), 5, 5); ctx.fillRect(Math.round(x + 3), Math.round(yy - ry - 4), 5, 5);
  ctx.fillStyle = OUT;
  if (stunned) { ctx.fillRect(Math.round(x - 8), Math.round(yy - ry - 4), 5, 1); ctx.fillRect(Math.round(x - 6), Math.round(yy - ry - 2), 1, 1); ctx.fillRect(Math.round(x + 3), Math.round(yy - ry - 4), 5, 1); ctx.fillRect(Math.round(x + 5), Math.round(yy - ry - 2), 1, 1); bossStars(ctx, x, yy - ry * 2 - 10, t); }
  else { ctx.fillRect(Math.round(x - 6), Math.round(yy - ry - 2), 2, 3); ctx.fillRect(Math.round(x + 5), Math.round(yy - ry - 2), 2, 3); ctx.fillRect(Math.round(x - 9), Math.round(yy - ry - 6), 6, 1); ctx.fillRect(Math.round(x + 3), Math.round(yy - ry - 6), 6, 1); }
}
// The giant crab: orange shell, two big claws, eyes on stalks.
function crabArt(ctx, x, y, t, stunned, jump, flash) {
  const wig = stunned ? 0 : Math.round(Math.sin(t / 6) * 2), yy = y - jump;
  shadow(ctx, x, y, 36 - jump * 0.3);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) rect(ctx, x + d * (10 + i * 4) - 1, yy - 3 + (i % 2) * wig, 3, 4, CRAB);
    sphere(ctx, x + d * 20, yy - 16 + (stunned ? 4 : wig), 7, 6, flash ? ['#ffffff', '#ffffff', '#dddddd', OUT] : CRAB);
    ctx.fillStyle = OUT; ctx.fillRect(Math.round(x + d * 20 - 1), Math.round(yy - 16), 2, 5);
  }
  sphere(ctx, x, yy - 9, 15, 9, flash ? ['#ffffff', '#ffffff', '#dddddd', OUT] : CRAB);
  for (const d of [-1, 1]) { rect(ctx, x + d * 5 - 1, yy - 25, 2, 6, CRAB); sphere(ctx, x + d * 5, yy - 26, 3, 3, ['#ffffff', '#f0f0f0', '#c0c0c0', OUT]); ctx.fillStyle = OUT; ctx.fillRect(Math.round(x + d * 5), Math.round(yy - 26), stunned ? 2 : 1, stunned ? 1 : 2); }
  if (stunned) bossStars(ctx, x, yy - 31, t);
}

// Big Ember: a lump of living lava with a flame crest. stunned = splashed: cooled, grey and steaming.
function emberArt(ctx, x, y, t, stunned, jump, flash) {
  const rock = flash ? ['#ffffff', '#ffffff', '#dddddd', OUT] : stunned ? ['#b8b8c4', '#777785', '#4a4a56', OUT] : ['#ffb04a', '#e8501a', '#8a1f08', OUT];
  const b = stunned ? 0 : Math.sin(t / 8) * 1.5, yy = y - jump;
  shadow(ctx, x, y, 38);
  if (!stunned) for (let i = -2; i <= 2; i++) { const h = 7 + ((t / 4 + i * 3) % 6 | 0); sphere(ctx, x + i * 6, yy - 27 - h / 2 + Math.abs(i) * 2, 3, h / 2 + 2, ['#fff2a0', '#ffb020', '#e8501a', '#b83a10']); }
  for (const d of [-1, 1]) sphere(ctx, x + d * 18, yy - 9 + (stunned ? 4 : b), 6, 7, rock);
  sphere(ctx, x, yy - 15 - b / 2, 16, 15, rock);
  ctx.fillStyle = stunned ? '#e8501a' : '#ffe36e';                    // glowing cracks
  for (const [dx, dy, w, h] of [[-10, -12, 1, 6], [-9, -7, 5, 1], [8, -22, 1, 7], [4, -6, 6, 1]]) ctx.fillRect(x + dx, yy + dy, w, h);
  for (const d of [-1, 1]) {
    ctx.fillStyle = OUT; ctx.fillRect(x + d * 6 - 3, yy - 20, 6, stunned ? 1 : 5);
    if (!stunned) { ctx.fillStyle = '#ffffa0'; ctx.fillRect(x + d * 6 - 1, yy - 18, 2, 2); ctx.fillStyle = OUT; ctx.fillRect(x + d * 6 - 4 + (d > 0 ? 1 : 0), yy - 22 - (d > 0 ? 0 : 0), 7, 1); }
  }
  ctx.fillStyle = OUT; ctx.fillRect(x - 6, yy - 11, 12, 3);
  if (stunned) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 14 + i * 9, yy - 32 - ((t + i * 13) % 24) / 2, 3, 3); bossStars(ctx, x, yy - 36, t); }
}
