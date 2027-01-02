// Ridge Command — deterministic skirmish rules. All distances are in map pixels.
(function (root) {
  'use strict';
  const W = 2048,
    H = 1280,
    BUILD_RANGE = 380,
    STRIKE_RADIUS = 118,
    TILE = 16,
    NX = W / TILE,
    NY = H / TILE;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const { missions, maps, originalBattlefield } =
    typeof module !== 'undefined' ? require('./campaign.js') : root.Campaign;
  const navy = typeof module !== 'undefined' ? require('./navy.js') : root.Navy;
  const stats = {
    ...navy.stats,
    mobile: {
      name: 'Mobile HQ',
      hp: 1300,
      speed: 65,
      r: 30,
      cap: 18,
      info: 'Drive to clear ground, then deploy to start your base.',
    },
    pad: {
      name: 'Helipad',
      cost: 550,
      time: 14,
      hp: 790,
      w: 112,
      h: 84,
      power: -30,
      info: 'Builds one aircraft at a time. Set a rally point to send patrols out.',
    },
    radar: {
      name: 'Radar',
      cost: 480,
      time: 13,
      hp: 575,
      w: 84,
      h: 70,
      power: -20,
      info: 'Extends vision and enables EMP pulses. Needs power.',
    },
    gunship: {
      name: 'Gunship',
      cost: 470,
      time: 16,
      hp: 186,
      speed: 145,
      r: 23,
      supply: 3,
      air: true,
      range: 190,
      damage: 42,
      reload: 1.15,
      info: 'Flies over terrain. Raids ground targets. Vulnerable to interceptors, scouts, rockets and sentries.',
    },
    jet: {
      name: 'Interceptor',
      cost: 330,
      time: 10,
      hp: 155,
      speed: 225,
      r: 19,
      supply: 2,
      air: true,
      range: 228,
      damage: 54,
      reload: 0.9,
      info: 'Hunts aircraft and scouts ahead. Light damage against ground targets.',
    },
    scout: {
      name: 'Scout',
      cost: 120,
      time: 5,
      hp: 115,
      speed: 144,
      r: 16,
      range: 145,
      damage: 9,
      reload: 0.55,
      supply: 1,
      info: 'Fast patrol car. Spots enemies and can fire at aircraft.',
    },
    tank: {
      name: 'Tank',
      cost: 250,
      time: 9,
      hp: 315,
      speed: 82,
      r: 21,
      range: 190,
      damage: 44,
      reload: 1.55,
      supply: 2,
      info: 'Armored frontline vehicle.',
    },
    gun: {
      name: 'Artillery',
      cost: 400,
      time: 14,
      hp: 145,
      speed: 62,
      r: 21,
      range: 315,
      damage: 85,
      reload: 3.35,
      supply: 3,
      info: 'Long range with splash damage. Keep behind tanks.',
    },
    miner: {
      name: 'Harvester',
      cost: 300,
      time: 11,
      hp: 235,
      speed: 78,
      r: 22,
      supply: 1,
      info: 'Collects copper and delivers it to a refinery.',
    },
    rifle: {
      name: 'Rifle squad',
      cost: 90,
      time: 4,
      hp: 110,
      r: 16,
      speed: 94,
      range: 136,
      damage: 10,
      reload: 0.55,
      supply: 1,
      infantry: true,
      info: 'Three riflemen. Fast to train and effective against infantry.',
    },
    rocket: {
      name: 'Rocket team',
      cost: 190,
      time: 8,
      hp: 105,
      r: 16,
      speed: 68,
      range: 222,
      damage: 52,
      reload: 2.2,
      supply: 1,
      infantry: true,
      info: 'Anti-armor and anti-air. Vulnerable at close quarters.',
    },
    barracks: {
      name: 'Barracks',
      cost: 280,
      time: 9,
      hp: 680,
      w: 100,
      h: 68,
      power: -10,
      info: 'Trains rifle and rocket squads alongside vehicle production.',
    },
    power: {
      name: 'Generator',
      cost: 230,
      time: 8,
      hp: 580,
      w: 76,
      h: 62,
      power: 80,
      info: 'Provides 80 power. A shortage stops sentries and slows training.',
    },
    hq: {
      power: 100,
      name: 'Headquarters',
      hp: 1850,
      w: 146,
      h: 98,
      cap: 18,
      info: 'Keep your HQ standing. Losing it ends the match.',
    },
    factory: {
      power: -30,
      name: 'Factory',
      cost: 650,
      time: 19,
      hp: 1050,
      w: 148,
      h: 99,
      info: 'Every factory can produce one vehicle at a time.',
    },
    refinery: {
      power: -20,
      name: 'Refinery',
      cost: 450,
      time: 14,
      hp: 900,
      w: 119,
      h: 83,
      info: 'Drop-off point for harvesters. Build close to copper.',
    },
    tower: {
      power: -20,
      name: 'Sentry',
      cost: 350,
      time: 12,
      hp: 640,
      w: 64,
      h: 58,
      range: 245,
      damage: 32,
      reload: 1.15,
      info: 'Automatically fires on nearby ground and air targets.',
    },
    depot: {
      name: 'Depot',
      cost: 250,
      time: 9,
      hp: 550,
      w: 88,
      h: 62,
      cap: 10,
      info: 'Adds 10 supply for a larger army.',
    },
  };
  const units = ['scout', 'tank', 'gun', 'miner', 'rifle', 'rocket'],
    buildings = ['tower', 'depot', 'refinery', 'factory', 'barracks', 'power'],
    air = ['pad', 'gunship', 'radar', 'jet'];
  const factions = {
    guard: { name: 'Ridge Guard', perk: 'Tanks and artillery train 20% faster.' },
    frontier: { name: 'Frontier Corps', perk: 'Harvesters deliver 175 copper instead of 140.' },
    sky: { name: 'Sky Patrol', perk: 'Start with an extra interceptor. Aircraft train 20% faster.' },
  };
  const canHit = (v, t) => {
    if (v.hangar) return v.hangar.some((u) => canHit(u, t));
    if (v.type === 'sub') return !!stats[t.type].ship || t.type === 'shipyard';
    if (v.type === 'battery') return !!stats[t.type].ship;
    if (t.type === 'sub') return ['destroyer', 'sub', 'battery', 'gunship', 'carrier'].includes(v.type);
    return !stats[t.type].air || ['rocket', 'scout', 'tower', 'jet', 'destroyer'].includes(v.type);
  };
  const rank = (v) => Math.min(3, Math.floor((v.kills || 0) / 2));
  const timeLeft = (seconds) => {
    const s = Math.max(0, Math.ceil(seconds - 1e-7));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const edge = (p, b) => {
    const spec = stats[b.type];
    return spec.w
      ? Math.hypot(
          Math.max(0, Math.abs(p.x - b.x) - spec.w / 2),
          Math.max(0, Math.abs(p.y - b.y) - spec.h / 2)
        )
      : distance(p, b);
  };
  const point = (i) => ({ x: ((i % NX) + 0.5) * TILE, y: (Math.floor(i / NX) + 0.5) * TILE });
  const cell = (x, y) => clamp(Math.floor(y / TILE), 0, NY - 1) * NX + clamp(Math.floor(x / TILE), 0, NX - 1);
  const grounds = new WeakMap();
  // A* can lower the cost of a queued square. Track its heap position so
  // changing a route doesn't require searching or duplicating the whole list.
  class Frontier {
    constructor(start) {
      this.heap = [start];
      this.position = new Int32Array(NX * NY);
      this.score = new Float32Array(NX * NY);
    }
    put(cell, index) {
      this.heap[index] = cell;
      this.position[cell] = index;
    }
    update(cell, cost, present) {
      this.score[cell] = cost;
      let i = present ? this.position[cell] : this.heap.length;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (this.score[this.heap[parent]] <= cost) break;
        this.put(this.heap[parent], i);
        i = parent;
      }
      this.put(cell, i);
    }
    take() {
      const heap = this.heap,
        first = heap[0],
        last = heap.pop();
      if (!heap.length) return first;
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && this.score[heap[child + 1]] < this.score[heap[child]]) child++;
        if (this.score[last] <= this.score[heap[child]]) break;
        this.put(heap[child], i);
        i = child;
      }
      this.put(last, i);
      return first;
    }
  }
  function terrainGrid(map) {
    if (grounds.has(map)) return grounds.get(map);
    const { water, onBridge, groves, rocks } = map;
    const ground = new Uint8Array(NX * NY);
    const obstacles = groves.concat(rocks, map.masonry);
    for (let i = 0; i < ground.length; i++) {
      const p = point(i);
      ground[i] =
        p.x < 18 ||
        p.x > W - 18 ||
        p.y < 18 ||
        p.y > H - 18 ||
        (water(p.x, p.y, 21) && !onBridge(p.x, p.y, 14)) ||
        obstacles.some((c) => distance(p, c) < c.r + 10);
    }

    grounds.set(map, ground);
    return ground;
  }
  const difficulties = [
    { name: 'Cadet', delay: 1.38, damage: 0.72, bonus: 500 },
    { name: 'Regular', delay: 1, damage: 1, bonus: 0 },
    { name: 'Veteran', delay: 0.78, damage: 1.18, bonus: 0 },
  ];
  const producer = (type) =>
    stats[type].ship ? 'shipyard' : stats[type].air ? 'pad' : stats[type].infantry ? 'barracks' : 'factory';
  class World {
    constructor(index = 0, level = 1, skirmish = false, fog = false, options = {}) {
      this.map = maps[index];
      this.mission = missions[index];
      this.level = level;
      this.difficulty = difficulties[level];
      this.skirmish = skirmish;
      this.fog = fog;
      this.options = { ...options };
      this.faction = skirmish || index >= 6 ? options.faction || 'guard' : null;
      this.convoy = skirmish ? !!options.convoy : !!this.mission.convoy;
      this.ai = skirmish ? options.ai || 'standard' : 'standard';
      this.nextEmp = 45;
      this.nextStrike = 60;
      this.flight = null;
      this.enemyFlight = null;
      this.goal = skirmish ? 'hq' : this.mission.goal;
      this.delivered = 0;
      if (!skirmish && this.mission.forwardMine) {
        const { index: deposit, quota } = this.mission.forwardMine;
        this.forwardMine = { ...this.map.ore[deposit], quota, delivered: 0 };
      }
      this.relays = ['capture', 'stronghold', 'patrol', 'landing', 'armada'].includes(this.goal)
        ? this.map.sites.map((p) => ({ ...p, elapsed: 0, secured: false, contested: false }))
        : [];
      this.kills = 0;
      this.losses = 0;
      this.time = 0;
      this.winner = null;
      this.nextId = 1;
      this.entities = [];
      this.events = [];
      const funds = (skirmish && options.funds) || (this.convoy ? 2800 : this.mission.cash);
      this.cash = [funds + this.difficulty.bonus, (skirmish && options.funds) || 1000];
      this.queue = [[], []];
      this.attacks = (skirmish && this.mission.skirmish) || this.mission;
      this.nextWave = this.attacks.first * this.difficulty.delay;
      if (skirmish && this.convoy) this.nextWave = Math.max(this.nextWave, 88 * this.difficulty.delay);
      if (this.ai === 'rush') this.nextWave *= 0.65;
      if (this.ai === 'siege') this.nextWave *= 1.25;
      this.wave = 0;
      this.think = 5;
      this.alert = 0;
      this.cycle = 0;
      this.ground = terrainGrid(this.map);
      this.blocked = this.ground.slice();
      if (this.map.naval) {
        this.waterGrid = Uint8Array.from(this.ground, (_, i) => {
          const p = point(i);
          return p.x < 29 || p.x > W - 29 || p.y < 29 || p.y > H - 29 || !this.map.water(p.x, p.y, -29);
        });
        this.sea = this.waterGrid.slice();
      }
      this.revision = 0;
      for (const pos of this.map.spawns) {
        if (this.convoy && !pos.team && stats[pos.type].w && pos.type !== 'hq') continue;
        if (this.convoy && !pos.team && pos.type === 'gunship') continue;
        this.spawn(this.convoy && !pos.team && pos.type === 'hq' ? 'mobile' : pos.type, pos.team, pos);
      }
      if (!skirmish && this.mission.relays) {
        for (const [x, y, ...guards] of this.mission.relays) {
          guards.forEach((type, i) => {
            const offset = (i - (guards.length - 1) / 2) * 48;
            const pos = this.map.horizontal ? { x: x + offset, y: y + 64 } : { x: x + 64, y: y + offset };
            this.spawn(type, 1, pos).guard = true;
          });
        }
      }
      if (this.faction === 'sky') {
        const home = this.base();
        this.spawn('jet', 0, { x: home.x + (this.map.reverse ? -130 : 130), y: home.y });
      }
      if (this.forwardMine) this.produce('miner', 1);
      if (this.map.naval && !skirmish) navy.objectives(this);
    }
    base() {
      return this.entities.find((v) => !v.team && (v.type === 'hq' || v.type === 'mobile') && v.hp > 0);
    }
    deploy(mobile) {
      if (!mobile || mobile.type !== 'mobile' || mobile !== this.base()) return 'Select the mobile HQ';
      const error = this.placement('hq', mobile, 0, mobile);
      if (error) return error + ' · Move the mobile HQ to clear ground';
      this.stop(mobile);
      mobile.hp = Math.ceil((stats.hq.hp * mobile.hp) / stats.mobile.hp);
      mobile.type = 'hq';
      this.remap();
      this.events.push({ kind: 'notice', text: 'HQ online · Place a generator near your flag' });
      return '';
    }
    sight(v) {
      if (v.type === 'radar' && !this.power(v.team).low) return 620;
      return ['scout', 'jet', 'patrol'].includes(v.type) ? 465 : Math.max(stats[v.type].range || 0, 180) + 85;
    }
    detected(sub, team) {
      return (
        sub.revealedUntil > this.time ||
        this.entities.some(
          (u) =>
            u.team === team &&
            u.hp > 0 &&
            !u.build &&
            !(u.disabledUntil > this.time) &&
            stats[u.type].sonar &&
            distance(u, sub) <= stats[u.type].sonar &&
            (u.type !== 'sonar' || !this.power(team).low)
        )
      );
    }
    visible(e) {
      if (e.team && e.type === 'sub') return this.detected(e, 0);
      // Base locations are known from the briefing. Enemy units need a spotter.
      if (!this.fog || !e.team || stats[e.type].w) return true;
      return this.entities.some((v) => !v.team && v.hp > 0 && !v.build && distance(e, v) <= this.sight(v));
    }
    strike(p) {
      if (this.nextStrike > this.time || this.flight) return 'Air support is rearming';
      if (this.power().low) return 'Restore power to call air support';
      this.flight = { x: p.x, y: p.y, elapsed: 0 };
      this.nextStrike = this.time + 90;
      return '';
    }
    emp(p) {
      if (!this.ready('radar')) return 'Build a radar station first';
      if (this.power().low) return 'Restore power to use radar';
      if (this.nextEmp > this.time) return 'EMP is recharging';
      this.nextEmp = this.time + 75;
      for (const v of this.owned(1)) {
        if (!stats[v.type].infantry && edge(p, v) <= 155) v.disabledUntil = this.time + 10;
      }
      this.events.push({ kind: 'emp', x: p.x, y: p.y });
      return '';
    }
    fly(dt, plane, targetTeam) {
      if (!plane) return null;
      plane.elapsed += dt;
      const impact = plane.impact ?? 1.5;
      if (!plane.dropped && plane.elapsed >= impact) {
        plane.dropped = true;
        for (const dx of [-65, 0, 65])
          this.events.push({ kind: 'boom', x: plane.x + dx, y: plane.y + dx * 0.2, big: true });
        for (const e of this.entities) {
          if (e.team !== targetTeam || e.hp <= 0 || stats[e.type].air) continue;
          if (edge(plane, e) <= STRIKE_RADIUS) this.hit(e, stats[e.type].w ? 340 : 225);
        }
      }
      return plane.elapsed >= impact + 1.5 ? null : plane;
    }
    snapshot() {
      const {
        map,
        level,
        skirmish,
        time,
        nextId,
        cash,
        queue,
        nextWave,
        wave,
        think,
        alert,
        cycle,
        delivered,
        relays,
        kills,
        losses,
        revision,
        fog,
        nextStrike,
        flight,
      } = this;
      // Combat targets are live objects and can point back at their attackers.
      const units = this.entities.map(({ target, ...e }) => ({ ...e, targetId: target?.id }));
      return {
        index: map.id,
        terrain: map.terrainVersion,
        level,
        skirmish,
        options: this.options,
        units,
        state: {
          time,
          nextId,
          cash,
          queue,
          nextWave,
          wave,
          think,
          alert,
          cycle,
          delivered,
          escorted: this.escorted,
          forwardMine: this.forwardMine,
          relays,
          kills,
          losses,
          revision,
          fog,
          nextStrike,
          nextEmp: this.nextEmp,
          flight,
          enemyFlight: this.enemyFlight,
        },
      };
    }
    static restore(saved) {
      const { index, level, skirmish, units, state } = structuredClone(saved);
      const world = new World(index, level, skirmish, state.fog, saved.options);
      if (!saved.terrain || saved.terrain === 1) {
        Object.assign(world, originalBattlefield(index));
        world.ground = terrainGrid(world.map);
      }
      Object.assign(world, state);
      // Battles started before Dust Run had a marked mine keep the original delivery goal.
      if (world.forwardMine && !state.forwardMine) {
        delete world.forwardMine;
        world.mission = {
          ...world.mission,
          brief:
            'Deliver 5,600 copper in 4:30. In this saved battle, every deposit counts toward the full quota.',
        };
      }
      const ids = new Map(units.map((u) => [u.id, u]));
      for (const u of units) {
        u.target = ids.get(u.targetId) || null;
        if (!u.target && u.mode === 'attack') world.stop(u);
        delete u.targetId;
      }
      world.entities = units;
      // Earlier saves stored the deployed gunships but had no deck inventory.
      for (const u of units) {
        if (u.type === 'carrier' && !u.hangar) world.equipCarrier(u, world.airborne(u));
        if (u.carrierId && !ids.has(u.carrierId)) delete u.carrierId;
      }
      world.remap();
      world.revision = state.revision;
      return world;
    }
    get shield() {
      if (this.goal === 'armada')
        return this.relays.some((r) => !r.secured) || this.owned(1, 'carrier').some((v) => v.flagship);
      if (this.goal === 'stronghold') return this.relays.some((r) => !r.secured);
      return this.goal === 'siege' && this.entities.some((e) => e.team && e.type === 'power' && e.hp > 0);
    }
    get minePending() {
      return !!this.forwardMine && this.forwardMine.delivered < this.forwardMine.quota;
    }
    get targets() {
      switch (this.goal) {
        case 'dockRaid':
          return this.owned(1, 'shipyard');
        case 'hunt':
          return this.owned(1, 'sub')
            .filter((u) => u.sector)
            .map((u) => (this.visible(u) ? u : u.sector));
        case 'escort':
          return this.owned(0, 'freighter');
        case 'armada':
          if (this.shield)
            return [
              ...this.owned(1, 'carrier').filter((u) => u.flagship),
              ...this.relays.filter((r) => !r.secured),
            ];
          break;
        case 'harvest':
          if (this.minePending) return [this.forwardMine];
          return this.owned(0, 'refinery').length ? this.owned(0, 'refinery') : this.owned(0, 'hq');
        case 'hold':
          return this.owned(0, 'hq');
        case 'landing':
        case 'patrol':
        case 'capture':
          return this.relays.filter((r) => !r.secured);
        case 'stronghold':
          if (this.shield) return this.relays.filter((r) => !r.secured);
          break;
        case 'interdict':
          return this.owned(1, 'refinery');
        case 'raid':
          return this.owned(1, 'factory');
        case 'siege':
          if (this.shield) return this.owned(1, 'power');
      }
      return this.owned(1, 'hq');
    }
    objective() {
      if (this.base()?.type === 'mobile') return 'Deploy mobile HQ · D';
      switch (this.goal) {
        case 'patrol':
          return 'Buoys secured · ' + (3 - this.targets.length) + ' / 3';
        case 'dockRaid':
          return 'Shipyards down · ' + (2 - this.targets.length) + ' / 2';
        case 'hunt':
          return 'Submarines sunk · ' + (3 - this.targets.length) + ' / 3';
        case 'landing':
          return 'Land troops at the relay';
        case 'escort':
          return this.time < 30
            ? 'Convoy departs · ' + timeLeft(30 - this.time)
            : 'Escorted north · ' + this.escorted + ' / 2';
        case 'armada':
          if (this.shield)
            return this.targets.length === 2
              ? 'Sink flagship + take relay'
              : this.relays[0].secured
                ? 'Sink the flagship'
                : 'Take the island relay';
          break;
        case 'harvest':
          return (
            (this.forwardMine ? 'Total ' : '') +
            Math.min(this.delivered, this.mission.quota).toLocaleString('en-US') +
            ' / ' +
            this.mission.quota.toLocaleString('en-US') +
            (this.mission.deadline
              ? ' · ' + timeLeft(this.mission.deadline - this.time)
              : ' copper delivered')
          );
        case 'hold': {
          const sec = Math.max(0, Math.ceil(this.mission.duration - this.time - 1e-7));
          return 'Defend HQ · ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
        }
        case 'stronghold':
          if (!this.shield) break;
        // Both phases start with securing the relays.
        case 'capture':
          return (
            'Relays secured · ' + (this.relays.length - this.targets.length) + ' / ' + this.relays.length
          );
        case 'interdict':
          return 'Refineries down · ' + (2 - this.targets.length) + ' / 2';
        case 'raid':
          return 'Factories destroyed · ' + (2 - this.targets.length) + ' / 2';
        case 'siege':
          if (this.shield) return 'Generators destroyed · ' + (2 - this.targets.length) + ' / 2';
      }
      return 'Destroy the enemy HQ';
    }
    objectiveTick(dt) {
      if (this.winner !== null) return;
      if (this.goal === 'harvest') {
        if (this.delivered >= this.mission.quota && !this.minePending) this.winner = 0;
        else if (this.mission.deadline && this.time + 1e-7 >= this.mission.deadline) this.winner = 1;
      }
      if (this.goal === 'hold' && this.time + 1e-7 >= this.mission.duration) {
        this.winner = 0;
        this.time = this.mission.duration;
      }
      if (['raid', 'interdict', 'dockRaid', 'hunt'].includes(this.goal) && !this.targets.length)
        this.winner = 0;
      if (this.goal === 'escort') {
        if (this.escorted >= 2) this.winner = 0;
        else if (this.escorted + this.targets.length < 2) this.winner = 1;
      }
      if (!this.relays.length) return;
      for (const r of this.relays) {
        if (r.secured) continue;
        const near = this.entities.filter(
          (u) =>
            u.hp > 0 &&
            stats[u.type].speed &&
            (this.goal === 'patrol'
              ? stats[u.type].ship && this.visible(u)
              : stats[u.type].damage && !stats[u.type].ship) &&
            !stats[u.type].air &&
            distance(u, r) <= 100
        );
        r.contested = near.some((e) => e.team);
        if (!near.some((e) => !e.team)) r.elapsed = 0;
        else if (!r.contested) {
          r.elapsed += dt;
          if (
            this.goal === 'stronghold' &&
            near.length >= 3 &&
            !r.strikeCalled &&
            !this.enemyFlight &&
            this.ready('pad', 1) &&
            !this.power(1).low
          ) {
            r.strikeCalled = true;
            this.enemyFlight = { x: r.x, y: r.y, elapsed: 0, impact: 5 };
            this.events.push({
              kind: 'alert',
              text: 'Enemy airstrike · Move out of the red circle',
              x: r.x,
              y: r.y,
            });
          }
        }
        if (r.elapsed + 1e-7 >= (this.goal === 'patrol' ? 6 : 8)) {
          r.secured = true;
          const text =
            this.goal === 'stronghold' && !this.shield
              ? 'Shield down · Attack the enemy HQ'
              : this.goal === 'patrol'
                ? 'Buoy secured'
                : 'Relay secured';
          this.events.push({ kind: 'notice', text, x: r.x, y: r.y });
        }
      }
      if (['capture', 'patrol', 'landing'].includes(this.goal) && !this.targets.length) this.winner = 0;
    }
    power(team = 0) {
      let draw = 0,
        output = 0;
      for (const e of this.entities) {
        if (e.team !== team || e.hp <= 0 || e.build) continue;
        const value = stats[e.type].power || 0;
        if (value > 0) output += value;
        else draw -= value;
      }
      return { draw, output, low: draw > output };
    }
    jobs(team = 0) {
      const free = this.owned(team).filter((e) => !e.build && !(e.disabledUntil > this.time));
      return this.queue[team].map((job) => {
        if (job.paused) return null;
        const index = free.findIndex((e) => e.type === producer(job.type));
        return index < 0 ? null : free.splice(index, 1)[0];
      });
    }
    sell(e) {
      if (!e || e.team !== 0 || e.hp <= 0 || !stats[e.type].w || !stats[e.type].cost) return false;
      this.cash[0] += Math.floor(stats[e.type].cost * (e.build ? 1 : 0.5));
      e.hp = 0;
      this.entities = this.entities.filter((v) => v !== e);
      this.remap();
      return true;
    }
    repair(e) {
      if (!e || e.team !== 0 || e.hp <= 0 || !stats[e.type].w || e.build || e.hp >= stats[e.type].hp - 0.01)
        return false;
      e.repairing = !e.repairing;
      e.repairIn = 0;
      return true;
    }
    createUnit(type, team, p, build = false) {
      const spec = stats[type],
        angle = !!team !== !!this.map.reverse ? Math.PI * 0.91 : -0.28;
      const v = {
        id: this.nextId++,
        type,
        team,
        x: p.x,
        y: p.y,
        hp: build ? spec.hp * 0.18 : spec.hp,
        build: build ? spec.time : 0,
        angle,
        aim: angle,
        cooldown: 0,
        mode: 'idle',
        goal: null,
        target: null,
        path: [],
        repath: 0,
        scan: 0,
        load: 0,
        field: null,
        mining: 0,
        flash: 0,
      };
      if (type === 'landing') v.cargo = [];
      return v;
    }
    spawn(type, team, p, build = false) {
      const v = this.createUnit(type, team, p, build);
      if (type === 'carrier') this.equipCarrier(v);
      this.entities.push(v);
      if (stats[type].w) this.remap();
      return v;
    }
    remap() {
      this.revision++;
      this.blocked.set(this.ground);
      if (this.sea) this.sea.set(this.waterGrid);
      for (const v of this.entities) {
        const { w, h } = stats[v.type];
        if (!w || v.hp <= 0) continue;
        for (let y = v.y - h / 2 - 24; y <= v.y + h / 2 + 24; y += 8)
          for (let x = v.x - w / 2 - 24; x <= v.x + w / 2 + 24; x += 8) {
            const i = cell(x, y);
            if (edge(point(i), v) < 21) {
              this.blocked[i] = 1;
              if (this.sea) this.sea[i] = 1;
            }
          }
      }
    }
    owned(team, type) {
      return this.entities.filter((e) => e.team === team && e.hp > 0 && (!type || e.type === type));
    }
    capacity(team) {
      return this.owned(team).reduce((n, v) => n + (v.build ? 0 : stats[v.type].cap || 0), 0);
    }
    used(team) {
      const supply = (u) => (u.includedBy ? 0 : stats[u.type].supply || 0);
      return this.owned(team)
        .concat(this.queue[team])
        .reduce(
          (n, v) =>
            n + supply(v) + (v.cargo || v.hangar || []).reduce((load, unit) => load + supply(unit), 0),
          0
        );
    }
    ready(type, team = 0) {
      return this.entities.some(
        (v) => v.team === team && v.type === type && v.hp > 0 && !v.build && !(v.disabledUntil > this.time)
      );
    }
    requirement(type, team = 0) {
      if (!team && this.convoy) {
        if (!this.ready('hq')) return 'mobile';
        if (
          (['barracks', 'refinery', 'tower', 'radar', 'pad'].includes(type) ||
            navy.buildings.includes(type)) &&
          !this.ready('power')
        )
          return 'power';
        if (type === 'factory' && !this.ready('refinery')) return 'refinery';
      }
      if (stats[type].speed && !this.ready(producer(type), team)) return producer(type);
      return null;
    }
    trainingTime(type, team = 0) {
      const fast =
        (this.faction === 'sky' && stats[type].air) ||
        (this.faction === 'guard' && ['tank', 'gun'].includes(type));
      return stats[type].time * (!team && fast ? 0.8 : 1);
    }
    produce(type, team = 0) {
      const s = stats[type];
      if (s?.ship && !this.sea) return 'Choose a naval map';
      if (!units.includes(type) && !s?.air && !navy.ships.includes(type)) return 'Choose a unit';
      const required = this.requirement(type, team);
      if (required)
        return required === 'mobile'
          ? 'Deploy your mobile HQ with D'
          : 'Build a ' + stats[required].name.toLowerCase() + ' first';
      if (this.cash[team] < s.cost) return 'Need more copper';
      if (this.used(team) + s.supply > this.capacity(team)) return 'Supply limit reached. Build a depot';
      if (this.queue[team].length >= 8) return 'Production queue full';
      this.cash[team] -= s.cost;
      this.queue[team].push({ type, left: this.trainingTime(type, team) });
      return '';
    }
    cancel(index, team = 0) {
      const item = this.queue[team].splice(index, 1)[0];
      if (item) this.cash[team] += stats[item.type].cost;
    }
    placement(type, p, team = 0, mobile = null) {
      if (navy.buildings.includes(type) && !this.sea) return 'Choose a naval map';
      if (!stats[type]?.w || (!mobile && type === 'hq')) return 'Choose a building';
      const required = !mobile && this.requirement(type, team);
      if (required)
        return required === 'mobile'
          ? 'Deploy your mobile HQ with D'
          : 'Build a ' + stats[required].name.toLowerCase() + ' first';
      const { water, onBridge, ore } = this.map;
      if (this.relays.some((r) => distance(r, p) < 135)) return 'Keep the relay clear';
      const { w, h, cost } = stats[type];
      if (!mobile && this.cash[team] < cost) return 'Need more copper';
      if (
        !mobile &&
        !this.owned(team).some((e) => stats[e.type].w && !e.build && distance(p, e) < BUILD_RANGE)
      )
        return 'Build closer to your base';
      if (p.x < w / 2 + 25 || p.y < h / 2 + 25 || p.x > W - w / 2 - 25 || p.y > H - h / 2 - 25)
        return 'Outside the map';
      if (type === 'shipyard') {
        if (Math.abs(this.map.bank(p.x, p.y)) > 38) return 'Place the shipyard on the shoreline';
        if (this.map.groves.concat(this.map.rocks).some((g) => edge(g, { type, x: p.x, y: p.y }) < g.r + 12))
          return 'Terrain blocked';
      } else {
        for (let y = p.y - h / 2 - 5; y < p.y + h / 2 + 11; y += 8)
          for (let x = p.x - w / 2 - 5; x < p.x + w / 2 + 11; x += 8)
            if (this.ground[cell(x, y)] || water(x, y, 24) || onBridge(x, y)) return 'Terrain blocked';
      }
      if (ore.some((o) => Math.abs(o.x - p.x) < w / 2 + 80 && Math.abs(o.y - p.y) < h / 2 + 54))
        return 'Keep copper accessible';
      for (const e of this.entities) {
        const other = stats[e.type];
        if (e === mobile || other.air || e.hp <= 0) continue;
        const gap = other.w ? 32 : 30;
        const dx = Math.abs(e.x - p.x) - (w + (other.w || 0)) / 2;
        const dy = Math.abs(e.y - p.y) - (h + (other.h || 0)) / 2;
        if (dx < gap && dy < gap) return 'Area occupied';
      }
      return '';
    }
    site(type, p) {
      // Snap to nearby open ground, so a narrow gap does not demand a pixel-perfect click.
      const start = { x: Math.round(p.x), y: Math.round(p.y) };
      if (!this.placement(type, start) || this.cash[0] < stats[type].cost) return start;
      for (let r = 8; r <= 36; r += 8) {
        for (let n = 0; n < 12; n++) {
          const a = (n * Math.PI) / 6;
          const pos = { x: start.x + Math.round(r * Math.cos(a)), y: start.y + Math.round(r * Math.sin(a)) };
          if (!this.placement(type, pos)) return pos;
        }
      }
      return start;
    }
    construct(type, p, team = 0) {
      const error = this.placement(type, p, team);
      if (error) return error;
      this.cash[team] -= stats[type].cost;
      this.spawn(type, team, p, true);
      return '';
    }
    gridFor(v) {
      return stats[v.type]?.ship ? this.sea : this.blocked;
    }
    nearest(p, grid = this.blocked) {
      const start = cell(p.x, p.y);
      if (!grid[start]) return start;
      for (let r = 1; r < Math.max(NX, NY); r++) {
        let best = -1,
          d = Infinity;
        for (let j = -r; j <= r; j++)
          for (let k = -r; k <= r; k++) {
            if (Math.abs(k) !== r && Math.abs(j) !== r) continue;
            const i = cell(p.x + k * TILE, p.y + j * TILE);
            if (!grid[i] && distance(point(i), p) < d) {
              best = i;
              d = distance(point(i), p);
            }
          }
        if (best >= 0) return best;
      }
      return start;
    }
    clear(a, b, grid = this.gridFor(a)) {
      // Walk every grid boundary, including corners, before taking a shortcut.
      const dx = b.x - a.x,
        dy = b.y - a.y,
        sx = Math.sign(dx),
        sy = Math.sign(dy);
      let i = cell(a.x, a.y);
      const end = cell(b.x, b.y);
      const stepX = TILE / Math.abs(dx),
        stepY = TILE / Math.abs(dy);
      const p = point(i);
      let tx = dx ? (p.x + (sx * TILE) / 2 - a.x) / dx : Infinity;
      let ty = dy ? (p.y + (sy * TILE) / 2 - a.y) / dy : Infinity;
      while (i !== end) {
        if (Math.abs(tx - ty) < 1e-8) {
          if (grid[i + sx] || grid[i + sy * NX]) return false;
          i += sx + sy * NX;
          tx += stepX;
          ty += stepY;
        } else if (tx < ty) {
          i += sx;
          tx += stepX;
        } else {
          i += sy * NX;
          ty += stepY;
        }
        if (grid[i]) return false;
      }
      return true;
    }
    route(a, b, grid = this.gridFor(a)) {
      const from = this.nearest(a, grid),
        to = this.nearest(b, grid),
        finish = point(to);
      if (from === to || this.clear(a, finish, grid)) return [finish];
      // A* on the terrain grid. Disallow diagonal cuts between two obstructions.
      const parent = new Int32Array(NX * NY).fill(-1),
        cost = new Float32Array(NX * NY).fill(Infinity);
      const open = new Frontier(from),
        state = new Uint8Array(NX * NY);
      cost[from] = 0;
      let closest = from,
        remaining = Infinity;
      while (open.heap.length) {
        const i = open.take();
        state[i] = 2;
        const dx = Math.abs((i % NX) - (to % NX)),
          dy = Math.abs(((i / NX) | 0) - ((to / NX) | 0));
        if (dx + dy < remaining) {
          closest = i;
          remaining = dx + dy;
        }
        if (i === to) break;
        for (let y = -1; y <= 1; y++)
          for (let x = -1; x <= 1; x++) {
            const j = i + y * NX + x;
            if (state[j] === 2 || grid[j] || (x && y && (grid[i + x] || grid[i + y * NX]))) continue;
            const g = cost[i] + (x && y ? 1.414 : 1);
            if (g >= cost[j]) continue;
            parent[j] = i;
            cost[j] = g;
            const u = Math.abs((j % NX) - (to % NX)),
              v = Math.abs(((j / NX) | 0) - ((to / NX) | 0));
            open.update(j, g + Math.max(u, v) + 0.414 * Math.min(u, v), state[j] === 1);
            state[j] = 1;
          }
      }
      const path = [];
      for (let i = closest; i !== from; i = parent[i]) path.push(point(i));
      path.reverse();
      // Collapse straight segments to keep vehicles from zigzagging between cells.
      const waypoints = [];
      for (let i = 0, prev = a; i < path.length; i++) {
        if (i === path.length - 1 || !this.clear(prev, path[i + 1], grid)) {
          prev = path[i];
          waypoints.push(prev);
        }
      }
      return waypoints;
    }
    go(v, dest) {
      v.goal = { x: dest.x, y: dest.y };
      v.checkPoint = { x: v.x, y: v.y, at: this.time };
      v.path = stats[v.type].air
        ? [{ x: clamp(dest.x, 24, W - 24), y: clamp(dest.y, 24, H - 24) }]
        : this.route(v, dest);
      v.revision = this.revision;
      v.repath = 0.7;
    }
    stop(v) {
      if (v.type === 'landing') v.landAt = null;
      v.mode = 'idle';
      v.target = null;
      v.goal = null;
      v.path = [];
      v.destination = null;
      v.scan = 0;
      if (v.type === 'miner') {
        v.mode = 'hold';
        v.mining = 0;
      }
    }
    equipCarrier(ship, deployed = []) {
      deployed.forEach((plane, i) => {
        plane.includedBy = ship.id;
        plane.berth = i;
      });
      ship.hangar = stats.carrier.wing.slice(deployed.length).map((type, i) => {
        const plane = this.createUnit(type, ship.team, ship);
        plane.includedBy = ship.id;
        plane.berth = deployed.length + i;
        return plane;
      });
    }
    airborne(ship) {
      return this.entities.filter((u) => u.carrierId === ship.id && u.hp > 0);
    }
    flightDeck(ship) {
      const slots = Array(stats.carrier.slots).fill(null);
      for (const plane of ship.hangar.concat(this.airborne(ship))) slots[plane.berth] = plane;
      return slots;
    }
    recall(ship) {
      return this.dock(ship, this.airborne(ship));
    }
    dock(ship, planes) {
      if (!ship.hangar || ship.hp <= 0) return 0;
      const slots = this.flightDeck(ship);
      let count = 0;
      for (const u of planes) {
        if (!stats[u.type].air || u.team !== ship.team || u.hp <= 0) continue;
        if (u.carrierId !== ship.id) {
          const berth = slots.indexOf(null);
          if (berth < 0) continue;
          slots[berth] = u;
          u.berth = berth;
        } else if (u.mode === 'dock') continue;
        this.stop(u);
        u.carrierId = ship.id;
        u.mode = 'dock';
        this.go(u, navy.deckPosition(u.berth, ship));
        count++;
      }
      if (count) ship.hold = true;
      return count;
    }
    approach(plane, dt) {
      const ship = this.entities.find((u) => u.id === plane.carrierId && u.hp > 0);
      if (!ship) return this.stop(plane);
      const spot = navy.deckPosition(plane.berth, ship);
      spot.x = clamp(spot.x, 24, W - 24);
      spot.y = clamp(spot.y, 24, H - 24);
      if (distance(spot, plane) > 12) {
        if (!plane.goal || distance(spot, plane.goal) > 4) this.go(plane, spot);
        this.drive(plane, dt);
        plane.aim = plane.angle;
        return;
      }
      if (ship.disabledUntil > this.time) return;
      this.stop(plane);
      ship.hangar.push({ ...plane, cooldown: 3 });
      ship.hangar.sort((a, b) => a.berth - b.berth);
      // Invalidate old orders, selections and enemy targets while safely aboard.
      plane.hp = 0;
    }
    launch(ship, { target, plane } = {}) {
      if (!ship.hangar || ship.hp <= 0 || ship.disabledUntil > this.time) return [];
      if (target && ship.hold) return [];
      const flight = ship.hangar.filter(
        (u) => (!plane || u === plane) && u.cooldown <= 0 && (!target || canHit(u, target))
      );
      if (target) flight.splice(1);
      if (!flight.length) return flight;
      ship.hangar = ship.hangar.filter((u) => !flight.includes(u));
      const dx = Math.cos(ship.angle),
        dy = Math.sin(ship.angle);
      for (const u of flight) {
        u.carrierId = ship.id;
        Object.assign(u, navy.deckPosition(u.berth, ship));
        u.angle = u.aim = ship.angle;
        u.launchedAt = this.time;
        this.entities.push(u);
      }
      if (target) this.order(flight, target, 'attack');
      else {
        ship.hold = true;
        this.order(flight, { x: ship.x + dx * 125, y: ship.y + dy * 125 });
      }
      this.events.push({ kind: 'launch', x: ship.x, y: ship.y, team: ship.team });
      return flight;
    }
    board(boat, troops) {
      if (boat.type !== 'landing' || boat.hp <= 0 || boat.team) return 0;
      const before = boat.cargo.length;
      for (const unit of troops) {
        if (boat.cargo.length === 4) break;
        const s = stats[unit.type];
        if (
          unit.team ||
          unit.hp <= 0 ||
          !s.speed ||
          !s.damage ||
          s.ship ||
          s.air ||
          distance(unit, boat) > 270
        )
          continue;
        this.stop(unit);
        // The passengers are no longer selectable or valid combat targets.
        boat.cargo.push({ ...unit });
        unit.hp = 0;
      }
      this.entities = this.entities.filter((u) => u.hp > 0);
      return boat.cargo.length - before;
    }
    landingOrder(boat, p) {
      // Walk from the destination toward the ship to find a beach on the correct island.
      const inland = point(this.nearest(p));
      const beach = this.route(inland, boat).at(-1) ?? inland;
      const approach = point(this.nearest(beach, this.sea));
      if (distance(approach, beach) >= 124) {
        this.events.push({ kind: 'notice', text: 'No clear landing here · Try another beach' });
        return;
      }
      boat.landAt = { beach, inland };
      boat.mode = 'move';
      this.go(boat, approach);
    }
    transport(v, dt) {
      if (v.mode !== 'move') return;
      const landing = v.landAt;
      if (
        landing &&
        distance(v, landing.beach) < 124 &&
        !this.blocked[cell(landing.beach.x, landing.beach.y)]
      ) {
        const troops = v.cargo.splice(0);
        for (const unit of troops) {
          Object.assign(unit, landing.beach);
          this.entities.push(unit);
        }
        this.stop(v);
        this.order(troops, landing.inland, 'advance');
        if (!v.team)
          this.events.push({ kind: 'notice', text: 'Troops ashore · Advancing inland', ...landing.beach });
      } else if (!this.drive(v, dt)) {
        if (landing && !v.team)
          this.events.push({ kind: 'notice', text: 'Landing blocked · Choose another beach' });
        this.stop(v);
      }
    }
    order(group, p, action = 'move') {
      const active = group.filter((e) => stats[e.type].speed && e.hp > 0 && e.type !== 'freighter');
      const cols = Math.ceil(Math.sqrt(active.length)),
        rows = Math.ceil(active.length / cols);
      active.forEach((v, i) => {
        this.stop(v);
        if (action === 'stop') return;
        if (v.cargo?.length && action === 'move' && !this.map.water(p.x, p.y)) {
          this.landingOrder(v, p);
          return;
        }
        if (action === 'mine') {
          if (v.type === 'miner') {
            v.field = p;
            v.mode = 'idle';
          }
          return;
        }
        if (action === 'attack' && (!stats[v.type].damage || !canHit(v, p))) return;
        if (action === 'attack') {
          if (v.hangar) v.hold = false;
          v.mode = 'attack';
          v.target = p;
          this.go(v, p);
          return;
        }
        if (!stats[v.type].damage && action !== 'move') return;
        v.mode = action;
        const lastRow = Math.floor(i / cols) === rows - 1;
        const width = lastRow ? active.length - (rows - 1) * cols : cols;
        v.destination = {
          x: p.x + ((i % cols) - (width - 1) / 2) * 53,
          y: p.y + (Math.floor(i / cols) - (rows - 1) / 2) * 53,
        };
        this.go(v, v.destination);
      });
    }
    drive(v, dt) {
      if (v.goal && v.revision !== this.revision) this.go(v, v.goal);
      // Avoid forcing an entire column through the same point at a turn.
      while (v.path.length > 1 && distance(v, v.path[0]) < 56 && this.clear(v, v.path[1])) v.path.shift();
      const next = v.path[0];
      if (!next) return false;
      // If the closest open cells are full, hold formation instead of jittering.
      if (this.time - v.checkPoint.at > 1 && !v.target && v.type !== 'miner') {
        const crowded = distance(v, v.path[v.path.length - 1]) < 110;
        const obstructed = this.gridFor(v)[cell(v.goal.x, v.goal.y)] && distance(v, v.goal) < 150;
        if (distance(v, v.checkPoint) < 15 && (crowded || obstructed)) {
          v.goal = null;
          v.path = [];
          return false;
        }
        v.checkPoint = { x: v.x, y: v.y, at: this.time };
      }
      const step = Math.min(distance(v, next), stats[v.type].speed * dt);
      const angle = Math.atan2(next.y - v.y, next.x - v.x);
      v.angle = angle;
      const x = v.x + Math.cos(angle) * step,
        y = v.y + Math.sin(angle) * step;
      if (!stats[v.type].air && this.gridFor(v)[cell(x, y)]) {
        // A neighboring vehicle can push us off the planned line around a corner.
        const safe = point(this.nearest(v, this.gridFor(v)));
        v.path = [safe, ...this.route(safe, v.goal, this.gridFor(v))];
        return true;
      }
      v.x = x;
      v.y = y;
      const arrived = v.path.length === 1 && !v.target && v.type !== 'miner';
      if (distance(v, next) < (arrived ? 12 : 0.5)) v.path.shift();
      if (!v.path.length) v.goal = null;
      return true;
    }
    recordDelivery(v) {
      const previous = this.delivered;
      this.delivered += v.load;
      if (!this.minePending) return;
      if (v.forwardLoad) this.forwardMine.delivered += v.load;
      if (!this.minePending && this.delivered < this.mission.quota) {
        this.events.push({ kind: 'notice', text: 'Marked mine quota met · Finish at any deposit' });
      } else if (this.minePending && previous < this.mission.quota && this.delivered >= this.mission.quota) {
        this.events.push({ kind: 'alert', text: 'Total reached · Collect the rest from the marked mine' });
      }
    }
    harvest(v, dt) {
      if (v.mode === 'hold') return;
      if (v.mode === 'move') {
        if (!this.drive(v, dt)) v.mode = 'idle';
        return;
      }
      if (!v.field) v.field = this.map.ore.reduce((a, b) => (distance(a, v) < distance(b, v) ? a : b));
      const ref = this.owned(v.team, 'refinery')
        .filter((e) => !e.build)
        .sort((a, b) => distance(a, v) - distance(b, v))[0];
      if (v.load && !ref) return;
      const p = v.load ? ref : v.field;
      if (v.load ? edge(v, ref) < 37 : distance(v, p) < 42) {
        v.path = [];
        v.goal = null;
        if (v.load) {
          this.cash[v.team] += v.load;
          if (!v.team) this.recordDelivery(v);
          this.events.push({ kind: 'income', x: ref.x, y: ref.y - 63, team: v.team, amount: v.load });
          v.load = 0;
        } else {
          v.mining += dt;
          if (v.mining >= 3.5) {
            v.load = !v.team && this.faction === 'frontier' ? 175 : 140;
            // Orders can change the next destination while the current load is in transit.
            if (!v.team && this.forwardMine) v.forwardLoad = distance(v.field, this.forwardMine) < 1;
            v.mining = 0;
          }
        }
        return;
      }
      if (!v.path.length || distance(v.goal, p) > 1) this.go(v, p);
      this.drive(v, dt);
    }
    fire(v, t) {
      const s = stats[v.type];
      v.cooldown = s.reload;
      if (v.type === 'carrier') {
        if (!this.launch(v, { target: t }).length) v.cooldown = 1;
        return;
      }
      v.flash = 0.14;
      if (v.type === 'sub') v.revealedUntil = this.time + 4;
      this.events.push({
        kind: 'shot',
        x: v.x,
        y: v.y,
        toX: t.x,
        toY: t.y,
        type: v.type,
        team: v.team,
        airTarget: !!stats[t.type].air,
      });
      const againstInfantry = stats[t.type].infantry;
      const factor =
        v.type === 'rocket' && againstInfantry ? 0.45 : v.type === 'rifle' && !againstInfantry ? 0.55 : 1;
      const hit = (e, damage) => {
        if (e.hp <= 0) return;
        this.hit(e, damage * (1 + 0.12 * rank(v)));
        if (e.hp <= 0 && s.speed && (this.skirmish || this.map.id >= 6 || !v.team))
          v.kills = (v.kills || 0) + 1;
      };
      hit(t, s.damage * factor * (v.type === 'jet' && !stats[t.type].air ? 0.27 : 1));
      if (v.type === 'gun') {
        for (const e of this.entities)
          if (e !== t && e.team !== v.team && !stats[e.type].air && distance(t, e) < 78) hit(e, 36);
      }
    }
    hit(t, damage) {
      if (t.hp <= 0) return;
      if (t.team && t.type === 'hq' && this.shield) return;
      t.hp -= damage * (t.team ? 1 : this.difficulty.damage);
      if (!t.team && stats[t.type].w && this.alert < this.time) {
        this.alert = this.time + 14;
        this.events.push({ kind: 'alert', text: 'Your base is under attack', x: t.x, y: t.y });
      }
      if (t.hp <= 0) {
        this.events.push({
          kind: 'boom',
          x: t.x,
          y: t.y,
          big: !!stats[t.type].w,
          team: t.team,
          type: t.type,
        });
        if (!stats[t.type].w) {
          const lost = 1 + (t.cargo?.length || 0) + (t.hangar?.length || 0);
          if (t.team) this.kills += lost;
          else this.losses += lost;
        }
        if (t.hangar) {
          for (const u of this.entities) {
            if (u.carrierId === t.id) {
              if (u.mode === 'dock') this.stop(u);
              delete u.carrierId;
              delete u.berth;
            }
            // Survivors, including planes transferred to another ship, now use their own supply.
            if (u.includedBy === t.id) delete u.includedBy;
            for (const plane of u.hangar || []) if (plane.includedBy === t.id) delete plane.includedBy;
          }
        }
        if (
          ['hq', 'mobile'].includes(t.type) &&
          (!t.team || ['hq', 'siege', 'stronghold', 'armada'].includes(this.goal))
        )
          this.winner = 1 - t.team;
        if (t.team && t.type === 'power' && this.goal === 'siege' && !this.shield)
          this.events.push({ kind: 'notice', text: 'Shield down · Attack the enemy HQ' });
        if (stats[t.type].w) this.remap();
      }
    }
    combat(v, dt) {
      const s = stats[v.type];
      if (v.mode === 'move') {
        if (!this.drive(v, dt) || !v.path.length) this.stop(v);
        v.aim = v.angle;
        return;
      }
      if (
        v.target &&
        (v.target.hp <= 0 ||
          (v.hangar && (v.hold || !canHit(v, v.target))) ||
          (!v.team && !this.visible(v.target)) ||
          (v.team && v.target.type === 'sub' && !this.detected(v.target, 1)))
      ) {
        if (v.mode === 'attack') this.stop(v);
        else {
          v.target = null;
          v.goal = null;
          v.path = [];
          v.scan = 0;
        }
      }
      if (!v.target && v.scan <= 0 && !v.hold && (!v.hangar || v.hangar.length)) {
        v.scan = 0.2;
        let best = Infinity;
        for (const e of this.entities) {
          if (
            e.team === v.team ||
            e.hp <= 0 ||
            !canHit(v, e) ||
            (v.team && e.type === 'sub' && !this.detected(e, 1)) ||
            (e.team && e.type === 'hq' && this.shield) ||
            (!v.team && !this.visible(e))
          )
            continue;
          const d = edge(v, e),
            weight = d + (stats[e.type].damage ? 0 : 100) - (stats[e.type].air && v.type === 'jet' ? 230 : 0);
          if (d <= s.range + (v.mode === 'advance' ? 60 : 0) && weight < best) {
            v.target = e;
            best = weight;
          }
        }
      }
      const t = v.target;
      if (t) {
        v.aim = Math.atan2(t.y - v.y, t.x - v.x);
        if (edge(v, t) <= s.range) {
          v.goal = null;
          v.path = [];
          if (v.cooldown <= 0) this.fire(v, t);
          return;
        }
        if (v.mode === 'idle' || (v.mode === 'advance' && edge(v, t) > s.range + 85)) {
          v.target = null;
          v.goal = null;
          v.path = [];
          return;
        }
        if (!v.goal || (v.repath <= 0 && distance(v.goal, t) > 24)) this.go(v, t);
        this.drive(v, dt);
      } else if (v.mode === 'advance') {
        if (!v.goal) this.go(v, v.destination);
        if (!this.drive(v, dt) || !v.path.length) this.stop(v);
        v.aim = v.angle;
      }
    }
    separate() {
      // During takeoff and final approach the aircraft are at different heights.
      const vehicles = this.entities.filter(
        (v) =>
          stats[v.type].speed &&
          v.hp > 0 &&
          !(v.mode === 'dock' && v.goal && distance(v, v.goal) < 90) &&
          !(v.launchedAt > this.time - 0.5)
      );
      for (let i = 0; i < vehicles.length; i++) {
        const a = vehicles[i];
        for (let j = i + 1; j < vehicles.length; j++) {
          const b = vehicles[j];
          if (!!stats[a.type].air !== !!stats[b.type].air || !!stats[a.type].ship !== !!stats[b.type].ship)
            continue;
          const d = distance(a, b);
          const gap = (stats[a.type].r + stats[b.type].r) * 1.08 - d;
          if (gap <= 0) continue;
          const dx = (d ? (a.x - b.x) / d : 1) * gap * 0.38,
            dy = (d ? (a.y - b.y) / d : 0) * gap * 0.38;
          for (const [v, sign] of [
            [a, 1],
            [b, -1],
          ]) {
            const x = v.x + sign * dx,
              y = v.y + sign * dy;
            if (
              stats[v.type].air ? x > 16 && x < W - 16 && y > 16 && y < H - 16 : !this.gridFor(v)[cell(x, y)]
            ) {
              v.x = x;
              v.y = y;
            }
          }
        }
      }
    }
    opponent() {
      if (!this.owned(1, 'hq').length) return;
      if (this.map.naval) return navy.opponent(this);
      if (this.think <= this.time) {
        this.think = this.time + 5;
        const plan =
          this.ai === 'rush'
            ? ['scout', 'scout', 'tank', 'rocket']
            : this.ai === 'siege'
              ? ['tank', 'gun', 'tank', 'gun', 'scout']
              : this.mission.enemy;
        const alive = this.owned(1);
        let type = alive.some((e) => e.type === 'miner') ? plan[this.cycle % plan.length] : 'miner';
        if (this.owned(0).some((v) => stats[v.type].air) && this.cycle % 3 === 1)
          type = this.ready('pad', 1) ? 'jet' : this.ready('barracks', 1) ? 'rocket' : 'scout';
        if (!alive.some((e) => e.type === producer(type))) type = stats[type].infantry ? 'tank' : 'rifle';
        if (this.queue[1].length < 2 && !this.produce(type, 1)) this.cycle++;
      }
      if (this.time < this.nextWave) return;
      this.wave++;
      this.nextWave =
        this.time +
        this.attacks.interval *
          this.difficulty.delay *
          (this.ai === 'rush' ? 0.74 : this.ai === 'siege' ? 1.18 : 1);
      const group = this.owned(1).filter(
        (e) => stats[e.type].speed && stats[e.type].damage && e.mode === 'idle' && !e.guard
      );
      const focus = this.ai === 'rush' ? 'miner' : this.ai === 'siege' ? 'factory' : this.mission.focus;
      const openRelays = this.relays.filter((r) => !r.secured);
      // Interrupt a capture first. Otherwise alternate raids with reinforcing each crossing.
      let target = openRelays.find((r) => r.elapsed > 0);
      if (!target && focus && this.wave % 2) target = this.owned(0, focus)[0] || this.base();
      if (!target && openRelays.length) {
        const visit = focus ? this.wave / 2 : this.wave;
        target = openRelays[(visit - 1) % openRelays.length];
      }
      if (!target) target = this.base();
      if (!target || !group.length) return;
      const force = group.slice(0, this.attacks.wave + this.wave + (this.ai === 'siege' ? 2 : 0));
      this.order(force, target, 'advance');
      if (this.forwardMine && this.wave % 2) {
        // Peel off one fast vehicle to pursue a moving convoy while the column presses on.
        const truck = this.owned(0, 'miner').find((v) => distance(v, this.forwardMine) < 320);
        const raider = force.find((v) => v.type === 'scout') || force.find((v) => v.type === 'tank');
        if (truck && raider) this.order([raider], truck, 'attack');
      }
      this.events.push({ kind: 'alert', text: 'Enemy column on the move', x: force[0].x, y: force[0].y });
    }
    tick(dt) {
      if (this.winner !== null) return;
      this.time += dt;
      this.flight = this.fly(dt, this.flight, 1);
      this.enemyFlight = this.fly(dt, this.enemyFlight, 0);
      if (this.winner !== null) return;
      this.opponent();
      const low = [this.power(0).low, this.power(1).low];
      for (let team = 0; team < 2; team++) {
        const q = this.queue[team];
        if (!q.length) continue;
        const workers = this.jobs(team);
        for (let i = q.length - 1; i >= 0; i--) {
          const f = workers[i],
            job = q[i];
          if (!f) continue;
          job.left -= dt * (low[team] ? 0.5 : 1);
          if (job.left <= 0) {
            const east = !!team !== !!this.map.reverse;
            const p = stats[job.type].ship
              ? point(this.nearest(f, this.sea))
              : point(this.nearest({ x: f.x, y: f.y + (east ? -87 : 87) }));
            const v = this.spawn(job.type, team, p);
            if (f.rally) this.order([v], f.rally, stats[v.type].damage ? 'advance' : 'move');
            q.splice(i, 1);
            this.events.push({ kind: 'ready', x: v.x, y: v.y, type: v.type, team });
          }
        }
      }
      for (const v of this.entities) {
        if (v.hp <= 0 || v.disabledUntil > this.time) continue;
        const s = stats[v.type];
        if (v.build) {
          const step = Math.min(dt, v.build);
          v.hp = Math.min(s.hp, v.hp + (s.hp * 0.82 * step) / s.time);
          v.build = Math.max(0, v.build - dt);
          if (!v.build) this.events.push({ kind: 'ready', x: v.x, y: v.y, type: v.type, team: v.team });
          continue;
        }
        if (v.repairing) {
          v.repairIn -= dt;
          if (v.repairIn <= 0 && this.cash[v.team] >= 5) {
            this.cash[v.team] -= 5;
            v.hp = Math.min(s.hp, v.hp + 25);
            v.repairIn = 0.5;
            if (v.hp === s.hp) v.repairing = false;
          }
        }
        if (v.type === 'shipyard' && !low[v.team] && this.cash[v.team] >= 5 && !(v.serviceAt > this.time)) {
          const ship = this.owned(v.team).find(
            (u) => stats[u.type].ship && u.hp < stats[u.type].hp && distance(u, v) < 185
          );
          if (ship) {
            ship.hp = Math.min(ship.hp + 25, stats[ship.type].hp);
            this.cash[v.team] -= 5;
            v.serviceAt = this.time + 0.5;
          }
        }
        if ((v.type === 'tower' || v.type === 'battery') && low[v.team]) {
          v.flash = 0;
          continue;
        }
        v.cooldown -= dt;
        v.repath -= dt;
        v.scan -= dt;
        v.flash = Math.max(0, v.flash - dt);
        if (v.hangar) {
          for (const u of v.hangar) {
            u.hp = Math.min(stats[u.type].hp, u.hp + 18 * dt);
            u.cooldown = u.cooldown <= dt + 1e-7 ? 0 : u.cooldown - dt;
          }
        }
        if (v.type === 'freighter') navy.escort(this, v, dt);
        else if (v.mode === 'dock') this.approach(v, dt);
        else if (v.type === 'landing') this.transport(v, dt);
        else if (v.type === 'mobile') {
          if (v.mode === 'move' && !this.drive(v, dt)) this.stop(v);
        } else if (v.type === 'miner') this.harvest(v, dt);
        else if (s.damage) this.combat(v, dt);
        if (this.winner !== null) break;
      }
      if (this.sea) {
        for (const v of this.entities) {
          if (v.team && v.type === 'sub' && v.hp > 0) {
            const tracked = this.visible(v);
            if (tracked && !v.tracked) this.events.push({ kind: 'contact', x: v.x, y: v.y });
            v.tracked = tracked;
          }
        }
      }
      this.separate();
      this.entities = this.entities.filter((e) => e.hp > 0);
      this.objectiveTick(dt);
    }
  }
  const api = {
    World,
    W,
    H,
    BUILD_RANGE,
    STRIKE_RADIUS,
    stats,
    units,
    navy: [...navy.buildings, ...navy.ships],
    buildings,
    air,
    factions,
    canHit,
    rank,
    ...maps[0],
    missions,
    maps,
    difficulties,
    producer,
    distance,
    clamp,
    edge,
    cell,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Ridge = api;
})(globalThis);
