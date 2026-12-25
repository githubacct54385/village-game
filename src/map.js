// The map: a hand-drawn style picture of the village with the eight stages on it.
// Drawn into any 320x180 canvas (in the game when you press M, and on the menu).
const GameMap = (() => {
  // Where each stage sits on the map.
  const NODES = {
    1: { x: 34, y: 128 }, 2: { x: 72, y: 94 }, 3: { x: 112, y: 122 }, 4: { x: 146, y: 84 },
    5: { x: 182, y: 108 }, 6: { x: 214, y: 70 }, 7: { x: 246, y: 104 }, 8: { x: 284, y: 60 },
    // Chapter Two: up the mountain
    14: { x: 40, y: 112 }, 15: { x: 86, y: 76 }, 16: { x: 134, y: 112 }, 17: { x: 184, y: 68 }, 18: { x: 232, y: 92 }, 19: { x: 278, y: 120 },
    20: { x: 30, y: 122 }, 21: { x: 62, y: 92 }, 22: { x: 96, y: 118 }, 23: { x: 128, y: 86 }, 24: { x: 160, y: 118 }, 25: { x: 192, y: 84 }, 26: { x: 224, y: 116 }, 27: { x: 250, y: 68 }, 28: { x: 290, y: 108 },
    9: { x: 46, y: 122 }, 10: { x: 100, y: 100 }, 11: { x: 154, y: 112 }, 12: { x: 196, y: 60 }, 13: { x: 268, y: 116 },
  };
  const ids = Object.keys(NODES).map(Number);

  // state: { done: [stage ids], current: stage id, quest: true while the side quest is open, treasure: [stage ids with a chest to open], got, total }
  function draw(ctx, state) {
    const done = new Set(state.done || []);
    const chapter = state.current > 19 ? 4 : state.current > 13 ? 3 : state.current > 8 ? 2 : 1;   // each chapter has its own page
    const up = chapter === 2, cold = chapter === 3, dry = chapter === 4;
    const rnd = i => Scenery.noise(i, up ? 7 : 3);
    // old paper
    ctx.fillStyle = cold ? '#e4eef6' : '#e9d8a6'; ctx.fillRect(0, 0, 320, 180);
    for (let i = 0; i < 46; i++) oval(ctx, rnd(i) * 320, rnd(i + 60) * 180, 8 + rnd(i + 120) * 26, 5 + rnd(i + 180) * 12, i % 2 ? 'rgba(255,246,210,0.3)' : 'rgba(176,138,76,0.12)');
    if (up) {
      poly(ctx, [[14, 135], [110, 66], [138, 80], [186, 28], [208, 28], [262, 92], [308, 135]], '#8d6a58');
      poly(ctx, [[186, 28], [208, 28], [262, 92], [308, 135], [214, 135]], '#755346');
      poly(ctx, [[185, 29], [209, 29], [214, 41], [209, 38], [208, 56], [203, 40], [197, 62], [193, 39], [186, 48]], '#ee6a2c');
      glow(ctx, 197, 30, 34, '255,120,40', 0.7);
      for (let i = 0; i < 4; i++) oval(ctx, 196 + i * 7, 22 - i * 4, 6 + i * 1.8, 4 + i, 'rgba(120,108,104,' + (0.55 - i * 0.1).toFixed(2) + ')');
    } else if (cold) {
      oval(ctx, 134, 112, 44, 20, '#9cc8e8'); oval(ctx, 130, 108, 30, 11, '#c4e2f4');
      for (const [x, c] of [[60, '#7cf0b0'], [130, '#8fd8ff'], [200, '#c8a0ff'], [260, '#7cf0b0']]) glow(ctx, x, 34, 46, c === '#7cf0b0' ? '80,230,150' : c === '#8fd8ff' ? '90,190,255' : '170,120,255', 0.35);
    } else if (dry) {
      for (let i = 0; i < 14; i++) oval(ctx, rnd(i + 500) * 320, 40 + rnd(i + 540) * 100, 30, 6, 'rgba(214,160,70,0.28)');
      poly(ctx, [[214, 74], [250, 30], [286, 74]], '#d8a850'); poly(ctx, [[250, 30], [286, 74], [258, 74]], '#b08030');
    } else {
      // the river winds from the left edge to the right
      const river = (w, c, dy) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let x = -4; x <= 324; x += 4) ctx[x < 0 ? 'moveTo' : 'lineTo'](x, 105 + Math.sin(x / 38) * 22 + (dy || 0)); ctx.stroke(); };
      river(14, '#c9b276'); river(11, '#5ba6d8'); river(5, '#79c0e8'); river(0.8, '#eaf8ff', -2);
    }
    // little trees and houses, keeping clear of the road
    for (let i = 0; i < 60; i++) {
      const x = 10 + rnd(i + 300) * 300, y = 32 + rnd(i + 400) * 96;
      if (Object.values(NODES).some(n => Math.hypot(n.x - x, n.y - y) < 22) || (!up && Math.abs(y - 105 - Math.sin(x / 38) * 22) < 13)) continue;
      oval(ctx, x + 1, y + 3.5, 4.5, 1.6, 'rgba(90,60,20,0.2)');
      if (up) { poly(ctx, [[x - 4, y + 3], [x, y - 4], [x + 4, y + 3]], '#6d4c3e'); poly(ctx, [[x, y - 4], [x + 4, y + 3], [x + 1, y + 3]], '#543a30'); }
      else if (dry) { oval(ctx, x, y + 1, 4, 2.4, '#c89850'); }
      else if (cold) { poly(ctx, [[x - 4, y + 3], [x, y - 5], [x + 4, y + 3]], '#4f8a7a'); poly(ctx, [[x - 1.8, y - 1.5], [x, y - 5], [x + 1.8, y - 1.5]], '#ffffff'); }
      else if (i % 9 === 0) { ctx.fillStyle = '#f4ead0'; ctx.fillRect(x - 3, y - 2, 6, 5); poly(ctx, [[x - 4.5, y - 1.5], [x, y - 6], [x + 4.5, y - 1.5]], '#b4533c'); ctx.fillStyle = '#6a4424'; ctx.fillRect(x - 0.8, y + 0.5, 1.6, 2.5); }
      else { ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 0.6, y, 1.2, 3); oval(ctx, x, y - 1.5, 3.6, 3.4, '#4f8a46'); oval(ctx, x - 0.9, y - 2.4, 2, 1.8, '#7cb45c'); }
    }
    // the frame
    ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 316, 176);
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 0.8; ctx.strokeRect(6, 6, 308, 168);
    const page = ids.filter(id => (id > 19 ? 4 : id > 13 ? 3 : id > 8 ? 2 : 1) === chapter);
    // the road between stages
    for (let k = 0; k < page.length - 1; k++) {
      const a = NODES[page[k]], b = NODES[page[k + 1]], n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
      for (let i = 1; i < n; i++) oval(ctx, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, 1.4, 1.4, '#7a5424');
    }
    pill(ctx, 70, 9, 180, 16, 6, 'rgba(255,246,215,0.92)'); pill(ctx, 60, 139, 200, 32, 6, 'rgba(255,246,215,0.88)');
    ctx.font = UI_FONT(8, true); ctx.textAlign = 'center';
    for (const id of page) {
      const n = NODES[id], cur = id === state.current, ok = done.has(id);
      ctx.fillStyle = '#2b1d14'; ctx.beginPath(); ctx.arc(n.x, n.y, 9, 0, 6.3); ctx.fill();
      ctx.fillStyle = cur ? '#ffd34d' : ok ? '#7cd77c' : '#b8b2a0'; ctx.beginPath(); ctx.arc(n.x, n.y, 7.5, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#2b1d14'; ctx.fillText(String(id), n.x, n.y + 3);
      if (cur) { ctx.fillStyle = '#e0484a'; ctx.fillRect(n.x - 1, n.y - 21, 3, 6); ctx.fillRect(n.x - 3, n.y - 16, 7, 2); ctx.fillRect(n.x - 2, n.y - 14, 5, 2); }
    }
    for (const id of state.treasure || []) if (page.includes(id)) {     // a little chest marks hidden treasure
      const n = NODES[id];
      ctx.fillStyle = '#2b1d14'; ctx.fillRect(n.x - 16, n.y + 3, 10, 8);
      ctx.fillStyle = '#9a6234'; ctx.fillRect(n.x - 15, n.y + 4, 8, 6);
      ctx.fillStyle = '#f0c53c'; ctx.fillRect(n.x - 15, n.y + 6, 8, 1.4); ctx.fillRect(n.x - 12, n.y + 5.5, 2, 2.5);
    }
    if (state.quest) {                                                // a "?" marks the side quest
      const n = NODES[8];
      ctx.fillStyle = '#6a3ab0'; ctx.fillRect(n.x + 8, n.y - 16, 9, 11);
      ctx.fillStyle = '#ffffff'; ctx.fillText('?', n.x + 12, n.y - 7);
    }
    ctx.fillStyle = '#2b1d14'; ctx.font = UI_FONT(10, true); ctx.fillText(dry ? 'Map of the Great Dunes' : cold ? 'Map of the Frozen Tundra' : up ? 'Map of Cinder Mountain' : 'Map of the Village', 160, 20);
    ctx.font = UI_FONT(7.5);
    const info = (typeof Stages !== 'undefined' && Stages.byId(state.current)) || { name: '' };
    ctx.fillText('You are here: Stage ' + state.current + ', ' + info.name, 160, 148);
    ctx.fillText('Green = done   Gold = here' + (state.quest ? '   ? = side quest' : '') + ((state.treasure || []).some(id => page.includes(id)) ? '   Chest = treasure' : ''), 160, 157.5);
    if (state.total) ctx.fillText('Collectibles: ' + state.got + ' of ' + state.total, 160, 167);
    ctx.textAlign = 'left';
  }
  return { NODES, draw };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GameMap;
