// The adventure engine: walking around rooms with two players, talking to villagers, and the puzzles.
// It runs the stages described in chapter1.js (stage 7, the raft run, is in raft.js).
const Adventure = (() => {
  const T = Chapter1.TILE, OY = Chapter1.OY, COLS = Chapter1.COLS, ROWS = Chapter1.ROWS;
  const hooks = { onCheckpoint() {}, onCollect() {}, onGrant() {}, onComplete() {}, onFinish() {}, onExit() {} };

  // ---------------------------------------------------------------- art (drawn in code, same style as the raft run)
  const STRAW = ['#f2dc8a', '#d4b45a', '#8f7330', OUT];
  const GREYB = ['#f0f0f0', '#c8c8c8', '#8a8a8a', OUT];
  const COAT = ['#a0724a', '#7a5230', '#4e3219', OUT];
  const APRON = ['#ffffff', '#e6e6e6', '#b0b0b0', OUT];
  const SILVER = ['#cfe4f2', '#8fb4cc', '#56788f', OUT];
  const LEAF2 = ['#7fcc86', '#3f8d4c', '#25612f', OUT];
  const DRESS = ['#f4a6b8', '#d9708a', '#9a3d5a', OUT];
  const CHEF = ['#ffffff', '#ececec', '#bdbdbd', OUT];
  const GOLD = ['#fff2a0', '#f0c53c', '#a8801a', OUT];
  const CAVEWALL = ['#6a6a80', '#4a4a5e', '#2c2c3a', OUT];

  function fishmonger(ctx, x, y) {
    shadow(ctx, x, y, 14);
    rect(ctx, x - 4, y - 7, 3, 7, PANTS); rect(ctx, x + 1, y - 7, 3, 7, PANTS);
    rect(ctx, x - 5, y - 2, 4, 2, BOOT); rect(ctx, x + 1, y - 2, 4, 2, BOOT);
    rect(ctx, x - 6, y - 19, 12, 13, COAT);
    rect(ctx, x - 4, y - 14, 8, 9, APRON);
    rect(ctx, x - 8, y - 18, 2, 9, COAT); rect(ctx, x + 6, y - 18, 2, 9, COAT);
    sphere(ctx, x, y - 21, 4.5, 4.5, SKIN);
    oval(ctx, x, y - 17, 4.4, 3.4, OUT); oval(ctx, x, y - 17.2, 3.8, 2.8, '#d9d6cc'); oval(ctx, x - 1.2, y - 18.2, 1.8, 1.1, '#f4f2ea');
    eyes(ctx, x, y - 22);
    rect(ctx, x - 8, y - 27, 16, 3, STRAW);
    sphere(ctx, x, y - 28, 4.5, 3.5, STRAW);
  }
  function baker(ctx, x, y) {
    shadow(ctx, x, y, 14);
    rect(ctx, x - 4, y - 3, 3, 3, BOOT); rect(ctx, x + 1, y - 3, 3, 3, BOOT);
    rect(ctx, x - 6, y - 17, 12, 14, DRESS);
    rect(ctx, x - 4, y - 14, 8, 10, APRON);
    rect(ctx, x - 8, y - 16, 2, 8, DRESS); rect(ctx, x + 6, y - 16, 2, 8, DRESS);
    sphere(ctx, x, y - 20, 4.5, 4.5, SKIN);
    sphere(ctx, x, y - 24, 4.5, 3, HAIR);
    eyes(ctx, x, y - 20);
    ctx.fillStyle = '#d9708a'; ctx.fillRect(x - 1, y - 17, 2, 1);
    rect(ctx, x - 5, y - 30, 10, 4, CHEF); sphere(ctx, x, y - 31, 5, 3, CHEF);        // tall white hat
  }
  function cart(ctx, x, y) {
    shadow(ctx, x + 14, y, 30);
    rect(ctx, x, y - 12, 28, 9, WOOD);
    rect(ctx, x + 2, y - 15, 24, 4, WOOD_DARK);
    for (let i = 0; i < 3; i++) sphere(ctx, x + 7 + i * 7, y - 16, 4, 2, SILVER);
    sphere(ctx, x + 5, y - 3, 3, 3, ROPE); sphere(ctx, x + 23, y - 3, 3, 3, ROPE);
  }
  function plateArt(ctx, x, y, on, twin) {
    ctx.fillStyle = OUT; ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.fillStyle = on ? '#7cd77c' : (twin ? '#b9a8e0' : '#a8a8b0'); ctx.fillRect(x + 3, y + 3, 10, 9);
    ctx.fillStyle = on ? '#bff5bf' : '#d4d7de'; ctx.fillRect(x + 3, y + 3, 10, 2);
    ctx.fillStyle = on ? '#3f9d3f' : '#6b6b75'; ctx.fillRect(x + 3, y + 10, 10, 2);
  }
  function gateArt(ctx, x, y, h, open, stone) {
    const pal = stone ? CAVEWALL : WOOD, dark = stone ? CAVEWALL : WOOD_DARK;
    if (open) { rect(ctx, x + 1, y, 3, 8, dark); rect(ctx, x + 1, y + h - 8, 3, 8, dark); return; }
    for (let i = 0; i < 3; i++) rect(ctx, x + 1 + i * 5, y, 4, h, i % 2 ? pal : dark);
    ctx.fillStyle = ROPE[1]; ctx.fillRect(x, y + 6, T, 2); ctx.fillRect(x, y + h - 8, T, 2);
  }
  function leverArt(ctx, x, y, on) {
    rect(ctx, x + 3, y + 8, 10, 5, ROCK);
    ctx.fillStyle = OUT; ctx.fillRect(x + 7, on ? y + 2 : y + 3, 2, 7);
    sphere(ctx, x + 8, on ? y + 3 : y + 2, 2.5, 2.5, on ? ['#9dffb0', '#3fd06a', '#1a7a38', OUT] : RED);
  }
  function moundArt(ctx, x, y, dug) {
    const dirt = ['#c99a6a', '#9a6c42', '#5e3a1e', OUT];
    if (dug) { ctx.fillStyle = OUT; ctx.fillRect(x + 3, y + 8, 10, 5); ctx.fillStyle = '#5e3a1e'; ctx.fillRect(x + 4, y + 9, 8, 3); return; }
    sphere(ctx, x + 8, y + 10, 8, 5, dirt);
  }
  function crateArt(ctx, x, y) {
    rect(ctx, x - 7, y - 6, 14, 12, WOOD);
    ctx.fillStyle = OUT; ctx.fillRect(x - 6, y, 12, 1); ctx.fillRect(x, y - 5, 1, 10);
  }
  function pileArt(ctx, x, y) {
    shadow(ctx, x + 8, y + 13, 20);
    rect(ctx, x - 1, y + 7, 18, 5, WOOD_DARK); rect(ctx, x + 1, y + 3, 16, 5, WOOD); rect(ctx, x + 3, y - 1, 14, 5, WOOD_DARK);
    ctx.fillStyle = ROPE[1]; ctx.fillRect(x + 8, y - 1, 2, 13);
  }
  function plankIcon(ctx, x, y) { rect(ctx, x - 7, y - 3, 14, 4, WOOD); rect(ctx, x - 6, y - 6, 12, 4, WOOD_DARK); }
  function sparkle(ctx, x, y, t) {
    const k = Math.floor(t / 8) % 4;
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(x, y - k, 1, 1 + k * 2); ctx.fillRect(x - k, y, 1 + k * 2, 1);
    ctx.fillStyle = '#ffe36e'; ctx.fillRect(x, y, 1, 1);
  }
  const FOLK = { pip: ['#ffe08a', '#e8a020', '#9a6010', OUT], flint: ['#c8b0d8', '#8a6aa0', '#54406a', OUT], bo: ['#a8d0c0', '#5a9484', '#2f5a4e', OUT] };
  // The mountain folk: short and round, each with their own coat.
  function folk(kind) {
    return (ctx, x, y) => {
      const h = kind === 'pip' ? 0 : kind === 'bo' ? 3 : 1;
      shadow(ctx, x, y, 14);
      rect(ctx, x - 4, y - 3, 3, 3, BOOT); rect(ctx, x + 1, y - 3, 3, 3, BOOT);
      sphere(ctx, x, y - 9 - h / 2, 6 + h / 2, 6 + h, FOLK[kind]);
      sphere(ctx, x, y - 18 - h, 4.5, 4.5, SKIN);
      ctx.fillStyle = OUT;
      if (kind === 'bo') { ctx.fillRect(x - 3, y - 21, 2, 1); ctx.fillRect(x + 1, y - 21, 2, 1); } else eyes(ctx, x, y - 18.4 - h);
      if (kind === 'flint') { sphere(ctx, x, y - 23, 4.5, 3, GREYB); sphere(ctx, x, y - 27, 2.5, 2.5, GREYB); }
      else if (kind === 'pip') { sphere(ctx, x, y - 22, 4.5, 2.5, RED); sphere(ctx, x, y - 25, 2, 2, GOLD); }
      else { rect(ctx, x - 5, y - 27, 10, 4, FOLK.bo); sphere(ctx, x + 5, y - 27, 2, 2, GREYB); }
    };
  }
  const ICE = ['#f0ffff', '#a8e4f8', '#5aa8d0', '#2a5a80'];
  // Something blocking a doorway: cracked rock, ice, deep snow or wooden boards.
  function wallArt(ctx, x, y, h, kind, t) {
    if (kind === 'snow') { for (let k = 0; k < h; k += T) { sphere(ctx, x + 6, y + k + 9, 8, 8, SNOW); sphere(ctx, x + 11, y + k + 6, 7, 7, SNOW); } sparkle(ctx, x + 8, y + h / 2, t); }
    else if (kind === 'rock') { for (let k = 0; k < h; k += T) { sphere(ctx, x + 8, y + k + 8, 8, 8, ROCK); ctx.fillStyle = OUT; for (const [dx, dy] of [[9, 2], [8, 3], [8, 4], [7, 5], [6, 6], [7, 7], [8, 8], [9, 9], [9, 10], [8, 11], [7, 12], [7, 13], [10, 9], [11, 8], [12, 8], [5, 6], [4, 7]]) ctx.fillRect(x + dx, y + k + dy, 1, 1); } }
    else if (kind === 'ice') { rect(ctx, x, y, T, h, ICE); ctx.fillStyle = '#ffffff'; for (let k = 6; k < h; k += 13) ctx.fillRect(x + 4, y + k, 6, 1); sparkle(ctx, x + 10, y + 8 + (Math.floor(t / 50) % 3) * T, t); }
    else { for (let i = 0; i < 3; i++) rect(ctx, x + 1 + i * 5, y, 4, h, i % 2 ? WOOD : WOOD_DARK); for (let k = 5; k < h; k += 14) rect(ctx, x - 1, y + k, T + 2, 4, WOOD); }
  }
  function gloomArt(ctx, x, y, h, t) {
    ctx.fillStyle = 'rgba(30,10,50,0.85)'; ctx.fillRect(x + 1, y, T - 2, h);
    for (let k = 8; k < h; k += T) { sphere(ctx, x + 8 + Math.round(Math.sin(t / 15 + k) * 3), y + k, 7, 7, ['#6a4a8a', '#43285e', '#261438', '#160a22']); ctx.fillStyle = t % 120 < 6 ? '#261438' : '#ffe36e'; ctx.fillRect(x + 5 + Math.round(Math.sin(t / 15 + k) * 3), y + k - 2, 2, 2); ctx.fillRect(x + 10 + Math.round(Math.sin(t / 15 + k) * 3), y + k - 2, 2, 2); }
  }
  function flame(ctx, x, y, t) { const w = Math.floor(t / 6) % 3; sphere(ctx, x, y - w / 2, 3, 4 + w / 2, ['#fff2a0', '#ffb020', '#e8501a', '#b83a10']); }
  function torchArt(ctx, x, y, lit, t) {
    shadow(ctx, x + 8, y + 14, 8);
    rect(ctx, x + 6, y + 6, 4, 9, WOOD_DARK); rect(ctx, x + 4, y + 4, 8, 3, ROCK);
    if (lit) flame(ctx, x + 8, y, t); else sparkle(ctx, x + 8, y, t);
  }
  function pillarArt(ctx, x, y) { shadow(ctx, x + 8, y + 15, 16); rect(ctx, x + 3, y - 16, 10, 31, STONEB); rect(ctx, x + 1, y - 18, 14, 4, STONEB); ctx.fillStyle = OUT; ctx.fillRect(x + 6, y - 4, 1, 8); ctx.fillRect(x + 7, y + 4, 4, 1); }
  function springArt(ctx, x, y, open, t) {
    if (!open) { sphere(ctx, x + 8, y + 10, 7, 4.5, ['#d0d0d0', '#9a9a9a', '#5e5e5e', OUT]); ctx.fillStyle = '#7fd0ff'; ctx.fillRect(x + 6, y + 8, 2, 2); return; }
    sphere(ctx, x + 8, y + 10, 8, 5.5, ['#d8f1ff', '#3a8fd0', '#1f5a9a', OUT]);
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 4 + i * 4, y + 8 - ((t + i * 9) % 20) / 3, 1, 2);
  }

  function collectibleArt(ctx, id, x, y) {   // x, y = centre
    switch (id) {
      case 'yarn': sphere(ctx, x, y, 5, 5, RED); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x - 3, y - 2, 6, 1); ctx.fillRect(x - 2, y + 1, 5, 1); ctx.fillStyle = '#e0484a'; ctx.fillRect(x + 4, y + 3, 5, 1); break;
      case 'icicle': poly(ctx, [[x - 4, y - 7], [x + 4, y - 7], [x, y + 8]], '#2a5a80'); poly(ctx, [[x - 3, y - 6], [x + 3, y - 6], [x, y + 6]], '#8fe0ff'); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1.5, y - 5, 1, 5); break;
      case 'button-eyes': pieceArt(ctx, 'eye-blue', x - 3, y, 1.2); pieceArt(ctx, 'eye-blue', x + 3, y, 1.2); break;
      case 'carrot': carrotNose(ctx, x - 4, y, 9); ctx.fillStyle = '#4f9d5a'; ctx.fillRect(x - 6, y - 2, 2, 4); break;
      case 'harness': ctx.strokeStyle = '#c8303a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6, y - 5); ctx.lineTo(x + 6, y + 5); ctx.moveTo(x + 6, y - 5); ctx.lineTo(x - 6, y + 5); ctx.stroke(); sphere(ctx, x, y, 2.5, 2.5, GOLD); break;
      case 'collar': ctx.strokeStyle = '#5e3a1e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(x, y, 6, 5, 0, 0, Math.PI * 2); ctx.stroke(); sphere(ctx, x, y + 5, 2.5, 2.5, GOLD); break;
      case 'sleigh-bells': for (const d of [-4, 0, 4]) sphere(ctx, x + d, y + (d ? 0 : 3), 3, 3, GOLD); break;
      case 'cocoa': rect(ctx, x - 5, y - 4, 9, 10, ['#ffffff', '#e8f0ff', '#a8b8d8', OUT]); ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 3, y - 3, 5, 2); rect(ctx, x + 4, y - 1, 3, 4, ['#ffffff', '#e8f0ff', '#a8b8d8', OUT]); ctx.fillStyle = '#8fe0ff'; ctx.fillRect(x - 2, y - 6, 3, 3); break;
      case 'snow-globe': sphere(ctx, x, y - 1, 6, 6, ['#ffffff', '#bfe4ff', '#5aa8d0', OUT]); rect(ctx, x - 5, y + 4, 10, 4, WOOD); ctx.fillStyle = '#2f6a5e'; ctx.fillRect(x - 2, y - 1, 4, 3); break;
      case 'lonely-mitten': rect(ctx, x - 4, y - 5, 8, 10, ['#9ad0ff', '#3a7fe0', '#1f3f9a', OUT]); sphere(ctx, x + 5, y - 1, 2.5, 2.5, ['#9ad0ff', '#3a7fe0', '#1f3f9a', OUT]); rect(ctx, x - 4, y + 4, 8, 3, ['#ffffff', '#ececec', '#bdbdbd', OUT]); break;
      case 'tiny-sled': rect(ctx, x - 7, y - 3, 13, 4, WOOD); ctx.strokeStyle = '#5e3a1e'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 7, y + 4); ctx.lineTo(x + 5, y + 4); ctx.quadraticCurveTo(x + 10, y + 3, x + 8, y - 2); ctx.stroke(); break;
      case 'sock': rect(ctx, x - 3, y - 6, 6, 8, ['#ffffff', '#e84a4a', '#9a1f24', OUT]); rect(ctx, x - 3, y + 1, 9, 4, ['#ff9a9a', '#e84a4a', '#9a1f24', OUT]); break;
      case 'duck': sphere(ctx, x, y + 1, 5, 4, ['#fff08a', '#f4c430', '#a67c00', OUT]); sphere(ctx, x + 3, y - 4, 3, 3, ['#fff08a', '#f4c430', '#a67c00', OUT]); rect(ctx, x + 1, y - 9, 6, 3, GOLD); break;
      case 'potato-rock': sphere(ctx, x, y, 6, 4, ['#d1b48a', '#a2845a', '#5a4630', OUT]); break;
      case 'fishing-hat': rect(ctx, x - 7, y, 14, 3, STRAW); sphere(ctx, x, y - 1, 5, 4, STRAW); break;
      case 'rolling-pin': rect(ctx, x - 7, y - 2, 14, 5, ['#e8c690', '#c19a5a', '#7a5a2e', OUT]); rect(ctx, x - 10, y - 1, 3, 3, WOOD_DARK); rect(ctx, x + 7, y - 1, 3, 3, WOOD_DARK); break;
      case 'hook': rect(ctx, x - 7, y - 3, 14, 9, WOOD); rect(ctx, x - 7, y - 5, 14, 3, WOOD_DARK); ctx.fillStyle = '#cfe4f2'; ctx.fillRect(x - 1, y - 9, 2, 6); ctx.fillRect(x - 3, y - 10, 2, 2); ctx.fillRect(x + 1, y - 10, 2, 2); break;
      case 'golden-fish': sphere(ctx, x, y, 6, 3.5, ['#fff5a8', '#f0c53c', '#a8801a', OUT]); sphere(ctx, x - 7, y, 3, 3, ['#fff5a8', '#f0c53c', '#a8801a', OUT]); ctx.fillStyle = OUT; ctx.fillRect(x + 3, y - 1, 1, 1); break;
      case 'glow-crystal': sphere(ctx, x, y, 3.5, 6, ['#e0ffff', '#6adcf0', '#2a8aa8', OUT]); break;
      case 'bottle-message': rect(ctx, x - 4, y - 4, 8, 11, ['#d8fff0', '#7fd0b0', '#3f8a72', OUT]); rect(ctx, x - 2, y - 8, 4, 4, ['#d8fff0', '#7fd0b0', '#3f8a72', OUT]); ctx.fillStyle = '#fffbe0'; ctx.fillRect(x - 2, y - 2, 4, 6); break;
      case 'wind-up-frog': sphere(ctx, x, y + 2, 6, 4, LEAF2); sphere(ctx, x - 3, y - 3, 2.5, 2.5, LEAF2); sphere(ctx, x + 3, y - 3, 2.5, 2.5, LEAF2); rect(ctx, x + 5, y - 1, 5, 2, GOLD); break;
      case 'singing-shell': sphere(ctx, x, y + 1, 6, 5, ['#ffe4ee', '#f4a6c0', '#a8507a', OUT]); ctx.fillStyle = OUT; for (let i = -3; i <= 3; i += 3) ctx.fillRect(x + i, y - 2, 1, 6); break;
      case 'flour': rect(ctx, x - 6, y - 7, 12, 14, ['#ffffff', '#ececec', '#b0b0b0', OUT]); ctx.fillStyle = OUT; ctx.fillRect(x - 3, y - 7, 6, 2); break;
      case 'mirror': sphere(ctx, x, y - 2, 6, 6, GOLD); oval(ctx, x, y - 2, 3.8, 3.8, '#e8ffff'); rect(ctx, x - 1.5, y + 3, 3, 6, GOLD); break;
      case 'bell-gap': case 'bell-snow': sphere(ctx, x, y, 4.5, 4.5, GOLD); rect(ctx, x - 5, y + 2, 10, 3, GOLD); break;
      case 'ring-bit-mid': case 'ring-bit-in': sphere(ctx, x, y, 6, 6, ['#f0dcb0', '#cfae74', '#8f7244', OUT]); oval(ctx, x, y, 2.5, 2.5, '#8f7244'); break;
      case 'cat-whistle': rect(ctx, x - 6, y - 2, 10, 5, GOLD); sphere(ctx, x + 4, y, 3.5, 3.5, GOLD); break;
      case 'tiny-pyramid': poly(ctx, [[x - 7, y + 5], [x, y - 7], [x + 7, y + 5]], OUT); poly(ctx, [[x - 5.6, y + 4], [x, y - 5.4], [x + 5.6, y + 4]], '#e8c878'); break;
      case 'boots': for (const d of [-6, 2]) { rect(ctx, x + d, y - 7, 5, 11, RED); rect(ctx, x + d, y + 2, 7, 4, RED); ctx.fillStyle = '#f0c53c'; ctx.fillRect(x + d, y - 7, 5, 2); } break;
      case 'warm-pebble': sphere(ctx, x, y + 1, 5.5, 4.5, ['#ffc8a0', '#c8785a', '#7a3a2a', OUT]); ctx.fillStyle = OUT; ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x + 2, y, 1, 1); break;
      case 'ember-marshmallow': rect(ctx, x - 4, y - 4, 9, 9, ['#fff6e0', '#e8c088', '#b88040', OUT]); rect(ctx, x, y + 4, 2, 6, WOOD_DARK); break;
      case 'stone-spoon': sphere(ctx, x - 3, y - 2, 4, 3.5, STONEB); rect(ctx, x, y - 1, 9, 3, STONEB); break;
      default: sphere(ctx, x, y, 4, 4, GOLD);
    }
  }

  function keyArt(ctx, x, y) {
    ctx.fillStyle = OUT; ctx.fillRect(x - 5, y - 4, 8, 8); ctx.fillRect(x + 2, y - 1, 8, 3); ctx.fillRect(x + 7, y + 1, 4, 4);
    ctx.fillStyle = '#f0c53c'; ctx.fillRect(x - 4, y - 3, 6, 6); ctx.fillRect(x + 2, y, 7, 1); ctx.fillRect(x + 7, y + 1, 2, 3);
    ctx.fillStyle = '#3a2a10'; ctx.fillRect(x - 2, y - 1, 2, 2);
  }
  function lockArt(ctx, x, y) {
    ctx.fillStyle = OUT; ctx.fillRect(x - 4, y - 8, 8, 6); ctx.fillRect(x - 6, y - 3, 12, 10);
    ctx.fillStyle = '#c8c8d0'; ctx.fillRect(x - 3, y - 7, 6, 5); ctx.fillStyle = '#5a5a64'; ctx.fillRect(x - 1, y - 6, 2, 4);
    ctx.fillStyle = '#f0c53c'; ctx.fillRect(x - 5, y - 2, 10, 8); ctx.fillStyle = OUT; ctx.fillRect(x - 1, y + 1, 2, 3);
  }
  const STONEB = ['#d4d7de', '#a0a4ae', '#5a5e68', OUT];
  function blockArt(ctx, x, y, heavy, grabbed, near, t) {
    if (heavy) { rect(ctx, x, y, 14, 14, STONEB); ctx.fillStyle = OUT; ctx.fillRect(x + 3, y + 4, 8, 1); ctx.fillRect(x + 6, y + 9, 5, 1); }
    else { rect(ctx, x, y, 14, 14, WOOD); ctx.fillStyle = OUT; ctx.fillRect(x + 1, y + 6, 12, 1); ctx.fillRect(x + 6, y + 1, 1, 12); }
    if (grabbed || near) {                                              // yellow corners say: you can grab this
      ctx.fillStyle = grabbed || t % 30 < 20 ? '#ffe36e' : '#a8801a';
      for (const [cx, cy, dx, dy] of [[x - 2, y - 2, 1, 1], [x + 15, y - 2, -1, 1], [x - 2, y + 15, 1, -1], [x + 15, y + 15, -1, -1]]) { ctx.fillRect(cx, cy, 1 + 3 * (dx > 0 ? 1 : 0), 1); ctx.fillRect(dx > 0 ? cx : cx - 3, cy, 4, 1); ctx.fillRect(cx, dy > 0 ? cy : cy - 3, 1, 4); }
    }
  }
  // The brass bell: ring it and the rocks and blocks go back to where they started.
  function bellArt(ctx, x, y, ringing, t) {
    shadow(ctx, x + 8, y + 15, 12);
    rect(ctx, x + 1, y - 2, 3, 17, WOOD_DARK); rect(ctx, x + 12, y - 2, 3, 17, WOOD_DARK); rect(ctx, x + 1, y - 4, 14, 3, WOOD);
    const sway = ringing ? Math.round(Math.sin(t / 2) * 2) : 0;
    sphere(ctx, x + 8 + sway, y + 5, 4, 4, ['#fff2a0', '#f0c53c', '#a8801a', OUT]);
    rect(ctx, x + 3 + sway, y + 7, 10, 3, ['#fff2a0', '#f0c53c', '#a8801a', OUT]);
  }
  const RUNE = { red: ['#ffb0b0', '#e0484a', '#9a1f24', OUT], blue: ['#b0d8ff', '#3a7fe0', '#1f3f9a', OUT], green: ['#b8ffb8', '#3fc060', '#1a6a30', OUT] };
  function postArt(ctx, x, y, ready, t) {
    shadow(ctx, x + 8, y + 14, 10);
    rect(ctx, x + 6, y + 3, 4, 11, WOOD_DARK); rect(ctx, x + 5, y + 1, 6, 3, WOOD);
    const lit = ready && t % 40 < 24;
    ctx.fillStyle = lit ? '#ffe36e' : '#8a8a95';
    for (const [dx, dy] of [[-3, 0], [-2, -2], [0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2]]) ctx.fillRect(x + 8 + dx, y + 6 + dy, 1, 1);
    if (ready) sparkle(ctx, x + 8, y - 3, t);
  }
  // A treasure chest on tile (x, y). left = the steps still sealing it.
  function chestArt(ctx, x, y, open, left, t) {
    const WOODEN = ['#c58a52', '#9a6234', '#64391a', OUT], BAND = ['#fff2a0', '#f0c53c', '#a8801a', OUT];
    shadow(ctx, x + 8, y + 15, 14);
    if (open) { rect(ctx, x + 1, y - 1, 14, 5, WOODEN); rect(ctx, x + 1, y + 8, 14, 7, WOODEN); pill(ctx, x + 3, y + 8.5, 10, 2, 1, '#2b1d14'); return; }
    rect(ctx, x + 1, y + 3, 14, 12, WOODEN); rect(ctx, x + 1, y + 7, 14, 2, BAND); rect(ctx, x + 6.5, y + 6, 3, 4, BAND);
    const step = left[0];
    if (step === 'ice' || step === 'frost' || step === 'cold') {
      pill(ctx, x - 1, y - 1, 18, 18, 4, step === 'cold' ? 'rgba(255,255,255,0.75)' : 'rgba(170,230,255,0.55)');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 1, 6, 1); ctx.fillRect(x + 2, y + 3, 1, 4);
      if (step === 'frost') for (const [dx, dy] of [[-1, 4], [15, 2], [13, 13]]) sparkle(ctx, x + dx, y + dy, t + dx * 7);
    }
    if (step === 'bell') { sphere(ctx, x + 8, y - 2, 4, 4, BAND); rect(ctx, x + 3, y + 0.5, 10, 2, BAND); }
    if (step === 'icicle') { collectibleArt(ctx, 'icicle', x + 8, y - 4); sparkle(ctx, x + 13, y - 8, t); }
    if (step === 'campfire') for (let i = 0; i < 3; i++) flame(ctx, x + 2 + i * 6, y + 13 - (i === 1 ? 3 : 0), t + i * 9);
    if (step === 'rock') for (const [dx, dy] of [[3, 4], [12, 5], [8, 12]]) sphere(ctx, x + dx, y + dy, 4.5, 4, ['#c8c8c8', '#8a8a95', '#55555f', OUT]);
  }
  function stoneArt(ctx, x, y, found) {
    if (found) { sphere(ctx, x + 8, y + 12, 5, 3, ['#9a9a9a', '#6a6a72', '#3a3a42', OUT]); return; }
    sphere(ctx, x + 8, y + 10, 6, 4.5, ROCK);
    ctx.fillStyle = OUT; ctx.fillRect(x + 7, y + 7, 1, 3); ctx.fillRect(x + 8, y + 9, 2, 1);
  }
  function runeArt(ctx, x, y, color, lit, t) {
    rect(ctx, x + 2, y + 8, 12, 6, CAVEWALL);
    sphere(ctx, x + 8, y + 6, 5, 5, lit ? RUNE[color] : ['#c0c0c8', '#80808c', '#44444e', OUT]);
    if (!lit) { ctx.fillStyle = RUNE[color][1]; ctx.fillRect(x + 7, y + 5, 3, 3); }
    else sparkle(ctx, x + 8, y - 2, t);
  }
  function muralArt(ctx, x, y, order) {
    rect(ctx, x - 14, y - 12, 44, 18, CAVEWALL);
    ctx.fillStyle = '#d8d0b0'; ctx.fillRect(x - 12, y - 10, 40, 14);
    order.forEach((c, i) => { sphere(ctx, x - 2 + i * 14, y - 3, 4, 4, RUNE[c]); ctx.fillStyle = OUT; if (i < order.length - 1) { ctx.fillRect(x + 5 + i * 14, y - 3, 3, 1); ctx.fillRect(x + 7 + i * 14, y - 4, 1, 3); } });
  }

  // ---------------------------------------------------------------- state
  const scene = hiRes(document.getElementById('game'), 320, VIEW.h);
  const vignette = (() => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180;
    const g = c.getContext('2d'), gr = g.createRadialGradient(160, 90, 80, 160, 90, 210);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(18,10,48,0.46)');
    g.fillStyle = gr; g.fillRect(0, 0, 320, 180);
    return c;
  })();
  const SLIME_FIRE = ['#ffd08a', '#f0701a', '#9a2f08', OUT], SLIME_ICE = ['#e8ffff', '#8fd8f8', '#3a80b0', OUT];
  const darkLayer = document.createElement('canvas'); darkLayer.width = 320; darkLayer.height = 180;
  const dadP = { x: 0, y: 0, sprite: dad, name: 'Dad', who: 'dad', big: true, moving: 0 };
  const sonP = { x: 0, y: 0, sprite: son, name: 'Son', who: 'son', big: false, moving: 0 };
  const players = [dadP, sonP];
  // Give each player the keys for their side of the keyboard (the family can swap sides in the menus).
  const applyControls = () => { for (const p of players) Object.assign(p, Options.controls(p.who)); };
  applyControls();
  const PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Tab', 'Enter'];

  const puzzles = Puzzles.make({
    room: () => room, rt: () => rt, s: () => s, f: () => f, dadP, sonP,
    say: (t, n) => say(t, n), burst: (x, y, c, n) => burst(x, y, c, n), hasTool: t => hasTool(t),
    doorRects: () => gateRects(), shake: n => { shake = Math.max(shake, n); },
    scarab(id) { if (!s.inv.scarabs.includes(id)) { s.inv.scarabs.push(id); if (!testRun) hooks.onGrant('scarab', id); } if (s.inv.scarabs.length >= Scarabs.LIST.length) Wallet.award('goldsuit'); },
  });

  let running = false, paused = false, testRun = false, acc = 0, lastT = 0, f = 0;
  let KEYS = {}, stageId = 1, stage = null, room = null, rt = null, s = null, mode = 'play';
  let back = null;                 // the room left behind while in a hidden room
  let prints = [], shake = 0, bugs = [], titleT = 0, titleText = ['', ''], talkNpc = null, talk = null, line = 0, toast = '', toastT = 0, sonTried = 0, roomT = 0, doneT = 0, fade = 0, particles = [], tugAt = { dad: -999, son: -999 }, lastExitMsg = 0;

  const say = (text, frames) => { toast = text; toastT = frames || 200; };
  const ents = type => room.ents.filter(e => e.t === type);
  const tileCx = c => c * T + 8, tileCy = r => OY + r * T + 8;
  const feet = p => ({ x: p.x - 4, y: p.y - 6, w: 8, h: 6 });
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const hasTool = t => s.inv.tools.includes(t);

  const api = {
    flagged(k) { return !!s.flags[k]; },
    key() { s.keys = (s.keys || 0) + 1; Sound.play('item'); },
    flag(k, v) { s.flags[k] = v === undefined ? true : v; },
    toast: say,
    grant(tool) {
      if (!s.inv.tools.includes(tool)) { Sound.play('tool'); s.inv.tools.push(tool); if (!testRun) hooks.onGrant('tool', tool); }
      s.gotTools.push(tool);
    },
    questDone(id) { if (!s.inv.quests.includes(id)) { s.inv.quests.push(id); if (!testRun) hooks.onGrant('quest', id); } },
    helped(who) { if (!s.inv.helped.includes(who)) { s.inv.helped.push(who); if (!testRun) hooks.onGrant('helped', who); } },
    collect(id) {
      if (s.inv.collectibles.includes(id)) return;
      Sound.play('item');
      s.inv.collectibles.push(id); s.gotItems.push(id);
      if (!testRun) hooks.onCollect(id);
    },
    complete() { s.completePending = true; },
  };

  function newRuntime() {
    const g = room.grid.map(r => r.split(''));
    const rt2 = { grid: g, latched: {}, leverUntil: {}, taken: {}, dug: {}, scooped: {}, pileTaken: false, rock: null, bg: null, built: {} };
    const rk = ents('rock')[0];
    if (rk) rt2.rock = { x: rk.col * T + 1, y: OY + rk.row * T + 1, w: 14, h: 14, locked: false };
    rt2.runeIdx = 0; rt2.lit = {}; rt2.ropes = {}; rt2.rangAt = -999; rt2.balls = [];
    rt2.blocks = ents('block').map(b => ({ mirror: b.mirror, id: b.id, x: b.col * T + 1, y: OY + b.row * T + 1, w: 14, h: 14, who: b.who || 'any' }));
    const bs = ents('boss')[0];
    rt2.boss = bs ? { after: bs.after, id: bs.id, kind: bs.kind, name: bs.name, hp: bs.hp, max: bs.hp, flag: bs.flag, reward: bs.reward, x0: tileCx(bs.a[0]), y0: OY + bs.a[1] * T + 14, x1: tileCx(bs.b[0]), y1: OY + bs.b[1] * T + 14, x: tileCx(bs.a[0]), y: OY + bs.a[1] * T + 14, u: 0, dir: 1, speed: bs.speed, len: Math.hypot((bs.b[0] - bs.a[0]) * T, (bs.b[1] - bs.a[1]) * T) || 1, state: 'walk', cd: 220, tt: 0, stunT: 0, flash: 0, jump: 0, hitCd: 0, clangAt: -999, n: 0, turn: 0, r: 0, dome: null, burnt: {}, tx: 0, ty: 0, t: 0 } : null;
    rt2.enemies = ents('slime').map(e => {
      const x0 = tileCx(e.a[0]), y0 = OY + e.a[1] * T + 14, x1 = tileCx(e.b[0]), y1 = OY + e.b[1] * T + 14;
      return { id: e.id, x0, y0, x1, y1, x: x0, y: y0, u: 0, dir: 1, speed: e.speed || 0.3, len: Math.hypot(x1 - x0, y1 - y0) || 1, state: 'live', sleepT: 0, purple: !!e.purple, elem: e.elem || null };
    });
    return rt2;
  }
  // Stand both players somewhere new, with nothing in their hands.
  function arrive(dadAt, sonAt, silent) {
    roomT = 0; shake = 0; sonTried = 0; fade = silent ? 0 : 24; particles = []; prints = [];
    for (const p of players) { p.zip = null; p.sw = null; p.kb = null; p.grab = null; p.hurtT = 0; p.face = { x: 1, y: 0 }; }
    dadP.x = dadAt[0]; dadP.y = dadAt[1]; sonP.x = sonAt[0]; sonP.y = sonAt[1];
    bugs = Array.from({ length: room.dark ? 7 : 4 }, (_, i) => ({ x: 40 + ((i * 97 + room.id.charCodeAt(0) * 13) % 240), y: 30 + ((i * 53) % 110), a: i * 1.7, c: room.dark ? '#d6ff7a' : ['#ff9ab0', '#ffe36e', '#ffffff', '#c6a8ff'][i % 4] }));
  }
  function enterRoom(r, silent) {
    room = r; rt = newRuntime(); back = null;
    rt.coins = Wallet.spots(r).map(([c, row]) => ({ x: tileCx(c), y: tileCy(row), id: r.id + ':' + c + ',' + row })).filter(q => !s.took[q.id]);
    rt.fly = [];
    puzzles.enter();
    s.gateOpen = {}; s.carry = false; s.water = false; s.planks = s.planks || 0; s.hands = { dad: null, son: null };
    rt.bg = Scenery.paint(r, rt.grid);
    arrive(r.start.dad, r.start.son, silent);
    if (r.intro && !silent) say(r.intro, 320);
  }
  // A hidden room is a side trip: the room you came from is put aside and comes back exactly as you left it.
  function enterHidden(door) {
    const from = { room, rt, gateOpen: s.gateOpen, carry: s.carry, door };
    enterRoom(stage.rooms[door.to], false);
    back = from; s.carry = from.carry;
    titleT = 170; titleText = ['SECRET ROOM', room.name];
  }
  function leaveHidden() {
    const to = back; back = null;
    room = to.room; rt = to.rt; s.gateOpen = to.gateOpen; s.carry = to.carry;
    const x = tileCx(to.door.col === 0 ? 2 : COLS - 3);
    arrive([x, OY + to.door.rows[0] * T + 11], [x, OY + to.door.rows[1] * T + 11], false);
  }

  // ---------------------------------------------------------------- collision
  const solidChar = (ch, who) => ch === 'T' || ch === 'W' || ch === '#' || ch === 'C' || ch === 'V' || (ch === 'g' && who !== 'son') ||
    (ch === 'L' && (who === 'rock' || !hasTool('boots')));   // blocks and rocks never go onto the lava
  function gateRects() {
    const out = [];
    for (const g of room.ents) {
      if (g.t === 'pillar' && !s.flags[g.id]) out.push({ x: g.col * T + 2, y: OY + g.row * T, w: 12, h: T });
      if (!['gate', 'tug', 'door', 'wall', 'gloom'].includes(g.t)) continue;
      const open = g.t === 'gate' ? s.gateOpen[g.id] : s.flags[g.id];
      if (!open) out.push({ x: g.col * T, y: OY + g.rows[0] * T, w: T, h: g.rows.length * T });
    }
    return out.concat(puzzles.sealRects());
  }
  const bellBox = b => ({ x: b.col * T + 2, y: OY + b.row * T + 8, w: 12, h: 7 });
  const nearBell = (p, b) => Math.abs(p.x - tileCx(b.col)) < 22 && Math.abs(p.y - 3 - tileCy(b.row)) < 22;
  // Puts every rock and block back. A rock already locked onto its plate stays there.
  function ringBell() {
    for (const p of players) p.grab = null;
    for (const b of rt.blocks) b.slide = null;
    const home = [];
    const rk = ents('rock')[0];
    if (rk && !rt.rock.locked) home.push([rt.rock, rk]);
    for (const b of ents('block')) home.push([rt.blocks.find(x => x.id === b.id), b]);
    for (const [obj, at] of home) {
      const to = { x: at.col * T + 1, y: OY + at.row * T + 1, w: obj.w, h: obj.h };
      if (players.some(p => overlap(to, feet(p)))) { say('Someone is standing where it belongs. Step aside and ring again!', 200); continue; }
      Sound.play('bell', 0.3);
      if (obj.x !== to.x || obj.y !== to.y) burst(to.x + 7, to.y + 7, '#fffbe0', 12);
      obj.x = to.x; obj.y = to.y;
    }
    rt.rangAt = f;
  }
  function npcPos(n) { return { x: n.col * T + 8, y: OY + n.row * T + 14 }; }
  function npcBoxes() {
    const out = [];
    for (const n of ents('npc')) {
      const p = npcPos(n);
      out.push({ x: p.x - 5, y: p.y - 6, w: 10, h: 6 });
      if (n.cart) out.push({ x: p.x + 12, y: p.y - 12, w: 28, h: 12 });
    }
    return out;
  }
  function solidsAt(r, who, ignoreRock, skipBlock) {
    const x0 = Math.floor(r.x / T), x1 = Math.floor((r.x + r.w - 0.01) / T);
    const y0 = Math.floor((r.y - OY) / T), y1 = Math.floor((r.y + r.h - OY - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
      if (solidChar(rt.grid[ty][tx], who)) return true;
    }
    for (const g of gateRects()) if (overlap(r, g)) return true;
    for (const b of puzzles.solidRects()) if (overlap(r, b)) return true;
    for (const b of npcBoxes()) if (overlap(r, b)) return true;
    for (const b of ents('bell')) if (overlap(r, bellBox(b))) return true;
    for (const q of ents('shop')) if (overlap(r, { x: q.col * T, y: OY + q.row * T + 4, w: 32, h: 12 })) return true;
    for (const b of ents('torch')) if (overlap(r, { x: b.col * T + 4, y: OY + b.row * T + 8, w: 8, h: 7 })) return true;
    if (!ignoreRock && rt.rock && overlap(r, rt.rock)) return true;
    for (const b of ents('drift')) if (overlap(r, { x: b.col * T + 3, y: OY + b.row * T + 7, w: 10, h: 8 })) return true;
    for (const b of ents('chest')) if (overlap(r, { x: b.col * T + 2, y: OY + b.row * T + 7, w: 12, h: 8 })) return true;
    for (const b of rt.blocks) if (b !== skipBlock && overlap(r, b)) return true;
    return false;
  }

  const otherPlayer = p => (p === dadP ? sonP : dadP);
  const onIce = b => room.theme === 'tundra' && rt.grid[Math.floor((b.y + 7 - OY) / T)][Math.floor((b.x + 7) / T)] === 'f';
  // A block pushed onto ice keeps going until something (or somebody) stops it.
  function slideBlocks() {
    for (const b of rt.blocks) {
      if (!b.slide) continue;
      const nr = { x: b.x + b.slide.x, y: b.y + b.slide.y, w: 14, h: 14 };
      if (solidsAt(nr, 'rock', false, b) || players.some(p => overlap(nr, feet(p)))) { b.slide = null; Sound.play('thunk'); }
      else { b.x = nr.x; b.y = nr.y; }
    }
  }
  function move(p, dx, dy) {
    if (p.grab) {                                        // holding a block: only move along the line, and the block moves too
      const g = p.grab, b = g.b;
      if ((g.axis === 'x' && dy) || (g.axis === 'y' && dx)) return;
      const nr = { x: b.x + dx, y: b.y + dy, w: 14, h: 14 }, pr = feet(p); pr.x += dx; pr.y += dy;
      if (solidsAt(nr, 'rock', false, b) || overlap(nr, feet(otherPlayer(p)))) return;
      if (solidsAt(pr, p.who, false, b)) return;
      Sound.play('scrape', 0.16); b.x = nr.x; b.y = nr.y; p.x += dx; p.y += dy; p.moving = 6;
      if (Math.sign(g.axis === 'x' ? dx : dy) === g.sign && onIce(b)) { b.slide = { x: Math.sign(dx) * 2, y: Math.sign(dy) * 2 }; p.grab = null; p.slid = true; }
      return;
    }
    const r = feet(p); r.x += dx; r.y += dy;
    const rock = rt.rock;
    if (rock && overlap(r, rock) && !solidsAt(r, p.who, true)) {
      if (p === dadP) {                                  // Dad is strong: he can push the rock
        if (rock.locked) return;
        const nr = { x: rock.x + dx, y: rock.y + dy, w: rock.w, h: rock.h };
        if (solidsAt(nr, 'rock', true) || overlap(nr, feet(sonP))) {
          if (ents('bell').length && f - (rt.stuckAt || -999) > 600) { rt.stuckAt = f; say('The rock is stuck? Ring the brass bell and it rolls back!', 220); }
          return;
        }
        Sound.play('scrape', 0.16); rock.x = nr.x; rock.y = nr.y;
        for (const pl of ents('plate')) {                // the rock clicks into a plate so it can't overshoot
          const cx = tileCx(pl.col), cy = tileCy(pl.row);
          if (Math.abs(rock.x + 7 - cx) < 6 && Math.abs(rock.y + 7 - cy) < 6) { rock.x = cx - 7; rock.y = cy - 7; rock.locked = true; Sound.play('thunk'); }
        }
      } else { sonTried++; return; }                     // the son is too small
    }
    if (solidsAt(r, p.who)) return;
    p.x += dx; p.y += dy; p.moving = 6;
    if (!p.kb || p.kb.t <= 0) p.face = dx ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  }

  // ---------------------------------------------------------------- rules
  function plateOccupied(pl) {
    const cx = tileCx(pl.col), cy = tileCy(pl.row);
    const inside = (x, y) => Math.abs(x - cx) < 6 && Math.abs(y - cy) < 6;
    return {
      rock: (!!rt.rock && inside(rt.rock.x + 7, rt.rock.y + 7)) || rt.blocks.some(b => inside(b.x + 7, b.y + 7)),
      dad: inside(dadP.x, dadP.y - 3), son: inside(sonP.x, sonP.y - 3),
    };
  }
  function updateGates() {
    const plates = ents('plate');
    for (const g of ents('gate')) {
      let open = !!rt.latched[g.id];
      if (!open && g.torches && g.torches.every(id => s.flags[id])) { open = true; rt.latched[g.id] = true; Sound.play('solved'); say(g.msg || 'Both torches are burning! The door rumbles open!', 220); }
      if (!open && g.by && g.by.length) {
        const occ = g.by.map(id => plateOccupied(plates.find(p => p.id === id)));
        if (g.mode === 'blocks') open = occ.every(o => o.rock);
        else if (g.mode === 'all') {
          const a = occ[0], b = occ[1];
          open = (a.dad && b.son) || (a.son && b.dad) || occ.every(o => o.rock);
        } else open = occ.some(o => o.rock || o.dad || o.son);
        if (open && g.latch) { Sound.play('solved'); rt.latched[g.id] = true; say(g.mode === 'all' ? 'Both plates! A hidden door slides open!' : g.mode === 'blocks' ? 'Both plates are covered! The door opens!' : 'Click! The gate opens and stays open.', 220); }
      }
      if (!open && (rt.leverUntil[g.id] || 0) > f) open = true;
      const was = s.gateOpen[g.id];
      if (!open && was) {                                  // never shut a gate on somebody: wait until the way is clear
        const way = { x: g.col * T, y: OY + g.rows[0] * T, w: T, h: g.rows.length * T };
        if ([feet(dadP), feet(sonP), rt.rock].concat(rt.blocks).some(o => o && overlap(o, way))) open = true;
      }
      s.gateOpen[g.id] = open;
      if (open !== !!was && f > 5) Sound.play('gate', 0.3);
      if (open && !was && !g.latch && f > 5 && !(rt.leverUntil[g.id] > f)) say('The plate is pressed. The gate opens!', 150);
      if (!open && was && f > 5 && !(rt.latched[g.id])) say(rt.leverUntil[g.id] ? 'The door shut. Pull a lever again!' : 'The gate shut again. Something heavy would hold the plate down!', 150);
    }
  }
  const near = (p, list, dx, dy) => list.some(([c, r]) => Math.abs(p.x - tileCx(c)) < (dx || 24) && Math.abs(p.y - 3 - tileCy(r)) < (dy || 20));
  function nearNpc(p, n) { const q = npcPos(n); return Math.abs(p.x - (q.x + (n.cart ? 6 : 0))) < 26 && Math.abs(p.y - q.y) < 20; }
  function crateXY(c) {
    const u = (f * c.speed + c.phase) % 2, v = u < 1 ? u : 2 - u;
    return { x: c.col * T + 8, y: OY + (c.a + v * (c.b - c.a)) * T + 8 };
  }
  function burst(x, y, color, n) {
    for (let i = 0; i < (n || 10); i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 2, t: 30 + (Math.random() * 20 | 0), c: color || '#ffe36e' });
  }

  // Coins go into the purse at once, so none can be lost; the ones flying up are just for show.
  function drop(x, y, n) {
    Wallet.add(n); Sound.play('click');
    for (let i = 0; i < n; i++) rt.fly.push({ x: x + (i % 5 - Math.min(n - 1, 4) / 2) * 7, y: y - Math.floor(i / 5) * 6, t: 45 + i * 2 });
  }
  // Each slime pays one coin, the first time it is popped or put to sleep.
  const pay = e => { if (!e.paid) { e.paid = true; drop(e.x, e.y - 10, 1); } };
  function updateCoins() {
    for (const q of rt.fly) { q.t--; q.y -= 0.35; }
    rt.fly = rt.fly.filter(q => q.t > 0);
    rt.coins = rt.coins.filter(q => {
      if (!players.some(p => Math.abs(p.x - q.x) < 10 && Math.abs(p.y - 4 - q.y) < 10)) return true;
      s.took[q.id] = true; Wallet.add(1); Sound.play('click'); burst(q.x, q.y, '#ffe36e', 8);
      if (!s.flags.coinHint && toastT <= 0) { s.flags.coinHint = true; say('A coin! Spend coins at a shop stall, or in the pause menu.', 220); }
      return false;
    });
  }
  const nearShop = p => ents('shop').some(q => Math.abs(p.x - (q.col * T + 16)) < 26 && Math.abs(p.y - 3 - tileCy(q.row)) < 22);

  const inTiles = (p, z) => { const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 3 - OY) / T); return tx >= z[0] && tx <= z[2] && ty >= z[1] && ty <= z[3]; };
  function startSwing(p, target, kind) {
    if (target) { const dx = target.x - p.x, dy = (target.y - 6) - (p.y - 9), l = Math.hypot(dx, dy) || 1; p.face = { x: dx / l, y: dy / l }; }
    Sound.play('swing');
    p.sw = { t: 0, dur: 12, kind: kind || (p === dadP ? 'dad' : 'son') };
  }
  // Swipe at slimes: Dad's sword pops them, the son's bonk puts them to sleep for a while.
  function hitBoss(p) {
    const bo = rt.boss;
    if (bo.kind === 'ember') { hitEmber(p); return; }
    if (p === sonP) {
      if (bo.state === 'stun') { if (f - bo.clangAt > 150) { bo.clangAt = f; Sound.play('clang'); say('Dad has the sword! Dad, swing now!', 150); } return; }
      Sound.play('bonk'); bo.state = 'stun'; bo.stunT = 300; bo.flash = 10; bo.jump = 0; burst(bo.x, bo.y - 14, '#fffbe0', 14);
      if (!s.flags.bossBonk) { s.flags.bossBonk = true; say((bo.kind === 'pharaoh' ? 'FLASH! The mirror bounces his magic back. ' + bo.name : 'BONK! The ' + bo.name) + ' is dizzy! Dad, swing your sword now!', 260); }
      return;
    }
    if (bo.state !== 'stun') { if (f - bo.clangAt > 120) { bo.clangAt = f; Sound.play('clang'); say('Clang! Too tough. Son: bonk the ' + bo.name + ' to make it dizzy first!', 220); } return; }
    if (bo.hitCd > 0) return;
    hurtBoss(bo);
  }
  function hurtBoss(bo) {
    Sound.play('hit'); bo.hitCd = 40; bo.hp--; bo.flash = 14; burst(bo.x, bo.y - 14, '#ffd34d', 18);
    if (bo.hp > 0) { say('Hit! ' + bo.hp + (bo.hp === 1 ? ' more hit' : ' more hits') + '!', 120); return; }
    Sound.play('victory'); bo.state = 'dead'; s.flags[bo.flag] = true; drop(bo.x, bo.y - 24, 10); burst(bo.x, bo.y - 14, '#ffe36e', 40);
    if (bo.reward) { api.collect(bo.reward); say('You beat the ' + bo.name + '! A shiny crown drops. Walk on to the right!', 300); }
    else if (bo.kind === 'pharaoh') say('"ENOUGH!" The pharaoh sits down in a huff. Uh oh... the tomb is rumbling!', 300);
    else say('You beat the ' + bo.name + '! The road is clear. Walk on to the right!', 300);
  }
  // Big Ember is too hot to touch. The son splashes him with spring water, then Dad cracks him with the ICE hammer.
  function hitEmber(p) {
    const bo = rt.boss;
    if (p === sonP) {
      if (puffing(bo)) { if (f - bo.clangAt > 120) { bo.clangAt = f; say('Too fiery to splash right now! Hide by Dad\'s ice wall.', 160); } return; }
      if (bo.state === 'stun') { if (f - bo.clangAt > 150) { bo.clangAt = f; say('He is cooled off! Dad, ICE hammer, quick!', 150); } return; }
      if (!s.water) { if (f - bo.clangAt > 120) { bo.clangAt = f; say('Too hot! Dig up a spring, then scoop water with the net.', 220); } return; }
      s.water = false; bo.state = 'stun'; bo.stunT = 420; bo.flash = 10; Sound.play('splash'); burst(bo.x, bo.y - 14, '#8fd4ff', 34);
      say('SPLASH! Sssss... he cooled off! Dad, ICE hammer now!', 260);
      return;
    }
    if (bo.state !== 'stun') { if (f - bo.clangAt > 120) { bo.clangAt = f; Sound.play('clang'); say('Too hot! Son: splash him with water first!', 220); } return; }
    if (!hasTool('hammer') || s.hammer !== 'ice') { if (f - bo.clangAt > 60) { bo.clangAt = f; Sound.play('clang'); say('Fire will not hurt him! Switch to ICE with ' + dadP.modeName + '.', 220); } return; }
    if (bo.hitCd > 0) return;
    hurtBoss(bo);
    if (bo.state === 'stun') { bo.state = 'walk'; bo.cd = 200; }          // he heats up again: splash him once more
  }
  // Big Ember's own move: he puffs up, then a ring of fire rolls across the whole crater. Jumping aside will not
  // help. Dad plants the ICE hammer to raise an ice wall, and both heroes stand inside it.
  const puffing = bo => !!bo && (bo.state === 'puff' || bo.state === 'wave');
  const DOME = 26;
  const inDome = (p, bo) => !!bo.dome && Math.hypot(p.x - bo.dome[0], p.y - 3 - bo.dome[1]) < DOME;
  function raiseIce(bo) {
    if (s.hammer !== 'ice') { Sound.play('clang'); say('The ice wall needs ICE! Switch with ' + dadP.modeName + ', then press ' + dadP.actName + '.', 200); return; }
    startSwing(dadP, null, 'hammer'); Sound.play('solved'); bo.dome = [dadP.x, dadP.y - 3]; burst(dadP.x, dadP.y - 6, '#bff0ff', 24);
    say('ICE WALL! Son, get inside with Dad!', 160);
  }
  function updateWave(bo) {
    if (bo.state === 'puff') {
      if (--bo.tt <= 0) { bo.state = 'wave'; bo.r = 14; bo.burnt = {}; Sound.play('slam'); shake = 14; }
      return;
    }
    bo.r += 2;
    for (const p of players) {
      const dx = p.x - bo.x, dy = (p.y - 3) - (bo.y - 8), l = Math.hypot(dx, dy) || 1;
      if (bo.burnt[p.who] || inDome(p, bo) || Math.abs(l - bo.r) > 6) continue;
      bo.burnt[p.who] = true; Sound.play('hurt'); p.kb = { vx: dx / l * 2.6, vy: dy / l * 2.6, t: 10 }; p.hurtT = 70; p.grab = null; burst(p.x, p.y - 8, '#ffb020', 14);
    }
    if (bo.r > 330) { bo.state = 'walk'; bo.cd = 300; bo.dome = null; }
  }
  const nearSpring = p => ents('spring').some(q => rt.dug[q.id] && Math.abs(p.x - tileCx(q.col)) < 24 && Math.abs(p.y - 3 - tileCy(q.row)) < 22);
  const bossNear = (p, bo) => bo && bo.kind !== 'ember' && bo.state !== 'dead' && (!bo.after || !!s.flags[bo.after]) && Math.abs(bo.x - p.x) < 36 && Math.abs(bo.y - p.y) < 26;
  const emberNear = (p, bo) => bo && bo.kind === 'ember' && bo.state !== 'dead' && Math.abs(bo.x - p.x) < 52 && Math.abs(bo.y - p.y) < 36;
  const awake = bo => !!bo && bo.state !== 'dead' && (!bo.after || !!s.flags[bo.after]);
  function updateBoss() {
    const bo = rt.boss;
    if (!awake(bo)) return;
    bo.t++; if (bo.flash > 0) bo.flash--; if (bo.hitCd > 0) bo.hitCd--;
    if (bo.state === 'stun') { if (--bo.stunT <= 0) { bo.state = 'walk'; bo.cd = 260; } return; }
    if (bo.state === 'telegraph') {
      bo.tt--; bo.jump = bo.kind === 'ember' ? 0 : bo.tt < 14 ? Math.max(0, bo.tt) * 1.2 : Math.min(14, (170 - bo.tt) * 0.5);
      if (bo.tt <= 0) {                                                  // slam! anyone inside the circle is bounced away
        Sound.play('slam'); shake = 16; bo.jump = 0; bo.state = 'recover'; bo.rec = 70;
        const marks = [[bo.tx, bo.ty]].concat(bo.second ? [bo.second] : []);
        for (const [mx, my] of marks) burst(mx, my, bo.kind === 'ember' ? '#ffb020' : '#fffbe0', 24);
        for (const p of players) for (const [mx, my] of marks) if (!p.zip && Math.hypot(p.x - mx, (p.y - 3) - my) < 26) {
          const nx = p.x - mx, ny = (p.y - 3) - my, l = Math.hypot(nx, ny) || 1;
          Sound.play('hurt'); p.kb = { vx: nx / l * 2.6, vy: ny / l * 2.6, t: 10 }; p.hurtT = 70; p.grab = null;
        }
      }
      return;
    }
    if (puffing(bo)) { updateWave(bo); return; }
    if (bo.state === 'recover') { if (--bo.rec <= 0) { bo.state = 'walk'; bo.cd = 300; } return; }
    bo.u += bo.dir * bo.speed / bo.len;
    if (bo.u >= 1) { bo.u = 1; bo.dir = -1; } else if (bo.u <= 0) { bo.u = 0; bo.dir = 1; }
    bo.x = bo.x0 + (bo.x1 - bo.x0) * bo.u; bo.y = bo.y0 + (bo.y1 - bo.y0) * bo.u;
    for (const p of players) if (!p.hurtT && !p.zip && Math.abs(p.x - bo.x) < 20 && Math.abs(p.y - bo.y) < 12) {
      const nx = p.x - bo.x, ny = p.y - bo.y, l = Math.hypot(nx, ny) || 1;
      Sound.play('hurt'); p.kb = { vx: nx / l * 2, vy: ny / l * 2, t: 8 }; p.hurtT = 70; p.grab = null;
    }
    if (--bo.cd <= 0) {                                                  // get ready to attack: the warning lasts about 3 seconds
      if (bo.kind === 'ember' && bo.turn++ % 2 === 0) {                  // every other time, starting with the first: the fire wave
        Sound.play('warn'); bo.state = 'puff'; bo.tt = 210; bo.dome = null;
        say('Big Ember is puffing up! Dad: ICE hammer wall (' + dadP.actName + '). Son: get to Dad!', 230);
        return;
      }
      const tgt = players[bo.n++ % 2];
      Sound.play('warn'); bo.state = 'telegraph'; bo.tt = 170; bo.tx = tgt.x; bo.ty = tgt.y - 3;
      const other = otherPlayer(tgt);
      bo.second = bo.kind === 'ember' && bo.hp === 1 ? [other.x, other.y - 3] : null;   // on his last hit he throws two fireballs
      if (!s.flags.bossWarn) { s.flags.bossWarn = true; say('Look out! A red circle! Step out of it before it lands.', 260); }
    }
  }
  function swingAtEnemy(p) {
    const bo = rt.boss;
    if (emberNear(p, bo) && !(p === sonP && !s.water && nearSpring(p))) { startSwing(p, bo, p === dadP && hasTool('hammer') ? 'hammer' : null); hitBoss(p); return true; }
    if (bossNear(p, bo)) { startSwing(p, bo); hitBoss(p); return true; }
    const hit = rt.enemies.filter(e => e.state !== 'dead' && Math.abs(e.x - p.x) < 28 && Math.abs(e.y - p.y) < 20 && !(p === sonP && e.state === 'sleep'));
    if (!hit.length) return false;
    startSwing(p, hit[0]);
    for (const e of hit) {
      if (p === dadP && e.elem) {                        // fire and ice slimes only give in to the opposite mood
        const need = e.elem === 'fire' ? 'ice' : 'fire';
        if (!hasTool('hammer') || s.hammer !== need) { Sound.play('clang'); say('The ' + e.elem + ' slime needs ' + need.toUpperCase() + '! Switch with ' + dadP.modeName + '.', 200); continue; }
        p.sw.kind = 'hammer'; Sound.play('pop'); pay(e); e.state = 'dead'; burst(e.x, e.y - 6, need === 'ice' ? '#bff0ff' : '#ffb020', 18);
      }
      else if (p === dadP) { Sound.play('pop'); pay(e); e.state = 'dead'; burst(e.x, e.y - 6, e.purple ? '#c8a0ff' : '#8fe88f', 18); if (!s.flags.slimePopped) { s.flags.slimePopped = true; say('Pop! Dad\'s sword beat the slime. Son: bonk them to make them sleep!', 220); } }
      else { Sound.play('bonk'); pay(e); e.state = 'sleep'; e.sleepT = 360; burst(e.x, e.y - 6, '#fffbe0', 8); if (!s.flags.slimeSleep) { s.flags.slimeSleep = true; say('Bonk! Zzz... the slime fell asleep for a while.', 200); } }
    }
    return true;
  }
  // a block close enough to grab? (the game then shows the HOLD ACTION hint, so ACTION must not swing)
  function blockNear(p) {
    return rt.blocks.some(b => { const dx = b.x + 7 - p.x, dy = b.y + 7 - (p.y - 3); return (Math.abs(dy) < 11 && Math.abs(dx) < 21) || (Math.abs(dx) < 11 && Math.abs(dy) < 21); });
  }
  function updateGrab(p) {
    const holding = p.act.some(k => KEYS[k]);
    if (!holding || p.zip) { p.grab = null; return; }
    if (p.grab || mode !== 'play') return;
    for (const b of rt.blocks) {
      const dx = b.x + 7 - p.x, dy = b.y + 7 - (p.y - 3);
      let axis = null;
      if (Math.abs(dy) < 11 && Math.abs(dx) < 21) axis = 'x'; else if (Math.abs(dx) < 11 && Math.abs(dy) < 21) axis = 'y';
      if (!axis) continue;
      if (b.who === 'dad' && p !== dadP) { if (f - (p.heavyMsg || -999) > 180) { p.heavyMsg = f; say('Too heavy for you! Dad can grab the stone block.', 200); } return; }
      Sound.play('click'); p.grab = { b, axis, sign: Math.sign(axis === 'x' ? dx : dy) };
      p.face = axis === 'x' ? { x: p.grab.sign, y: 0 } : { x: 0, y: p.grab.sign };
      if (!s.flags.grabHint) { s.flags.grabHint = true; say('Holding on! Walk toward the block to PUSH, away to PULL. Let go of ACTION to drop it.', 300); }
      return;
    }
  }
  function startZip(p, po, k, to) {
    const x1 = tileCx(to[0]) + (p === dadP ? -2 : 2);
    Sound.play('hook'); p.zip = { x0: p.x, y0: p.y, x1, y1: OY + to[1] * T + 14, t: 0, dur: 22, post: po, k, far: to === po.land };
    p.face = { x: Math.sign(x1 - p.x) || 1, y: 0 };
  }
  function interact(p) {
    if (p === dadP && rt.boss && rt.boss.kind === 'ember' && puffing(rt.boss) && hasTool('hammer')) { raiseIce(rt.boss); return; }
    if (swingAtEnemy(p)) return;
    if (puzzles.act(p)) return;
    if (nearShop(p)) { KEYS = {}; PauseMenu.open('shop'); paused = true; return; }
    if (blockNear(p) && !ents('bell').some(b => nearBell(p, b))) return;
    if (interactInner(p)) return;
    if (launch(p)) return;
    startSwing(p, null);
  }
  const nearDoorway = (p, d) => Math.abs(p.x - tileCx(d.col)) < 26 && p.y - 3 > OY + d.rows[0] * T - 10 && p.y - 3 < OY + (d.rows[d.rows.length - 1] + 1) * T + 10;
  // Chapter Two: the hammer, the lantern and the spring.
  function mountainAction(p) {
    // what Dad's hammer needs to be able to do a job here
    const hammerFor = (mood, job) => {
      if (!hasTool('hammer')) { say('That needs a hammer...', 150); return false; }
      if (p !== dadP) { say('That is a job for Dad and the hammer!', 180); return false; }
      if (mood && s.hammer !== mood) { Sound.play('clang'); say(job + ' needs ' + mood.toUpperCase() + '! Switch with ' + dadP.modeName + '.', 220); return false; }
      startSwing(p, null, 'hammer'); return true;
    };
    for (const w of ents('wall')) if (!s.flags[w.id] && nearDoorway(p, w)) {
      const mood = w.kind === 'rock' ? null : 'fire';
      if (!hammerFor(mood, w.kind === 'ice' ? 'Ice' : w.kind === 'snow' ? 'Snow' : 'Wood')) return true;
      s.flags[w.id] = true; Sound.play(w.kind === 'rock' ? 'slam' : 'secret'); if (w.kind === 'rock') shake = 16;
      for (const r of w.rows) burst(tileCx(w.col), tileCy(r), w.kind === 'rock' ? '#c8c8c8' : w.kind === 'ice' ? '#bff0ff' : '#ffb020', 12);
      say(w.kind === 'rock' ? 'SMASH! The cracked rocks crumble!' : w.kind === 'ice' ? 'Whoosh! The ice melts away!' : w.kind === 'snow' ? 'Sizzle! The snow wall melts away!' : 'Crackle! The wooden wall burns up!', 220);
      return true;
    }
    for (const t of ents('torch')) if (!s.flags[t.id] && near(p, [[t.col, t.row]], 24, 22)) {
      if (!hammerFor('fire', 'A torch')) return true;
      s.flags[t.id] = true; Sound.play('right'); burst(tileCx(t.col), tileCy(t.row) - 8, '#ffb020', 14);
      return true;
    }
    for (const z of ents('freeze')) if (!s.flags[z.id] && near(p, z.at, 22, 18)) {
      if (!hammerFor('ice', z.water ? 'Water' : 'Lava')) return true;
      s.flags[z.id] = true; for (const [c, r] of z.tiles) rt.grid[r][c] = 'f';
      rt.bg = Scenery.paint(room, rt.grid); Sound.play('solved'); for (const [c, r] of z.tiles) burst(tileCx(c), tileCy(r), '#bff0ff', 3);
      say('CRACKLE! The ' + (z.water ? 'water' : 'lava') + ' freezes solid. Walk across!', 240); return true;
    }
    for (const pl of ents('pillar')) if (!s.flags[pl.id] && near(p, [[pl.col, pl.row]], 26, 22)) {
      if (!hammerFor(null)) return true;
      s.flags[pl.id] = true; for (const [c, r] of pl.tiles) rt.grid[r][c] = 'b';
      rt.bg = Scenery.paint(room, rt.grid); shake = 20; Sound.play('slam'); for (const [c, r] of pl.tiles) burst(tileCx(c), tileCy(r), '#c8c8c8', 4);
      say('TIMBER! The tall rock falls and makes a bridge!', 240); return true;
    }
    for (const gl of ents('gloom')) if (!s.flags[gl.id] && nearDoorway(p, gl)) {
      if (!hasTool('lantern')) { say('Spooky shadows! If only we had a lantern...', 180); return true; }
      if (p !== sonP) { say('The lantern is the little one\'s job! Son: press ' + sonP.actName + '.', 200); return true; }
      s.flags[gl.id] = true; Sound.play('secret'); for (const r of gl.rows) burst(tileCx(gl.col), tileCy(r), '#ffe36e', 14);
      say('The lantern flashes! The shy shadows scurry away!', 240); return true;
    }
    for (const q of ents('spring')) if (near(p, [[q.col, q.row]], 24, 22)) {
      if (p !== sonP) { say('Let the little one do the water! Son: press ' + sonP.actName + '.', 200); return true; }
      if (!rt.dug[q.id]) {
        if (!hasTool('shovel')) { say('Water is bubbling under there...', 150); return true; }
        rt.dug[q.id] = true; Sound.play('dig'); burst(tileCx(q.col), tileCy(q.row), '#8fd4ff', 16);
        say('A spring! Now press ' + sonP.actName + ' again to scoop water with the net.', 260); return true;
      }
      if (!hasTool('net')) { say('You need a net to scoop that up!', 150); return true; }
      s.water = true; Sound.play('splash'); say('Scooped! Run up to Big Ember and press ' + sonP.actName + ' to splash him!', 220); return true;
    }
    return false;
  }
  // ---------------------------------------------------------------- Chapter Three: the snowball launcher and faces
  const RANGE = 150, AMMO = 5;
  // Snowballs work in the tundra, and anywhere else that has a snow drift to scoop from.
  const snowy = () => room.theme === 'tundra' || ents('drift').length > 0;
  // What a snowball would be thrown at: the closest bell still to be hit, or a slime.
  function aim(p) {
    const list = ents('target').filter(t => !s.flags[t.id]).map(t => ({ x: tileCx(t.col), y: tileCy(t.row) }))
      .concat(ents('chest').filter(wantsBall).map(c => ({ x: tileCx(c.col), y: tileCy(c.row) })))
      .concat(rt.enemies.filter(e => e.state === 'live').map(e => ({ x: e.x, y: e.y - 6 })));
    let best = null, bd = RANGE;
    for (const q of list) {
      const dx = q.x - p.x, dy = q.y - (p.y - 9), d = Math.hypot(dx, dy);
      const facing = (dx * p.face.x + dy * p.face.y) / (d || 1);
      const score = d * (1.6 - 0.6 * facing);                 // what you face counts as closer
      if (d < RANGE && score < bd * 1.6 && (!best || score < best.score)) best = { dx: dx / d, dy: dy / d, score };
    }
    return best;
  }
  function launch(p) {
    if (p !== sonP || !hasTool('launcher') || !snowy()) return false;
    const to = aim(p);
    if (!(s.ammo > 0)) { if (!to) return false; say('No snowballs! Stand by a snow drift and press ' + sonP.actName + ' to scoop.', 200); return true; }
    s.ammo--; const dir = to || { dx: p.face.x, dy: p.face.y };
    p.face = { x: dir.dx, y: dir.dy }; Sound.play('throw');
    rt.balls.push({ x: p.x, y: p.y - 9, vx: dir.dx * 3, vy: dir.dy * 3, t: Math.ceil(RANGE / 3) });
    return true;
  }
  function updateBalls() {
    for (const b of rt.balls) {
      b.x += b.vx; b.y += b.vy; b.t--;
      for (const t of ents('target')) if (!s.flags[t.id] && Math.hypot(b.x - tileCx(t.col), b.y - tileCy(t.row)) < 10) {
        s.flags[t.id] = true; b.t = 0; Sound.play('bell'); burst(tileCx(t.col), tileCy(t.row), '#bff0ff', 14);
        say(t.look === 'icicle' ? 'CRACK! The shiny icicle drops down!' : 'DING! A hit!', 160);
      }
      for (const c of ents('chest')) if (b.t > 0 && wantsBall(c) && Math.hypot(b.x - tileCx(c.col), b.y - tileCy(c.row)) < 11) { b.t = 0; Sound.play('bell'); doStep(c); }
      for (const e of rt.enemies) if (b.t > 0 && e.state === 'live' && Math.hypot(b.x - e.x, b.y - (e.y - 6)) < 10) { pay(e); e.state = 'sleep'; e.sleepT = 360; b.t = 0; Sound.play('pop'); }
      const tx = Math.floor(b.x / T), ty = Math.floor((b.y - OY) / T), ch = (rt.grid[ty] || [])[tx];
      if (b.t > 0 && (ch === undefined || ch === '#' || ch === 'T' || gateRects().some(g => overlap({ x: b.x - 2, y: b.y - 2, w: 4, h: 4 }, g)))) b.t = 0;
      if (b.t <= 0) burst(b.x, b.y, '#ffffff', 5);
    }
    rt.balls = rt.balls.filter(b => b.t > 0);
    for (const br of ents('bridge')) if (!s.flags[br.id] && br.needs.every(k => s.flags[k])) {
      s.flags[br.id] = true; for (const [c, r] of br.tiles) rt.grid[r][c] = br.ch;
      rt.bg = Scenery.paint(room, rt.grid); Sound.play('solved'); say(br.msg, 260);
    }
  }
  const pieceOut = q => !s.flags['taken_' + q.id];
  function tundraAction(p) {
    // snow drifts: the son fills the launcher
    for (const d of ents('drift')) if (near(p, [[d.col, d.row]], 24, 22)) {
      if (!hasTool('launcher')) { say('Lovely soft snow. If only we had something to throw it with...', 180); return true; }
      if (p !== sonP) { say('The launcher is the little one\'s job! Son: press ' + sonP.actName + '.', 200); return true; }
      if (s.ammo >= AMMO) return false;                  // already full: throw instead
      s.ammo = AMMO; Sound.play('dig'); burst(tileCx(d.col), tileCy(d.row), '#ffffff', 14); say('Scooped ' + AMMO + ' snowballs! Press ' + sonP.actName + ' to throw.', 220); return true;
    }
    // face pieces: pick up, try on a snowman
    for (const n of ents('npc')) if (n.wants && !s.flags[n.id] && s.hands[p.who] && nearNpc(p, n)) {
      const piece = s.hands[p.who];
      if (piece === n.wants) { s.flags[n.id] = true; s.hands[p.who] = null; Sound.play('solved'); burst(tileCx(n.col), tileCy(n.row) - 10, '#ffe36e', 20); say(n.name + ': ' + n.yes, 240); }
      else { Sound.play('wrong'); say(n.name + ': ' + n.no, 240); }
      return true;
    }
    for (const q of ents('piece')) if (pieceOut(q) && near(p, [[q.col, q.row]], 14, 14)) {
      const old = s.hands[p.who];
      if (old) delete s.flags['taken_' + old];                      // the one in your hand goes back where it was
      s.flags['taken_' + q.id] = true; s.hands[p.who] = q.id; Sound.play('item'); say(p.name + ' picked up ' + PIECES[q.id].name + '. Whose is it?', 200); return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- treasure chests (see chests.js)
  const opened = c => s.inv.chests.includes(c.id);
  const stepsLeft = c => c.steps.filter(k => !s.flags[c.id + '_' + k]);
  // Does this chest still need a snowball?
  const wantsBall = c => !opened(c) && ['bell', 'campfire', 'icicle'].includes(stepsLeft(c)[0]) && Chests.needs(c).every(hasTool);
  function openChest(c) {
    s.inv.chests.push(c.id); if (!testRun) hooks.onGrant('chest', c.id);
    Sound.play('victory'); drop(tileCx(c.col), tileCy(c.row) - 8, Chests.PAY); burst(tileCx(c.col), tileCy(c.row), '#ffe36e', 30);
    say('Treasure! ' + Chests.PAY + ' coins for the family purse!', 260);
  }
  function doStep(c) {
    const step = stepsLeft(c)[0];
    s.flags[c.id + '_' + step] = true; burst(tileCx(c.col), tileCy(c.row), step === 'campfire' || step === 'rock' ? '#c8c8c8' : '#bff0ff', 18);
    if (!stepsLeft(c).length) { openChest(c); return; }
    Sound.play('solved'); say(step === 'icicle' ? 'CRACK! The icicle drops. Now Dad can smash the rocks!' : 'One seal gone!', 240);
  }
  // ACTION next to a chest: do the hammer or digging step, or say what is missing.
  function chestAction(p) {
    for (const c of ents('chest')) if (!opened(c) && near(p, [[c.col, c.row]], 24, 22)) {
      const step = stepsLeft(c)[0];
      if (!step) { openChest(c); return true; }
      if (!Chests.needs(c).every(hasTool)) {
        say({ ice: 'A chest frozen in ice! It looks like it needs fire.', bell: 'A chest with a little bell. If only we could hit it with something...', cold: 'A chest buried in frosty snow. Too cold to dig without warm scarves!', campfire: 'A campfire is in the way of that chest. Something cold might put it out.', icicle: 'A shiny icicle holds that chest shut. If only we could hit it...', frost: 'A chest with a strange frosty lock. Come back with scarves and ice.' }[step], 240);
        return true;
      }
      if (step === 'bell' || step === 'campfire' || step === 'icicle') {
        if (p === sonP && s.ammo > 0) return false;                    // throw the snowball
        say('This needs a snowball! Son: scoop some at the snow drift, then press ' + sonP.actName + ' to throw.', 240); return true;
      }
      if (step === 'cold') {
        if (p !== sonP) { say('Let the little one dig! Son: press ' + sonP.actName + '.', 200); return true; }
        Sound.play('dig'); doStep(c); return true;
      }
      const mood = step === 'ice' ? 'fire' : step === 'frost' ? 'ice' : null;
      if (p !== dadP) { say('That is a job for Dad and the hammer!', 180); return true; }
      if (mood && s.hammer !== mood) { Sound.play('clang'); say('That needs ' + mood.toUpperCase() + '! Switch with ' + dadP.modeName + '.', 220); return true; }
      startSwing(p, null, 'hammer'); doStep(c); return true;
    }
    return false;
  }

  function interactInner(p) {
    if (chestAction(p)) return true;
    if (mountainAction(p)) return true;
    if (tundraAction(p)) return true;
    // 1. villagers
    for (const n of ents('npc')) if (nearNpc(p, n)) {
      Sound.play('talk'); const t = n.talk(s); talkNpc = n; talk = t; line = 0; mode = 'talk'; return true;
    }
    // 1b. the bell that puts rocks and blocks back
    for (const b of ents('bell')) if (nearBell(p, b)) { say('DING! The rocks and blocks are back where they started. Try again!', 220); ringBell(); return true; }
    // 2. levers
    for (const l of ents('lever')) if (Math.abs(p.x - tileCx(l.col)) < 20 && Math.abs(p.y - 3 - tileCy(l.row)) < 20) {
      if (!s.flags.quest3) { say('Talk to the Baker first!', 120); return true; }
      Sound.play('click'); rt.leverUntil[l.gate] = f + l.secs * 60; l.pulled = f;
      say('Clunk! The door opens for ' + l.secs + ' seconds. Run!', 200); return true;
    }
    // 3. planks
    for (const pile of ents('pile')) if (!rt.pileTaken && Math.abs(p.x - tileCx(pile.col)) < 24 && Math.abs(p.y - 3 - tileCy(pile.row)) < 22) {
      if (p !== dadP) { say('Too heavy for you! Dad is strong. Dad, pick up the planks!', 200); return true; }
      Sound.play('thunk'); rt.pileTaken = true; s.carry = true; say('Dad is carrying the planks! Walk to the river bank and press ACTION.', 260); return true;
    }
    // 4. build spots
    // (a crate within reach comes first, so asking to scoop never just says "you need planks")
    const crateNear = hasTool('net') && ents('crate').some(c => { const q = crateXY(c); return !rt.scooped[c.id || c.phase] && Math.abs(p.x - q.x) < 36 && Math.abs(p.y - 3 - q.y) < 24; });
    for (const b of ents('build')) if (!s.flags[b.id] && near(p, b.at, 26, 22) && !(crateNear && b.need !== 'carry')) {
      if (b.need === 'carry') {
        if (!s.carry) { say(rt.pileTaken ? 'Dad has the planks. Bring them here!' : 'You need planks! There is a pile over there.', 200); return true; }
        if (p !== dadP) { say('The planks are with Dad. Dad, press ACTION here!', 200); return true; }
        s.carry = false;
      } else {
        const need = +b.need.split(':')[1];
        if ((s.planks || 0) < need) { say('You need ' + need + ' planks. Scoop up the floating crates!', 200); return true; }
      }
      Sound.play('solved'); for (const [c, r] of b.tiles) rt.grid[r][c] = 'b';
      rt.bg = Scenery.paint(room, rt.grid); s.flags[b.id] = true;
      burst(p.x, p.y - 8, '#c58a52', 16); say('You built the bridge! Now cross it.', 260); return true;
    }
    // 5. crates
    for (const c of ents('crate')) if (!rt.scooped[c.id || c.phase]) {
      const q = crateXY(c);
      if (Math.abs(p.x - q.x) < 36 && Math.abs(p.y - 3 - q.y) < 24) {
        if (!hasTool('net')) { say('You need a net to scoop that up!', 150); return true; }
        if (c.fish) { Sound.play('splash'); rt.scooped[c.id] = true; s.flags.fish = true; burst(q.x, q.y, '#8fd4ff', 16); say('You netted a fresh fish! Take it to the Captain.', 240); return true; }
        Sound.play('splash'); rt.scooped[c.id || c.phase] = true; s.planks = (s.planks || 0) + 1; burst(q.x, q.y, '#c58a52', 12);
        say('Scooped a crate! Planks: ' + s.planks + ' of 3' + (s.planks >= 3 ? '. Now build the bridge at the water edge!' : ''), 220);
        if (c.hat) { api.collect('fishing-hat'); say('Scooped a crate, and an old fishing hat was inside! Planks: ' + s.planks + ' of 3', 260); }
        return true;
      }
    }
    // 6. dirt mounds (the son digs)
    for (const m of ents('mound')) if (!rt.dug[m.id] && Math.abs(p.x - tileCx(m.col)) < 20 && Math.abs(p.y - 3 - tileCy(m.row)) < 20) {
      if (!hasTool('shovel')) { say('If only we had a shovel...', 150); return true; }
      if (p !== sonP) { say('Let the little one dig! Son: press ' + sonP.actName + '.', 200); return true; }
      Sound.play('dig'); rt.dug[m.id] = true; burst(tileCx(m.col), tileCy(m.row), '#c99a6a', 16);
      if (m.key) {
        if (!s.flags['key_' + m.id]) { s.flags['key_' + m.id] = true; s.keys = (s.keys || 0) + 1; Sound.play('item'); say('Son dug up a rusty key! Take it to the locked door.', 280); }
        else say('Just an empty hole. The key is already found.', 150);
        return true;
      }
      if (m.tool) { api.grant(m.tool); say(m.found, 320); }
      else if (m.gives) { s.flags[m.gives] = true; Sound.play('item'); say(m.found, 300); }
      else if (m.item) { api.collect(m.item); say(m.found, 300); }
      else if (m.real) { api.grant('lantern'); api.collect('duck'); s.flags.lantern = true; say('Son dug up an old lantern and a rubber duck with a tiny crown!', 300); }
      else say(m.joke, 200);
      return true;
    }
    // 7. the big gate: both players pull together
    for (const tg of ents('tug')) if (!s.flags[tg.id] && near(p, tg.at, 26, 22)) {
      tugAt[p.who] = f;
      if (Math.abs(tugAt.dad - tugAt.son) <= 90 && near(dadP, tg.at, 26, 22) && near(sonP, tg.at, 26, 22)) {
        Sound.play('gate'); Sound.play('solved'); s.flags[tg.id] = true; burst(tileCx(tg.col), tileCy(5), '#ffe36e', 24); say('HEAVE! The village gate swings open!', 260);
      } else { Sound.play('thunk', 0.3); say('Heave! ...now your partner needs to pull too!', 150); }
      return true;
    }
      // 7b. locked doors need a key
    for (const d of ents('door')) if (!s.flags[d.id] && Math.abs(p.x - tileCx(d.col)) < 26 && p.y - 3 > OY + d.rows[0] * T - 10 && p.y - 3 < OY + (d.rows[d.rows.length - 1] + 1) * T + 10) {
      if ((s.keys || 0) < 1) { Sound.play('locked', 0.5); say('Locked! You need a key. Keys are hidden around here.', 200); return true; }
      Sound.play('gate'); Sound.play('click'); s.keys--; s.flags[d.id] = true; burst(tileCx(d.col), OY + d.rows[1 % d.rows.length] * T + 8, '#ffe36e', 24); say('Click! The key turned and the door swings open!', 240); return true;
    }
    // 8. loose stones: swipe to find the hidden switch
    for (const sec of ents('secret')) if (!s.flags[sec.id] && near(p, [[sec.col, sec.row]], 22, 20)) {
      Sound.play('secret'); s.flags[sec.id] = true; burst(tileCx(sec.col), tileCy(sec.row), '#ffe36e', 22); say(sec.msg, 260); return true;
    }
    // 8b. a suspicious spot on the edge of the room: swipe it to open a hidden room
    for (const h of ents('hidden')) if (!s.flags[h.id] && Math.abs(p.x - tileCx(h.col)) < 26 && p.y - 3 > OY + h.rows[0] * T - 8 && p.y - 3 < OY + (h.rows[1] + 1) * T + 8) {
      if (h.fire && (p !== dadP || s.hammer !== 'fire')) { say('A crack in the snow... Dad\'s FIRE hammer could melt it.', 220); return true; }
      if (h.fire) startSwing(p, null, 'hammer');
      s.flags[h.id] = true;
      for (const r of h.rows) rt.grid[r][h.col] = room.grid[1][1] === ',' || room.grid[0][0] === '#' ? ',' : '.';
      rt.bg = Scenery.paint(room, rt.grid); Sound.play('secret');
      burst(tileCx(h.col), OY + h.rows[0] * T + 16, '#ffe36e', 28); say(h.msg, 280); return true;
    }
    // 9. grappling hook posts. The son throws the hook. The rope then stays tied, so both can cross it, both ways.
    const posts = ents('post');
    for (let k = 0; k < posts.length; k++) {
      const po = posts[k], tied = !!rt.ropes[k];
      if (inTiles(p, po.from)) {
        if (!tied && !hasTool('hook')) { say('A sturdy post! If only we had a grappling hook...', 160); return true; }
        if (!tied && p === dadP) { say('The hook is the son\'s tool! Son: hook across first. Then the rope stays tied.', 220); return true; }
        startZip(p, po, k, po.land); return true;
      }
      if (tied && inTiles(p, po.back)) { startZip(p, po, k, po.home); return true; }
    }
    // 10. colour runes
    for (const ru of ents('rune')) if (near(p, [[ru.col, ru.row]], 20, 18)) {
      const mu = ents('mural')[0];
      if (rt.latched[mu.gate]) { say('The stone door is already open!', 120); return true; }
      if (ru.color === mu.order[rt.runeIdx]) {
        Sound.play(rt.runeIdx + 1 >= mu.order.length ? 'solved' : 'right'); rt.runeIdx++; rt.lit[ru.id] = true; burst(tileCx(ru.col), tileCy(ru.row), '#ffe36e', 14);
        if (rt.runeIdx >= mu.order.length) { rt.latched[mu.gate] = true; say('All the runes glow! A stone door slides open!', 240); }
        else say('Ding! Right colour. Now the next one in the picture.', 160);
      } else { Sound.play('wrong'); rt.runeIdx = 0; rt.lit = {}; say('Bonk! Wrong order. The runes went dark. Look at the picture and try again.', 220); }
      return true;
    }
    return false;
  }

  function pickups() {
    for (const k of ents('pickup')) {
      if (rt.taken[k.id] || k.flag && s.flags[k.flag] || s.inv.collectibles.includes(k.id) && !k.flag || (k.hidden && !s.flags[k.hidden]) || (k.tool && hasTool(k.tool))) continue;
      const cx = tileCx(k.col), cy = tileCy(k.row);
      for (const p of players) if (Math.abs(p.x - cx) < 10 && Math.abs(p.y - 4 - cy) < 10) {
        rt.taken[k.id] = true; burst(cx, cy, '#ffe36e', 14);
        if (k.tool) { api.grant(k.tool); say(k.msg, 320); }
        else if (k.flag) { Sound.play('item'); s.flags[k.flag] = true; say(k.msg || 'You got ' + k.label + '! Take it back to the Baker.', 260); }
        else { api.collect(k.id); say('Found: ' + Chapter1.COLLECTIBLES[k.id].name + '!', 260); }
        break;
      }
    }
  }

  function checkExits() {
    for (const e of ents('exit')) {
      const inside = p => p.x >= e.zone[0] * T && p.x <= (e.zone[2] + 1) * T && p.y - 3 >= OY + e.zone[1] * T && p.y - 3 <= OY + (e.zone[3] + 1) * T;
      const a = inside(dadP), b = inside(sonP);
      if (!a && !b) continue;
      if (e.need && !e.need(s)) { if (f - lastExitMsg > 150) { say(e.msg, 140); lastExitMsg = f; } continue; }
      if (a && b) {
        if (e.wrong) {
          const k = 'lost_' + room.id; s.flags[k] = (s.flags[k] || 0) + 1;
          const hint = s.flags[k] >= 2 && room.hintLost;
          Sound.play('whistle'); enterRoom(stage.rooms[e.to], false); say(hint || 'WHOOSH! A sandy wind blows you back to the start. Think about the clues!', 300); return;
        }
        if (e.to === 'back') { leaveHidden(); return; }
        if (e.to === 'done') { s.completePending = true; return; }
        if (e.to === 'finish') { mode = 'finish'; doneT = 0; return; }
        const next = stage.rooms[e.to];
        enterRoom(next, false);
        if (stage.checkpoint === next.id && !testRun) hooks.onCheckpoint(stageId);
        return;
      }
      if (f % 120 === 0) say('Wait for your partner at the edge!', 100);
    }
    for (const h of ents('hidden')) {                  // an opened secret way: both walk into it
      if (!s.flags[h.id]) continue;
      const z = [h.col, h.rows[0], h.col, h.rows[1]], a = inTiles(dadP, z), b = inTiles(sonP, z);
      if (a && b) { enterHidden(h); return; }
      if ((a || b) && f % 120 === 0) say('Wait for your partner, then explore together!', 100);
    }
  }

  // Lava spouts: quiet, then bubbling (the warning), then a burst that bounces anyone on top of it.
  const SPOUT = { every: 420, warn: 240, burst: 380 };
  const spoutTime = g => (f + g.col * 37 + g.row * 61) % SPOUT.every;
  function updateSpouts() {
    for (const g of ents('geyser')) {
      const u = spoutTime(g), x = tileCx(g.col), y = tileCy(g.row);
      if (u < SPOUT.warn) continue;
      if (!s.flags.spoutHint && u < SPOUT.burst && players.some(p => Math.hypot(p.x - x, p.y - 3 - y) < 44)) { s.flags.spoutHint = true; say('A lava spout! When it bubbles, step away before it bursts.', 240); }
      if (u < SPOUT.burst) continue;
      if (u === SPOUT.burst) burst(x, y - 4, '#ffb020', 10);
      for (const p of players) if (!p.hurtT && !p.zip && Math.hypot(p.x - x, p.y - 3 - y) < 11) {
        const nx = p.x - x || 1, ny = p.y - 3 - y, l = Math.hypot(nx, ny) || 1;
        Sound.play('hurt'); p.kb = { vx: nx / l * 2.2, vy: ny / l * 2.2, t: 8 }; p.hurtT = 70; p.grab = null;
      }
    }
  }
  function spoutArt(g) {
    const u = spoutTime(g), x = tileCx(g.col), y = tileCy(g.row);
    oval(scene, x, y + 1, 7.5, 5, '#3a1c18'); oval(scene, x, y + 1, 5, 3, u >= SPOUT.warn ? '#ff7a20' : '#a83a14');
    if (u < SPOUT.warn) return;
    if (u < SPOUT.burst) {
      scene.strokeStyle = f % 24 < 12 ? '#ff4d4d' : '#ffd34d'; scene.lineWidth = 1; scene.beginPath(); scene.arc(x, y + 1, 10, 0, 6.3); scene.stroke();
      for (let i = 0; i < 3; i++) { const k = ((f + i * 11) % 30) / 30; oval(scene, x - 3 + i * 3, y + 1 - k * 3, 1 + k * 1.4, 1 + k, '#ffd060'); }
      return;
    }
    glow(scene, x, y - 8, 20, '255,140,30', 0.8);
    for (let i = 0; i < 4; i++) flame(scene, x + Math.round(Math.sin(f / 3 + i * 2) * 2), y - i * 6, f + i * 7);
  }

  function updateEnemies() {
    for (const e of rt.enemies) {
      if (e.state === 'dead') continue;
      if (e.state === 'sleep') { if (--e.sleepT <= 0) e.state = 'live'; continue; }
      e.u += e.dir * e.speed / e.len;
      if (e.u >= 1) { e.u = 1; e.dir = -1; } else if (e.u <= 0) { e.u = 0; e.dir = 1; }
      e.x = e.x0 + (e.x1 - e.x0) * e.u; e.y = e.y0 + (e.y1 - e.y0) * e.u;
      for (const p of players) if (!p.hurtT && !p.zip && Math.abs(p.x - e.x) < 9 && Math.abs(p.y - e.y) < 8) {
        const nx = p.x - e.x, ny = p.y - e.y, l = Math.hypot(nx, ny) || 1;
        p.kb = { vx: nx / l * 1.8, vy: ny / l * 1.8, t: 8 }; p.hurtT = 70; p.grab = null; burst(p.x, p.y - 8, '#fffbe0', 6);
        if (!s.flags.slimeHit) { s.flags.slimeHit = true; say('Boing! The slime bounced you away. Dad can swipe it with the sword!', 240); }
      }
    }
  }

  function update() {
    if (!running || paused) return;
    f++; roomT++;
    if (shake > 0) shake--;
    if (toastT > 0) toastT--;
    if (fade > 0) fade--;
    if (titleT > 0) titleT--;
    for (const b of bugs) { b.a += (Math.random() - 0.5) * 0.5; b.x += Math.cos(b.a) * 0.35; b.y += Math.sin(b.a) * 0.25; if (b.x < 20 || b.x > 300) b.a += 3; if (b.y < 20 || b.y > 160) b.a += 3; }
    for (const q of particles) { q.x += q.vx; q.y += q.vy; q.vy += 0.04; q.t--; }
    particles = particles.filter(q => q.t > 0);
    if (mode === 'complete' || mode === 'finish') doneT++;
    if (doneT === 1) Sound.play('victory', 2);
    Sound.music(awake(rt.boss) ? 'boss' : room.music ? room.music : room.theme === 'desert' || room.theme === 'tomb' ? 'desert' : room.theme === 'tundra' ? 'tundra' : room.dark ? 'cave' : room.theme === 'mountain' ? 'mountain' : 'village');
    if (mode !== 'play') return;

    for (const p of players) {
      if (p.zip) { const z = p.zip, e = ++z.t / z.dur; p.x = z.x0 + (z.x1 - z.x0) * e; p.y = z.y0 + (z.y1 - z.y0) * e - Math.sin(e * Math.PI) * 6; if (z.t >= z.dur) { p.x = z.x1; p.y = z.y1; p.zip = null; Sound.play('thunk'); burst(p.x, p.y, '#cfe4f2', 8);
        if (z.far && !rt.ropes[z.k]) { rt.ropes[z.k] = true; say('The rope is tied! Press ACTION at either end to cross, both of you.', 320); } } continue; }
      if (p.sw && ++p.sw.t >= p.sw.dur) p.sw = null;
      if (p.hurtT > 0) p.hurtT--;
      if (p.kb && p.kb.t > 0) { move(p, p.kb.vx, 0); move(p, 0, p.kb.vy); p.kb.t--; }
      const sp = 1.3 * (p === dadP && s.carry ? 0.75 : 1);
      let dx = 0, dy = 0;
      if (KEYS[p.keys.left]) dx -= sp;
      if (KEYS[p.keys.right]) dx += sp;
      if (KEYS[p.keys.up]) dy -= sp;
      if (KEYS[p.keys.down]) dy += sp;
      if (dx) move(p, dx, 0);
      if (dy) move(p, 0, dy);
      if ((dx || dy) && p.moving > 0 && (f + (p === sonP ? 9 : 0)) % 18 === 0) Sound.play(rt.grid[Math.floor((p.y - 3 - OY) / T)][Math.floor(p.x / T)] === 'b' ? 'stepWood' : room.theme === 'tundra' ? 'stepSnow' : (room.dark ? 'stepStone' : 'stepGrass'));
      if (room.theme === 'tundra' && p.moving > 0 && f % 8 === 0) { prints.push({ x: p.x + (f % 16 ? 2 : -2), y: p.y - 1, t: f }); if (prints.length > 60) prints.shift(); }
      if (p.moving > 0) { p.moving--; if (f % 9 === 0) particles.push({ x: p.x + (Math.random() * 4 - 2), y: p.y - 1, vx: 0, vy: -0.1, t: 14, c: room.theme === 'tundra' ? '#ffffff' : room.dark ? '#5a5a70' : '#b8d89a' }); }
    }
    if (sonTried > 0 && f % 2 === 0) sonTried = Math.max(0, sonTried - 1);
    if (sonTried > 25) { say('Too heavy for you! Dad is strong. Dad, push the rock!', 150); sonTried = 0; }
    for (const p of players) updateGrab(p);
    updateEnemies(); updateBoss(); updateBalls(); slideBlocks(); updateSpouts();
    if (hasTool('hook') && !s.flags.hookHint && players.some(p => ents('post').some(po => inTiles(p, po.from)))) { s.flags.hookHint = true; say('A glowing post! Son: press ACTION to throw the grappling hook. The rope stays tied!', 320); }
    if (!hasTool('boots') && !s.flags.bootsHint && players.some(p => [-9, 0, 9].some(dx => (rt.grid[Math.floor((p.y - 3 - OY) / T)] || [])[Math.floor((p.x + dx) / T)] === 'L'))) { s.flags.bootsHint = true; say('Cooled lava! It is too hot to walk on without special boots.', 220); }
    puzzles.update(); updateGates(); pickups(); updateCoins(); checkExits();
    if (!s.completePending && room.hint && roomT === 1100 && !Object.values(s.gateOpen).some(Boolean)) say(room.hint, 420);
    if (s.completePending) { s.completePending = false; mode = 'complete'; doneT = 0; }
  }

  // What the pause menu shows.
  function pauseInfo() {
    const q = stageId === 8 ? (s.inv.quests.includes('lost-things') || (s.flags.hatBack && s.flags.pinBack) ? 'done!' : 'hat ' + (s.flags.hatBack ? 'back' : 'missing') + ', rolling pin ' + (s.flags.pinBack ? 'back' : 'missing')) : '';
    return {
      goal: room.goal(s), extra: q ? 'Side quest, The Lost Things: ' + q : stageId === 20 ? 'Side quest, Three Golden Bells: ' + (s.inv.quests.includes('mews-bells') ? 'done!' : ['bellDig', 'bellGap', 'bellSnow'].filter(k => s.flags[k]).length + ' of 3 found') : stageId === 14 ? 'Side quest, Pim\'s Face: ' + (s.inv.quests.includes('pims-face') ? 'done!' : ['pimHat', 'pimNose', 'pimEyes'].filter(k => s.flags[k]).length + ' of 3 found') : '',
      clues: (stage.clues || []).filter(([k]) => s.flags[k]).map(c => c[1]),
      map: { done: Stages.LIST.map(x => x.id).filter(id => id < stageId), current: stageId, treasure: [...new Set(Chests.waiting(s.inv.tools, s.inv.chests).concat(Scarabs.waiting(s.inv.tools, s.inv.scarabs)))], quest: stageId === 8 && !s.inv.quests.includes('lost-things'), got: s.inv.collectibles.length, total: Object.keys(Chapter1.COLLECTIBLES).length },
      tools: s.inv.tools, keys: s.keys, collectibles: s.inv.collectibles,
    };
  }

  // ---------------------------------------------------------------- input
  function onKeyDown(e) {
    if (!running) return;
    if (PREVENT.includes(e.code)) e.preventDefault();
    KEYS[e.code] = true;
    if (e.repeat) return;
    if (paused) {                                          // the pause menu takes every key while it is open
      const act = PauseMenu.key(e.code);
      if (act === 'resume') { paused = false; applyControls(); }
      else if (act === 'quit') { paused = false; running = false; hooks.onExit(); }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') { PauseMenu.open('menu'); paused = true; return; }
    if (e.code === 'KeyM' && mode === 'play') { PauseMenu.open('map'); paused = true; return; }
    if (e.code === 'KeyR' && mode === 'play' && testRun) { enterRoom(room, true); say('Room reset.', 90); return; }
    if (e.code === dadP.mode && mode === 'play' && hasTool('hammer')) {
      s.hammer = s.hammer === 'fire' ? 'ice' : 'fire'; Sound.play(s.hammer === 'fire' ? 'hit' : 'right');
      burst(dadP.x, dadP.y - 14, s.hammer === 'fire' ? '#ffb020' : '#bff0ff', 12); return;
    }
    const who = players.find(p => p.act.includes(e.code));
    if (!who) return;
    if (mode === 'talk') {
      line++; Sound.play('talk');
      if (line >= talk.lines.length) { mode = 'play'; if (talk.done) talk.done(api); talkNpc = null; if (s.completePending) { s.completePending = false; mode = 'complete'; doneT = 0; } }
      return;
    }
    if (mode === 'complete') { if (doneT > 60) { running = false; testRun ? hooks.onExit() : hooks.onComplete(stageId); } return; }
    if (mode === 'finish') { if (doneT > 60) { running = false; testRun ? hooks.onExit() : hooks.onFinish(stageId); } return; }
    interact(who);
  }
  const onKeyUp = e => { KEYS[e.code] = false; };
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  // ---------------------------------------------------------------- drawing
  function wrap(text, maxW) {
    const words = text.split(' '), out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (scene.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  const centered = (text, y, color) => label(scene, text, 160, y, color);
  // What to say in the strip under the room, when there is no message. Nothing is ever written over the floor.
  function prompt() {
    for (const p of players) if (nearShop(p)) return [p.name + ': press ' + p.actName + ' to visit the Silly Shop', '#ffe36e'];
    for (const p of players) if (ents('bell').some(b => nearBell(p, b))) return [p.name + ': press ' + p.actName + ' to put the rocks and blocks back', '#ffe36e'];
    const held = players.find(p => p.grab);
    if (held) return [held.name + ' has grabbed it: walk to push or pull, let go to drop it', '#9dffb0'];
    for (const p of players) {
      const b = rt.blocks.find(b => Math.abs(b.x + 7 - p.x) < 24 && Math.abs(b.y + 7 - (p.y - 3)) < 24);
      if (b) return [b.who === 'dad' && p !== dadP ? 'Dad: hold ' + dadP.actName + ' to grab the stone block' : p.name + ': hold ' + p.actName + ' to grab the block', '#ffe36e'];
    }
    return puzzles.prompt();
  }
  function drawBottom() {
    const early = roomT < 900, talker = players.find(p => ents('npc').some(n => nearNpc(p, n)));
    if (toastT > 0) { scene.globalAlpha = Math.min(1, toastT / 14); messageBar(scene, toast); scene.globalAlpha = 1; return; }
    const note = prompt();
    if (note) { messageBar(scene, note[0], note[1]); return; }
    if (early || talker) {
      const lines = players.slice().sort((a, b) => (a.keys.left === 'KeyA' ? 0 : 1) - (b.keys.left === 'KeyA' ? 0 : 1))
        .map(p => p.name + ':  MOVE ' + p.label + '    ' + (p === talker ? 'TALK ' : 'ACTION ') + p.actName);
      messageBar(scene, lines, '#fffbe0');
      return;
    }
    scene.font = UI_FONT(6);
    label(scene, 'Esc: pause   M: map' + (testRun ? '   R: reset (test)' : ''), 4, 186, 'rgba(255,255,255,0.75)', 'left');
  }
  function drawDark() {
    const g = darkLayer.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 320, 180);
    g.fillStyle = 'rgba(8,8,30,0.85)'; g.fillRect(0, 0, 320, 180);
    g.globalCompositeOperation = 'destination-out';
    for (const p of players) {
      const r = room.dark + Math.sin(f / 9) * 1.5, cx = p.x, cy = p.y - 8;
      const grad = g.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill();
    }
    if (rt.boss && rt.boss.state !== 'dead') {                         // a boss is never lost in the dark
      const bx = rt.boss.x, by = rt.boss.y - 14, grad = g.createRadialGradient(bx, by, 10, bx, by, 38);
      grad.addColorStop(0, 'rgba(0,0,0,0.75)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(bx, by, 38, 0, 6.3); g.fill();
    }
    for (const t of ents('torch')) if (s.flags[t.id]) {                  // a lit torch lights its corner
      const cx = tileCx(t.col), cy = tileCy(t.row) - 6, r = 40 + Math.sin(f / 7) * 2, grad = g.createRadialGradient(cx, cy, 8, cx, cy, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill();
    }
    for (const t of ents('target')) if (!s.flags[t.id]) {               // a bell to hit shows through the dark
      const cx = tileCx(t.col), cy = tileCy(t.row), grad = g.createRadialGradient(cx, cy, 4, cx, cy, 22);
      grad.addColorStop(0, 'rgba(0,0,0,0.85)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, 22, 0, 6.3); g.fill();
    }
    scene.drawImage(darkLayer, 0, 0);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (rt.grid[r][c] === 'V') glow(scene, tileCx(c), tileCy(r), 17 + Math.sin(f / 20 + c + r) * 2, '255,110,25', 0.4);
    for (const q of rt.coins) glow(scene, q.x, q.y, 9, '255,220,90', 0.45);        // coins glint in the dark
    for (const p of players) glow(scene, p.x, p.y - 8, room.dark * 0.8, p === sonP && hasTool('lantern') ? '255,196,100' : '150,160,255', p === sonP && hasTool('lantern') ? 0.17 : 0.08);
    for (const t of ents('torch')) if (s.flags[t.id]) glow(scene, tileCx(t.col), tileCy(t.row) - 8, 38 + Math.sin(f / 7) * 3, '255,140,40', 0.4);
  }

  // Coloured light from things that shine.
  function drawLights() {
    for (const k of ents('pickup')) if (!rt.taken[k.id] && !(s.inv.collectibles.includes(k.id) && !k.flag) && !(k.hidden && !s.flags[k.hidden]) && !(k.tool && hasTool(k.tool))) glow(scene, tileCx(k.col), tileCy(k.row), 15 + Math.sin(f / 14) * 2, '255,230,140', 0.4);
    for (const c of ents('chest')) if (!opened(c)) glow(scene, tileCx(c.col), tileCy(c.row), 16, '255,220,120', 0.4);
    for (const t of ents('torch')) if (s.flags[t.id]) glow(scene, tileCx(t.col), tileCy(t.row) - 8, 20 + Math.sin(f / 5) * 2, '255,150,40', 0.6);
    for (const ru of ents('rune')) if (rt.lit[ru.id]) glow(scene, tileCx(ru.col), tileCy(ru.row), 22, ru.color === 'red' ? '255,80,80' : ru.color === 'blue' ? '90,160,255' : '90,255,140', 0.7);
    for (const z of ents('freeze')) if (!s.flags[z.id]) for (const [c, r] of z.at) glow(scene, tileCx(c) + 6, tileCy(r), 10, '120,220,255', 0.5);
    for (const q of ents('spring')) if (rt.dug[q.id]) glow(scene, tileCx(q.col), tileCy(q.row), 18, '80,180,255', 0.45);
    for (const e of rt.enemies) if (e.state !== 'dead' && e.elem) glow(scene, e.x, e.y - 6, 18, e.elem === 'fire' ? '255,120,30' : '110,210,255', 0.45);
    if (rt.boss && rt.boss.state !== 'dead' && rt.boss.kind === 'ember') glow(scene, rt.boss.x, rt.boss.y - 16, 52, rt.boss.state === 'stun' ? '150,200,255' : '255,110,20', 0.45 + 0.1 * Math.sin(f / 8));
    if (hasTool('hammer')) for (const p of players) if (p.sw && p.sw.kind === 'hammer') glow(scene, p.x + p.face.x * 12, p.y - 9 + p.face.y * 10, 24, s.hammer === 'fire' ? '255,140,30' : '130,220,255', 0.7);
  }

  function drawParticles() {
    for (const q of particles) {
      const a = Math.min(1, q.t / 14);
      scene.globalAlpha = a;
      oval(scene, q.x + 1, q.y + 1, 1.15, 1.15, q.c);
      if (q.c !== '#b8d89a' && q.c !== '#5a5a70') glow(scene, q.x + 1, q.y + 1, 4.5, '255,240,200', 0.3);
      scene.globalAlpha = 1;
    }
  }
  // Bits of paper falling to celebrate.
  function confetti() {
    for (let i = 0; i < 70; i++) {
      const u = (doneT * (0.35 + Scenery.noise(i, 1) * 0.6) + Scenery.noise(i, 2) * 200) % 200 - 10;
      scene.save(); scene.translate(Scenery.noise(i, 3) * 320 + Math.sin(doneT / 20 + i) * 6, u); scene.rotate(doneT / 9 + i);
      scene.fillStyle = ['#ffe36e', '#ff8fa8', '#8fe8ff', '#9dffb0', '#c6a8ff'][i % 5]; scene.fillRect(-1.6, -0.8, 3.2, 1.6); scene.restore();
    }
  }

  function render() {
    scene.save();
    scene.fillStyle = '#0c1022'; scene.fillRect(0, 0, 320, VIEW.h);
    scene.translate(0, VIEW.top);                  // the room sits between a strip for the goal and one for messages
    scene.save();
    scene.beginPath(); scene.rect(0, 0, 320, 180); scene.clip();
    if (shake && !paused) scene.translate(Math.sin(f * 2.3) * shake / 7, Math.cos(f * 3.1) * shake / 9);
    scene.drawImage(rt.bg, 0, 0, 320, 180);
    Scenery.animate(scene, rt.grid, f);
    for (const q of prints) if (f - q.t < 400) oval(scene, q.x, q.y, 1.6, 1.1, 'rgba(90,130,180,' + (0.35 * (1 - (f - q.t) / 400)).toFixed(2) + ')');
    const items = [];
    const stone = !!room.dark;
    for (const sec of ents('secret')) {
      const found = !!s.flags[sec.id];
      stoneArt(scene, sec.col * T, OY + sec.row * T, found);
      if (!found && (f + sec.col * 23) % 260 < 40) sparkle(scene, sec.col * T + 8, OY + sec.row * T + 4, f);
    }
    for (const pl of ents('plate')) {
      const o = plateOccupied(pl);
      const latched = ents('gate').some(g => (g.by || []).includes(pl.id) && rt.latched[g.id] && pl.latch);
      plateArt(scene, pl.col * T, OY + pl.row * T, o.rock || o.dad || o.son || latched, pl.twin);
    }
    for (const h of ents('hidden')) {
      const x = h.col * T, y = OY + h.rows[0] * T;
      if (!s.flags[h.id]) {                                            // the clue: a crack that twinkles now and then
        const crack = [[8, 4, 1, 6], [6, 10, 3, 1], [6, 10, 1, 7], [7, 17, 4, 1], [10, 17, 1, 8], [8, 25, 3, 1]];
        scene.fillStyle = OUT; for (const [dx, dy, w, ht] of crack) scene.fillRect(x + dx - 1, y + dy, w + 2, ht + 1);
        scene.fillStyle = '#d8c890'; for (const [dx, dy, w, ht] of crack) scene.fillRect(x + dx, y + dy, w, ht);
        if (f % 90 < 45) sparkle(scene, x + 8, y + 14, f);
      } else if (f % 40 < 24) sparkle(scene, x + (h.col === 0 ? 12 : 4), y + 16, f);
    }
    for (const [c, r] of room.glitter || []) if ((f + c * 37 + r * 11) % 120 < 50) sparkle(scene, tileCx(c), tileCy(r), f + c);
    for (const g of ents('gate')) gateArt(scene, g.col * T, OY + g.rows[0] * T, g.rows.length * T, s.gateOpen[g.id], stone);
    for (const d of ents('door')) {
      gateArt(scene, d.col * T, OY + d.rows[0] * T, d.rows.length * T, s.flags[d.id], false);
      if (!s.flags[d.id]) lockArt(scene, d.col * T + 8, OY + d.rows[0] * T + Math.floor(d.rows.length * T / 2));
    }
    for (const g of ents('tug')) gateArt(scene, g.col * T, OY + g.rows[0] * T, g.rows.length * T, s.flags[g.id], false);
    for (const w of ents('wall')) if (!s.flags[w.id]) wallArt(scene, w.col * T, OY + w.rows[0] * T, w.rows.length * T, w.kind, f);
    for (const d of ents('drift')) items.push({ y: OY + d.row * T + 15, draw: () => {
      driftArt(scene, d.col * T, OY + d.row * T);
      if (hasTool('launcher') && !(s.ammo >= AMMO)) sparkle(scene, d.col * T + 8, OY + d.row * T, f);
    } });
    for (const t of ents('target')) {
      const x = tileCx(t.col), y = tileCy(t.row), hit = !!s.flags[t.id];
      if (t.look === 'icicle') { if (!hit) items.push({ y: y + 8, draw: () => { collectibleArt(scene, 'icicle', x, y); sparkle(scene, x + 5, y - 5, f); } }); }
      else items.push({ y: y + 8, draw: () => { rect(scene, x - 1, y - 12, 2, 7, WOOD_DARK); sphere(scene, x + (hit ? Math.round(Math.sin(f / 3)) : 0), y - 2, 4.5, 4.5, hit ? ['#9dffb0', '#3fd06a', '#1a7a38', OUT] : GOLD); rect(scene, x - 5, y + 1, 10, 3, hit ? ['#9dffb0', '#3fd06a', '#1a7a38', OUT] : GOLD); if (!hit) sparkle(scene, x + 6, y - 7, f + t.col); } });
    }
    for (const q of ents('piece')) if (pieceOut(q)) { const x = tileCx(q.col), y = tileCy(q.row) + 2; items.push({ y: y + 2, draw: () => { shadow(scene, x, y + 3, 10); pieceArt(scene, q.id, x, y, 1.4); sparkle(scene, x + 6, y - 6, f + q.col * 5); } }); }
    for (const b of rt.balls) items.push({ y: 999, draw: () => snowball(scene, b.x, b.y, 3) });
    for (const g of ents('gloom')) if (!s.flags[g.id]) gloomArt(scene, g.col * T, OY + g.rows[0] * T, g.rows.length * T, f);
    for (const t of ents('torch')) items.push({ y: OY + t.row * T + 15, draw: () => torchArt(scene, t.col * T, OY + t.row * T, !!s.flags[t.id], f) });
    for (const pl of ents('pillar')) if (!s.flags[pl.id]) items.push({ y: OY + pl.row * T + 15, draw: () => pillarArt(scene, pl.col * T, OY + pl.row * T) });
    for (const g of ents('geyser')) items.push({ y: OY + g.row * T + 9, draw: () => spoutArt(g) });
    for (const q of ents('spring')) springArt(scene, q.col * T, OY + q.row * T, rt.dug[q.id], f);
    for (const z of ents('freeze')) if (!s.flags[z.id]) for (const [c, r] of z.at) sparkle(scene, tileCx(c) + 6, tileCy(r), f + r * 11);
    for (const l of ents('lever')) { const on = (rt.leverUntil[l.gate] || 0) > f; leverArt(scene, l.col * T, OY + l.row * T, on); if (!on && s.flags.quest3) sparkle(scene, l.col * T + 8, OY + l.row * T + 2, f); }
    for (const m of ents('mound')) {
      moundArt(scene, m.col * T, OY + m.row * T, rt.dug[m.id]);
      if (!rt.dug[m.id] && hasTool('shovel')) sparkle(scene, m.col * T + 8 + Math.round(Math.sin(f / 10) * 2), OY + m.row * T + 5, f + m.col * 3);
    }
    for (const b of ents('build')) if (!s.flags[b.id] && (b.need === 'carry' ? s.carry : (s.planks || 0) >= +b.need.split(':')[1])) {
      const [c, r2] = b.at[Math.floor(b.at.length / 2)], mx = tileCx(c), my = OY + r2 * T - 4 + Math.round(Math.sin(f / 8) * 2);
      scene.fillStyle = '#ffe36e'; scene.fillRect(mx - 3, my - 4, 7, 2); scene.fillRect(mx - 2, my - 2, 5, 2); scene.fillRect(mx - 1, my, 3, 2); scene.fillRect(mx, my + 2, 1, 1);
    }
    for (const pile of ents('pile')) if (!rt.pileTaken) { pileArt(scene, pile.col * T, OY + pile.row * T); sparkle(scene, pile.col * T + 8, OY + pile.row * T - 2, f); }
    for (const k of ents('pickup')) if (!rt.taken[k.id] && !(s.inv.collectibles.includes(k.id) && !k.flag) && !(k.hidden && !s.flags[k.hidden]) && !(k.tool && hasTool(k.tool))) {
      const cx = tileCx(k.col), cy = tileCy(k.row) + Math.round(Math.sin(f / 12) * 1.5);
      scene.fillStyle = 'rgba(0,0,0,0.25)'; scene.fillRect(cx - 5, cy + 7, 10, 2);
      collectibleArt(scene, k.id, cx, cy); sparkle(scene, cx + 6, cy - 7, f + k.col);
    }
    for (const c of ents('chest')) items.push({ y: OY + c.row * T + 15, draw: () => {
      const x = c.col * T, y = OY + c.row * T;
      chestArt(scene, x, y, opened(c), stepsLeft(c), f);
      if (!opened(c) && Chests.needs(c).every(hasTool) && f % 60 < 40) sparkle(scene, x + 15, y - 2, f);
    } });
    for (const q of ents('shop')) items.push({ y: OY + q.row * T + 16, draw: () => stallArt(scene, q.col * T, OY + q.row * T, f) });
    for (const q of rt.coins) items.push({ y: q.y + 3, draw: () => { shadow(scene, q.x, q.y + 4, 6); coinArt(scene, q.x, q.y + Math.sin(f / 14 + q.x) * 1.2, f + q.x); } });
    for (const b of rt.blocks) {
      const grabbed = players.some(p => p.grab && p.grab.b === b);
      const nearer = !grabbed && players.find(p => !p.grab && Math.abs(b.x + 7 - p.x) < 24 && Math.abs(b.y + 7 - (p.y - 3)) < 24);
      items.push({ y: b.y + b.h, draw: () => {
        shadow(scene, b.x + 7, b.y + 15, 16);
        blockArt(scene, Math.round(b.x), Math.round(b.y), b.who === 'dad', grabbed, !!nearer, f);
      } });
    }
    if (awake(rt.boss)) {
      const bo = rt.boss, stunned = bo.state === 'stun';
      if (bo.state === 'telegraph') {                                     // the red warning circle on the ground
        const k = 1 - bo.tt / 170;
        for (const [mx, my] of [[bo.tx, bo.ty]].concat(bo.second ? [bo.second] : [])) items.push({ y: 0, draw: () => {
          scene.fillStyle = 'rgba(255,50,50,' + (0.18 + 0.12 * Math.sin(f / 4)).toFixed(2) + ')'; scene.beginPath(); scene.arc(mx, my + 3, 26, 0, 6.3); scene.fill();
          scene.fillStyle = 'rgba(255,70,70,0.45)'; scene.beginPath(); scene.arc(mx, my + 3, 26 * k, 0, 6.3); scene.fill();
          scene.strokeStyle = '#ff4d4d'; scene.lineWidth = 1; scene.beginPath(); scene.arc(mx, my + 3, 26, 0, 6.3); scene.stroke();
        } });
        if (bo.kind === 'ember' && bo.tt < 50) for (const [mx, my] of [[bo.tx, bo.ty]].concat(bo.second ? [bo.second] : [])) items.push({ y: 999, draw: () => {   // the fireball arcs over
          const e = 1 - bo.tt / 50;
          flame(scene, Math.round(bo.x + (mx - bo.x) * e), Math.round(bo.y - 24 + (my - bo.y + 24) * e - Math.sin(e * Math.PI) * 30), f);
        } });
      }
      if (bo.state === 'puff') items.push({ y: 0, draw: () => {          // he swells and glows before the wave
        const k = 1 - bo.tt / 210;
        glow(scene, bo.x, bo.y - 14, 34 + 34 * k, '255,120,20', 0.55 + 0.25 * Math.sin(f / 4));
        for (let i = 0; i < 12; i++) { const a = i * 0.524 + f / 25, d = 44 - 22 * ((f / 40 + i / 12) % 1); flame(scene, bo.x + Math.cos(a) * d, bo.y - 8 + Math.sin(a) * d * 0.7, f + i * 3); }
      } });
      if (bo.state === 'wave') items.push({ y: 998, draw: () => {
        const n = Math.ceil(bo.r * 6.3 / 11);
        for (let i = 0; i < n; i++) {
          const x = bo.x + Math.cos(i / n * 6.283) * bo.r, y = bo.y - 8 + Math.sin(i / n * 6.283) * bo.r;
          if (x > 18 && x < 302 && y > 20 && y < 160 && !(bo.dome && Math.hypot(x - bo.dome[0], y - bo.dome[1]) < DOME)) flame(scene, x, y, f + i * 5);
        }
      } });
      if (bo.dome && puffing(bo)) items.push({ y: 997, draw: () => {
        const [x, y] = bo.dome;
        scene.fillStyle = 'rgba(170,230,255,0.28)'; scene.beginPath(); scene.arc(x, y, DOME, 0, 6.3); scene.fill();
        scene.strokeStyle = '#e8ffff'; scene.lineWidth = 2; scene.beginPath(); scene.arc(x, y, DOME, 0, 6.3); scene.stroke();
        for (let i = 0; i < 8; i++) sphere(scene, x + Math.cos(i * 0.785) * DOME, y + Math.sin(i * 0.785) * DOME, 3, 4, ICE);
      } });
      items.push({ y: bo.y, draw: () => (bo.kind === 'ember' ? emberArt : bo.kind === 'crab' ? crabArt : bo.kind === 'pharaoh' ? pharaohArt : kingArt)(scene, Math.round(bo.x), Math.round(bo.y), f, stunned, bo.jump, bo.flash > 0 && bo.flash % 4 < 2) });
    }
    puzzles.draw(scene, items, f);
    ents('post').forEach((po, k) => { if (rt.ropes[k]) items.push({ y: 1, draw: () => {
      const y = OY + po.row * T + 8, a = tileCx(po.home[0]), b = tileCx(po.col), x0 = Math.min(a, b), x1 = Math.max(a, b);
      for (let x = x0; x <= x1; x += 2) { scene.fillStyle = (x - x0) % 4 ? ROPE[1] : ROPE[0]; scene.fillRect(x, y + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 3), 2, 2); }
      rect(scene, a - 2, y - 5, 4, 9, WOOD_DARK); if (f % 40 < 24) sparkle(scene, a, y - 9, f);
    } }); });
    for (const b of ents('bell')) items.push({ y: OY + b.row * T + 15, draw: () => {
      bellArt(scene, b.col * T, OY + b.row * T, f - rt.rangAt < 60, f);
    } });
    for (const po of ents('post')) items.push({ y: OY + po.row * T + 14, draw: () => postArt(scene, po.col * T, OY + po.row * T, hasTool('hook') && players.some(p => inTiles(p, po.from)), f) });
    for (const ru of ents('rune')) items.push({ y: OY + ru.row * T + 14, draw: () => runeArt(scene, ru.col * T, OY + ru.row * T, ru.color, !!rt.lit[ru.id] || ents('mural').some(m => rt.latched[m.gate]), f) });
    for (const mu of ents('mural')) items.push({ y: OY + mu.row * T, draw: () => muralArt(scene, mu.col * T, OY + mu.row * T + 10, mu.order) });
    for (const e of rt.enemies) if (e.state !== 'dead') items.push({ y: e.y, draw: () => {
      slimeArt(scene, Math.round(e.x), Math.round(e.y), f + e.x0, e.elem === 'fire' ? SLIME_FIRE : e.elem === 'ice' ? SLIME_ICE : e.purple ? SLIME_PURPLE : SLIME_GREEN, e.state === 'sleep');
      if (e.state === 'sleep') { scene.font = UI_FONT(7, true); for (let k = 0; k < 2; k++) { const u = ((f + k * 40) % 80) / 80; scene.globalAlpha = 1 - u; label(scene, 'z', e.x + 5 + u * 7, e.y - 11 - u * 12, '#fffbe0'); } scene.globalAlpha = 1; scene.font = UI_FONT(8); }
    } });
    for (const c of ents('crate')) if (!rt.scooped[c.id || c.phase]) {
      const q = crateXY(c), bob = Math.round(Math.sin(f / 10 + c.phase * 9));
      items.push({ y: 0, draw: () => { scene.fillStyle = 'rgba(255,255,255,0.5)'; scene.fillRect(q.x - 8, q.y + 6, 16, 1); if (c.fish) { sphere(scene, q.x, q.y + bob, 6, 3.5, ['#ffd0a0', '#f08a3c', '#a8501a', OUT]); sphere(scene, q.x - 7, q.y + bob, 3, 3, ['#ffd0a0', '#f08a3c', '#a8501a', OUT]); scene.fillStyle = OUT; scene.fillRect(q.x + 3, q.y + bob - 1, 1, 1); } else crateArt(scene, q.x, q.y + bob); if (hasTool('net')) sparkle(scene, q.x + 6, q.y - 8, f); } });
    }
    for (const n of ents('npc')) {
      const p = npcPos(n), bob = Math.round(Math.sin(f / 25 + n.col));
      const sprite = portrait(n);
      items.push({ y: p.y, draw: () => sprite(scene, p.x, p.y + (bob > 0 ? -1 : 0)) });
      if (n.cart) items.push({ y: p.y + 1, draw: () => cart(scene, p.x + 12, p.y + 2) });
      const wantsTalk = mode === 'play' && ((n.mark && n.mark(s) && !(n.wants && s.hands.dad)) || (n.id === 'fm' && !s.flags.quest) || (n.id === 'baker' && !s.flags.quest3) || (n.id === 'baker' && s.flags.flour) || (n.id === 'fm2' && s.flags.bridge));
      if (wantsTalk) items.push({ y: 999, draw: () => {
        const by = p.y - 40 + Math.sin(f / 7) * 1.5;
        glow(scene, p.x, by, 13, '255,220,90', 0.5); oval(scene, p.x, by, 6.4, 6.4, OUT); oval(scene, p.x, by, 5.4, 5.4, '#ffe36e');
        pill(scene, p.x - 1, by - 3.6, 2, 4.8, 1, OUT); oval(scene, p.x, by + 3, 1.1, 1.1, OUT);
      } });
    }
    if (rt.rock) items.push({ y: rt.rock.y + rt.rock.h, draw: () => { shadow(scene, rt.rock.x + 7, rt.rock.y + 12, 14); sphere(scene, rt.rock.x + 7, rt.rock.y + 7, 8, 7, ROCK); } });
    for (const p of players) items.push({ y: p.y, draw: () => {
      const walking = p.moving > 0 || p.zip;
      const still = roomT < 2 || (!walking && !p.sw && roomT % 600 > 420);   // after standing a while they look out at you
      p.sprite(scene, p.x, p.y, { face: still ? { x: 0, y: 1 } : p.face, walk: walking ? f + (p === sonP ? 7 : 0) : 0, t: f });
      if (p === sonP && hasTool('mirror') && !p.sw) { oval(scene, p.x + 7, p.y - 9, 3.4, 3.4, OUT); oval(scene, p.x + 7, p.y - 9, 2.6, 2.6, '#f0c53c'); oval(scene, p.x + 7, p.y - 9, 1.6, 1.6, '#e8ffff'); }
      if (s.hands[p.who]) pieceArt(scene, s.hands[p.who], Math.round(p.x), Math.round(p.y) - 33, 1.3);
      if (p === sonP && hasTool('launcher') && snowy()) for (let k = 0; k < (s.ammo || 0); k++) oval(scene, p.x - 6 + k * 3, p.y + 3, 1.2, 1.2, '#4a90d0');
      if (p === sonP && s.water) sphere(scene, Math.round(p.x), Math.round(p.y) - 29, 4, 4, ['#d8f1ff', '#3a8fd0', '#1f5a9a', OUT]);
      if (p === dadP && s.carry) plankIcon(scene, Math.round(p.x), Math.round(p.y) - 36);
      if (p.sw) swingArt(scene, Math.round(p.x), Math.round(p.y) - 9, p.face.x, p.face.y, p.sw.t / p.sw.dur, p.sw.kind);
    } });
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    for (const p of players) if (p.zip) {                              // the grappling rope
      const tx = tileCx(p.zip.post.col), ty = OY + p.zip.post.row * T + 6, sx = p.x, sy = p.y - 12, n = Math.ceil(Math.hypot(tx - sx, ty - sy) / 2);
      for (let k = 0; k <= n; k++) { scene.fillStyle = k % 2 ? ROPE[1] : ROPE[0]; scene.fillRect(Math.round(sx + (tx - sx) * k / n), Math.round(sy + (ty - sy) * k / n), 2, 2); }
    }
    drawLights(); drawParticles();
    for (const q of rt.fly) coinArt(scene, q.x, q.y, f * 3 + q.x);
    if (!room.dark) for (const b of bugs) { const w = Math.floor(f / 6 + b.a) % 2; scene.fillStyle = b.c; scene.fillRect(Math.round(b.x) - 1, Math.round(b.y) - (w ? 1 : 0), 1, 2); scene.fillRect(Math.round(b.x) + 1, Math.round(b.y) - (w ? 1 : 0), 1, 2); scene.fillStyle = OUT; scene.fillRect(Math.round(b.x), Math.round(b.y), 1, 2); }
    Scenery.ambience(scene, room, rt.grid, f);
    scene.drawImage(vignette, 0, 0);
    if (room.dark) drawDark();
    if (room.dark) for (const b of bugs) { scene.globalAlpha = 0.5 + 0.5 * Math.sin(f / 14 + b.a * 3); oval(scene, b.x, b.y, 1, 1, b.c); glow(scene, b.x, b.y, 7, '200,255,110', 0.5); scene.globalAlpha = 1; }
    scene.restore();

    // the goal, in its own strip above the room
    scene.font = UI_FONT(7.5, true);
    const goal = room.goal(s), gw = scene.measureText(goal).width + 16;
    panel(scene, 160 - gw / 2, -13, gw, 12.5); centered(goal, -4, '#ffe36e');
    scene.font = UI_FONT(7, true);

    // small reminders sit on the back wall, which nobody can walk on
    if (hasTool('hammer')) {                                           // which mood the hammer is in, and the key that changes it
      const fire = s.hammer === 'fire', txt = 'HAMMER: ' + (fire ? 'FIRE' : 'ICE') + ' (' + dadP.modeName + ')';
      const w = scene.measureText(txt).width + 18;
      panel(scene, 3, 3, w, 12, fire ? '#e8701a' : '#5cc8ee');
      glow(scene, 9, 9, 8, fire ? '255,140,30' : '130,220,255', 0.8); oval(scene, 9, 9, 2.6, 2.6, fire ? '#ffc040' : '#c8f4ff');
      label(scene, txt, 15, 11.4, fire ? '#ffc040' : '#a8ecff', 'left');
    }
    const purse = String(Wallet.coins()), pw = scene.measureText(purse).width + 17, px = (s.keys > 0 ? 266 : 317) - pw;
    panel(scene, px, 2, pw, 13); coinArt(scene, px + 7, 8.5, 0); label(scene, purse, px + 13, 11, '#ffe36e', 'left');
    if (s.keys > 0) { panel(scene, 270, 2, 47, 13); keyArt(scene, 281, 8.5); label(scene, 'x ' + s.keys, 297, 11, '#fffbe0', 'left'); }
    if (awake(rt.boss)) {
      const bo = rt.boss, w = Math.max(scene.measureText(bo.name).width + bo.max * 10 + 16, 70), x = 160 - w / 2;
      panel(scene, x, 2, w, 13, bo.state === 'stun' ? '#ffe36e' : '#e0605c');
      label(scene, bo.name, x + 6, 11, bo.state === 'stun' ? '#ffe36e' : '#ffb0a8', 'left');
      for (let i = 0; i < bo.max; i++) heart(x + w - 8 - (bo.max - 1 - i) * 10, 8.3, i < bo.hp);
    }
    if (mode === 'play') drawBottom();
    scene.font = UI_FONT(7.5);
    if (mode === 'talk') {
      panel(scene, 8, 112, 304, 63);
      // who is talking, drawn large beside their words
      pill(scene, 13, 117, 46, 53, 4, TRIM); pill(scene, 14, 118, 44, 51, 3.4, '#5a7fb4');
      oval(scene, 36, 160, 20, 8, '#4f8f5a');
      scene.save(); scene.translate(36, 166); scene.scale(1.8, 1.8); portrait(talkNpc)(scene, 0, 0); scene.restore();
      scene.font = UI_FONT(8, true); label(scene, talkNpc.name, 65, 124, '#ffe36e', 'left');
      scene.font = UI_FONT(7.5);
      wrap(talk.lines[line], 240).forEach((t, i) => label(scene, t, 65, 136 + i * 9.6, '#fffbe0', 'left'));
      scene.font = UI_FONT(6.5, true);
      label(scene, 'press ACTION: ' + (line < talk.lines.length - 1 ? 'next \u25b6' : 'got it!'), 304, 170, f % 40 < 20 ? '#ffe36e' : '#c0a850', 'right');
    }
    if (mode === 'complete') {
      scene.fillStyle = 'rgba(8,10,30,0.7)'; scene.fillRect(0, -VIEW.top, 320, VIEW.h);
      glow(scene, 160, 50, 120, '255,200,80', 0.3); confetti(); panel(scene, 40, 30, 240, 128);
      scene.font = UI_FONT(12, true); centered('Stage ' + stageId + ' complete!', 50, '#ffe36e');
      scene.font = UI_FONT(9); centered(stage.name, 66);
      let y = 86;
      for (const t of s.gotTools) { centered('You got: ' + ({ net: 'the fishing net', shovel: 'the shovel', lantern: 'the lantern', hook: 'the grappling hook', hammer: 'the Fire and Ice Hammer', boots: 'the lava boots', launcher: 'the snowball launcher', mirror: 'the Sun Mirror' }[t] || t) + '!', y, '#9dffb0'); y += 12; }
      for (const id of s.gotItems) { centered('Found: ' + Chapter1.COLLECTIBLES[id].name, y, '#ffd34d'); y += 12; }
      if (doneT > 60) { scene.font = UI_FONT(8, true); centered(testRun ? 'Press ACTION to go back to the menu' : 'Press ACTION to go on', 150, '#ffe36e'); }
    }
    if (mode === 'finish') {
      scene.fillStyle = 'rgba(8,10,30,0.76)'; scene.fillRect(0, -VIEW.top, 320, VIEW.h);
      glow(scene, 160, 44, 140, '255,200,80', 0.35); confetti(); panel(scene, 20, 24, 280, 140);
      const fin = stage.finale;
      scene.font = UI_FONT(12, true); centered(fin ? fin.title : 'Chapter One complete!', 44, '#ffe36e');
      scene.font = UI_FONT(8.5);
      if (fin) fin.lines.forEach((t, i) => centered(t, 64 + i * 12));
      else {
      centered('The village is open again. The bridges are fixed,', 64);
      centered('the Baker has her flour, and the Fishmonger', 76);
      centered('has his cart back. Thank you, heroes!', 88);
      }
      centered('Collectibles found: ' + s.inv.collectibles.length + ' of ' + Object.keys(Chapter1.COLLECTIBLES).length, 108, '#ffd34d');
      centered('Made by Dad and [son\'s name]', 126);
      if (doneT > 60) { scene.font = UI_FONT(8, true); centered(testRun ? 'Press ACTION to go back to the menu' : 'Press ACTION for the menu', 152, '#ffe36e'); }
    }
    scene.font = UI_FONT(8);
    if (paused) PauseMenu.draw(scene, pauseInfo());
    if (titleT > 0 && mode === 'play' && !paused) {
      const a = Math.max(0, Math.min(1, titleT / 30, (170 - titleT) / 20));
      scene.globalAlpha = a; panel(scene, 60, -13, 200, 30);                 // over the goal strip and back wall only
      scene.font = UI_FONT(7, true); centered('\u2726 ' + titleText[0] + ' \u2726', -3, '#ffd34d');
      scene.font = UI_FONT(11, true); centered(titleText[1], 11, '#fffbe0');
      scene.font = UI_FONT(8); scene.globalAlpha = 1;
    }
    if (fade > 0 && !paused) {                                         // a new room opens up in a widening circle
      const r = (1 - fade / 24) * 200;
      scene.fillStyle = '#070a18'; scene.beginPath(); scene.rect(0, -VIEW.top, 320, VIEW.h); scene.arc(160, 90, Math.max(0.1, r), 0, Math.PI * 2, true); scene.fill();
    }
    scene.restore();
  }
  const portrait = n => {
    if (n.kind === 'snowman') return (ctx, x, y) => snowmanArt(ctx, x, y, n.look, !!(n.wants && s.flags[n.id]) || (n.id === 'pim' && !!s.flags.pimDone), f);
    if (n.kind === 'reindeer') return (ctx, x, y) => reindeerArt(ctx, x, y, 1, 0);
    if (n.kind === 'pharaoh') return (ctx, x, y) => pharaohArt(ctx, x, y, f, false, 0, false);
    if (n.kind === 'beetle' || n.kind === 'mews' || n.kind === 'zizi' || n.kind === 'tuk') return (ctx, x, y) => desertArt(ctx, n.kind, x, y, f);
    if (n.kind === 'yeti') return (ctx, x, y) => yetiArt(ctx, x, y, f);
    return FOLK[n.kind] ? folk(n.kind) : n.kind === 'baker' ? baker : fishmonger;
  };
  function heart(x, y, full) {
    const c = full ? '#ff5a64' : '#4a4460';
    oval(scene, x - 1.7, y - 1, 2.2, 2.2, c); oval(scene, x + 1.7, y - 1, 2.2, 2.2, c); poly(scene, [[x - 3.7, y - 0.4], [x + 3.7, y - 0.4], [x, y + 3.6]], c);
  }

  // Each start gets its own loop, so a quick stop and start can never leave two loops running.
  let gen = 0;
  function startLoop() {
    const mine = ++gen;
    const tick = t => {
      if (!running || mine !== gen) return;
      acc += Math.min(100, t - lastT); lastT = t;
      while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
      render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return {
    hooks,
    // inv: what the family already owns ({tools, helped, collectibles}). fromCheckpoint starts in the stage's checkpoint room.
    start(id, fromCheckpoint, test, inv) {
      stageId = id; stage = Chapter1.stages[id]; testRun = !!test; applyControls(); KEYS = {}; paused = false; mode = 'play'; f = 0; particles = []; toastT = 0; doneT = 0; tugAt = { dad: -999, son: -999 };
      s = { flags: Object.assign({}, fromCheckpoint && stage.cpFlags), inv: { tools: (inv && inv.tools || []).slice(), helped: (inv && inv.helped || []).slice(), collectibles: (inv && inv.collectibles || []).slice(), quests: (inv && inv.quests || []).slice(), chests: (inv && inv.chests || []).slice(), scarabs: (inv && inv.scarabs || []).slice() }, gotTools: [], gotItems: [], gateOpen: {}, ammo: 0, hands: { dad: null, son: null }, planks: 0, carry: false, water: false, hammer: 'fire', keys: 0, completePending: false, took: {} };
      enterRoom(fromCheckpoint && stage.checkpoint ? stage.rooms[stage.checkpoint] : stage.rooms[stage.start], false);
      titleT = 170; titleText = ['STAGE ' + id, stage.name];
      running = true; acc = 0; lastT = performance.now();
      startLoop();
    },
    stop() { running = false; },
    _debug: {
      step(n) { for (let i = 0; i < n; i++) update(); render(); },
      state: () => ({ stage: stageId, room: room.id, mode, flags: Object.assign({}, s.flags), gateOpen: Object.assign({}, s.gateOpen), hammer: s.hammer, water: s.water, ammo: s.ammo, hands: Object.assign({}, s.hands), inv: JSON.parse(JSON.stringify(s.inv)), planks: s.planks, carry: s.carry, dad: [dadP.x, dadP.y], son: [sonP.x, sonP.y], rock: rt.rock && [rt.rock.x, rt.rock.y], toast, coins: rt.coins.map(q => [q.x, q.y]), enemies: rt.enemies.map(e => ({ id: e.id, state: e.state, x: e.x, y: e.y })), zip: players.map(p => !!p.zip), paused, menu: PauseMenu.state(), keys: s.keys, blocks: rt.blocks.map(b => [b.x, b.y]), grab: players.map(p => !!p.grab), boss: rt.boss && { dome: !!rt.boss.dome, state: rt.boss.state, hp: rt.boss.hp, x: rt.boss.x, y: rt.boss.y, stunT: rt.boss.stunT, tt: rt.boss.tt }, sw: players.map(p => !!p.sw) }),
      room(id) { enterRoom(stage.rooms[id], true); },
      blocked: (who, x, y) => solidsAt({ x: x - 4, y: y - 6, w: 8, h: 6 }, who),
      killEnemies() { for (const e of rt.enemies) e.state = 'dead'; },
      bossPut(x, y) { rt.boss.x = x; rt.boss.y = y; },
      key(code) { onKeyDown({ code, repeat: false, preventDefault() {} }); onKeyUp({ code }); },
      hold(code, on) { KEYS[code] = on; },
      put(who, x, y) { const p = who === 'dad' ? dadP : sonP; p.x = x; p.y = y; },
      tile(who, c, r) { const p = who === 'dad' ? dadP : sonP; p.x = tileCx(c); p.y = OY + r * T + 11; },
      crate(i) { const c = ents('crate')[i], q = crateXY(c); return q; },
    },
  };
})();
