// Local campaign records and one resumable match. Replays never lock a mission.
(function () {
  'use strict';
  const chapters = ['chapter-one', 'chapter-two', 'chapter-three'];
  const { missions, maps, difficulties, factions } = Ridge;
  const $ = (id) => document.getElementById(id);
  const number = (n) => String(n + 1).padStart(2, '0');
  const time = (seconds) =>
    [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((n) => String(n).padStart(2, '0')).join(':');
  function read(key, fallback = null) {
    try {
      return JSON.parse(localStorage.getItem('ridge.' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      if (value === null) localStorage.removeItem('ridge.' + key);
      else localStorage.setItem('ridge.' + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  const record = read('medals', {});
  const forces = Art.canvas(Ridge.W, Ridge.H);
  let checkpoint = read('battle');
  let mission = checkpoint?.index ?? missions.findIndex((_, i) => !record[i]);
  if (!missions[mission]) mission = 0;
  let level = checkpoint?.level ?? read('level', 1),
    skirmish = checkpoint?.skirmish ?? false,
    confirm = false;
  let launch, back;
  const options = () => ({
    faction: $('faction').value,
    convoy: $('start-mode').value === 'convoy',
    ai: $('enemy-plan').value,
    funds: Number($('funds').value),
  });
  function menu(start, resume) {
    launch = start;
    back = resume;
    const setup = read('options', {});
    for (const [id, f] of Object.entries(factions)) $('faction').add(new Option(f.name, id));
    $('faction').value = setup.faction || 'guard';
    $('start-mode').value = setup.convoy ? 'convoy' : 'base';
    $('enemy-plan').value = setup.ai || 'standard';
    $('funds').value = String(setup.funds || 0);
    $('setup').onchange = () => {
      save('options', options());
      update();
    };
    for (const [index, id] of chapters.entries()) {
      $(id).onclick = () => {
        if (Math.floor(mission / 6) === index) return;
        mission = 6 * index;
        populate();
      };
    }
    $('fog').checked = read('fog', false);
    $('fog').onchange = () => {
      save('fog', $('fog').checked);
      update();
    };
    const mark = $('choose').cloneNode(true);
    for (const name of ['id', 'title', 'role', 'tabindex']) mark.removeAttribute(name);
    $('brand').prepend(mark);
    $('campaign').onclick = () => {
      skirmish = false;
      populate();
    };
    $('skirmish').onclick = () => {
      skirmish = true;
      populate();
    };
    for (const [i, button] of Array.from($('levels').children).entries()) {
      button.onclick = () => {
        level = i;
        save('level', i);
        update();
      };
      button.title = [
        'More starting copper and lighter attacks',
        'Standard economy and combat',
        'Earlier waves and stronger enemies',
      ][i];
    }
    $('deploy').onclick = () => begin(false);
    $('continue').onclick = () => begin(true);
    populate();
  }
  function populate() {
    $('mission-list').replaceChildren();
    const page = Math.floor(mission / 6);
    for (const [index, id] of chapters.entries()) {
      $(id).classList.toggle('active', index === page);
      $(id).setAttribute('aria-pressed', String(index === page));
    }
    for (let id = page * 6; id < page * 6 + 6; id++) {
      const m = missions[id];
      const item = document.createElement('button');
      item.className = 'operation';
      item.dataset.map = id;
      const medal = record[id];
      item.innerHTML =
        '<img alt="" src="atlas/' +
        id +
        '.jpg"><em>' +
        number(id) +
        '</em><span><strong>' +
        m.name +
        '</strong><small>' +
        (skirmish
          ? m.region ||
            {
              pine: 'Pine forest',
              dunes: 'Desert oasis',
              snow: 'Glacier',
              marsh: 'Marsh lakes',
              ash: 'Lava fields',
              autumn: 'River delta',
              coast: 'Beachhead',
              quarry: 'Open pit',
              harbor: 'Seaport',
              airfield: 'Arctic runway',
              highway: 'Desert highway',
              citadel: 'Fortified city',
            }[m.biome]
          : m.role) +
        '</small></span>';
      if (medal && !skirmish) {
        const check = document.createElement('i');
        check.textContent = '✓';
        item.append(check);
        item.title = 'Cleared on ' + difficulties[medal.level].name + ' in ' + time(medal.time);
      }
      item.onclick = () => {
        mission = id;
        update();
      };
      $('mission-list').append(item);
    }
    update();
  }
  function update() {
    confirm = false;
    const m = missions[mission];
    $('completion').innerHTML = skirmish
      ? 'Single player &nbsp; / &nbsp; vs AI'
      : '<b>' + Object.keys(record).length + ' / ' + missions.length + '</b> &nbsp; missions cleared';
    $('campaign').classList.toggle('active', !skirmish);
    $('skirmish').classList.toggle('active', skirmish);
    const chapter = ['I', 'II', 'III'][Math.floor(mission / 6)];
    $('campaign-name').hidden = skirmish;
    $('list-title').textContent = skirmish ? 'Maps' : 'Chapter ' + chapter;
    $('deploy').textContent = skirmish ? 'Start Skirmish' : 'Start Mission';
    $('continue').hidden = !checkpoint;
    if (checkpoint) $('continue').textContent = 'Resume · ' + missions[checkpoint.index].name;
    $('operation-no').textContent = skirmish
      ? 'Skirmish  /  Destroy the enemy HQ'
      : 'Mission ' + number(mission) + '  /  ' + m.role;
    $('location').textContent = m.name;
    const settings = options();
    $('setup').hidden = !skirmish && mission < 6;
    $('perk').hidden = skirmish;
    $('rules').hidden = !skirmish;
    $('perk').textContent = factions[settings.faction].perk;
    $('faction').title = $('perk').textContent;
    const funds = settings.funds || (settings.convoy ? 2800 : m.cash);
    const behavior = maps[mission].naval
      ? {
          rush: 'Expect early patrol boats and subs.',
          siege: 'Expect cruisers with destroyer escorts.',
          standard: 'Expect mixed naval attacks.',
        }
      : {
          rush: 'Raiders attack your harvesters early.',
          siege: 'Expect larger armored waves.',
          standard: 'Expect mixed enemy waves.',
        };
    $('orders').textContent = skirmish
      ? (funds + difficulties[level].bonus).toLocaleString('en-US') +
        ' copper. ' +
        (settings.convoy ? 'Press D to deploy. ' : '') +
        behavior[settings.ai] +
        ' ' +
        factions[settings.faction].perk
      : m.brief;
    $('terrain-image').src = 'atlas/' + mission + '.jpg';
    const ui = $('annotations');
    ui.replaceChildren();
    const map = maps[mission];
    // The same terrain can start with a convoy or a full base. Draw the chosen deployment
    // separately so the preview also respects faction bonuses and fog of war.
    const battle = new Ridge.World(mission, level, skirmish, $('fog').checked, settings);
    const c = forces.getContext('2d');
    c.clearRect(0, 0, forces.width, forces.height);
    for (const unit of battle.entities.filter((u) => battle.visible(u)).sort((a, b) => a.y - b.y)) {
      c.save();
      c.translate(unit.x, unit.y);
      Art.sprite(c, unit);
      c.restore();
    }
    ui.append(forces);
    function pin(p, color, gold = false) {
      const mark = document.createElement('span');
      mark.className = gold ? 'gold' : '';
      mark.style.left = (100 * p.x) / Ridge.W + '%';
      mark.style.top = (100 * p.y) / Ridge.H + '%';
      mark.style.setProperty('--marker', color);
      ui.append(mark);
    }
    for (const p of map.spawns.filter((p) => p.type === 'hq')) pin(p, p.team ? '#ff735d' : '#6ed4ff');
    for (const p of battle.targets) pin(p, '#ffcf59', true);
    for (const b of $('mission-list').children) {
      const id = Number(b.dataset.map);
      b.classList.toggle('active', id === mission);
      b.setAttribute('aria-pressed', String(id === mission));
    }
    for (const [id, b] of Array.from($('levels').children).entries()) {
      b.classList.toggle('active', id === level);
      b.setAttribute('aria-pressed', String(id === level));
    }
  }
  function begin(resume) {
    if (!resume && checkpoint && !confirm) {
      confirm = true;
      Effects.play('click');
      $('deploy').textContent = 'Replace saved battle?';
      return;
    }
    Effects.play('deploy');
    if (resume && back()) {
      $('operations').hidden = true;
      return;
    }
    const b = resume ? checkpoint : { index: mission, level, skirmish };
    $('deploy').disabled = $('continue').disabled = true;
    const label = $(resume ? 'continue' : 'deploy');
    label.textContent = resume ? 'Resuming…' : 'Starting…';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        try {
          launch(b.index, b.level, b.skirmish, resume ? checkpoint : null, options(), $('fog').checked);
          if (!resume) clear();
          $('operations').hidden = true;
        } catch (err) {
          console.error(err);
          label.textContent = resume ? 'Could not resume' : 'Retry';
        } finally {
          $('deploy').disabled = $('continue').disabled = false;
        }
      })
    );
  }
  function show(game, next = false) {
    mission = next ? (game.map.id + 1) % missions.length : game.map.id;

    level = game.level;
    skirmish = game.skirmish;
    populate();
    $('operations').hidden = false;
  }
  function clear() {
    checkpoint = null;
    save('battle', null);
  }
  function finish(game) {
    clear();
    if (!game.skirmish && game.winner === 0) {
      const i = game.map.id,
        prev = record[i];
      if (!prev || prev.level < game.level || (prev.level === game.level && prev.time > game.time)) {
        record[i] = { level: game.level, time: game.time };
        save('medals', record);
      }
    }
  }
  function store(game) {
    checkpoint = game.snapshot();
    return save('battle', checkpoint);
  }
  window.Operations = {
    menu,
    show,
    finish,
    store,
    clear,
    number,
    time,
    completed: () => Object.keys(record).length === missions.length,
  };
})();
