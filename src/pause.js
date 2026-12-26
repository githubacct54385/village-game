// The pause menu: keep playing, map, inventory, collectibles, main menu.
// Drawn on the game canvas and driven by either player's keys, so no mouse is needed.
// The adventure and the raft run both use it.
const PauseMenu = (() => {
  const ITEMS = [['resume', 'Keep playing'], ['map', 'Map'], ['inventory', 'Inventory'], ['collectibles', 'Collectibles'], ['shop', 'Silly shop'], ['settings', 'Sound and keys'], ['quit', 'Main menu']];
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
    launcher: 'Snowball launcher (Son): scoop, then throw',
    mirror: 'Sun Mirror (Son): bends sunbeams',
  };

  // A "Clues" row appears once a stage has handed out clues to remember.
  let page = 'menu', sel = 0, direct = false, item = 0, ticks = 0, clues = [];
  const rows = () => clues.length ? ITEMS.slice(0, 1).concat([['clues', 'Clues']], ITEMS.slice(1)) : ITEMS;
  // start = 'menu' from Esc, or 'map' when M is pressed during play (then closing it goes straight back to the game).
  function open(start) { page = start || 'menu'; clues = []; direct = page !== 'menu'; sel = 0; item = 0; if (page === 'shop') Shop.open(); }
  const toMenuPage = () => { if (direct) return 'resume'; page = 'menu'; return null; };

  // Returns 'resume', 'quit' or null (stay paused).
  function key(code) {
    const items = typeof Chapter1 !== 'undefined' ? Object.keys(Chapter1.COLLECTIBLES).length : 0;
    if (page === 'menu') {
      if (BACK.includes(code)) return 'resume';
      if (code === 'KeyM') { page = 'map'; return null; }
      if (UP.includes(code)) sel = (sel + rows().length - 1) % rows().length;
      else if (DOWN.includes(code)) sel = (sel + 1) % rows().length;
      else if (PICK.includes(code)) {
        const id = rows()[sel][0];
        if (id === 'resume' || id === 'quit') return id;
        page = id; item = 0;
        if (id === 'shop') Shop.open();
      }
      return null;
    }
    if (page === 'shop') return Shop.key(code) ? toMenuPage() : null;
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
      ctx.font = UI_FONT(6.5, true); text(direct ? 'M or Esc: back to the game' : 'Esc: back', 8, 173, '#5a3a1a', 'left'); ctx.font = UI_FONT(8);
      return;
    }
    ticks++; clues = info.clues || [];
    const bg = ctx.createLinearGradient(0, 0, 0, 180);
    bg.addColorStop(0, '#1a2148'); bg.addColorStop(1, '#0d1024');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 320, 190);          // down over the message strip too
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % 316 + 2, (i * 53) % 176 + 2, i % 3 ? 0.6 : 1.1, i % 3 ? 0.6 : 1.1);
    const title = t => { panel(ctx, 92, 6, 136, 19); ctx.font = UI_FONT(11, true); text(t, 160, 19.6, '#ffe36e'); };
    const row = (y, x, w, on) => { pill(ctx, x, y - 9, w, 13, 6, on ? '#ffe36e' : 'rgba(255,255,255,0.07)'); if (on) { poly(ctx, [[x - 9, y - 6], [x - 3, y - 2.5], [x - 9, y + 1]], '#ffe36e'); poly(ctx, [[x + w + 9, y - 6], [x + w + 3, y - 2.5], [x + w + 9, y + 1]], '#ffe36e'); } };
    if (page === 'shop') { Shop.draw(ctx, ticks); return; }
    if (page === 'menu') {
      title('PAUSED');
      ctx.font = UI_FONT(9, true);
      rows().forEach(([, label], i) => {
        const y = 40 + i * (clues.length ? 12.8 : 14.5);
        row(y, 96, 128, i === sel);
        text(label, 160, y, i === sel ? '#2b1d14' : '#fffbe0');
      });
      ctx.font = UI_FONT(7.5);
      if (info.goal) text(info.goal, 160, 137, '#ffe36e');
      if (info.extra) text(info.extra, 160, 149, '#c6a8ff');
      ctx.font = UI_FONT(7);
      text('Up / down to choose, ACTION to pick, Esc to go back', 160, 172, '#a8a8c0');
    } else if (page === 'clues') {
      title('Clues');
      panel(ctx, 12, 31, 296, 128);
      ctx.font = UI_FONT(7);
      let y = 45;
      for (const c of clues) {
        let line = '';
        for (const w of c.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > 276 && line) { text(line, 22, y, '#fffbe0', 'left'); y += 10; line = w; } else line = t; }
        text(line, 22, y, '#fffbe0', 'left'); y += 15;
      }
      text('ACTION or Esc: back', 160, 172, '#a8a8c0');
    } else if (page === 'settings') {
      title('Sound and keys');
      ctx.font = UI_FONT(8, true);
      const o = Options.read();
      const lines = ['Music: ' + (o.music ? 'on' : 'off'), 'Sound effects: ' + (o.sounds ? 'on' : 'off'),
        'Keyboard: Dad ' + Options.controls('dad').label + ', Son ' + Options.controls('son').label];
      lines.forEach((label, i) => {
        const y = 60 + i * 20;
        row(y, 44, 232, i === item);
        text(label, 160, y, i === item ? '#2b1d14' : '#fffbe0');
      });
      ctx.font = UI_FONT(7);
      text('ACTION: change it   Esc: back', 160, 170, '#a8a8c0');
    } else if (page === 'inventory') {
      title('Inventory');
      ctx.font = UI_FONT(7.5);
      const have = ['sword', 'stick'].concat(['net', 'shovel', 'lantern', 'hook', 'hammer', 'boots', 'launcher', 'mirror'].filter(t => (info.tools || []).includes(t)));
      panel(ctx, 16, 31, 288, 128);
      have.forEach((t, i) => { oval(ctx, 27, 39.4 + i * 12, 2, 2, '#ffe36e'); text(TOOLS[t], 34, 42 + i * 12, '#fffbe0', 'left'); });
      if (info.keys > 0) text('Keys: ' + info.keys, 34, 42 + have.length * 12, '#ffd34d', 'left');
      ctx.font = UI_FONT(7);
      text('ACTION or Esc: back', 160, 172, '#a8a8c0');
    } else {
      const ids = Object.keys(Chapter1.COLLECTIBLES), found = info.collectibles || [];
      title('Found ' + ids.filter(id => found.includes(id)).length + ' of ' + ids.length);
      const half = Math.ceil(ids.length / 2);                           // two columns
      ctx.font = UI_FONT(6.5);
      const step = Math.min(13, 104 / Math.max(1, half - 1));
      ids.forEach((id, i) => {
        const x = i < half ? 82 : 238, y = 36 + (i % half) * step, has = found.includes(id);
        pill(ctx, x - 76, y - 7.5, 152, step - 1.2, 4, i === item ? 'rgba(255,227,110,0.3)' : 'rgba(255,255,255,0.05)');
        text(has ? Chapter1.COLLECTIBLES[id].name : '???', x, y, has ? '#9dffb0' : '#8a8aa0');
      });
      const sel2 = ids[item];
      const words = (found.includes(sel2) ? Chapter1.COLLECTIBLES[sel2].text : 'Not found yet. Keep exploring!').split(' ');
      let line = '', y = 153;
      for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > 300 && line) { text(line, 160, y, '#ffe36e'); y += 8; line = w; } else line = t; }
      text(line, 160, y, '#ffe36e');
      text('Up / down to look, ACTION or Esc: back', 160, 175, '#a8a8c0');
    }
    ctx.font = UI_FONT(8);
  }
  return { ITEMS, open, key, draw, state: () => ({ page, sel, item }) };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PauseMenu;
