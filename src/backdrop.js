// The moving picture behind the menus: dusk over the village, the river, and the mountain far away.
(() => {
  const canvas = document.getElementById('backdrop'), overlay = document.getElementById('overlay');
  if (!canvas) return;
  const ctx = hiRes(canvas), n = Scenery.noise;
  const hill = (base, amp, wave, shift, color) => {
    const pts = [[0, 180]];
    for (let x = 0; x <= 320; x += 8) pts.push([x, base + Math.sin((x + shift) / wave) * amp]);
    pts.push([320, 180]); poly(ctx, pts, color);
  };
  function draw(f) {
    const sky = ctx.createLinearGradient(0, 0, 0, 130);
    sky.addColorStop(0, '#1d2455'); sky.addColorStop(0.5, '#59508f'); sky.addColorStop(0.8, '#d9777c'); sky.addColorStop(1, '#ffc27a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 180);
    for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(f / 30 + i * 2.1); ctx.fillStyle = '#fff8d8'; ctx.fillRect(n(i, 1) * 320, n(i, 2) * 60, 0.8, 0.8); }
    ctx.globalAlpha = 1;
    glow(ctx, 60, 112, 70, '255,190,110', 0.8); oval(ctx, 60, 112, 13, 13, '#ffe3a0');
    for (let i = 0; i < 4; i++) { const x = (f * (0.05 + i * 0.018) + i * 97) % 400 - 40, y = 26 + i * 17; for (const [dx, dy, r] of [[0, 0, 16], [14, -4, 12], [-15, 2, 11], [28, 1, 9]]) oval(ctx, x + dx, y + dy, r, r * 0.42, 'rgba(255,196,190,0.28)'); }
    // the volcano
    poly(ctx, [[176, 132], [246, 52], [262, 52], [320, 116], [320, 132]], '#4a3660');
    poly(ctx, [[262, 52], [320, 116], [320, 132], [268, 132]], '#3d2c52');
    glow(ctx, 254, 52, 34, '255,120,40', 0.55 + 0.15 * Math.sin(f / 22));
    poly(ctx, [[245, 53], [263, 53], [268, 61], [262, 59], [260, 74], [255, 60], [250, 80], [247, 60], [240, 58]], '#ff8a34');
    for (let i = 0; i < 6; i++) { const u = (f * 0.12 + i * 11) % 66; oval(ctx, 254 + u * 0.45 + Math.sin(f / 30 + i) * 2, 48 - u * 0.62, 4 + u * 0.16, 3 + u * 0.11, 'rgba(90,70,110,' + (0.6 - u / 115).toFixed(2) + ')'); }
    hill(116, 10, 38, 0, '#3f5a6e'); hill(130, 8, 29, 90, '#35604f');
    // village houses with warm windows
    for (const [x, y, w] of [[92, 134, 18], [116, 130, 15], [214, 135, 17]]) {
      ctx.fillStyle = '#e9d2a8'; ctx.fillRect(x, y - 11, w, 12); poly(ctx, [[x - 3, y - 10], [x + w / 2, y - 21], [x + w + 3, y - 10]], '#8a3f3c');
      for (const wx of [x + 3, x + w - 6]) { glow(ctx, wx + 1.5, y - 5, 9, '255,200,90', 0.6); ctx.fillStyle = '#ffdc70'; ctx.fillRect(wx, y - 7, 3, 4); }
    }
    hill(142, 5, 23, 10, '#2f6b46');
    // the river
    poly(ctx, [[126, 180], [150, 142], [168, 141], [214, 180]], '#3f7fbe');
    poly(ctx, [[148, 180], [155, 143], [162, 143], [188, 180]], 'rgba(255,190,150,0.3)');
    for (let i = 0; i < 9; i++) { const u = (f * 0.25 + i * 13) % 38; ctx.fillStyle = 'rgba(235,248,255,0.6)'; ctx.fillRect(152 + (n(i, 7) - 0.5) * (10 + u * 1.6) + u * 0.4, 142 + u, 3 + u * 0.12, 0.8); }
    for (const [x, y] of [[8, 160], [30, 148], [290, 152], [312, 166], [270, 147]]) {
      pill(ctx, x - 2, y - 8, 4, 12, 1, '#4a2e18');
      for (const [dx, dy, r] of [[-6, -10, 8], [6, -10, 8], [0, -17, 10], [0, -25, 6]]) { oval(ctx, x + dx + Math.sin(f / 45 + x) * 0.6, y + dy, r, r * 0.9, '#1f4a35'); oval(ctx, x + dx - 1.5, y + dy - 2, r * 0.6, r * 0.5, '#2f6a45'); }
    }
    // Dad and Son at the bottom corner, looking out
    ctx.save(); ctx.translate(34, 176); ctx.scale(1.7, 1.7); dad(ctx, 0, 0, { t: f }); son(ctx, 14, 0, { t: f }); ctx.restore();
    ctx.save(); ctx.translate(288, 177); ctx.scale(1.6, 1.6); slimeArt(ctx, 0, 0, f, ['#c8f8b0', '#5fcf6a', '#2f8f45', OUT]); ctx.restore();
    for (let i = 0; i < 16; i++) {                                       // fireflies
      const x = n(i, 11) * 320 + Math.sin(f / 50 + i) * 12, y = 118 + n(i, 12) * 58 + Math.cos(f / 41 + i * 2) * 6;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(f / 18 + i * 3); glow(ctx, x, y, 5, '220,255,120', 0.9); oval(ctx, x, y, 0.6, 0.6, '#f4ffb0'); ctx.globalAlpha = 1;
    }
  }
  let last = 0, f = 0;
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = t => {
    requestAnimationFrame(tick);
    if (overlay.hidden || t - last < 32) return;                        // rest while the game is being played
    f += still ? 0 : Math.min(6, Math.round((t - last) / 16.7)); last = t;
    draw(f);
  };
  draw(0); requestAnimationFrame(tick);
})();
