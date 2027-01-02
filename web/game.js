(function () {
  'use strict';
  const { World, W, H, stats, units, buildings, air, distance, clamp, missions, producer, canHit, rank } =
    Ridge;
  const $ = (id) => document.getElementById(id);
  const field = $('field'),
    map = $('map'),
    modal = $('modal');
  const view = new Art.Battlefield(field, map);
  const mouseHover = matchMedia('(hover: hover) and (pointer: fine)');
  const workshop = $('workshop');
  const touchUI = () => document.body.classList.contains('touch-ui');
  const panelOpen = () => workshop.getAttribute('aria-expanded') === 'true';
  function panel(open) {
    open = open && workshop.offsetWidth > 0;
    workshop.setAttribute('aria-expanded', String(open));
    $('panel-label').textContent = open ? 'Back to map' : 'Build & train';
    $('tooltip').hidden = true;
  }
  workshop.onclick = () => {
    cancel();
    panel(!panelOpen());
  };
  let game,
    selected = [],
    started = false,
    tab = 'units',
    placing = null,
    attackMove = false,
    down = null;
  const sound = Effects.play;
  let notification,
    dialogState,
    queueKey = '',
    selectKey = '';
  const groups = new Map();
  const tabs = { units, buildings, air, navy: Ridge.navy };
  const speeds = [1, 1.5, 2, 0.75];
  let speed = 1;
  let rally = false,
    targetIndex = 0,
    saveAt = 10,
    wasLow = false,
    saveWarning = false;
  const inMenu = () => !$('operations').hidden;
  const keys = new Set(),
    hotkeys = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o'];
  const timeString = Operations.time;
  const combatVehicle = (v) => stats[v.type].speed && stats[v.type].damage;
  const fleetUnit = (u) => combatVehicle(u) && u.mode !== 'dock' && (stats[u.type].ship || stats[u.type].air);
  const vehicles = () => selected.filter((v) => stats[v.type].speed && v.hp > 0 && v.type !== 'freighter');
  const icon = (type, hangar) => {
    const img = Art.canvas(320, 210);
    Art.portrait(img.getContext('2d'), type, 0, hangar);
    return img;
  };
  function toast(text, warn = false) {
    clearTimeout(notification);
    $('toast').textContent = text;
    $('toast').hidden = false;
    $('toast').classList.toggle('warn', warn);
    notification = setTimeout(() => ($('toast').hidden = true), warn ? 3200 : 1900);
  }
  function cancel() {
    placing = null;
    $('support').classList.remove('active');
    $('emp').classList.remove('active');
    rally = false;
    $('rally').classList.remove('active');
    attackMove = false;
    $('attack').classList.remove('active');
    $('instruction').hidden = true;
    if (touchUI()) view.mouse = null;
    document.querySelectorAll('.chosen').forEach((e) => e.classList.remove('chosen'));
  }
  function promptOrder(message) {
    panel(false);
    $('instruction').textContent = message + (touchUI() ? ' · Tap to cancel' : ' · Esc to cancel');
    $('instruction').hidden = false;
  }
  $('instruction').onclick = cancel;
  function select(list) {
    cancel();
    selected = Array.from(new Set(list));
    selectKey = '';
    selectionHUD();
  }
  function launch(plane) {
    const flight = game.launch(selected[0], { plane });
    if (!flight.length) return;
    started = true;
    select(flight);
    toast('Aircraft selected · Choose a target or destination');
  }
  const berths = Array.from({ length: stats.carrier.slots }, () => {
    const slot = document.createElement('button');
    slot.append(Art.canvas(112, 72), document.createElement('span'));
    $('berths').append(slot);
    return slot;
  });
  function deckHUD(ship) {
    const wing = game.flightDeck(ship);
    const flying = wing.filter((u) => u && !ship.hangar.includes(u));
    const disabled = ship.disabledUntil > game.time;
    $('selected').textContent = 'Carrier · ' + ship.hangar.length + ' aboard · ' + flying.length + ' flying';
    $('hint').textContent = disabled
      ? 'Flight deck disabled by EMP'
      : wing.includes(null)
        ? 'Select aircraft, then the ship to dock'
        : 'Choose a slot to launch or select one aircraft';
    $('launch').disabled = disabled || !ship.hangar.some((u) => u.cooldown <= 0);
    $('recall').disabled = !flying.some((u) => u.mode !== 'dock');
    $('auto-launch').setAttribute('aria-pressed', String(!ship.hold));
    $('auto-launch').textContent = ship.hold ? 'Auto off' : 'Auto on';
    berths.forEach((slot, i) => {
      const u = wing[i];
      const img = slot.firstChild;
      const type = u?.type || '';
      if (slot.dataset.aircraft !== type) {
        slot.dataset.aircraft = type;
        img.hidden = !u;
        if (u) Art.portrait(img.getContext('2d'), type);
      }
      if (!u) {
        slot.disabled = true;
        slot.lastChild.textContent = 'Free';
        slot.title = 'Select a gunship or interceptor, then this carrier';
        slot.setAttribute('aria-label', 'Free berth ' + (i + 1));
        slot.removeAttribute('data-state');
        slot.style.removeProperty('--hp');
        slot.onclick = null;
        return;
      }
      const out = flying.includes(u);
      const hp = Math.floor((100 * u.hp) / stats[type].hp) + '%';
      const waiting = !out && (disabled || u.cooldown > 0);
      slot.disabled = waiting;
      slot.dataset.state = out ? 'flight' : waiting ? 'service' : 'ready';
      slot.style.setProperty('--hp', hp);
      let status = hp === '100%' ? 'Ready' : hp;
      if (out) status = u.mode === 'dock' ? 'Return' : 'Flying';
      else if (waiting) status = disabled ? 'EMP' : Math.ceil(u.cooldown) + 's';
      slot.lastChild.textContent = status;
      const action = out ? 'Select' : disabled ? 'Disabled' : waiting ? 'Rearming' : 'Launch';
      slot.title = action + ' ' + stats[type].name + ' · ' + hp + ' HP · Rank ' + rank(u);
      slot.setAttribute('aria-label', slot.title);
      slot.onclick = () => {
        if (!out) return launch(u);
        if (u.hp <= 0) return;
        select([u]);
        view.focus(u.x, u.y);
      };
    });
  }
  function selectionHUD() {
    const focus = selected[0];
    const carrier = selected.find((v) => v.hangar);
    const singleCarrier = carrier && selected.length === 1;
    $('flight-deck').hidden = !singleCarrier;
    const id =
      selected.map((e) => e.id).join(',') +
      '-' +
      (carrier?.hangar.map((u) => u.id).join(',') || '') +
      '-' +
      (focus?.build > 0) +
      '-' +
      !!focus?.repairing +
      '-' +
      (focus?.cargo?.length || 0) +
      '-' +
      (focus ? rank(focus) : 0) +
      '-' +
      (focus && focus.hp < stats[focus.type].hp - 0.01);
    if (id !== selectKey) {
      selectKey = id;
      const group = $('group');
      group.replaceChildren();
      for (const type of new Set(selected.map((v) => v.type))) {
        const item = document.createElement('div');
        item.append(icon(type, type === 'carrier' ? carrier.hangar : undefined));
        const amount = selected.filter((e) => e.type === type).length;
        if (amount > 1) {
          const counter = document.createElement('b');
          counter.textContent = amount;
          item.append(counter);
        }
        item.title = amount + ' × ' + stats[type].name;
        group.append(item);
      }
      group.hidden = !selected.length;
      const first = selected[0];
      $('selected').textContent = first
        ? selected.length === 1
          ? stats[first.type].name
          : selected.length + ' units selected'
        : 'Select your units';
      $('hint').textContent = !first
        ? 'Select a unit or drag a box'
        : first.build
          ? 'Under construction'
          : selected.length === 1 && !stats[first.type].speed
            ? stats[first.type].info
            : selected.length === 1 && first.type === 'miner'
              ? 'Select copper to harvest'
              : first.type === 'mobile'
                ? 'Move to clear ground or deploy here'
                : selected.length === 1 && rank(first)
                  ? 'Rank ' + rank(first) + ' · +' + rank(first) * 12 + '% damage'
                  : 'Choose a destination or target';
      const craft = selected.length === 1 && first?.type === 'landing';
      $('board').hidden = !craft || first.cargo.length >= 4;
      if (craft) {
        $('selected').textContent = 'Landing craft · ' + first.cargo.length + ' / 4';
        $('hint').textContent = first.cargo.length
          ? 'Choose land to disembark'
          : 'Move near ground troops to load';
      } else if (first && game.map.naval && selected.every((v) => stats[v.type].air)) {
        $('hint').textContent = touchUI()
          ? 'Tap a carrier to dock'
          : 'Click a carrier to dock · C selects the ship';
      } else if (first && selected.length === 1 && (stats[first.type].ship || first.type === 'sonar')) {
        $('hint').textContent = stats[first.type].info;
      }
      const structure = first && stats[first.type].w;
      $('repair').hidden = !structure || !!first.build || first.hp >= stats[first.type].hp - 0.01;
      $('repair').textContent = first?.repairing ? 'Stop repair' : 'Repair';
      $('repair').classList.toggle('active', !!first?.repairing);
      $('sell').hidden = !structure || first.type === 'hq';
      if (!$('sell').hidden)
        $('sell').textContent = 'Sell +' + Math.floor(stats[first.type].cost * (first.build ? 1 : 0.5));
      $('rally').hidden = !structure || !['factory', 'barracks', 'pad', 'shipyard'].includes(first.type);
      $('unpack').hidden = game.base()?.type !== 'mobile';
      $('attack').hidden = !selected.some(combatVehicle);
      $('stop').hidden = !vehicles().length;
    }
    if (singleCarrier) deckHUD(carrier);
  }
  function openTab(name, reveal = true) {
    cancel();
    if (reveal) panel(true);
    tab = name;
    for (const id of Object.keys(tabs)) $(id).classList.toggle('active', name === id);
    $('catalog').replaceChildren();
    $('catalog').scrollTop = 0;
    $('catalog').classList.toggle('air', name === 'air');
    $('catalog').classList.toggle('navy', name === 'navy');
    const catalog = tabs[tab];
    catalog.forEach((type, i) => {
      const s = stats[type],
        button = document.createElement('button');
      button.className = 'product';
      button.dataset.type = type;
      button.setAttribute('aria-label', s.name + ' · ' + s.cost + ' copper');
      button.innerHTML =
        '<div><kbd>' +
        hotkeys[i].toUpperCase() +
        '</kbd><span class="price"><svg class="ore"><use href="#copper"/></svg>' +
        s.cost +
        '</span></div>';
      const label = document.createElement('b');
      label.textContent = type === 'battery' ? 'Battery' : s.name;
      button.append(icon(type), label);
      button.onclick = (event) => {
        if (type === placing) {
          cancel();
          return;
        }
        cancel();
        const need = game.requirement(type);
        if (need) {
          if (need === 'mobile') {
            select([game.base()]);
            view.focus(game.base().x, game.base().y);
            panel(false);
            toast('Choose Deploy HQ to set up your base');
          } else {
            const building = game.owned(0, need).find((e) => e.build);
            if (building) toast(stats[need].name + ' ready in ' + Math.ceil(building.build) + 's');
            else {
              openTab(need === 'shipyard' ? 'navy' : air.includes(need) ? 'air' : 'buildings');
              $('catalog')
                .querySelector('[data-type="' + need + '"]')
                .classList.add('chosen');
              toast('Build a ' + stats[need].name + ' first');
            }
          }
          return;
        }
        if (s.w) {
          if (game.cash[0] < s.cost) {
            toast('Need more copper', true);
            return;
          }
          placing = type;
          button.classList.add('chosen');
          promptOrder(
            type === 'shipyard'
              ? 'Place on the shoreline near your base'
              : 'Place ' + s.name + ' on clear ground near your base'
          );
        } else {
          const batch = event.shiftKey ? 5 : 1;
          for (let n = 0; n < batch; n++) {
            const error = game.produce(type);
            if (error) {
              toast((n ? n + ' queued · ' : '') + error, true);
              if (!n) return;
              break;
            }
          }
          started = true;
        }
        sound('click');
        hud();
      };
      function describe() {
        const tip = $('tooltip'),
          rect = button.getBoundingClientRect();
        const need = game.requirement(type);
        tip.innerHTML =
          '<strong>' +
          s.name +
          '</strong>' +
          s.info +
          (need ? '<small>Needs ' + stats[need].name + '</small>' : '') +
          '<small>' +
          Number(game.trainingTime(type).toFixed(1)) +
          's &nbsp;·&nbsp; ' +
          s.hp +
          ' HP' +
          (s.supply
            ? ' · ' + s.supply + ' supply'
            : s.power
              ? ' · ' + (s.power > 0 ? '+' : '') + s.power + ' power'
              : '') +
          '</small>';
        tip.hidden = false;
        tip.style.top = Math.max(6, Math.min(innerHeight - tip.offsetHeight - 8, rect.top)) + 'px';
        tip.style.right = innerWidth - $('production').getBoundingClientRect().left + 10 + 'px';
      }
      button.onpointerenter = (e) => {
        // WebKit can synthesize a mouse enter on the card revealed under a tap.
        if (mouseHover.matches && e.pointerType !== 'touch') describe();
      };
      button.onpointerleave = (e) => {
        if (e.pointerType !== 'touch') $('tooltip').hidden = true;
      };
      TouchControls.onHold(button, describe);
      $('catalog').append(button);
    });
    $('tooltip').hidden = true;
    updateRequirements();
  }
  function jobsHUD() {
    const jobs = game.queue[0],
      key = jobs.length + '-' + jobs.map((j) => j.type).join(',');
    if (key !== queueKey) {
      queueKey = key;
      $('queue').replaceChildren();
      $('count').textContent = jobs.length + ' / 8';
      $('pending').hidden = !jobs.length;
      $('pending').textContent = jobs.length;
      for (let i = 0; i < Math.max(jobs.length, 5); i++) {
        const e = document.createElement(jobs[i] ? 'button' : 'div');
        e.className = 'slot ' + (jobs[i] ? 'filled' : 'empty');
        if (jobs[i]) {
          const job = jobs[i];
          e.title = 'Click to refund ' + stats[job.type].cost + ' copper · Right-click to pause or resume';
          e.setAttribute('aria-label', stats[job.type].name + ' · ' + e.title);
          e.append(icon(job.type), document.createElement('i'), document.createElement('span'));
          e.onclick = () => {
            game.cancel(i);
            sound('click');
            jobsHUD();
          };
          const toggleJob = () => {
            const current = game.queue[0][i];
            if (current) current.paused = !current.paused;
            sound('click');
            jobsHUD();
          };
          e.oncontextmenu = (event) => {
            event.preventDefault();
            if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) return;
            toggleJob();
          };
          TouchControls.onHold(e, toggleJob);
        }
        $('queue').append(e);
      }
    }
    const workers = game.jobs();
    jobs.forEach((job, i) => {
      const slot = $('queue').children[i];
      slot.querySelector('i').style.width = (1 - job.left / game.trainingTime(job.type)) * 100 + '%';
      const countdown = slot.querySelector('span');
      countdown.hidden = !workers[i] && !job.paused && game.ready(producer(job.type));
      countdown.textContent = workers[i] ? Math.ceil(job.left * (game.power().low ? 2 : 1)) + 's' : 'Paused';
    });
  }
  function hud() {
    $('cash').textContent = game.cash[0].toLocaleString('en-US');
    $('pop').textContent = game.used(0) + ' / ' + game.capacity(0);
    $('timer').textContent = timeString(game.time);
    const power = game.power();
    const wait = Math.max(0, Math.ceil(game.nextStrike - game.time));
    $('support').disabled = !!wait || power.low;
    const empWait = Math.max(0, Math.ceil(game.nextEmp - game.time));
    $('emp').hidden = !game.ready('radar');
    $('emp').disabled = !!empWait || power.low;
    $('emp-time').textContent = power.low ? 'Low power' : empWait ? timeString(empWait) : 'Ready';
    $('strike-time').textContent = power.low ? 'Low power' : wait ? timeString(wait) : 'Ready';
    $('support').querySelector('i').style.width =
      Math.max(0, 100 - (wait * 100) / (game.nextStrike === 60 ? 60 : 90)) + '%';
    $('objective-text').textContent = game.objective();
    if (game.forwardMine) {
      const { delivered, quota } = game.forwardMine;
      $('objective-label').textContent = game.minePending
        ? 'Marked mine ' + delivered.toLocaleString('en-US') + ' / ' + quota.toLocaleString('en-US')
        : 'Marked mine complete';
    }
    $('watts').textContent = power.draw + ' / ' + power.output;
    $('energy').classList.toggle('low', power.low);
    if (power.low && !wasLow)
      toast('Low power · Build a generator to restore sentries and production speed', true);
    wasLow = power.low;
    updateRequirements();
    jobsHUD();
    selectionHUD();
  }
  function updateRequirements() {
    const mobile = game.base()?.type === 'mobile';
    $('convoy-card').hidden = !mobile;
    $('tabs').hidden = $('catalog').hidden = mobile;
    for (const b of $('catalog').children) {
      const type = b.dataset.type;
      b.classList.toggle('poor', stats[type].cost > game.cash[0]);
      const need = game.requirement(type);
      b.classList.toggle('locked', !!need);
      const reason = need ? (need === 'mobile' ? 'Deploy HQ' : 'Needs ' + stats[need].name) : '';
      if (b.dataset.need !== reason) b.dataset.need = reason;
    }
  }
  function saveBattle() {
    if (!started || game.winner !== null) return;
    if (!Operations.store(game) && !saveWarning) {
      toast('Local saves unavailable · Keep this window open to continue', true);
      saveWarning = true;
    }
    saveAt = game.time + 10;
  }
  function reset(
    index = game.map.id,
    level = game.level,
    skirmish = game.skirmish,
    saved = null,
    settings = game?.options,
    fog = game?.fog
  ) {
    game = saved ? World.restore(saved) : new World(index, level, skirmish, fog, settings);
    if (!saved) Operations.clear();
    started = !!saved;
    saveAt = game.time + 10;
    wasLow = false;
    speed = 1;
    $('speed').textContent = '1×';
    targetIndex = 0;
    accumulator = 0;
    keys.clear();
    groups.clear();
    down = null;
    queueKey = '';
    selectKey = '';
    $('toast').hidden = true;
    $('map-title').textContent = game.mission.name;
    $('objective-label').textContent = skirmish
      ? 'Skirmish'
      : Operations.number(index) + ' / ' + game.mission.role;
    view.load(game.map);
    panel(false);
    const mobile = game.base().type === 'mobile';
    $('navy').hidden = $('fleet').hidden = $('naval-help').hidden = !game.map.naval;
    $('army').title = game.map.naval ? 'Select ground combat units' : 'Select all combat units';
    $('tabs').classList.toggle('maritime', !!game.map.naval);
    select(mobile ? [game.base()] : game.owned(0).filter(game.map.naval ? fleetUnit : combatVehicle));
    openTab(mobile ? 'buildings' : game.map.naval ? 'navy' : 'units', false);
    if (modal.open) modal.close();
    hud();
    view.draw(game, selected, null, 0, 0);
    if (saved) show('pause');
  }
  function missionsMenu(next = false) {
    gestures.cancel();
    panel(false);
    saveBattle();
    keys.clear();
    cancel();
    down = null;
    view.drag = null;
    $('tooltip').hidden = true;
    if (modal.open) modal.close();
    Operations.show(game, next);
  }
  function show(state) {
    gestures.cancel();
    panel(false);
    dialogState = state;
    down = null;
    view.drag = null;
    keys.clear();
    cancel();
    $('tooltip').hidden = true;
    const result = game.winner !== null,
      won = game.winner === 0;
    const guide = state === 'guide',
      restart = state === 'confirm';
    const final = won && !game.skirmish && game.map.id === missions.length - 1;
    const clear = final && Operations.completed();
    const mission = game.mission;
    $('context').textContent =
      (game.skirmish ? 'Skirmish' : 'Mission ' + Operations.number(game.map.id)) +
      ' / ' +
      mission.name +
      ' / ' +
      game.difficulty.name +
      (game.faction ? ' / ' + Ridge.factions[game.faction].name : '');
    $('heading').textContent = guide
      ? 'Field manual'
      : restart
        ? 'Restart battle?'
        : result
          ? won
            ? clear
              ? 'Campaign complete'
              : 'Victory'
            : 'Defeat'
          : 'Paused';
    $('detail').hidden = guide;
    $('manual').hidden = !guide;
    const loss = game.minePending
      ? 'Marked mine delivery fell short. ' +
        game.forwardMine.delivered.toLocaleString('en-US') +
        ' of ' +
        game.forwardMine.quota.toLocaleString('en-US') +
        ' copper arrived.'
      : 'The convoy left before the copper quota was met.';
    const report =
      (won
        ? game.skirmish
          ? 'The enemy headquarters fell.'
          : mission.victory
        : game.base() && game.goal === 'escort'
          ? 'Two freighters were lost. The blockade held.'
          : game.base() && mission.deadline
            ? loss
            : 'Your headquarters fell.') +
      '\n' +
      timeString(game.time) +
      '  ·  ' +
      game.kills +
      ' enemy units destroyed  ·  ' +
      game.losses +
      ' lost';
    $('detail').textContent = restart
      ? 'Restarting replaces the current battle. Cleared missions will stay on record.'
      : result
        ? report
        : game.skirmish
          ? 'Destroy their headquarters and protect your own.'
          : mission.brief;
    $('restart').hidden = guide || result;
    $('restart').textContent = restart ? 'Yes, restart' : 'Restart';
    $('manual-button').hidden = guide || restart || result;
    $('menu-button').hidden = guide || restart;
    $('menu-button').textContent = result && won && final ? 'Replay' : 'Missions';
    $('resume').textContent = result
      ? !won
        ? 'Retry'
        : game.skirmish
          ? 'Play again'
          : final
            ? 'Mission board'
            : 'Next mission'
      : restart
        ? 'Cancel'
        : guide
          ? 'Back to game'
          : 'Resume';
    if (!result) saveBattle();
    if (!modal.open) modal.showModal();
    $('resume').focus();
  }
  function resume() {
    if (game.winner === 0 && !game.skirmish) {
      if (game.map.id + 1 < missions.length) reset(game.map.id + 1);
      else missionsMenu(true);
    } else if (game.winner !== null) reset();
    else if (dialogState === 'confirm') show('pause');
    else modal.close();
  }
  function pause() {
    if (!modal.open) show('pause');
    else if (game.winner === null) resume();
    else missionsMenu();
  }
  function loadCraft(boat, troops) {
    const count = game.board(boat, troops);
    if (!count) {
      toast(boat.cargo.length === 4 ? 'Landing craft full' : 'Move within 270 of troops to load', true);
      return;
    }
    started = true;
    select([boat]);
    sound('launch');
    toast('Troops aboard · Choose land to disembark');
    hud();
  }
  function order(p, right = false, shift = false, touch = false) {
    if (placing) {
      if (right) {
        cancel();
        return;
      }
      if (placing === 'strike' || placing === 'emp') {
        const error = placing === 'emp' ? game.emp(p) : game.strike(p);
        cancel();
        if (error) toast(error, true);
        else {
          sound('ready');
          hud();
        }
        return;
      }
      const pos = game.site(placing, p),
        error = game.construct(placing, pos);
      if (error) {
        toast(error, true);
        return;
      }
      started = true;
      cancel();
      view.pulse(pos);
      sound('click');
      hud();
      return;
    }
    const target = view.pick(game, p, touch);
    const first = selected[0];
    if (rally || (right && first && ['factory', 'barracks', 'pad', 'shipyard'].includes(first.type))) {
      first.rally = p;
      view.pulse(p, '#93eaff');
      cancel();
      sound('click');
      return;
    }
    if (
      !shift &&
      !attackMove &&
      target?.hangar &&
      !target.team &&
      selected.length &&
      selected.every((u) => stats[u.type].air)
    ) {
      const count = game.dock(target, selected);
      if (!count) {
        toast(
          selected.every((u) => u.mode === 'dock' && u.carrierId === target.id)
            ? 'Already returning to this carrier'
            : 'Carrier full · Six aircraft assigned',
          true
        );
        return;
      }
      started = true;
      const remaining = selected.filter((u) => u.carrierId !== target.id);
      select(remaining.length ? remaining : [target]);
      view.pulse(target, '#93eaff');
      sound('click');
      toast(
        count +
          ' inbound' +
          (remaining.length ? ' · Carrier full · Others still selected' : ' · Auto launch off')
      );
      return;
    }
    if (
      !shift &&
      !attackMove &&
      target?.type === 'landing' &&
      !target.team &&
      !selected.includes(target) &&
      selected.some((u) => combatVehicle(u) && !stats[u.type].ship && !stats[u.type].air)
    ) {
      loadCraft(target, vehicles());
      return;
    }
    if (!right && !attackMove && target && !target.team) {
      if (shift && stats[target.type].speed) {
        select(
          selected.includes(target) ? vehicles().filter((v) => v !== target) : vehicles().concat(target)
        );
      } else {
        select([target]);
        if (['factory', 'barracks'].includes(target.type)) openTab('units');
        if (target.type === 'pad' || target.type === 'radar') openTab('air');
        if (['shipyard', 'battery', 'sonar'].includes(target.type)) openTab('navy');
        if (target.type === 'hq') openTab('buildings');
      }
      sound(stats[target.type].sonar ? 'sonar' : 'click');
      return;
    }
    const moving = vehicles();
    if (!moving.length) {
      if (!right) select([]);
      return;
    }
    const deposit = game.map.ore.find((o) => distance(o, p) < 72);
    if (!attackMove && target?.team === 1 && moving.some(combatVehicle)) {
      if (game.shield && target.type === 'hq') {
        toast(
          game.goal === 'armada'
            ? 'Sink the flagship and take the island relay'
            : game.goal === 'stronghold'
              ? 'Secure both relays to remove the shield'
              : 'Destroy both generators to remove the shield',
          true
        );
        return;
      }
      const attackers = moving.filter((v) => combatVehicle(v) && canHit(v, target));
      if (!attackers.length) {
        toast(
          game.map.naval
            ? 'This unit cannot attack that target'
            : 'Use scouts, rockets or interceptors against aircraft',
          true
        );
        return;
      }
      game.order(attackers, target, 'attack');
      view.pulse(target, '#ff6347');
    } else if (deposit && moving.some((e) => e.type === 'miner') && !attackMove) {
      game.order(
        moving.filter((e) => e.type === 'miner'),
        deposit,
        'mine'
      );
      view.pulse(deposit, '#ffd250');
    } else {
      game.order(attackMove ? moving.filter(combatVehicle) : moving, p, attackMove ? 'advance' : 'move');
      view.pulse(p, attackMove ? '#ffbc50' : undefined);
    }
    cancel();
    sound('click');
    started = true;
  }
  function local(e) {
    const r = field.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function selectBox({ start: a, end: b }, add = false) {
    const inside = game
      .owned(0)
      .filter((v) => stats[v.type].speed && (v.x - a.x) * (v.x - b.x) <= 0 && (v.y - a.y) * (v.y - b.y) <= 0);
    select(add ? vehicles().concat(inside) : inside);
    sound('click');
  }
  const gestures = new TouchControls.Gestures({
    tap(p) {
      view.mouse = null;
      order(view.world(p), false, false, true);
    },
    drag(start, end, done) {
      if (placing || attackMove || rally) {
        view.mouse = end;
        if (done) this.tap(end);
        return;
      }
      view.drag = { start: view.world(start), end: view.world(end) };
      if (done) {
        selectBox(view.drag);
        view.drag = null;
      }
    },
    camera(factor, to, from) {
      view.magnify(factor, to, from);
    },
    inspect(p) {
      if (placing || attackMove || rally) return false;
      const unit = view.pick(game, view.world(p), true);
      if (!unit) return false;
      const s = stats[unit.type];
      toast(s.name + ' · ' + Math.ceil(unit.hp) + '/' + s.hp + ' HP · ' + s.info);
      return true;
    },
    clear() {
      view.mouse = view.drag = view.edge = null;
    },
  });
  document.addEventListener('pointerdown', (e) => {
    view.edge = null;
    if (e.pointerType === 'touch') $('tooltip').hidden = true;
  });
  field.onpointerdown = (e) => {
    if (modal.open || down) return;
    if (panelOpen()) return panel(false);
    const p = local(e);
    field.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch') {
      gestures.down(e.pointerId, p);
      if (placing && gestures.points.size === 1) view.mouse = p;
      return;
    }
    down = {
      p,
      world: view.world(p),
      x: view.x,
      y: view.y,
      button: e.button,
      pan: e.altKey || e.button === 1,
      shift: e.shiftKey,
    };
  };
  field.onpointermove = (e) => {
    if (e.pointerType === 'touch') return gestures.move(e.pointerId, local(e));
    const p = (view.mouse = local(e));
    const mouse = e.pointerType === 'mouse' || !e.pointerType;
    if (mouse && mouseHover.matches && !e.buttons && !down && !panelOpen()) {
      view.trackEdge(p, performance.now());
    } else view.edge = null;
    if (down?.pan) {
      view.focus(down.x + (down.p.x - p.x) / view.scale, down.y + (down.p.y - p.y) / view.scale);
      return;
    }
    if (down && !placing && down.button === 0 && distance(down.p, p) > 5) {
      view.drag = { start: down.world, end: view.world(p) };
      return;
    }
    const hover = view.pick(game, view.world(p));
    field.style.cursor =
      placing || attackMove ? 'crosshair' : hover ? 'pointer' : vehicles().length ? 'crosshair' : 'default';
  };
  field.onpointerleave = () => {
    view.edge = null;
    if (!down) view.mouse = null;
  };
  field.ondblclick = (event) => {
    if (event.button !== 0 || placing || !game) return;
    const target = view.pick(game, view.world(local(event)));
    if (target && !target.team && stats[target.type].speed)
      select(game.owned(0, target.type).filter((v) => view.visible(v, 0)));
  };
  field.onpointercancel = () => {
    gestures.cancel();
    down = null;
  };
  field.onpointerup = (e) => {
    if (e.pointerType === 'touch') return gestures.up(e.pointerId, local(e));
    if (!down) return;
    if (view.drag) {
      selectBox(view.drag, down.shift);
    } else if (!down.pan) order(view.world(local(e)), down.button === 2 || e.ctrlKey, down.shift);
    down = null;
    view.drag = null;
  };
  field.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (modal.open) return;
      view.edge = null;
      if (e.ctrlKey || e.metaKey) view.magnify(Math.exp(-e.deltaY * 0.009), local(e));
      else view.focus(view.x + e.deltaX / view.scale, view.y + e.deltaY / view.scale);
    },
    { passive: false }
  );
  let previousScale = 1;
  field.addEventListener('gesturestart', (e) => {
    e.preventDefault();
    previousScale = 1;
  });
  field.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    if (gestures.points.size) return;
    view.magnify(e.scale / previousScale, local(e));
    previousScale = e.scale;
  });
  function navigatorPoint(e) {
    const r = map.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) / r.width) * W, 0, W),
      y: clamp(((e.clientY - r.top) / r.height) * H, 0, H),
    };
  }
  map.onpointerdown = (e) => {
    const p = navigatorPoint(e);
    if (e.button === 2 || e.ctrlKey) {
      order(p, true);
      return;
    }
    map.setPointerCapture(e.pointerId);
    view.focus(p.x, p.y);
  };
  map.onpointermove = (e) => {
    if (!map.hasPointerCapture(e.pointerId)) return;
    const p = navigatorPoint(e);
    view.focus(p.x, p.y);
  };
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  $('in').onclick = () => view.magnify(1.2);
  $('out').onclick = () => view.magnify(1 / 1.2);
  $('objective').onclick = () => {
    if (!$('objective-text').offsetWidth) toast(game.objective());
    const targets = game.targets;
    const p = targets[targetIndex++ % targets.length];
    if (p) {
      view.focus(p.x, p.y);
      view.pulse(p, '#ffce61');
    }
  };
  function targetPower(action) {
    const activate = placing !== action;
    cancel();
    if (!activate) return;
    placing = action;
    $(action === 'strike' ? 'support' : 'emp').classList.add('active');
    promptOrder(
      action === 'strike' ? 'Select airstrike target' : 'Disable enemy vehicles and structures for 10s'
    );
  }
  $('support').onclick = () => targetPower('strike');
  $('emp').onclick = () => targetPower('emp');
  $('speed').onclick = () => {
    speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    $('speed').textContent = speed + '×';
    sound('click');
  };
  $('convoy-art').append(icon('mobile'));
  $('deploy-here').onclick = $('unpack').onclick = () => {
    const mobile = game.base();
    if (mobile?.type !== 'mobile') return;
    const error = game.deploy(mobile);
    if (error) {
      select([mobile]);
      view.focus(mobile.x, mobile.y);
      toast(error, true);
      return;
    }
    started = true;
    view.focus(mobile.x, mobile.y);
    select([mobile]);
    openTab('buildings');
    sound('deploy');
    hud();
  };
  $('rally').onclick = () => {
    const next = !rally;
    cancel();
    rally = next;
    $('rally').classList.toggle('active', rally);
    if (rally) promptOrder('Choose a rally point');
  };
  $('sell').onclick = () => {
    if (game.sell(selected[0])) {
      select([]);
      started = true;
      sound('click');
      hud();
    }
  };
  $('repair').onclick = () => {
    if (game.repair(selected[0])) {
      started = true;
      sound('click');
      hud();
    }
  };
  function centerBase() {
    const home = game.base();
    if (!home) return;
    if (game.convoy) view.focus(home.x, home.y);
    else view.home();
    view.pulse(home);
  }
  $('board').onclick = () => loadCraft(selected[0], game.owned(0));
  function cycleShip(type) {
    const boats = game.owned(0, type);
    if (!boats.length) return toast('Build a ' + stats[type].name.toLowerCase() + ' at the shipyard');
    const home = boats.find((v) => v.id === selected[0]?.carrierId);
    const boat = home || boats[(boats.indexOf(selected[0]) + 1) % boats.length];
    select([boat]);
    view.focus(boat.x, boat.y);
  }
  $('carrier').onclick = () => cycleShip('carrier');
  $('landing').onclick = () => cycleShip('landing');
  $('launch').onclick = () => launch();
  $('recall').onclick = () => {
    cancel();
    const count = game.recall(selected[0]);
    if (!count) return;
    started = true;
    sound('click');
    toast(count + ' returning · Auto launch off');
    selectionHUD();
  };
  $('auto-launch').onclick = () => {
    cancel();
    const ship = selected[0];
    ship.hold = !ship.hold;
    started = true;
    sound('click');
    selectionHUD();
  };
  $('fleet').onclick = () => {
    const fleet = game.owned(0).filter(fleetUnit);
    if (!fleet.length) return toast('Build ships at a shipyard');
    select(fleet);
    sound(fleet.some((v) => stats[v.type].sonar) ? 'sonar' : 'click');
  };
  function selectArmy() {
    const army = game
      .owned(0)
      .filter((u) => combatVehicle(u) && (!game.map.naval || (!stats[u.type].air && !stats[u.type].ship)));
    if (!army.length) {
      toast('Train combat units at a factory');
      return;
    }
    select(army);
    sound('click');
  }
  function productionShortcut(id, name, action) {
    const button = $(id);
    // Hold to use the map shortcut without opening production.
    TouchControls.onHold(button, action);
    button.onclick = () => {
      action();
      if (touchUI()) openTab(name);
    };
  }
  productionShortcut('home', 'buildings', centerBase);
  productionShortcut('army', 'units', selectArmy);
  $('stop').onclick = () => {
    cancel();
    game.order(vehicles(), null, 'stop');
    sound('click');
  };
  $('attack').onclick = () => {
    if (!selected.some(combatVehicle)) return;
    const next = !attackMove;
    cancel();
    attackMove = next;
    $('attack').classList.toggle('active', attackMove);
    if (attackMove) promptOrder('Attack move · Choose a destination');
  };
  $('units').onclick = () => openTab('units');
  $('buildings').onclick = () => openTab('buildings');
  $('air').onclick = () => openTab('air');
  $('navy').onclick = () => openTab('navy');
  const testSound = $('test-sound');
  const testLabel = testSound.querySelector('span');
  function setMuted(muted) {
    Effects.setMuted(muted);
    for (const button of [$('mute'), testSound])
      button.querySelector('use').setAttribute('href', muted ? '#sound-off' : '#sound-on');
    $('mute').title = (muted ? 'Unmute' : 'Mute') + ' effects (M)';
    $('mute').setAttribute('aria-label', $('mute').title);
    testLabel.textContent = muted ? 'Enable sound' : 'Test sound';
    testSound.classList.remove('failed', 'playing');
  }
  $('mute').onclick = async () => {
    setMuted(!Effects.muted);
    if (Effects.muted) return;
    if (!(await sound('test')) && !Effects.muted) toast('Sound unavailable', true);
  };
  testSound.onclick = async () => {
    if (testSound.classList.contains('playing')) return;
    setMuted(false);
    testSound.classList.add('playing');
    testLabel.textContent = 'Playing…';
    if (await sound('test')) {
      setTimeout(() => {
        testSound.classList.remove('playing');
        if (!Effects.muted) testLabel.textContent = 'Test sound';
      }, 1150);
    } else if (!Effects.muted) {
      testSound.classList.replace('playing', 'failed');
      testLabel.textContent = 'Retry sound';
    }
  };
  $('operations').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button && button !== testSound && button !== $('deploy') && button !== $('continue')) sound('click');
  });
  $('choose').onclick = $('mission-menu').onclick = () => missionsMenu();
  $('menu-button').onclick = () => {
    if (game.winner === 0 && !game.skirmish && game.map.id === missions.length - 1) reset();
    else missionsMenu();
  };
  $('pause').onclick = pause;
  $('guide').onclick = $('manual-button').onclick = () => show('guide');
  $('resume').onclick = resume;
  $('restart').onclick = () => (dialogState === 'confirm' ? reset() : show('confirm'));
  modal.oncancel = (e) => {
    e.preventDefault();
    if ($('rotate').hidden && game.winner === null) resume();
  };
  document.addEventListener('keydown', (e) => {
    if (inMenu() || !$('rotate').hidden) return;
    view.edge = null;
    if (!modal.open && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        if (vehicles().length) {
          groups.set(e.key, vehicles());
          toast('Group ' + e.key + ' assigned');
        }
      } else {
        const group = (groups.get(e.key) || []).filter((v) => v.hp > 0);
        if (group.length) {
          if (selected.length === group.length && group.every((v) => selected.includes(v)))
            view.focus(group[0].x, group[0].y);
          select(group);
        }
      }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (placing || attackMove || rally) cancel();
      else pause();
      return;
    }
    if (modal.open) return;
    if (key.startsWith('arrow')) {
      e.preventDefault();
      keys.add(key);
      return;
    }
    if (e.repeat) return;
    if (!$('convoy-card').hidden && (hotkeys.includes(key) || key === 'tab')) {
      e.preventDefault();
      toast('Deploy the mobile HQ with D to unlock production');
      return;
    }
    if (hotkeys.includes(key)) {
      const button = $('catalog').children[hotkeys.indexOf(key)];
      button?.dispatchEvent(new MouseEvent('click', { shiftKey: e.shiftKey }));
      return;
    }
    if (key === 'tab') {
      e.preventDefault();
      const names = Object.keys(tabs).filter((name) => !$(name).hidden);
      openTab(names[(names.indexOf(tab) + 1) % names.length]);
      return;
    }
    if ((key === 'l' || key === 'c') && game.map.naval) {
      cycleShip(key === 'c' ? 'carrier' : 'landing');
      return;
    }
    if (key === ' ' || key === 'f') {
      e.preventDefault();
      return key === ' ' ? centerBase() : selectArmy();
    }
    const id = {
      n: 'fleet',
      b: 'support',
      v: 'emp',
      d: 'unpack',
      a: 'attack',
      s: 'stop',
      m: 'mute',
      p: 'pause',
      '?': 'guide',
      '+': 'in',
      '=': 'in',
      '-': 'out',
    }[key];
    if (id && !$(id).hidden) {
      e.preventDefault();
      $(id).click();
    }
  });
  document.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  function suspend() {
    keys.clear();
    gestures.cancel();
    down = null;
    if (started && !modal.open && !inMenu()) show('pause');
  }
  window.addEventListener('blur', suspend);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
  });
  let last = 0,
    accumulator = 0,
    t = 0,
    refresh = 0;
  function resize() {
    const touch = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
    document.body.classList.toggle('touch-ui', touch || workshop.offsetWidth > 0);
    $('rotate').hidden = !touch || innerWidth >= innerHeight;
    if (!$('rotate').hidden) return suspend();
    if (!workshop.offsetWidth) panel(false);
    if (!view.resize()) return;
    gestures.cancel();
    down = null;
    if (game && !inMenu()) view.draw(game, selected, placing, t, 0);
  }
  window.addEventListener('resize', resize);
  // Mobile browser bars and safe areas can settle after the window resize event.
  if (window.ResizeObserver) new ResizeObserver(resize).observe(field);
  resize();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) * 0.001);
    last = now;
    if (!modal.open && !inMenu() && game) {
      t += dt;
      if (keys.size) {
        view.pan(
          keys.has('arrowright') - keys.has('arrowleft'),
          keys.has('arrowdown') - keys.has('arrowup'),
          dt
        );
      } else view.scrollEdge(now, dt);
      if (started) {
        accumulator += dt * speed;
        while (accumulator >= 1 / 30) {
          game.tick(1 / 30);
          accumulator -= 1 / 30;
        }
        for (const e of game.events) {
          if (e.kind === 'notice') toast(e.text);
          if (e.kind === 'alert') {
            toast(e.text, true);
            sound('alert');
          }
          if (e.kind === 'ready' && !e.team) {
            sound('ready');
            if (!view.visible(e)) toast(stats[e.type].name + ' ready');
          }
          if (e.kind === 'shot' && view.visible(e)) {
            const effect =
              e.type === 'sub'
                ? 'torpedo'
                : ['battery', 'cruiser', 'destroyer'].includes(e.type)
                  ? 'salvo'
                  : 'shot';
            sound(effect);
          }
          if (['boom', 'launch'].includes(e.kind) && view.visible(e)) sound(e.kind);
          if (e.kind === 'contact') sound('sonar');
          if (e.kind === 'boom' && e.team === 0 && stats[e.type].w)
            toast(stats[e.type].name + ' destroyed', true);
          view.effect(e);
        }
        game.events.length = 0;
        if (selected.some((e) => e.hp <= 0)) select(selected.filter((e) => e.hp > 0));
        if (game.winner !== null) {
          Operations.finish(game);
          show('result');
        } else if (game.time >= saveAt) saveBattle();
      }
      if (now > refresh) {
        hud();
        refresh = now + 125;
      }
      view.draw(game, selected, placing, t, dt);
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('pagehide', saveBattle);
  Operations.menu(reset, () => !!game && started && game.winner === null);
  document.body.dataset.ready = 'true';
  requestAnimationFrame(frame);
})();
