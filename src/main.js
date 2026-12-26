// Menu and screens. The game itself is in adventure.js (stages 1 to 6 and 8) and raft.js (stage 7).
(() => {
  const $ = id => document.getElementById(id);
  const screens = ['menu', 'options', 'testmenu', 'select', 'collectibles', 'map', 'controls', 'credits', 'import', 'note'];
  // Add ?test to the address to see the test menu. Test runs never touch the saved game.
  const TEST = new URLSearchParams(location.search).has('test');
  let save = Save.load();
  let pending = null;

  function show(name) {
    for (const s of screens) $(s).hidden = s !== name;
    $('game').hidden = name !== null;
    $('overlay').hidden = name === null;
  }
  function note(text) { $('noteText').textContent = text; show('note'); }
  // The purse lives in shop.js; every change to it is written into the save.
  const openPurse = () => Wallet.load(save, save ? purse => update(v => Object.assign(v, purse)) : null);
  function toMenu() {
    stopAll(); openPurse();
    $('continue').disabled = !save;
    $('selectBtn').hidden = !chapterDone();
    Sound.music('village');
    show('menu');
    $('continue').disabled ? $('newgame').focus() : $('continue').focus();
  }
  const stopAll = () => { Adventure.stop(); Raft.stop(); Sled.stop(); };
  const chapterDone = () => !!(save && (save.stage > 8 || (save.stage === 8 && save.checkpoint === 1)));
  const allDone = () => !!(save && save.stage === 28 && save.checkpoint === 1);
  // replay = playing a stage again from Chapter Select: finishing it goes back there, and progress is not rewound.
  let replay = false;
  function inventory(stageId, test, withLater) {
    if (test) { const g = Stages.byId(stageId).grants; return { tools: withLater ? Save.TOOLS.slice() : g.tools, helped: g.helped, collectibles: [], quests: [], chests: [], scarabs: [] }; }
    // Chapter Two always gets the tools it needs, so a save that is missing one can never be stuck.
    const tools = stageId > 8 ? [...new Set(save.tools.concat(Stages.byId(stageId).grants.tools))] : save.tools;
    return { tools, helped: save.helped, collectibles: save.collectibles, quests: save.quests, chests: save.chests, scarabs: save.scarabs };
  }
  // withLater = a test run that brings every tool, to try an old stage the way a returning family sees it.
  function play(stageId, fromCheckpoint, test, isReplay, withLater) {
    if (!Stages.byId(stageId) || !Stages.byId(stageId).ready) { note('That stage is not built yet.'); return; }
    if (!test && !save) { save = Save.blank(); Save.write(save); }
    replay = !!isReplay;
    if (test) Wallet.load({ coins: 100 }, null); else openPurse();   // test runs get pocket money and save nothing
    show(null); $('game').focus();
    if (stageId === 7) Raft.start(fromCheckpoint, test, inventory(stageId, test, withLater));
    else if (Stages.byId(stageId).sled) Sled.start(stageId, fromCheckpoint, test, inventory(stageId, test, withLater));
    else Adventure.start(stageId, fromCheckpoint, test, inventory(stageId, test, withLater));
  }
  // Where the story goes after a stage: the next one, or back to Chapter Select when replaying.
  function afterStage(stageId) {
    if (replay) { buildSelect(); show('select'); return; }
    play(save.stage, false, false);
  }
  function update(fn) { save = fn(save || Save.blank()); save.chapter = save.stage > 19 ? 4 : save.stage > 13 ? 3 : save.stage > 8 ? 2 : 1; Save.write(save); }

  function buildSelect() {
    const list = $('selectList'); list.textContent = '';
    const waiting = Chests.waiting(save.tools, save.chests), suns = Scarabs.waiting(save.tools, save.scarabs);
    for (const st of Stages.LIST.filter(x => x.id <= Math.max(8, save.stage))) {
      const b = document.createElement('button');
      b.textContent = 'Stage ' + st.id + ': ' + st.name + (waiting.includes(st.id) ? ' (hidden treasure!)' : '') + (suns.includes(st.id) ? ' (a golden sun!)' : '');
      b.onclick = () => play(st.id, false, false, true);
      list.appendChild(b);
    }
  }
  $('selectBtn').onclick = () => { buildSelect(); show('select'); };

  function buildCollectibles() {
    const list = $('collectList'); list.textContent = '';
    const have = (save && save.collectibles) || [];
    for (const id of Save.COLLECTIBLES) {
      const row = document.createElement('div'); row.className = 'collect' + (have.includes(id) ? '' : ' missing');
      const name = document.createElement('strong'), text = document.createElement('span');
      const info = Chapter1.COLLECTIBLES[id];
      name.textContent = have.includes(id) ? info.name : '???';
      text.textContent = have.includes(id) ? info.text : 'Not found yet. Keep digging and exploring!';
      row.appendChild(name); row.appendChild(text); list.appendChild(row);
    }
  }
  $('mapBtn').onclick = () => {
    const cur = save ? save.stage : 1, have = (save && save.collectibles) || [];
    const done = Stages.LIST.map(x => x.id).filter(id => allDone() || id < cur);
    GameMap.draw(hiRes($('mapCanvas')), { done, current: cur, treasure: save ? [...new Set(Chests.waiting(save.tools, save.chests).concat(Scarabs.waiting(save.tools, save.scarabs)))] : [], quest: !(save && save.quests.includes('lost-things')) && cur === 8, got: have.length, total: Save.COLLECTIBLES.length });
    show('map');
  };
  $('collectBtn').onclick = () => { buildCollectibles(); show('collectibles'); };

  function renderDifficulty() {
    const cur = Options.difficulty();
    document.querySelectorAll('#difficulty button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === cur)));
  }
  document.querySelectorAll('#difficulty button').forEach(b => b.onclick = () => { Options.setDifficulty(b.dataset.level); renderDifficulty(); });
  function renderSettings() {
    const o = Options.read(), onOff = v => (v ? 'on' : 'off');
    const labels = { music: 'Music: ' + onOff(o.music), sounds: 'Sound effects: ' + onOff(o.sounds), swap: 'Keyboard: Dad ' + Options.controls('dad').label + ', Son ' + Options.controls('son').label };
    document.querySelectorAll('#settings button').forEach(b => { b.textContent = labels[b.dataset.key]; });
  }
  document.querySelectorAll('#settings button').forEach(b => b.onclick = () => { Options.flip(b.dataset.key); renderSettings(); });
  $('optionsBtn').onclick = () => { renderDifficulty(); renderSettings(); show('options'); };
  // The Controls screen shows whoever has which side.
  function renderControls() {
    for (const who of ['dad', 'son']) {
      const c = Options.controls(who);
      $(who + 'Move').textContent = c.label === 'ARROWS' ? 'Arrow keys' : 'W A S D';
      $(who + 'Act').textContent = c.label === 'ARROWS' ? 'Right Shift or /' : 'E';
      if (who === 'dad') $('dadMode').textContent = c.label === 'ARROWS' ? 'Enter' : 'Q';
    }
  }

  function buildTestMenu() {
    const list = $('stageList'); list.textContent = '';
    for (const st of Stages.LIST) {
      const row = document.createElement('div'); row.className = 'row';
      const b = document.createElement('button');
      b.textContent = 'Stage ' + st.id + ': ' + st.name + (st.ready ? '' : ' (not built yet)');
      b.disabled = !st.ready;
      b.onclick = () => play(st.id, false, true);
      row.appendChild(b);
      if (Chests.LIST.concat(Scarabs.LIST).some(c => c.stage === st.id)) {
        const c = document.createElement('button');
        c.textContent = 'With later tools';
        c.onclick = () => play(st.id, false, true, false, true);
        row.appendChild(c);
      }
      if (st.ready && st.hasCheckpoint) {
        const c = document.createElement('button');
        c.textContent = 'From checkpoint';
        c.onclick = () => play(st.id, true, true);
        row.appendChild(c);
      }
      list.appendChild(row);
    }
  }
  if (TEST) {
    $('testBtn').hidden = false;
    $('testBtn').onclick = () => { buildTestMenu(); show('testmenu'); };
    const flag = document.createElement('div'); flag.className = 'testflag'; flag.textContent = 'TEST MODE';
    $('stage').appendChild(flag);
  }

  // Saving: the game saves at checkpoints, when you find something, and when a stage is finished.
  Raft.hooks.onCheckpoint = () => { if (!replay) update(v => Object.assign(v, { stage: 7, checkpoint: 1 })); };
  Raft.hooks.onWin = score => {
    update(v => {
      const best = Math.min(9999, Math.max(score, v.best));
      return chapterDone() ? Object.assign(v, { best }) : Object.assign(v, { stage: 8, checkpoint: 0, best });
    });
  };
  Raft.hooks.onExit = toMenu;
  Raft.hooks.onComplete = () => afterStage(7);

  Sled.hooks.onCheckpoint = id => { if (!replay) update(v => Object.assign(v, { stage: id, checkpoint: 1 })); };
  Sled.hooks.onExit = () => Adventure.hooks.onExit();
  Sled.hooks.onComplete = id => Adventure.hooks.onComplete(id);

  Adventure.hooks.onCheckpoint = id => { if (!replay) update(v => Object.assign(v, { stage: id, checkpoint: 1 })); };
  Adventure.hooks.onCollect = id => update(v => { if (!v.collectibles.includes(id)) v.collectibles.push(id); return v; });
  Adventure.hooks.onGrant = (kind, id) => update(v => { const l = kind === 'tool' ? v.tools : kind === 'quest' ? v.quests : kind === 'chest' ? v.chests : kind === 'scarab' ? v.scarabs : v.helped; if (!l.includes(id)) l.push(id); return v; });
  Adventure.hooks.onComplete = id => {
    if (!replay && save.stage === id) update(v => Object.assign(v, { stage: id + 1, checkpoint: 0 }));
    afterStage(id);
  };
  // Finishing Chapter One moves the family on to Chapter Two. Replays never move progress backwards.
  Adventure.hooks.onFinish = id => {
    if (!replay && save.stage === id) update(v => Object.assign(v, id === 8 ? { stage: 9, checkpoint: 0 } : id === 13 ? { stage: 14, checkpoint: 0 } : id === 19 ? { stage: 20, checkpoint: 0 } : { checkpoint: 1 }));
    toMenu();
  };
  Adventure.hooks.onExit = () => { if (replay) { buildSelect(); show('select'); } else toMenu(); };

  $('continue').onclick = () => {
    if (allDone()) { buildSelect(); show('select'); return; }
    if (save && save.stage === 8 && save.checkpoint === 1) update(v => Object.assign(v, { stage: 9, checkpoint: 0 }));   // finished Chapter One in an earlier version
    if (save && save.stage === 13 && save.checkpoint === 1) update(v => Object.assign(v, { stage: 14, checkpoint: 0 }));   // finished Chapter Two before Chapter Three existed
    if (save && save.stage === 19 && save.checkpoint === 1) update(v => Object.assign(v, { stage: 20, checkpoint: 0 }));   // finished Chapter Three before Chapter Four existed
    const st = Stages.byId(save && save.stage) && Stages.byId(save.stage).ready ? save.stage : Stages.firstPlayable().id;
    play(st, !!(save && save.checkpoint), false);
  };
  $('newgame').onclick = () => {
    if (save && !confirm('Start over? Your saved game will be replaced.')) return;
    save = Save.blank(); Save.write(save); play(Stages.firstPlayable().id, false, false);
  };
  $('controlsBtn').onclick = () => { renderControls(); show('controls'); };
  $('creditsBtn').onclick = () => show('credits');
  document.querySelectorAll('.back').forEach(b => b.onclick = toMenu);

  $('exportBtn').onclick = () => {
    const data = save || Save.blank();
    const blob = new Blob([Save.exportText(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'village-game-save.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  $('importBtn').onclick = () => { $('importPreview').hidden = true; $('importErr').textContent = ''; show('import'); };
  $('importFile').onchange = e => {
    const file = e.target.files[0]; e.target.value = '';
    pending = null; $('importPreview').hidden = true; $('importErr').textContent = '';
    if (!file) return;
    if (file.size > 100 * 1024) { $('importErr').textContent = 'That file is too big to be a save.'; return; }
    const r = new FileReader();
    r.onload = () => {
      const v = Save.parseFile(String(r.result));
      if (!v.ok) { $('importErr').textContent = v.error; return; }
      pending = v.data;
      $('previewText').textContent =
        'Chapter ' + pending.chapter + ', stage ' + pending.stage +
        ' · tools: ' + (pending.tools.length || 'none') +
        ' · collectibles: ' + pending.collectibles.length + ' of ' + Save.COLLECTIBLES.length + ' · side quests done: ' + pending.quests.length + ' · coins: ' + pending.coins;
      $('importPreview').hidden = false;
    };
    r.onerror = () => { $('importErr').textContent = 'Could not read that file.'; };
    r.readAsText(file);
  };
  $('importConfirm').onclick = () => {
    if (!pending) return;
    save = pending; Save.write(save); pending = null;
    note('Save loaded! Press Continue to play.');
  };
  $('noteOk').onclick = toMenu;

  toMenu();
})();
