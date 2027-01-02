// Chapter III. Land and sea use the same coast, with clearance on opposite sides.
(function (root) {
  'use strict';
  const W = 2048,
    H = 1280;
  const ships = ['patrol', 'destroyer', 'cruiser', 'sub', 'landing', 'carrier'];
  const buildings = ['shipyard', 'battery', 'sonar'];
  const stats = {
    shipyard: {
      name: 'Shipyard',
      w: 117,
      h: 104,
      hp: 1150,
      cost: 650,
      time: 16,
      power: -25,
      cap: 10,
      info: 'Build on the waterline. Trains ships and repairs nearby friendly vessels for copper.',
    },
    battery: {
      name: 'Coastal battery',
      w: 74,
      h: 65,
      hp: 740,
      cost: 480,
      time: 13,
      power: -20,
      range: 330,
      damage: 74,
      reload: 2.5,
      info: 'Long-range guns target ships. Needs power and a spotter for submerged targets.',
    },
    sonar: {
      name: 'Sonar',
      w: 68,
      h: 58,
      hp: 500,
      cost: 360,
      time: 10,
      power: -15,
      sonar: 780,
      info: 'Reveals submarines within 780. Requires power. Destroyers carry mobile sonar.',
    },
    patrol: {
      name: 'Patrol boat',
      ship: true,
      r: 19,
      hp: 190,
      cost: 175,
      time: 6,
      supply: 1,
      speed: 162,
      damage: 17,
      range: 184,
      reload: 0.62,
      info: 'Fast scout with a wide field of view. Captures shipping buoys.',
    },
    destroyer: {
      name: 'Destroyer',
      ship: true,
      r: 24,
      hp: 420,
      cost: 365,
      time: 11,
      supply: 3,
      speed: 107,
      damage: 47,
      range: 241,
      reload: 1.45,
      sonar: 360,
      info: 'Detects submarines within 360. Covers the fleet against ships and aircraft.',
    },
    cruiser: {
      name: 'Cruiser',
      ship: true,
      r: 29,
      hp: 520,
      cost: 590,
      time: 17,
      supply: 4,
      speed: 78,
      damage: 110,
      range: 460,
      reload: 3.2,
      info: 'Long-range naval artillery. Bombards coastal defenses. Escort against aircraft and subs.',
    },
    sub: {
      name: 'Submarine',
      ship: true,
      r: 21,
      hp: 245,
      cost: 390,
      time: 13,
      supply: 2,
      speed: 97,
      damage: 96,
      range: 226,
      reload: 2.6,
      info: 'Torpedoes ships and shipyards. Hidden outside sonar range until it fires.',
    },
    landing: {
      name: 'Landing craft',
      ship: true,
      r: 26,
      hp: 440,
      cost: 255,
      time: 9,
      supply: 2,
      speed: 105,
      info: 'Select up to four nearby ground troops and click the craft. Click land with a loaded craft to disembark.',
    },
    carrier: {
      name: 'Carrier',
      ship: true,
      r: 36,
      hp: 780,
      cost: 950,
      time: 24,
      supply: 6,
      speed: 65,
      damage: 1,
      range: 590,
      reload: 14,
      slots: 6,
      wing: ['gunship', 'gunship'],
      info: 'Six berths, two gunships included. Press C to select. Click the carrier with aircraft selected to dock.',
    },
    freighter: {
      name: 'Freighter',
      ship: true,
      r: 25,
      hp: 510,
      supply: 0,
      speed: 29,
      info: 'Convoy vessel. Escort to the northern exit.',
    },
  };
  const missions = [
    {
      name: 'Coastal Patrol',
      role: 'Sea control',
      biome: 'strait',
      region: 'Jade strait',
      goal: 'patrol',
      objective: 'Secure the three buoys',
      brief:
        'Select ships and move to each gold buoy. Hold the ring for 6 seconds without enemy ships nearby. Return damaged ships to your yard for repairs.',
      victory: 'The shipping lane is open. Armored docks on the far coast are sending reinforcements.',
      baseY: 830,
      cash: 1650,
      first: 27,
      interval: 34,
      wave: 2,
      islands: [
        [44, 166, 206, 296],
        [2004, 1114, 206, 296],
        [806, 437, 100, 103],
        [1242, 843, 100, 103],
        [1080, -6, 220, 97],
        [968, 1286, 220, 97],
      ],
      sites: [
        [972, 244],
        [1024, 640],
        [1076, 1036],
      ],
      fleet: ['destroyer', 'patrol', 'patrol'],
      defense: ['patrol', 'destroyer', 'patrol'],
      enemy: ['patrol', 'destroyer', 'patrol'],
    },
    {
      name: 'Iron Harbor',
      role: 'Port raid',
      biome: 'docklands',
      region: 'Industrial port',
      goal: 'dockRaid',
      objective: 'Destroy both enemy shipyards',
      brief:
        'Two Pact yards supply the eastern harbor. Screen your cruisers with destroyers. Bombard the shipyards from beyond the coastal guns.',
      victory: 'The docks are burning. Sonar crews report movement under the ice.',
      baseY: 636,
      cash: 1900,
      first: 26,
      interval: 31,
      wave: 3,
      islands: [
        [110, 0, 258, 543],
        [1938, 1280, 258, 543],
        [166, 1280, 224, 410],
        [1882, 0, 224, 410],
        [1024, 622, 186, 170],
        [1024, 30, 96, 206],
        [1024, 1250, 96, 206],
      ],
      fleet: ['destroyer', 'cruiser', 'patrol'],
      defense: ['destroyer', 'patrol', 'destroyer'],
      enemy: ['destroyer', 'patrol', 'cruiser'],
    },
    {
      name: 'Silent Depths',
      role: 'Sub hunt',
      biome: 'packice',
      region: 'Polar sea',
      goal: 'hunt',
      objective: 'Hunt down three submarines',
      brief:
        'Sweep each marked sector with destroyers. Their sonar reveals hidden subs. Stay together and strike before the subs can fire again.',
      victory: 'The last submarine has gone silent. Landing craft can enter the archipelago.',
      baseY: 423,
      cash: 1850,
      first: 24,
      interval: 30,
      wave: 3,
      islands: [
        [19, 1080, 398, 324],
        [2029, 200, 398, 324],
        [982, 407, 156, 95],
        [870, 933, 92, 159],
        [1180, 1190, 155, 147],
        [1336, 122, 107, 140],
        [501, 1163, 97, 86],
        [794, 21, 80, 96],
      ],
      sectors: [
        [1100, 211],
        [1206, 692],
        [654, 1046],
      ],
      fleet: ['destroyer', 'destroyer', 'patrol'],
      defense: ['destroyer', 'patrol', 'patrol'],
      enemy: ['patrol', 'destroyer', 'gunship'],
    },
    {
      name: 'Island Assault',
      role: 'Beachhead',
      biome: 'atoll',
      region: 'Coral islands',
      goal: 'landing',
      objective: 'Land troops and secure the relay',
      brief:
        'Clear the island with cruisers. Press L, choose Load nearby, then click the island relay. Hold it with ground troops for 8 seconds.',
      victory: 'The beachhead is secure. Our supply convoy needs an escort through the blockade.',
      baseY: 873,
      cash: 2250,
      first: 22,
      interval: 28,
      wave: 3,
      islands: [
        [1088, 606, 263, 240],
        [961, 460, 162, 133],
        [80, 105, 384, 328],
        [1968, 1175, 384, 328],
        [710, 165, 122, 78],
        [1312, 1082, 137, 98],
      ],
      sites: [[1088, 606]],
      fleet: ['destroyer', 'cruiser', 'patrol', 'landing'],
      defense: ['cruiser', 'destroyer', 'patrol'],
      enemy: ['destroyer', 'sub', 'gunship', 'patrol'],
    },
    {
      name: 'Blockade',
      role: 'Convoy escort',
      biome: 'sound',
      region: 'Rocky sound',
      goal: 'escort',
      objective: 'Escort two freighters north',
      brief:
        'Three freighters depart in 30 seconds. Get at least two to the northern exit. Clear the channel with destroyers and watch for submarine ambushes.',
      victory: 'The convoy reached the northern anchorage. The entire fleet is ready for the final assault.',
      baseY: 876,
      cash: 2400,
      first: 20,
      interval: 25,
      wave: 4,
      islands: [
        [48, 133, 472, 349],
        [2000, 1147, 472, 349],
        [629, 433, 164, 176],
        [1419, 847, 164, 176],
        [692, 37, 155, 113],
        [1356, 1243, 155, 113],
      ],
      fleet: ['destroyer', 'destroyer', 'cruiser'],
      defense: ['sub', 'destroyer', 'patrol', 'patrol'],
      enemy: ['sub', 'destroyer', 'gunship', 'patrol'],
    },
    {
      name: 'Final Armada',
      role: 'Joint offensive',
      biome: 'bastion',
      region: 'Fortress fleet',
      goal: 'armada',
      objective: 'Sink the flagship, take the relay and destroy HQ',
      brief:
        'Sink the marked carrier and land troops on the island relay to disable the HQ shield. Press C to command your carrier. Escort it and bombard HQ from the coast.',
      victory:
        'The fortress has fallen. Your fleet controls the sea and the last Pact garrison has surrendered.',
      baseY: 800,
      cash: 2700,
      first: 18,
      interval: 23,
      wave: 4,
      islands: [
        [1024, 338, 224, 202],
        [947, 187, 143, 148],
        [1024, 1091, 159, 101],
        [443, 62, 450, 193],
        [1605, 1218, 450, 193],
        [87, 244, 246, 161],
        [1961, 1036, 246, 161],
      ],
      sites: [[1024, 338]],
      fleet: ['destroyer', 'cruiser', 'carrier', 'landing'],
      defense: ['destroyer', 'sub', 'cruiser', 'patrol'],
      enemy: ['destroyer', 'gunship', 'sub', 'cruiser', 'jet'],
    },
  ];
  function makeMap(m, id) {
    const mirror = (p) => ({ x: W - p.x, y: H - p.y });
    const b = m.baseY;
    const islands = [[170, b, 370, 381], [W - 170, H - b, 370, 381], ...m.islands];
    // Continuous coasts, sampled on the same axes for drawing and navigation.
    const xs = Float32Array.from(
      { length: W + 1 },
      (_, x) => 12 * Math.sin(x * 0.024) + 6 * Math.cos(x * 0.065)
    );
    const ys = Float32Array.from(
      { length: H + 1 },
      (_, y) => 14 * Math.sin(y * 0.029) + 4 * Math.cos(y * 0.083)
    );
    const bank = (x, y) => {
      const px = x + (ys[Math.round(y)] || 0),
        py = y + (xs[Math.round(x)] || 0);
      let d = -Infinity;
      for (const [cx, cy, rx, ry] of islands) {
        const u = (px - cx) / rx,
          v = (py - cy) / ry;
        d = Math.max(d, (1 - Math.sqrt(u * u + v * v)) * Math.min(rx, ry));
      }
      return d;
    };
    const spawns = [],
      ore = [];
    for (const team of [0, 1]) {
      const point = (x, dy) => (team ? mirror({ x, y: b + dy }) : { x, y: b + dy });
      const start = [
        ['hq', 165, 0],
        ['power', 75, -144],
        ['factory', 353, -125],
        ['refinery', 211, 157],
        ['barracks', 202, -157],
        ['shipyard', 537, -58],
        ['depot', 338, 150],
        ['battery', 423, 108],
        ['miner', 148, 249],
        ['tank', 374, 1],
        ['tank', 438, 13],
        ['rifle', 337, 48],
        ['rocket', 386, 34],
      ];
      if (id >= 14) start.push(['pad', 139, -273], ['sonar', 288, -262]);
      if (team && m.goal === 'dockRaid') start.push(['shipyard', 483, 193]);
      if (id >= 16) start.push(['jet', 265, -48]);
      const lineup = team ? m.defense : m.fleet;
      const berths = [
        [634, 12],
        [665, -88],
        [646, -204],
        [569, 134],
      ];
      if (!team && m.goal === 'landing') berths[1] = [703, 118];
      if (!team && m.goal === 'armada') berths[2] = [702, 190];
      lineup.forEach((type, i) => start.push([type, ...berths[i]]));
      for (const [type, x, y] of start) spawns.push({ type, team, ...point(x, y) });
      ore.push(point(76, 230), point(305, 280));
    }
    const sites = (m.sites || []).map(([x, y]) => ({ x, y }));
    const groves = [],
      rocks = [];
    for (const [x, y, rx, ry] of m.islands) {
      for (const [u, v, r] of [
        [-0.48, -0.34, 32],
        [0.5, 0.34, 38],
        [-0.14, 0.58, 29],
        [-0.25, -0.48, 31],
        [0.42, -0.38, 36],
      ]) {
        const p = { x: x + u * rx, y: y + v * ry, r };
        if (bank(p.x, p.y) > r + 12 && !sites.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 151))
          (u < 0 ? groves : rocks).push(p);
      }
    }
    return {
      id,
      biome: m.biome,
      terrainVersion: 2,
      naval: true,
      spawns,
      sites,
      ore,
      groves,
      rocks,
      bank,
      water: (x, y, pad = 0) => bank(x, y) < pad,
      onBridge: () => false,
      bridges: [],
      masonry: [],
      walls: [],
      offset: 0,
      shift: 0,
    };
  }
  function objectives(w) {
    const guard = (type, x, y) => {
      const unit = w.spawn(type, 1, { x, y });
      unit.guard = true;
      return unit;
    };
    switch (w.goal) {
      case 'patrol':
        guard('patrol', 1116, 230);
        guard('patrol', 1170, 638);
        guard('patrol', 1197, 1050);
        guard('destroyer', 1145, 320);
        guard('destroyer', 1250, 989);
        break;
      case 'hunt':
        for (const [x, y] of w.mission.sectors) {
          const u = guard('sub', x, y);
          u.sector = { x, y };
        }
        guard('destroyer', 1210, 270);
        guard('destroyer', 1213, 811);
        guard('destroyer', 737, 1097);
        break;
      case 'armada':
        guard('carrier', 1370, 815).flagship = true;
      // Both amphibious assaults need ground troops on the relay.
      case 'landing': {
        const { x, y } = w.relays[0];
        if (w.goal === 'landing') guard('sub', 949, 947);
        guard('tank', x + 64, y);
        guard('rocket', x, y + 57);
        guard('battery', x + 94, y - 60);
        break;
      }
      case 'escort':
        w.escorted = 0;
        for (const x of [915, 1024, 1133]) w.spawn('freighter', 0, { x, y: 1180 }).exit = { x, y: 66 };
        guard('sub', 1240, 529);
        guard('sub', 963, 593);
        guard('destroyer', 1208, 315);
        break;
    }
  }
  function escort(w, v, dt) {
    if (w.time < 30) return;
    if (!v.underway) {
      if (!w.targets.some((u) => u.underway))
        w.events.push({ kind: 'alert', text: 'Convoy underway · Guard the northbound channel' });
      v.underway = true;
    }
    if (!v.path.length) w.go(v, v.exit);
    w.drive(v, dt);
    if (v.y < 112) {
      v.hp = 0;
      w.escorted++;
      w.events.push({ kind: 'notice', text: 'Freighter through the blockade · ' + w.escorted + ' / 2' });
    }
  }
  function opponent(w) {
    const fleet = w
      .owned(1)
      .filter((u) => ships.includes(u.type) || u.type === 'jet' || u.type === 'gunship');
    if (w.time >= w.think) {
      w.think = w.time + 5;
      // Mark the search sector, not the position of a submerged patrol.
      for (const sub of fleet.filter((u) => u.sector && u.mode === 'idle' && !u.target)) {
        const side = Math.floor(w.time / 5) % 2 ? 1 : -1;
        w.order([sub], { x: sub.sector.x + side * 83, y: sub.sector.y - side * 48 }, 'advance');
      }
      const plan =
        w.ai === 'rush'
          ? ['patrol', 'sub', 'patrol', 'destroyer']
          : w.ai === 'siege'
            ? ['cruiser', 'destroyer', 'cruiser']
            : w.mission.enemy;
      let type = plan[w.cycle % plan.length];
      if (w.skirmish && w.cycle % 3 === 2) type = 'cruiser';
      if (w.owned(0, 'sub').length && !fleet.some((u) => u.type === 'destroyer')) type = 'destroyer';
      if (!w.ready('shipyard', 1)) type = 'gunship';
      if (!w.owned(1, 'miner').length && w.ready('refinery', 1)) type = 'miner';
      if (w.queue[1].length < 2 && !w.produce(type, 1)) w.cycle++;
    }
    if (w.time < w.nextWave) return;
    w.wave++;
    w.nextWave =
      w.time +
      w.attacks.interval * w.difficulty.delay * (w.ai === 'rush' ? 0.74 : w.ai === 'siege' ? 1.18 : 1);
    const group = fleet
      .filter((v) => !v.guard && !v.carrierId && v.mode === 'idle')
      .slice(0, w.attacks.wave + w.wave);
    const sites = w.relays.filter((r) => !r.secured);
    const yard = w.owned(0, 'shipyard')[0];
    // Alternate between contesting the objective and raiding the player's port.
    const raid = w.wave % 2 === 0;
    let objective;
    if (w.goal === 'escort') objective = w.targets[0];
    else if (!raid && sites.length)
      objective = sites.find((r) => r.elapsed > 0) || sites[Math.floor(w.wave / 2) % sites.length];
    for (const u of group) {
      const strikeBase = raid && (u.type === 'cruiser' || u.type === 'gunship');
      const target = objective || (strikeBase ? w.base() : yard) || w.base();
      if (!target) continue;
      if (w.goal === 'escort' && objective && (u.type === 'sub' || u.type === 'patrol'))
        w.order([u], objective, 'attack');
      else w.order([u], target, 'advance');
    }
    if (group.length)
      w.events.push({
        kind: 'alert',
        text:
          w.goal === 'escort'
            ? 'Fleet closing on the convoy'
            : objective
              ? 'Hostile fleet near the objective'
              : 'Hostile fleet heading for your base',
        x: group[0].x,
        y: group[0].y,
      });
  }
  function deckPosition(berth, ship) {
    const x = -26 + (berth % 3) * 24,
      y = berth < 3 ? 7.5 : -6.5;
    if (!ship) return { x, y };
    const dx = Math.cos(ship.angle),
      dy = Math.sin(ship.angle);
    return { x: ship.x + x * dx - y * dy, y: ship.y + x * dy + y * dx };
  }
  const api = { missions, makeMap, stats, ships, buildings, objectives, escort, opponent, deckPosition };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Navy = api;
})(globalThis);
