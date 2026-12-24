// The pause menu: keep playing, map, inventory, collectibles, main menu.
// Drawn on the game canvas and driven by either player's keys, so no mouse is needed.
// The adventure and the raft run both use it.
const PauseMenu = (() => {
  const ITEMS = [['resume', 'Keep playing'], ['map', 'Map'], ['inventory', 'Inventory'], ['collectibles', 'Collectibles'], ['settings', 'Sound and keys'], ['quit', 'Main menu']];
  const SETTINGS = ['music', 'sounds', 'swap'];
  const UP = ['KeyW', 'ArrowUp'], DOWN = ['KeyS', 'ArrowDown'], PICK = ['KeyE', 'ShiftRight', 'Slash', 'Enter'], BACK = ['Escape', 'KeyP'];
  const TOOLS = {
    sword: "Dad's sword: swipes slimes and bosses",
    stick: "Son's stick: bonks things to sleep",
    net: 'Fishing net: scoops floating crates',
    shovel: 'Shovel (Son): digs sparkly mounds',
    lantern: 'Lantern: lights up dark caves',
    hook: 'Grappling hook (Son): ropes across gaps',
    hammer: 'Fire and Ice Hammer (Dad): smash, melt, freeze',
    boots: 'Lava boots: walk across cooled lava',
  };

  let page = 'menu', sel = 0, direct = false, item = 0;
  // start = 'menu' from Esc, or 'map' when M is pressed during play (then closing it goes straight back to the game).
  function open(start) { page = start || 'menu'; direct = page !== 'menu'; sel = 0; item = 0; }
  const toMenuPage = () => { if (direct) return 'resume'; page = 'menu'; return null; };

  // Returns 'resume', 'quit' or null (stay paused).
  function key(code) {
    const items = typeof Chapter1 !== 'undefined' ? Object.keys(Chapter1.COLLECTIBLES).length : 0;
    if (page === 'menu') {
      if (BACK.includes(code)) return 'resume';
      if (code === 'KeyM') { page = 'map'; return null; }
      if (UP.includes(code)) sel = (sel + ITEMS.length - 1) % ITEMS.length;
      else if (DOWN.includes(code)) sel = (sel + 1) % ITEMS.length;
      else if (PICK.includes(code)) {
        const id = ITEMS[sel][0];
        if (id === 'resume' || id === 'quit') return id;
        page = id; item = 0;
      }
      return null;
    }
    if (page === 'settings') {
      if (UP.includes(code)) item = (item + SETTINGS.length - 1) % SETTINGS.length;
      else if (DOWN.includes(code)) item = (item + 1) % SETTINGS.length;
      else if (PICK.includes(code)) Options.flip(SETTINGS[item]);
      else if (BACK.includes(code)) return toMenuPage();
      return null;
    }
    if (page === 'collectibles' && items) {
      if (UP.includes(code)) { item = (item + items - 1) % items; return null; }
      if (DOWN.includes(code)) { item = (item + 1) % items; return null; }
    }
    if (BACK.includes(code) || PICK.includes(code) || (code === 'KeyM' && page === 'map')) return toMenuPage();
    return null;
  }

  // info: { goal, extra, map: {...for GameMap}, tools: [], keys, collectibles: [] }
  function draw(ctx, info) {
    const text = (t, x, y, color, align) => { ctx.fillStyle = color || '#fffbe0'; ctx.textAlign = align || 'center'; ctx.fillText(t, x, y); ctx.textAlign = 'left'; };
    if (page === 'map') {
      GameMap.draw(ctx, info.map);
      ctx.font = '7px monospace'; text(direct ? 'M or Esc: back to the game' : 'Esc: back', 6, 175, '#5a3a1a', 'left'); ctx.font = '8px monospace';
      return;
    }
    ctx.fillStyle = '#12162c'; ctx.fillRect(0, 0, 320, 180);
    ctx.font = '12px monospace';
    if (page === 'menu') {
      text('PAUSED', 160, 24);
      ctx.font = '9px monospace';
      ITEMS.forEach(([, label], i) => {
        const y = 44 + i * 14;
        if (i === sel) { ctx.fillStyle = '#ffe36e'; ctx.fillRect(100, y - 9, 120, 13); }
        text(label, 160, y, i === sel ? '#2b1d14' : '#fffbe0');
      });
      ctx.font = '8px monospace';
      if (info.goal) text(info.goal, 160, 132, '#ffe36e');
      if (info.extra) text(info.extra, 160, 145, '#c6a8ff');
      text('Up / down to choose, ACTION to pick, Esc to go back', 160, 170, '#a8a8c0');
    } else if (page === 'settings') {
      text('Sound and keys', 160, 24);
      ctx.font = '8px monospace';
      const o = Options.read();
      const rows = ['Music: ' + (o.music ? 'on' : 'off'), 'Sound effects: ' + (o.sounds ? 'on' : 'off'),
        'Keyboard: Dad ' + Options.controls('dad').label + ', Son ' + Options.controls('son').label];
      rows.forEach((label, i) => {
        const y = 60 + i * 18;
        if (i === item) { ctx.fillStyle = '#ffe36e'; ctx.fillRect(40, y - 9, 240, 13); }
        text(label, 160, y, i === item ? '#2b1d14' : '#fffbe0');
      });
      text('ACTION: change it   Esc: back', 160, 170, '#a8a8c0');
    } else if (page === 'inventory') {
      text('Inventory', 160, 24);
      ctx.font = '8px monospace';
      const have = ['sword', 'stick'].concat(['net', 'shovel', 'lantern', 'hook', 'hammer', 'boots'].filter(t => (info.tools || []).includes(t)));
      have.forEach((t, i) => text(TOOLS[t], 30, 44 + i * 13, '#fffbe0', 'left'));
      if (info.keys > 0) text('Keys: ' + info.keys, 30, 44 + have.length * 13, '#ffd34d', 'left');
      text('ACTION or Esc: back', 160, 170, '#a8a8c0');
    } else {
      const ids = Object.keys(Chapter1.COLLECTIBLES), found = info.collectibles || [];
      text('Collectibles ' + ids.filter(id => found.includes(id)).length + ' of ' + ids.length, 160, 18);
      ctx.font = '8px monospace';
      const half = Math.ceil(ids.length / 2);                           // two columns
      ctx.font = '7px monospace';
      ids.forEach((id, i) => {
        const x = i < half ? 82 : 238, y = 34 + (i % half) * 13, has = found.includes(id);
        if (i === item) { ctx.fillStyle = 'rgba(255,227,110,0.25)'; ctx.fillRect(x - 78, y - 8, 156, 11); }
        text(has ? Chapter1.COLLECTIBLES[id].name : '???', x, y, has ? '#9dffb0' : '#8a8aa0');
      });
      const sel2 = ids[item];
      ctx.font = '7px monospace';
      const words = (found.includes(sel2) ? Chapter1.COLLECTIBLES[sel2].text : 'Not found yet. Keep exploring!').split(' ');
      let line = '', y = 150;
      for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > 300 && line) { text(line, 160, y); y += 9; line = w; } else line = t; }
      text(line, 160, y);
      text('Up / down to look, ACTION or Esc: back', 160, 175, '#a8a8c0');
      ctx.font = '8px monospace';
    }
  }
  return { ITEMS, open, key, draw, state: () => ({ page, sel, item }) };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PauseMenu;
