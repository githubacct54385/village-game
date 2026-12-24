const test = require('node:test');
const assert = require('node:assert/strict');
global.Chapter1 = require('../src/chapter1.js');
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
