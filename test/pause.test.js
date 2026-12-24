const test = require('node:test');
const assert = require('node:assert/strict');
global.Chapter1 = require('../src/chapter1.js');
global.Options = require('../src/options.js');
const PauseMenu = require('../src/pause.js');

const pick = label => { const n = PauseMenu.ITEMS.findIndex(i => i[0] === label); for (let i = 0; i < n; i++) PauseMenu.key('KeyS'); return PauseMenu.key('KeyE'); };

test('the pause menu reaches the map, inventory and collectibles, and comes back', () => {
  for (const page of ['map', 'inventory', 'collectibles']) {
    PauseMenu.open('menu');
    assert.equal(pick(page), null);
    assert.equal(PauseMenu.state().page, page);
    assert.equal(PauseMenu.key('Escape'), null, page + ' goes back to the menu');
    assert.equal(PauseMenu.state().page, 'menu');
    assert.equal(PauseMenu.key('Escape'), 'resume');
  }
});

test('either player can use the menu, and keep playing or main menu work', () => {
  PauseMenu.open('menu'); assert.equal(PauseMenu.key('ShiftRight'), 'resume');
  PauseMenu.open('menu'); PauseMenu.key('ArrowUp'); assert.equal(PauseMenu.key('Slash'), 'quit');
});

test('M shows the map from the menu, and from play it closes straight back to the game', () => {
  PauseMenu.open('menu'); PauseMenu.key('KeyM'); assert.equal(PauseMenu.state().page, 'map');
  assert.equal(PauseMenu.key('KeyM'), null);
  PauseMenu.open('map'); assert.equal(PauseMenu.key('KeyM'), 'resume');
  PauseMenu.open('map'); assert.equal(PauseMenu.key('Escape'), 'resume');
});

test('sound and keyboard sides can be switched from the pause menu', () => {
  const m = new Map();
  global.localStorage = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  PauseMenu.open('menu'); assert.equal(pick('settings'), null);
  PauseMenu.key('KeyE'); assert.equal(Options.read().music, false);
  PauseMenu.key('KeyS'); PauseMenu.key('Slash'); assert.equal(Options.read().sounds, false);
  PauseMenu.key('ArrowDown'); PauseMenu.key('ShiftRight'); assert.equal(Options.controls('dad').label, 'WASD');
  PauseMenu.key('Escape'); assert.equal(PauseMenu.state().page, 'menu');
  delete global.localStorage;
});
