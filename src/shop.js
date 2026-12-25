// Coins and the Silly Shop. The family shares one purse; Dad and Son each have their own wardrobe.
// Everything sold here is for looks only: nothing in this file may change how the game plays.
// New chapters get coins on their own (Wallet.spots picks places in every room). To give a chapter a stall,
// put { t: 'shop', col, row } in its first room.
const Wallet = (() => {
  const MAX = 9999;
  // slot = where it is worn. One thing per slot.
  const ITEMS = [
    { id: 'party', slot: 'hat', name: 'Party hat', price: 10 },
    { id: 'propeller', slot: 'hat', name: 'Propeller cap', price: 15 },
    { id: 'chicken', slot: 'hat', name: 'Chicken hat', price: 30 },
    { id: 'crown', slot: 'hat', name: 'Golden crown', price: 60 },
    { id: 'redcape', slot: 'cape', name: 'Hero cape', price: 30 },
    { id: 'rainbowcape', slot: 'cape', name: 'Rainbow cape', price: 50 },
    { id: 'pinkboots', slot: 'boots', name: 'Bubblegum boots', price: 15 },
    { id: 'bananaboots', slot: 'boots', name: 'Banana boots', price: 20 },
    { id: 'sparkles', slot: 'trail', name: 'Sparkle trail', price: 25 },
    { id: 'snowtrail', slot: 'trail', name: 'Snowflake trail', price: 25 },
    { id: 'bubbles', slot: 'trail', name: 'Bubble trail', price: 40 },
    { id: 'dragonsuit', slot: 'suit', name: 'Lava dragon suit', price: 100 },
    { id: 'snowsuit', slot: 'suit', name: 'Snowman suit', price: 120 },
    { id: 'knight', slot: 'suit', name: 'Knight armor', price: 150 },
    { id: 'goldsuit', slot: 'suit', name: 'Golden pharaoh', price: 0, earned: true },   // never sold: find all six golden scarabs
  ];
  const item = id => ITEMS.find(i => i.id === id) || null;

  let coins = 0, bought = [], worn = [], persist = null;
  // data = the save (or null). save = called with the new purse after every change (null = never written, for test runs).
  function load(data, save) {
    coins = (data && data.coins) || 0;
    bought = ((data && data.bought) || []).slice();
    worn = ((data && data.worn) || []).slice();
    persist = save || null;
  }
  const data = () => ({ coins, bought: bought.slice(), worn: worn.slice() });
  const changed = () => { if (persist) persist(data()); };
  function add(n) { coins = Math.min(MAX, coins + n); changed(); }

  const key = (who, id) => who + ':' + id;
  const owns = (who, id) => bought.includes(key(who, id));
  const wearing = (who, id) => worn.includes(key(who, id));
  // A thing that is earned: both get it in their wardrobe, ready to put on.
  function award(id) {
    for (const who of ['dad', 'son']) if (!owns(who, id)) bought.push(key(who, id));
    changed();
  }
  // What one player can see in the shop: an earned thing only shows once it is theirs.
  const forSale = who => ITEMS.filter(i => !i.earned || owns(who, i.id));
  function putOn(who, id) {
    const slot = item(id).slot;
    worn = worn.filter(k => !(k.startsWith(who + ':') && item(k.split(':')[1]).slot === slot));
    worn.push(key(who, id));
  }
  // Returns 'bought', 'on', 'off' or 'poor'.
  function choose(who, id) {
    const it = item(id);
    if (it.earned && !owns(who, id)) return 'poor';
    if (owns(who, id)) {
      if (wearing(who, id)) { worn = worn.filter(k => k !== key(who, id)); changed(); return 'off'; }
      putOn(who, id); changed(); return 'on';
    }
    if (coins < it.price) return 'poor';
    coins -= it.price; bought.push(key(who, id)); putOn(who, id); changed();
    return 'bought';
  }
  // What someone has on, by slot: { hat: 'party', cape: 'redcape', ... }
  function outfit(who) {
    const out = {};
    for (const k of worn) { const [w, id] = k.split(':'); if (w === who) out[item(id).slot] = id; }
    return out;
  }

  // ---------------------------------------------------------------- where the coins lie in a room
  // Only tiles that can be walked to from the start without solving anything, so a coin is never a tease.
  const BLOCKED = 'TW#CVgL';   // and chests are solid
  function spots(room, n) {
    const T = 16, OY = 2, rows = room.grid.length, cols = room.grid[0].length;
    const shut = new Set(), busy = new Set(), at = (c, r) => c + ',' + r;
    for (const e of room.ents) {
      if (['gate', 'tug', 'door', 'wall', 'gloom'].includes(e.t)) for (const r of e.rows) shut.add(at(e.col, r));
      else if (e.col !== undefined && e.row !== undefined) {
        busy.add(at(e.col, e.row));
        if (['npc', 'bell', 'torch', 'drift', 'rock', 'block', 'pillar', 'shop', 'chest', 'turner', 'mirror', 'gem', 'sunmark', 'landmark', 'scale', 'lamp'].includes(e.t)) shut.add(at(e.col, e.row));
        if (e.t === 'shop' || e.cart) { shut.add(at(e.col + 1, e.row)); shut.add(at(e.col + 2, e.row)); }
      }
      if (e.t === 'exit') for (let c = e.zone[0]; c <= e.zone[2]; c++) for (let r = e.zone[1]; r <= e.zone[3]; r++) busy.add(at(c, r));
      if (e.at) for (const [c, r] of e.at) busy.add(at(c, r));
    }
    const tile = p => [Math.floor(p[0] / T), Math.floor((p[1] - 3 - OY) / T)];
    const starts = [tile(room.start.dad), tile(room.start.son)];
    const seen = new Set(starts.map(s => at(...s))), queue = starts.slice(), open = [];
    while (queue.length) {
      const [c, r] = queue.shift();
      if (!busy.has(at(c, r)) && starts.every(([x, y]) => Math.abs(x - c) + Math.abs(y - r) > 2)) open.push([c, r]);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c + dc, y = r + dr;
        if (x < 0 || y < 0 || x >= cols || y >= rows || seen.has(at(x, y)) || shut.has(at(x, y)) || BLOCKED.includes(room.grid[y][x])) continue;
        seen.add(at(x, y)); queue.push([x, y]);
      }
    }
    // The same places every time, scattered: order the open tiles by a number made from the room and the tile.
    const mix = ([c, r]) => { let h = 0x811c9dc5; for (const ch of room.id + ':' + c + ',' + r) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0; return h; };
    const out = [];
    for (const [c, r] of open.sort((a, b) => mix(a) - mix(b))) {
      if (out.length >= (n || 5)) break;
      if (out.every(([x, y]) => Math.abs(x - c) + Math.abs(y - r) > 2)) out.push([c, r]);
    }
    return out;
  }

  return { ITEMS, MAX, item, award, forSale, load, data, add, choose, owns, wearing, outfit, spots, coins: () => coins };
})();

// The shop screen. Each player has their own side and their own arrow: nobody shops for somebody else.
const Shop = (() => {
  const who = ['dad', 'son'];
  let sel = { dad: 0, son: 0 }, ask = { dad: null, son: null }, note = '';
  const ROWS = w => Wallet.forSale(w).length + 1;                           // the last row is "All done"
  const SHOWN = 12;                                                    // rows that fit on the screen at once
  function open() { sel = { dad: 0, son: 0 }; ask = { dad: null, son: null }; note = ''; }
  // Returns true when somebody is done shopping.
  function key(code) {
    if (code === 'Escape' || code === 'KeyP') return true;
    for (const w of who) {
      const c = Options.controls(w);
      if (code === c.keys.up || code === c.keys.down) { sel[w] = (sel[w] + (code === c.keys.up ? ROWS(w) - 1 : 1)) % ROWS(w); ask[w] = null; return false; }
      if (!c.act.includes(code)) continue;
      const it = Wallet.forSale(w)[sel[w]], name = w === 'dad' ? 'Dad' : 'Son';
      if (!it) return true;
      if (!Wallet.owns(w, it.id)) {
        if (Wallet.coins() < it.price) { note = 'Not enough coins yet for the ' + it.name + '!'; Sound.play('wrong'); return false; }
        if (ask[w] !== it.id) { ask[w] = it.id; note = name + ': press ' + c.actName + ' again to buy the ' + it.name; Sound.play('click'); return false; }
      }
      ask[w] = null;
      const did = Wallet.choose(w, it.id);
      Sound.play(did === 'bought' ? 'solved' : 'click');
      note = did === 'bought' ? name + ' got the ' + it.name + '!' : did === 'on' ? name + ' put on the ' + it.name : name + ' took off the ' + it.name;
    }
    return false;
  }
  function draw(ctx, t) {
    panel(ctx, 92, 3, 136, 17); ctx.font = UI_FONT(10, true); label(ctx, 'SILLY SHOP', 160, 15, '#ffe36e');
    coinArt(ctx, 268, 11, t); ctx.font = UI_FONT(9, true); label(ctx, String(Wallet.coins()), 276, 14.5, '#ffe36e', 'left');
    // whoever is on the left of the keyboard shops on the left
    const order = who.slice().sort((a, b) => (Options.controls(a).label === 'WASD' ? 0 : 1) - (Options.controls(b).label === 'WASD' ? 0 : 1));
    order.forEach((w, side) => {
      const x = side ? 164 : 8, list = Wallet.forSale(w), it = list[sel[w]];
      panel(ctx, x, 23, 148, 140);
      const trying = Wallet.outfit(w);
      if (it) trying[it.slot] = it.id;                                  // try it on before buying
      ctx.save(); ctx.translate(x + 84, 55); ctx.scale(1.25, 1.25);
      (w === 'dad' ? dad : son)(ctx, 0, 0, { t, wear: trying, walk: trying.trail ? t : 0, face: trying.trail ? { x: 1, y: 0 } : { x: 0, y: 1 } });
      ctx.restore();
      ctx.font = UI_FONT(8, true); label(ctx, w === 'dad' ? 'Dad' : 'Son', x + 10, 36, '#fffbe0', 'left');
      const first = Math.max(0, Math.min(ROWS(w) - SHOWN, sel[w] - SHOWN + 3));     // scroll, keeping what comes next in view
      if (first > 0) label(ctx, '▲', x + 138, 36, '#ffe36e');
      if (first + SHOWN < ROWS(w)) label(ctx, '▼', x + 138, 45, '#ffe36e');
      for (let i = first; i < first + SHOWN; i++) {
        const y = 68 + (i - first) * 8.4, on = i === sel[w], thing = list[i];
        if (on) pill(ctx, x + 4, y - 6.4, 140, 8.4, 3, '#ffe36e');
        ctx.font = UI_FONT(6.5, on);
        const ink = on ? '#2b1d14' : '#fffbe0', put = (s, px, color, align) => { ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, px, y); ctx.textAlign = 'left'; };
        if (!thing) { put('All done', x + 9, ink, 'left'); continue; }
        put(thing.name, x + 9, ink, 'left');
        const have = Wallet.owns(w, thing.id);
        put(Wallet.wearing(w, thing.id) ? 'WEARING' : have ? 'yours' : thing.price + ' coins', x + 140,
          on ? '#2b1d14' : have ? '#9dffb0' : Wallet.coins() >= thing.price ? '#ffd34d' : '#8a8aa0', 'right');
      }
    });
    ctx.font = UI_FONT(6.5);
    label(ctx, note || 'Up / down to look, ACTION to buy or wear, Esc to go back', 160, 173, note ? '#9dffb0' : '#a8a8c0');
    ctx.font = UI_FONT(8);
  }
  return { open, key, draw, state: () => ({ sel: Object.assign({}, sel), note }) };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = { Wallet, Shop };
