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

// ---------- sharp drawing ----------
// The game thinks in a 320x180 world, but is painted 4 times larger, so curves, text and light stay crisp.
const SCALE = 4;
function hiRes(canvas, w, h) {
  canvas.width = (w || 320) * SCALE; canvas.height = (h || 180) * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  return ctx;
}

// The game screen is the 320x180 world with a strip above it (the goal) and below it (messages), so text
// does not have to sit on the floor where the players walk and work.
const VIEW = { top: 14, h: 204 };
// The message box under the world. y is in world numbers: it starts just below the last walkable row.
// text is a string (wrapped to two lines, smaller if it has to be) or a list of up to two ready-made lines.
function messageBar(ctx, text, color, border) {
  let size = 7.5, lines = Array.isArray(text) ? text : null;
  while (!lines) {
    ctx.font = UI_FONT(size);
    const out = []; let cur = '';
    for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > 298 && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur);
    if (out.length <= 2 || size <= 5.5) lines = out; else size -= 0.5;
  }
  ctx.font = UI_FONT(size);
  panel(ctx, 6, 163, 308, 26, border);
  lines.forEach((t, i) => label(ctx, t, 160, (lines.length === 1 ? 178.5 : 173.5) + i * 10.5, color || '#fffbe0'));
}

// ---------- shape helpers ----------
function oval(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); ctx.fill();
}
function pill(ctx, x, y, w, h, r, color) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
}
function poly(ctx, pts, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
// A round, cel-shaded blob. c = [light, middle, dark, outline].
function sphere(ctx, cx, cy, rx, ry, c) {
  oval(ctx, cx, cy, rx, ry, c[3]);
  const ix = rx - 0.6, iy = ry - 0.6;
  oval(ctx, cx, cy, ix, iy, c[2]);
  oval(ctx, cx - ix * 0.1, cy - iy * 0.13, ix * 0.86, iy * 0.84, c[1]);
  oval(ctx, cx - ix * 0.34, cy - iy * 0.42, ix * 0.34, iy * 0.27, c[0]);
}
// A soft-cornered, shaded box.
function rect(ctx, x, y, w, h, c) {
  const r = Math.min(1.4, w / 3, h / 3);
  pill(ctx, x, y, w, h, r, c[3]);
  if (w <= 1.2 || h <= 1.2) return;
  pill(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r - 0.4, c[1]);
  const side = Math.min(1.6, (w - 1) * 0.3);
  ctx.fillStyle = c[2]; ctx.fillRect(x + w - 0.5 - side, y + 1, side, h - 2);
  ctx.fillStyle = c[0]; ctx.fillRect(x + 0.6, y + 1, side * 0.6, h - 2); ctx.fillRect(x + 1, y + 0.6, w - 2, 0.7);
}
// Two bright round eyes, their middles 2 either side of x.
function eyes(ctx, x, y) { for (const d of [-1.8, 1.8]) { oval(ctx, x + d, y, 0.75, 1, OUT); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + d - 0.45, y - 0.7, 0.5, 0.5); } }
function shadow(ctx, x, y, w) {
  oval(ctx, x, y + 0.6, w * 0.6, w * 0.17, 'rgba(10,14,30,0.14)');
  oval(ctx, x, y + 0.6, w * 0.42, w * 0.11, 'rgba(10,14,30,0.2)');
}

// ---------- light ----------
// A soft round light. The picture of it is made once per colour and then reused.
const GLOWS = {};
function glow(ctx, x, y, r, rgb, strength) {
  let img = GLOWS[rgb];
  if (!img) {
    img = GLOWS[rgb] = document.createElement('canvas'); img.width = img.height = 64;
    const g = img.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.45, 'rgba(' + rgb + ',0.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= strength === undefined ? 0.4 : strength;
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.restore();
}

// ---------- the family ----------
// o.face = which way they look, o.walk = step counter (0 when standing), o.t = game time (for breathing and blinking).
function person(ctx, x, y, look, o) {
  o = o || {};
  const fx = o.face ? o.face.x : 0, fy = o.face ? o.face.y : 1;
  const side = Math.abs(fx) > Math.abs(fy) ? Math.sign(fx) : 0, back = !side && fy < -0.5;
  const t = o.t || 0, walking = !!o.walk;
  const stride = walking ? Math.sin(o.walk / 3.2) : 0;
  const lift = walking ? -Math.abs(stride) * 0.9 : (Math.sin(t / 26 + look.seed) > 0.55 ? 0.4 : 0);
  const blink = (t + look.seed * 47) % 190 < 7;
  const { legH, legW, bodyW, bodyH, headR } = look;
  const hip = y - legH + lift, neck = hip - bodyH, hy = neck - headR + 1.4;
  shadow(ctx, x, y, bodyW + 4);
  const wear = o.wear || (typeof Wallet !== 'undefined' ? Wallet.outfit(look.who) : {});   // silly shop things: looks only
  const boot = BOOT_COLORS[wear.boots] || look.boot;
  const suit = SUITS[wear.suit];
  if (suit) look = Object.assign({}, look, { shirt: suit.shirt, pants: suit.pants, trim: suit.trim });
  if (wear.trail && walking) trailArt(ctx, wear.trail, x, y, fx, fy, t);
  const cape = () => wear.cape && capeArt(ctx, wear.cape, x, neck, bodyW, bodyH, side, back, t);
  if (!back) cape();

  const leg = (lx, up, swing) => {
    pill(ctx, lx - legW / 2 + swing * 0.6, hip - 1, legW, legH + 1 - up, 1, OUT);
    pill(ctx, lx - legW / 2 + swing * 0.6 + 0.5, hip - 0.5, legW - 1, legH - up, 0.8, look.pants[1]);
    pill(ctx, lx - legW / 2 + swing - 0.3 + (side > 0 ? 0.5 : side < 0 ? -0.5 : 0), y - 2.4 - up, legW + 0.6, 2.8, 1.1, boot[3]);
    pill(ctx, lx - legW / 2 + swing + 0.1 + (side > 0 ? 0.5 : side < 0 ? -0.5 : 0), y - 2.1 - up, legW - 0.2, 1.8, 0.8, boot[1]);
  };
  const gap = bodyW * 0.23;
  if (side) { leg(x - 0.6, Math.max(0, stride) * 1.4, -stride * 2.2); leg(x + 0.6, Math.max(0, -stride) * 1.4, stride * 2.2); }
  else { leg(x - gap, Math.max(0, stride) * 1.8, 0); leg(x + gap, Math.max(0, -stride) * 1.8, 0); }

  const arm = (ax, swing) => {
    pill(ctx, ax - 1.5, neck + 0.8 + swing * 0.3, 3, bodyH - 1.5, 1.5, OUT);
    pill(ctx, ax - 1, neck + 1.3 + swing * 0.3, 2, bodyH - 2.5, 1, look.shirt[side ? 1 : 2]);
    oval(ctx, ax, neck + bodyH - 0.4 + swing * 0.6, 1.4, 1.4, OUT); oval(ctx, ax, neck + bodyH - 0.5 + swing * 0.6, 0.9, 0.9, SKIN[1]);
  };
  const w = side ? bodyW * 0.74 : bodyW;
  if (!side) { arm(x - w / 2 - 0.6, stride * 1.6); arm(x + w / 2 + 0.6, -stride * 1.6); }
  // tummy and shoulders
  pill(ctx, x - w / 2, neck, w, bodyH + 1, 3, OUT);
  pill(ctx, x - w / 2 + 0.6, neck + 0.6, w - 1.2, bodyH - 0.2, 2.5, look.shirt[1]);
  pill(ctx, x + w / 2 - 2.6, neck + 1.4, 2, bodyH - 2, 1, look.shirt[2]);
  pill(ctx, x - w / 2 + 1.1, neck + 1.2, 1.3, bodyH - 3.4, 0.7, look.shirt[0]);
  look.trim(ctx, x, neck, w, bodyH, side, back);
  if (side) arm(x - side * 0.4, stride * 2.4);
  if (back) cape();

  look.behind(ctx, x, hy, headR, side, back);
  oval(ctx, x, hy, headR, headR, OUT);
  oval(ctx, x, hy, headR - 0.6, headR - 0.6, SKIN[1]);
  if (!back) {
    oval(ctx, x - headR * 0.3, hy - headR * 0.2, headR * 0.45, headR * 0.4, SKIN[0]);
    const eyes = side ? [side * headR * 0.45] : [-headR * 0.38, headR * 0.38];
    for (const ex of eyes) {
      if (blink) { ctx.fillStyle = OUT; ctx.fillRect(x + ex - 0.75, hy + 0.5, 1.5, 0.5); continue; }
      oval(ctx, x + ex, hy + 0.3, 0.75, 1, OUT); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + ex - 0.45, hy - 0.4, 0.5, 0.5);
    }
    for (const ex of side ? [side * headR * 0.62] : [-headR * 0.62, headR * 0.62]) oval(ctx, x + ex, hy + 1.8, 0.9, 0.55, 'rgba(230,90,80,0.45)');
  }
  look.hair(ctx, x, hy, headR, side, back);
  if (suit && suit.head && !wear.hat) suit.head(ctx, x, hy, headR, side, back);
  if (wear.hat) hatArt(ctx, wear.hat, x, hy - headR + 0.6, headR, t);
}
// ---------- silly shop things ----------
const BOOT_COLORS = { pinkboots: ['#ffc0e0', '#ff6ab0', '#c03a7a', '#7a1f4a'], bananaboots: ['#fff6a0', '#ffd820', '#c89a10', '#6a4a08'] };
// Full outfits: they change the clothes, and some put something on the head (a bought hat goes there instead).
const SUITS = {
  dragonsuit: {
    shirt: ['#ff9a5a', '#e0502a', '#9a2a14', OUT], pants: ['#e0502a', '#c03a1c', '#7a1f10', OUT],
    trim(ctx, x, y, w, h, side, back) { if (!back) oval(ctx, x + side, y + h * 0.6, w * 0.24, h * 0.36, '#ffd860'); else for (let i = 0; i < 3; i++) poly(ctx, [[x - 2, y + 2 + i * 3], [x + 2, y + 2 + i * 3], [x, y - 1 + i * 3]], '#ffd860'); },
    head(ctx, x, y, r) { for (const d of [-1, 1]) poly(ctx, [[x + d * r * 0.35, y - r + 1], [x + d * r * 0.95, y - r - 3.5], [x + d * r * 0.85, y - r * 0.4]], '#ffd860'); poly(ctx, [[x - 1.8, y - r + 0.8], [x, y - r - 3], [x + 1.8, y - r + 0.8]], '#e0502a'); },
  },
  snowsuit: {
    shirt: ['#ffffff', '#eef6ff', '#b8d0e8', OUT], pants: ['#eef6ff', '#dbe9f8', '#a8c0dc', OUT],
    trim(ctx, x, y, w, h, side, back) { pill(ctx, x - w / 2, y, w, 2.4, 1, '#3a7fe0'); if (!back) for (const k of [4.2, 7]) oval(ctx, x + side, y + Math.min(k, h - 1), 0.9, 0.9, OUT); },
    head(ctx, x, y, r) { rect(ctx, x - r * 0.75, y - r - 4.5, r * 1.5, 5, ['#5a5a6a', '#2c2c3a', '#141420', OUT]); rect(ctx, x - r, y - r - 0.5, r * 2, 2, ['#5a5a6a', '#2c2c3a', '#141420', OUT]); },
  },
  knight: {
    shirt: ['#f4f8fc', '#b8c4d4', '#76849a', OUT], pants: ['#b8c4d4', '#96a4ba', '#66748a', OUT],
    trim(ctx, x, y, w, h, side, back) { ctx.fillStyle = '#d8343c'; ctx.fillRect(x - 0.9 + side, y + 1.5, 1.8, h - 3); if (!back) ctx.fillRect(x - w * 0.28 + side, y + 3, w * 0.56, 1.8); pill(ctx, x - w / 2 + 0.5, y + h - 1.6, w - 1, 1.6, 0.6, '#f0c53c'); },
    head(ctx, x, y, r) { sphere(ctx, x, y - r * 0.55, r, r * 0.65, ['#f4f8fc', '#b8c4d4', '#76849a', OUT]); oval(ctx, x, y - r - 2.4, 1.6, 2.8, '#d8343c'); },
  },
  goldsuit: {
    shirt: ['#fff2a0', '#f0c53c', '#a8801a', OUT], pants: ['#fffbe8', '#e8dcb8', '#b0a078', OUT],
    trim(ctx, x, y, w, h, side, back) { pill(ctx, x - w / 2, y, w, 2.4, 1, '#3a60c0'); pill(ctx, x - w / 2 + 0.5, y + h - 2, w - 1, 1.6, 0.6, '#3a60c0'); if (!back) oval(ctx, x + side, y + 4.5, 1.8, 1.8, '#3a60c0'); },
    head(ctx, x, y, r) { for (const d of [-1, 1]) poly(ctx, [[x + d * r * 0.55, y - r + 1], [x + d * r * 1.5, y + r * 0.8], [x + d * r * 0.8, y + r * 0.6]], '#f0c53c'); poly(ctx, [[x - r, y - r * 0.35], [x - r * 0.6, y - r - 2.4], [x + r * 0.6, y - r - 2.4], [x + r, y - r * 0.35]], '#f0c53c'); ctx.fillStyle = '#3a60c0'; ctx.fillRect(x - r * 0.75, y - r - 0.8, r * 1.5, 1.2); },
  },
};
const RAINBOW = ['#e0484a', '#ff9a2a', '#ffe36e', '#4fbf5a', '#3a8fd0', '#9a6ad8'];
function capeArt(ctx, kind, x, neck, w, h, side, back, t) {
  const flap = Math.sin(t / 9) * 0.8, lean = side ? -side * 4 : 0, top = neck + 1, bottom = neck + h + 3;
  const l = x - w / 2 - (back ? 0.5 : 2.5), r = x + w / 2 + (back ? 0.5 : 2.5);
  const shape = [[x - w / 2 + 1, top], [x + w / 2 - 1, top], [r + lean + flap, bottom], [l + lean + flap, bottom]];
  poly(ctx, shape.map(([px, py], i) => [px + (i === 0 || i === 3 ? -0.7 : 0.7), py + (i > 1 ? 0.7 : -0.5)]), OUT);
  if (kind === 'redcape') { poly(ctx, shape, '#d8343c'); return; }
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  RAINBOW.forEach((c, i) => poly(ctx, [mix(shape[0], shape[1], i / 6), mix(shape[0], shape[1], (i + 1) / 6), mix(shape[3], shape[2], (i + 1) / 6), mix(shape[3], shape[2], i / 6)], c));
}
function hatArt(ctx, kind, x, y, r, t) {   // y = the top of the head
  if (kind === 'party') {
    poly(ctx, [[x - 3.8, y + 0.5], [x, y - 9], [x + 3.8, y + 0.5]], OUT); poly(ctx, [[x - 3, y], [x, y - 7.8], [x + 3, y]], '#ff5ac0');
    poly(ctx, [[x - 1.9, y - 2.8], [x + 1.9, y - 2.8], [x + 1.3, y - 4.4], [x - 1.3, y - 4.4]], '#ffe36e'); oval(ctx, x, y - 9, 1.6, 1.6, '#8fe8ff');
  } else if (kind === 'propeller') {
    oval(ctx, x, y + 0.4, r, 3, OUT); oval(ctx, x, y + 0.2, r - 0.7, 2.3, '#3a7fe0'); oval(ctx, x - 1.5, y - 0.4, 2, 1, '#e0484a');
    ctx.fillStyle = OUT; ctx.fillRect(x - 0.4, y - 4.6, 0.8, 3);
    const w = Math.abs(Math.cos(t / 4)) * 5 + 0.8;
    oval(ctx, x - w / 2 - 0.3, y - 4.6, w / 2 + 0.3, 1.2, '#ffe36e'); oval(ctx, x + w / 2 + 0.3, y - 4.6, w / 2 + 0.3, 1.2, '#4fbf5a');
  } else if (kind === 'chicken') {
    sphere(ctx, x, y - 0.8, r - 0.6, 3.6, ['#ffffff', '#f6f2e6', '#cfc8b4', OUT]);
    for (const d of [-1.6, 0, 1.6]) oval(ctx, x + d, y - 4.6 - (d ? 0 : 0.6), 1.2, 1.4, '#e0484a');
    for (const d of [-1.8, 1.8]) oval(ctx, x + d, y - 1.6, 0.6, 0.8, OUT);
    poly(ctx, [[x - 1.8, y], [x + 1.8, y], [x, y + 2.4]], '#ff9a2a');
  } else if (kind === 'crown') {
    const pts = [[x - 4.6, y + 0.8], [x - 4.6, y - 5], [x - 2.2, y - 2], [x, y - 6], [x + 2.2, y - 2], [x + 4.6, y - 5], [x + 4.6, y + 0.8]];
    poly(ctx, pts.map(([px, py]) => [px + (px - x) * 0.14, py + (py < y - 1 ? -0.8 : 0.7)]), OUT); poly(ctx, pts, '#f0c53c');
    oval(ctx, x, y - 0.8, 0.9, 0.9, '#e0484a');
  }
}
// Little things drifting along behind someone who is walking.
function trailArt(ctx, kind, x, y, fx, fy, t) {
  for (let i = 0; i < 4; i++) {
    const u = ((t / 24 + i / 4) % 1), px = x - fx * (5 + u * 16) + Math.sin(i * 2.4 + t / 11) * 3, py = y - 5 - fy * (4 + u * 14) - u * 4 + Math.cos(i * 1.9 + t / 13) * 2;
    ctx.save(); ctx.globalAlpha *= 1 - u * 0.8;
    if (kind === 'sparkles') { ctx.fillStyle = i % 2 ? '#ffe36e' : '#ff9ad0'; ctx.fillRect(px - 0.4, py - 2, 0.8, 4); ctx.fillRect(px - 2, py - 0.4, 4, 0.8); }
    else if (kind === 'snowtrail') { ctx.fillStyle = '#ffffff'; for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(px, py); ctx.rotate(k * 1.047); ctx.fillRect(-2, -0.35, 4, 0.7); ctx.restore(); } }
    else { oval(ctx, px, py, 2, 2, 'rgba(190,240,255,0.75)'); oval(ctx, px - 0.6, py - 0.6, 0.6, 0.6, '#ffffff'); }
    ctx.restore();
  }
}
// A gold coin with a snowflake-bright star, turning as it lies there.
function coinArt(ctx, x, y, t) {
  const w = 1 + 2.8 * Math.abs(Math.cos(t / 16));
  oval(ctx, x, y, w + 0.7, 4.5, OUT); oval(ctx, x, y, w, 3.8, '#f0c53c'); oval(ctx, x, y, w * 0.6, 2.4, '#ffe36e');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 0.3, y - 1.8, 0.6, 3.6); ctx.fillRect(x - w * 0.45, y - 0.3, w * 0.9, 0.6);
}
// The shopkeeper's stall. (x, y) is its top left tile.
function stallArt(ctx, x, y, t) {
  shadow(ctx, x + 16, y + 16, 36);
  rect(ctx, x + 1, y - 2, 2, 17, WOOD_DARK); rect(ctx, x + 29, y - 2, 2, 17, WOOD_DARK);
  sphere(ctx, x + 16, y + 2, 4.5, 4.5, SKIN); eyes(ctx, x + 16, y + 2); hatArt(ctx, 'propeller', x + 16, y - 2, 4.5, t);
  rect(ctx, x, y + 6, 32, 10, WOOD);
  coinArt(ctx, x + 8, y + 11, t); hatArt(ctx, 'party', x + 24, y + 13, 4, t);
  for (let i = 0; i < 6; i++) oval(ctx, x + 2.8 + i * 5.3, y - 7, 2.9, 3, i % 2 ? '#ffffff' : '#e0484a');
  pill(ctx, x - 0.5, y - 10, 33, 3.5, 1.5, '#e0484a');
}

const DAD_LOOK = {
  who: 'dad', seed: 1, legH: 7, legW: 3.6, bodyW: 11, bodyH: 10, headR: 5.4, shirt: SHIRT, pants: PANTS, boot: BOOT,
  behind() {},
  trim(ctx, x, neck, w, h, side, back) {
    ctx.fillStyle = '#4a3020'; ctx.fillRect(x - w / 2 + 0.7, neck + h - 2.6, w - 1.4, 1.5);
    if (!back) { ctx.fillStyle = '#f0c53c'; ctx.fillRect(x - 1 + side * 2.5, neck + h - 2.8, 2, 1.9); poly(ctx, [[x - 2 + side, neck + 0.6], [x + 2 + side, neck + 0.6], [x + side, neck + 3.2]], SHIRT[0]); }
  },
  hair(ctx, x, hy, r, side, back) {
    if (back) { oval(ctx, x, hy - 0.6, r, r - 0.4, HAIR[3]); oval(ctx, x, hy - 0.8, r - 0.6, r - 1, HAIR[1]); oval(ctx, x - 1.6, hy - 2.6, 1.8, 1.2, HAIR[0]); return; }
    // short hair with a swept fringe, and a friendly beard
    pill(ctx, x - r + side * -0.4, hy - r - 0.9, r * 2, r * 0.85, 2.6, HAIR[3]);
    pill(ctx, x - r + 0.6 + side * -0.4, hy - r - 0.3, r * 2 - 1.2, r * 0.85 - 1, 2, HAIR[1]);
    oval(ctx, x - 1.4, hy - r + 0.5, 2.4, 0.9, HAIR[0]);
    for (const s of side ? [-side] : [-1, 1]) pill(ctx, x + s * (r - 0.9) - 0.9, hy - 3, 1.8, 3.6, 0.9, HAIR[1]);
    const bx = x + side * 1.6;
    oval(ctx, bx, hy + r - 1.5, side ? 3 : 3.8, 2.1, HAIR[3]); oval(ctx, bx, hy + r - 1.7, side ? 2.4 : 3.2, 1.6, HAIR[1]);
    ctx.fillStyle = '#f7d0b0'; ctx.fillRect(bx - 1, hy + r - 2.4, 2, 0.7);
  },
};
const SON_LOOK = {
  who: 'son', seed: 3, legH: 5, legW: 2.9, bodyW: 8.6, bodyH: 8, headR: 4.9, shirt: HOOD, pants: NAVY, boot: BOOT,
  behind(ctx, x, hy, r, side, back) { if (!back) { oval(ctx, x - side * 1.6, hy + 0.6, r + 1.3, r + 0.9, OUT); oval(ctx, x - side * 1.6, hy + 0.6, r + 0.7, r + 0.3, HOOD[2]); } },
  trim(ctx, x, neck, w, h, side, back) {
    if (back) { oval(ctx, x, neck + 2.5, 3, 2.6, HOOD[2]); return; }
    ctx.fillStyle = HOOD[2]; ctx.fillRect(x - 2.4 + side, neck + h - 3.6, 4.8, 2);
    ctx.fillStyle = '#f4f1e8'; ctx.fillRect(x - 1.2 + side, neck + 1.2, 0.6, 2.4); ctx.fillRect(x + 0.6 + side, neck + 1.2, 0.6, 2.4);
  },
  hair(ctx, x, hy, r, side, back) {
    if (back) { oval(ctx, x, hy - 0.4, r + 0.4, r, OUT); oval(ctx, x, hy - 0.5, r - 0.2, r - 0.6, HOOD[1]); oval(ctx, x - 1.4, hy - 2.2, 1.6, 1.1, HOOD[0]); return; }
    pill(ctx, x - r + 0.1 - side * 0.3, hy - r - 0.5, r * 2 - 0.2, r * 0.82, 2.4, HAIR[3]);
    pill(ctx, x - r + 0.7 - side * 0.3, hy - r + 0.1, r * 2 - 1.4, r * 0.82 - 1.1, 1.8, HAIR[1]);
    oval(ctx, x - 1.2, hy - r + 1, 2, 0.8, HAIR[0]);
    for (const [dx, h] of [[-2.6, 1.3], [-0.4, 1.9], [1.8, 1.1]]) poly(ctx, [[x + dx - 1.1 + side, hy - r * 0.35], [x + dx + 1.1 + side, hy - r * 0.35], [x + dx + side, hy - r * 0.35 + h]], HAIR[1]);
  },
};
function dad(ctx, x, y, o) { person(ctx, x, y, DAD_LOOK, o); }
function son(ctx, x, y, o) { person(ctx, x, y, SON_LOOK, o); }

// Meaner fish: green-black, spiky back, red eye, angry brow, teeth
function meanFish(ctx, x, y, size, fd) {
  oval(ctx, x, y + size * 0.55, size * 1.2, size * 0.2, 'rgba(10,40,80,0.25)');
  for (let i = 0; i < 3; i++) {
    const sx = x - fd * size * 0.35 + i * fd * size * 0.35;
    poly(ctx, [[sx - 1.6, y - size * 0.35], [sx - fd * 1.6, y - size * 0.5 - 3], [sx + 1.6, y - size * 0.35]], MEAN[3]);
  }
  const tx = x - fd * size;
  poly(ctx, [[tx + fd * 2, y], [tx - fd * size * 0.45, y - size * 0.6], [tx - fd * size * 0.2, y], [tx - fd * size * 0.45, y + size * 0.6]], MEAN[3]);
  poly(ctx, [[tx + fd, y], [tx - fd * size * 0.33, y - size * 0.4], [tx - fd * size * 0.1, y], [tx - fd * size * 0.33, y + size * 0.4]], MEAN[2]);
  sphere(ctx, x, y, size, size * 0.55, MEAN);
  oval(ctx, x - fd * size * 0.1, y + size * 0.22, size * 0.55, size * 0.18, '#c4eccb');
  const ex = x + fd * size * 0.45;
  oval(ctx, ex, y - 0.6, 1.6, 1.6, '#fff0e0'); oval(ctx, ex + fd * 0.4, y - 0.4, 0.9, 0.9, '#e02020');
  poly(ctx, [[ex - fd * 2.4, y - 3.6], [ex + fd * 2.2, y - 1.7], [ex + fd * 2, y - 1], [ex - fd * 2.4, y - 2.6]], OUT);
  const mx = x + fd * (size - 1.4);
  for (const k of [0, 1.8]) poly(ctx, [[mx - fd * k - 0.7, y + 1], [mx - fd * k + 0.7, y + 1], [mx - fd * k, y + 3]], '#fffbe0');
}

// ---------- combat and creatures ----------
const SLIME_GREEN = ['#c8f8b0', '#5fcf6a', '#2f8f45', OUT];
const SLIME_PURPLE = ['#e2c8ff', '#9a6ad8', '#5a3a8a', OUT];

// A sword (Dad) or stick (Son) swing: an arc of light plus the weapon. prog runs from 0 to 1.
// (x, y) is the middle of the swinger, (fx, fy) the way they face.
function swingArt(ctx, x, y, fx, fy, prog, kind) {
  const base = Math.atan2(fy, fx), start = base - 1.4, e = 1 - Math.pow(1 - prog, 2), cur = start + 2.8 * e;
  const rgb = kind === 'dad' ? '215,238,255' : '255,226,110';
  const fade = prog > 0.7 ? (1 - prog) / 0.3 : 1, len = kind === 'dad' ? 18 : 12;
  const from = Math.max(start, cur - 1.7);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.75);
  for (let k = 0; k < 8; k++) {                                        // a fan of light that fades behind the blade
    const a0 = from + (cur - from) * k / 8, a1 = from + (cur - from) * (k + 1) / 8;
    ctx.fillStyle = 'rgba(' + rgb + ',' + (0.09 * (k + 1) * fade).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(0, 0, len + 1, a0, a1 + 0.01); ctx.arc(0, 0, len * 0.55, a1 + 0.01, a0, true); ctx.fill();
  }
  ctx.rotate(cur);
  pill(ctx, 3, -1.3, 5, 2.6, 1, OUT); pill(ctx, 3.4, -0.8, 4.4, 1.6, 0.7, '#8a5a32');
  pill(ctx, 7.2, -2.4, 2, 4.8, 0.8, '#c8941a');
  if (kind === 'dad') { poly(ctx, [[9, -1.6], [len - 1, -1.4], [len + 1.5, 0], [len - 1, 1.4], [9, 1.6]], OUT); poly(ctx, [[9, -1], [len - 1, -0.9], [len + 0.4, 0], [9, 0]], '#ffffff'); poly(ctx, [[9, 0], [len + 0.4, 0], [len - 1, 0.9], [9, 1]], '#9fb8cc'); }
  else { pill(ctx, 8.6, -1.2, len - 8, 2.4, 1, OUT); pill(ctx, 9, -0.7, len - 8.8, 1.4, 0.6, '#c58a52'); }
  ctx.restore();
}

// A friendly-looking slime. asleep slimes stop wobbling and close their eyes.
function slimeArt(ctx, x, y, t, pal, asleep) {
  const b = asleep ? -0.6 : Math.sin(t / 7), rx = 7.8 + b * 0.9, ry = 6 - b * 0.9;
  shadow(ctx, x, y, 14);
  sphere(ctx, x, y - ry, rx, ry, pal);
  oval(ctx, x, y - ry * 0.45, rx * 0.6, ry * 0.3, 'rgba(255,255,255,0.18)');
  oval(ctx, x + rx * 0.45, y - ry * 1.45, 0.8, 0.8, 'rgba(255,255,255,0.8)');
  for (const d of [-2.6, 2.6]) {
    if (asleep) { ctx.fillStyle = OUT; ctx.fillRect(x + d - 1.4, y - ry, 2.8, 0.8); continue; }
    oval(ctx, x + d, y - ry - 0.6, 1.7, 1.9, '#ffffff'); oval(ctx, x + d + 0.2, y - ry - 0.3, 0.95, 1.2, OUT);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + d - 0.3, y - ry - 1.3, 0.6, 0.6);
  }
  if (!asleep) { ctx.fillStyle = OUT; ctx.fillRect(x - 1, y - ry + 2, 2, 0.7); }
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

// ---------- the frozen tundra ----------
const SNOW = ['#ffffff', '#e6f2fb', '#aac6de', '#44607e'];
const FUR = ['#ffffff', '#dfe9f5', '#9fb4cc', OUT];
const COAL = '#22222a';
// The face pieces the Yeti took. kind 'nose' (a carrot) or 'eye' (coal or a button).
const PIECES = {
  'nose-orange': { kind: 'nose', len: 6, color: '#ff8a2a', name: 'an orange carrot nose' },
  'nose-long': { kind: 'nose', len: 10, color: '#e86a1a', name: 'a very long carrot nose' },
  'nose-tiny': { kind: 'nose', len: 3.4, color: '#ffa648', name: 'a teeny tiny carrot nose' },
  'eye-black': { kind: 'eye', color: COAL, name: 'a black coal eye' },
  'eye-blue': { kind: 'eye', color: '#2f7fe0', name: 'a blue button eye' },
  'eye-purple': { kind: 'eye', color: '#9a4ad8', name: 'a purple button eye' },
};
function carrotNose(ctx, x, y, len, color) { poly(ctx, [[x, y - 1.5], [x + len + 0.8, y + 0.4], [x, y + 1.8]], OUT); poly(ctx, [[x + 0.3, y - 0.9], [x + len, y + 0.4], [x + 0.3, y + 1.2]], color || '#ff8a2a'); }
function pieceArt(ctx, id, x, y, big) {
  const p = PIECES[id], k = big || 1;
  if (p.kind === 'nose') carrotNose(ctx, x - p.len * k / 2, y, p.len * k, p.color);
  else { oval(ctx, x, y, 2.6 * k, 2.6 * k, OUT); oval(ctx, x, y, 1.9 * k, 1.9 * k, p.color); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1 * k, y - 1 * k, 0.8 * k, 0.8 * k); }
}
// Each villager's clothes, and the face they should have: [left eye, right eye, nose]. `lost` is what the Yeti took.
const SNOWMEN = {
  mitten: { scarf: '#e0484a', hat: 'bobble', hatColor: '#e0484a', face: ['eye-black', 'eye-black', 'nose-orange'], lost: 2 },
  frosty: { scarf: '#2f5d8a', hat: 'sailor', hatColor: '#ffffff', face: ['eye-black', 'eye-black', 'nose-orange'], lost: 0 },
  pim: { scarf: '#f0c53c', hat: 'beret', hatColor: '#7a3a9a', face: ['eye-blue', 'eye-blue', 'nose-orange'], lost: 1 },
  moss: { scarf: '#4f9d5a', hat: 'cap', hatColor: '#6b4a2e', face: ['eye-black', 'eye-black', 'nose-long'], lost: 2, bag: true },
  dot: { scarf: '#e86ab0', hat: 'bow', hatColor: '#e86ab0', face: ['eye-purple', 'eye-purple', 'nose-orange'], lost: 1 },
  tuck: { scarf: '#5cc8ee', hat: 'bobble', hatColor: '#5cc8ee', face: ['eye-black', 'eye-black', 'nose-tiny'], lost: 2, small: true },
};
// whole = true once the missing piece is back.
function snowmanArt(ctx, x, y, look, whole, t) {
  const L = SNOWMEN[look], k = L.small ? 0.8 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shadow(ctx, 0, 0, 16);
  sphere(ctx, 0, -6, 7.5, 6.5, SNOW);
  sphere(ctx, 0, -17, 6, 5.8, SNOW);
  for (const d of [-1, 1]) poly(ctx, [[d * 6, -10], [d * 11, -15 + Math.sin((t || 0) / 30) * d], [d * 11.5, -14], [d * 6.5, -8.5]], '#5e3a1e');
  for (const dy of [-8, -4.5]) oval(ctx, 0, dy, 0.9, 0.9, COAL);
  pill(ctx, -5.5, -13.2, 11, 2.8, 1.2, OUT); pill(ctx, -5, -12.8, 10, 2, 0.9, L.scarf); pill(ctx, 1.5, -12, 2.8, 5.5, 1, L.scarf);
  [-2.3, 2.3].forEach((dx, i) => { if (whole || L.lost !== i) pieceArt(ctx, L.face[i], dx, -18.5, 0.7); else oval(ctx, dx, -18.5, 1.3, 1.3, '#c2d6ea'); });
  if (whole || L.lost !== 2) carrotNose(ctx, 0, -16, PIECES[L.face[2]].len * 0.8, PIECES[L.face[2]].color); else oval(ctx, 0, -16, 1.1, 0.9, '#aac6de');
  ctx.fillStyle = COAL; for (const dx of [-2, -0.6, 0.8, 2.2]) ctx.fillRect(dx - 0.3, -13.9 - Math.abs(dx) * 0.2, 0.8, 0.8);
  if (L.hat === 'bobble') { pill(ctx, -5, -26, 10, 5, 2.5, OUT); pill(ctx, -4.4, -25.4, 8.8, 3.8, 1.9, L.hatColor); oval(ctx, 0, -27, 2.2, 2.2, '#ffffff'); }
  else if (L.hat === 'sailor') { pill(ctx, -5.5, -25.5, 11, 4, 1.5, OUT); pill(ctx, -4.9, -24.9, 9.8, 2.8, 1, '#ffffff'); ctx.fillStyle = '#2f5d8a'; ctx.fillRect(-4.9, -23.1, 9.8, 1); }
  else if (L.hat === 'beret') { oval(ctx, -1, -23.5, 6.5, 2.8, OUT); oval(ctx, -1, -23.7, 5.8, 2.2, L.hatColor); oval(ctx, -1, -26, 0.9, 1.2, L.hatColor); }
  else if (L.hat === 'cap') { pill(ctx, -4.5, -26, 9, 4.5, 2, OUT); pill(ctx, -4, -25.5, 8, 3.5, 1.6, L.hatColor); pill(ctx, 0, -23, 7, 1.6, 0.7, OUT); }
  else for (const d of [-1, 1]) { poly(ctx, [[0, -23.5], [d * 5, -27], [d * 5, -21]], OUT); poly(ctx, [[d * 0.5, -23.5], [d * 4.4, -26], [d * 4.4, -22]], L.hatColor); }
  if (L.bag) { rect(ctx, 4, -9, 6, 6, ['#c58a52', '#9a6234', '#5e3a1e', OUT]); ctx.fillStyle = '#ffffff'; ctx.fillRect(5.5, -8, 3, 2); }
  ctx.restore();
}
// Jingle. dir = 1 faces right. run = step counter.
function reindeerArt(ctx, x, y, dir, run) {
  const pal = ['#c79a6a', '#9a6c42', '#5e3a1e', OUT];
  ctx.save(); ctx.translate(x, y); ctx.scale(dir || 1, 1);
  shadow(ctx, 0, 0, 20);
  for (const [lx, ph] of [[-6, 0], [-3, 2], [3, 1], [6, 3]]) { const s = run ? Math.sin(run / 3 + ph * 1.6) * 2 : 0; rect(ctx, lx - 1 + s, -7, 2.4, 7, pal); }
  sphere(ctx, 0, -10, 9, 5.5, pal);
  sphere(ctx, 8, -17, 4.6, 4.2, pal);
  oval(ctx, 11.5, -16, 2.6, 2, '#e8c8a0'); oval(ctx, 13, -16.4, 1.5, 1.4, '#e0484a');
  oval(ctx, 8.6, -18.4, 0.8, 1, OUT);
  ctx.strokeStyle = '#6a4424'; ctx.lineWidth = 1.2;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(7 + d, -20.5); ctx.lineTo(7 + d * 4, -26); ctx.moveTo(7 + d * 2.5, -23.3); ctx.lineTo(7 + d * 6, -24); ctx.stroke(); }
  pill(ctx, 3, -15, 8, 2.4, 1, '#c8303a'); oval(ctx, 7, -12.4, 1.5, 1.5, '#f0c53c');
  ctx.restore();
}
// The yeti: big, round and fluffy, more silly than scary.
function yetiArt(ctx, x, y, t, sad) {
  shadow(ctx, x, y, 24);
  for (const d of [-1, 1]) { sphere(ctx, x + d * 6, y - 3, 5, 3.5, FUR); sphere(ctx, x + d * 11, y - 13 + Math.sin(t / 20) * d, 4, 7, FUR); }
  sphere(ctx, x, y - 15, 11, 13, FUR);
  oval(ctx, x, y - 20, 7, 6, OUT); oval(ctx, x, y - 20, 6.3, 5.3, '#a8c8e8');
  eyes(ctx, x, y - 21);
  ctx.fillStyle = OUT; ctx.fillRect(x - 2.5, y - 17 + (sad ? 0.6 : 0), 5, 0.8); if (!sad) { ctx.fillRect(x - 3, y - 17.8, 0.8, 0.8); ctx.fillRect(x + 2.2, y - 17.8, 0.8, 0.8); }
  for (const d of [-1, 1]) sphere(ctx, x + d * 5, y - 28, 2.4, 2.4, FUR);
}
function driftArt(ctx, x, y) { shadow(ctx, x + 8, y + 13, 18); sphere(ctx, x + 5, y + 10, 6.5, 5, SNOW); sphere(ctx, x + 11, y + 10, 6.5, 5, SNOW); sphere(ctx, x + 8, y + 6, 6, 5, SNOW); }
function snowball(ctx, x, y, r) { sphere(ctx, x, y, r || 3, r || 3, SNOW); }

// ---------- screen furniture ----------
// ---------- Chapter Four: the desert folk and the pharaoh ----------
const BANDAGE = ['#fffbe8', '#e8dcb8', '#b0a078', OUT], PHGOLD = ['#fff2a0', '#f0c53c', '#a8801a', OUT], PHBLUE = ['#8fb8ff', '#3a60c0', '#1f347a', OUT];
// Same shape as the other bosses, so it can be drawn as one. plain = no shadow (a sand copy).
function pharaohArt(ctx, x, y, t, stunned, jump, flash, plain) {
  const by = y - (jump || 0);
  if (!plain) shadow(ctx, x, y, 16);
  rect(ctx, x - 5, by - 4, 4, 4, PHGOLD); rect(ctx, x + 1, by - 4, 4, 4, PHGOLD);
  rect(ctx, x - 6, by - 17, 12, 14, BANDAGE);
  ctx.fillStyle = '#b0a078'; for (let k = 0; k < 4; k++) ctx.fillRect(x - 5, by - 15 + k * 3, 10, 0.7);
  rect(ctx, x - 9, by - 16, 3, 9, BANDAGE); rect(ctx, x + 6, by - 16, 3, 9, BANDAGE);
  poly(ctx, [[x - 10, by - 18], [x - 7, by - 34], [x + 7, by - 34], [x + 10, by - 18]], OUT);
  poly(ctx, [[x - 9, by - 19], [x - 6.4, by - 33], [x + 6.4, by - 33], [x + 9, by - 19]], '#f0c53c');
  ctx.fillStyle = '#3a60c0'; for (let k = 0; k < 4; k++) ctx.fillRect(x - 7 - k * 0.5, by - 30 + k * 3.4, 14 + k, 1.4);
  sphere(ctx, x, by - 22, 5.5, 5.5, flash ? PHGOLD : BANDAGE);
  if (stunned) { ctx.fillStyle = OUT; for (const d of [-2, 2]) ctx.fillRect(x + d - 1, by - 23, 2.4, 0.8); }
  else eyes(ctx, x, by - 23);
  sphere(ctx, x, by - 34, 2.4, 2.4, PHBLUE);
  if (stunned) bossStars(ctx, x, by - 40, t);
}
function desertArt(ctx, kind, x, y, t) {
  shadow(ctx, x, y, 12);
  if (kind === 'beetle') {
    const b = Math.sin(t / 8) * 1.5;
    for (const d of [-1, 1]) oval(ctx, x + d * 8, y - 13 + b, 5, 2.6, 'rgba(220,245,255,0.8)');
    sphere(ctx, x, y - 10 + b, 6, 7, PHGOLD); sphere(ctx, x, y - 18 + b, 3.6, 3, PHGOLD); ctx.fillStyle = OUT; ctx.fillRect(x - 0.4, y - 15 + b, 0.8, 11); eyes(ctx, x, y - 19 + b);
    return;
  }
  if (kind === 'mews') {
    const C = ['#8a8aa0', '#55556a', '#33334a', OUT];
    sphere(ctx, x, y - 6, 6, 6, C); sphere(ctx, x, y - 15, 5.5, 4.8, C);
    poly(ctx, [[x - 6, y - 22], [x - 1.5, y - 18], [x - 5.5, y - 14]], '#33334a'); poly(ctx, [[x + 6, y - 22], [x + 1.5, y - 18], [x + 5.5, y - 14]], '#33334a');
    for (const d of [-2, 2]) { oval(ctx, x + d, y - 15.5, 1.2, 1.4, '#ffe36e'); ctx.fillStyle = OUT; ctx.fillRect(x + d - 0.3, y - 16.5, 0.6, 2); }
    ctx.strokeStyle = '#55556a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 5, y - 3); ctx.quadraticCurveTo(x + 13, y - 4, x + 11, y - 13 - Math.sin(t / 20) * 2); ctx.stroke();
    return;
  }
  const tuk = kind === 'tuk';
  rect(ctx, x - 4, y - 3, 3, 3, BOOT); rect(ctx, x + 1, y - 3, 3, 3, BOOT);
  rect(ctx, x - 6, y - (tuk ? 17 : 14), 12, tuk ? 14 : 11, tuk ? PHBLUE : RED);
  const hy = y - (tuk ? 21 : 18);
  sphere(ctx, x, hy, 4.5, 4.5, SKIN);
  if (tuk) { sphere(ctx, x, hy - 5, 6, 3.5, BANDAGE); oval(ctx, x, hy + 4, 4, 3, '#e8e8e8'); ctx.fillStyle = OUT; ctx.fillRect(x - 3, hy, 2, 0.8); ctx.fillRect(x + 1, hy, 2, 0.8); }
  else { sphere(ctx, x, hy - 3.5, 5, 3, HAIR); sphere(ctx, x + 5, hy - 2, 2.4, 2.4, HAIR); eyes(ctx, x, hy); rect(ctx, x + 6, y - 12, 7, 9, BANDAGE); }
}

const INK = 'rgba(19,24,48,0.86)', TRIM = '#c9a45c';
// A dark, rounded card with a thin gold edge, used for every message on the game screen.
function panel(ctx, x, y, w, h, edge) {
  pill(ctx, x + 0.5, y + 1.5, w, h, 4, 'rgba(0,0,0,0.3)');
  pill(ctx, x, y, w, h, 4, edge || TRIM);
  pill(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, 3.3, INK);
  pill(ctx, x + 2, y + 1.3, w - 4, 0.6, 0.3, 'rgba(255,255,255,0.14)');
}
// Text with a soft drop shadow.
function label(ctx, text, x, y, color, align) {
  ctx.textAlign = align || 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(text, x + 0.5, y + 0.7);
  ctx.fillStyle = color || '#fffbe0'; ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}
const UI_FONT = (px, bold) => (bold ? 'bold ' : '') + px + 'px ui-monospace, "DejaVu Sans Mono", Menlo, monospace';
