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
