// The map: a hand-drawn style picture of the village with the eight stages on it.
// Drawn into any 320x180 canvas (in the game when you press M, and on the menu).
const GameMap = (() => {
  // Where each stage sits on the map.
  const NODES = {
    1: { x: 34, y: 128 }, 2: { x: 72, y: 94 }, 3: { x: 112, y: 122 }, 4: { x: 146, y: 84 },
    5: { x: 182, y: 108 }, 6: { x: 214, y: 70 }, 7: { x: 246, y: 104 }, 8: { x: 284, y: 60 },
  };
  const ids = Object.keys(NODES).map(Number);

  // state: { done: [stage ids], current: stage id, quest: true while the side quest is open, got, total }
  function draw(ctx, state) {
    const done = new Set(state.done || []);
    ctx.fillStyle = '#e8d9a8'; ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = '#d4c08a'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 53) % 320, (i * 37) % 180, 2, 1);
    ctx.fillStyle = '#8a6a34'; ctx.fillRect(0, 0, 320, 3); ctx.fillRect(0, 177, 320, 3); ctx.fillRect(0, 0, 3, 180); ctx.fillRect(317, 0, 3, 180);
    // the river winds from the left edge to the right
    ctx.fillStyle = '#7fb8e0';
    for (let x = 0; x < 320; x += 2) ctx.fillRect(x, Math.round(100 + Math.sin(x / 38) * 22), 3, 10);
    // the road between stages
    ctx.fillStyle = '#a07a44';
    for (let k = 0; k < ids.length - 1; k++) {
      const a = NODES[ids[k]], b = NODES[ids[k + 1]], n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
      for (let i = 0; i <= n; i += 2) ctx.fillRect(Math.round(a.x + (b.x - a.x) * i / n), Math.round(a.y + (b.y - a.y) * i / n), 2, 2);
    }
    ctx.font = '8px monospace'; ctx.textAlign = 'center';
    for (const id of ids) {
      const n = NODES[id], cur = id === state.current, ok = done.has(id);
      ctx.fillStyle = '#2b1d14'; ctx.beginPath(); ctx.arc(n.x, n.y, 9, 0, 6.3); ctx.fill();
      ctx.fillStyle = cur ? '#ffd34d' : ok ? '#7cd77c' : '#b8b2a0'; ctx.beginPath(); ctx.arc(n.x, n.y, 7.5, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#2b1d14'; ctx.fillText(String(id), n.x, n.y + 3);
      if (cur) { ctx.fillStyle = '#e0484a'; ctx.fillRect(n.x - 1, n.y - 21, 3, 6); ctx.fillRect(n.x - 3, n.y - 16, 7, 2); ctx.fillRect(n.x - 2, n.y - 14, 5, 2); }
    }
    if (state.quest) {                                                // a "?" marks the side quest
      const n = NODES[8];
      ctx.fillStyle = '#6a3ab0'; ctx.fillRect(n.x + 8, n.y - 16, 9, 11);
      ctx.fillStyle = '#ffffff'; ctx.fillText('?', n.x + 12, n.y - 7);
    }
    ctx.fillStyle = '#2b1d14'; ctx.font = '12px monospace'; ctx.fillText('Map of the Village', 160, 20);
    ctx.font = '8px monospace';
    const info = (typeof Stages !== 'undefined' && Stages.byId(state.current)) || { name: '' };
    ctx.fillText('You are here: Stage ' + state.current + ', ' + info.name, 160, 137);
    ctx.fillText('Green = done   Gold = here' + (state.quest ? '   ? = side quest' : ''), 160, 149);
    if (state.total) ctx.fillText('Collectibles: ' + state.got + ' of ' + state.total, 160, 161);
    ctx.textAlign = 'left';
  }
  return { NODES, draw };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GameMap;
