// Menu and screens. The game itself is in raft.js.
(() => {
  const $ = id => document.getElementById(id);
  const screens = ['menu', 'options', 'testmenu', 'controls', 'credits', 'import', 'note'];
  // Add ?test to the address to see the test menu. Test runs never touch the saved game.
  const TEST = new URLSearchParams(location.search).has('test');
  let save = Save.load();
  let pending = null;

  function show(name) {
    for (const s of screens) $(s).hidden = s !== name;
    $('game').hidden = name !== null;
    $('overlay').hidden = name === null;
    $('game').hidden = name !== null ? true : false;
  }
  function note(text) { $('noteText').textContent = text; show('note'); }
  function toMenu() {
    Raft.stop();
    $('continue').disabled = !save;
    show('menu');
    $('continue').disabled ? $('newgame').focus() : $('continue').focus();
  }
  function play(fromCheckpoint, test) { show(null); $('game').focus(); Raft.start(fromCheckpoint, test); }

  function renderDifficulty() {
    const cur = Options.difficulty();
    document.querySelectorAll('#difficulty button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === cur)));
  }
  document.querySelectorAll('#difficulty button').forEach(b => b.onclick = () => { Options.setDifficulty(b.dataset.level); renderDifficulty(); });
  $('optionsBtn').onclick = () => { renderDifficulty(); show('options'); };

  function buildTestMenu() {
    const list = $('stageList'); list.textContent = '';
    for (const st of Stages.LIST) {
      const row = document.createElement('div'); row.className = 'row';
      const b = document.createElement('button');
      b.textContent = 'Stage ' + st.id + ': ' + st.name + (st.ready ? '' : ' (not built yet)');
      b.disabled = !st.ready;
      b.onclick = () => play(false, true);
      row.appendChild(b);
      if (st.ready && st.hasCheckpoint) {
        const c = document.createElement('button');
        c.textContent = 'From checkpoint';
        c.onclick = () => play(true, true);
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

  Raft.hooks.onCheckpoint = () => { save = Object.assign(save || Save.blank(), { checkpoint: 1 }); Save.write(save); };
  Raft.hooks.onWin = score => {
    save = Object.assign(save || Save.blank(), { stage: 8, checkpoint: 0, best: Math.min(9999, Math.max(score, (save && save.best) || 0)) });
    Save.write(save);
  };
  Raft.hooks.onExit = toMenu;

  $('continue').onclick = () => play(!!(save && save.checkpoint));
  $('newgame').onclick = () => {
    if (save && !confirm('Start over? Your saved game will be replaced.')) return;
    save = Save.blank(); Save.write(save); play(false, false);
  };
  $('controlsBtn').onclick = () => show('controls');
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
        ' · collectibles: ' + pending.collectibles.length + ' of ' + Save.COLLECTIBLES.length;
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
  window.__game = { toMenu, play };
})();
