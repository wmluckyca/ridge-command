const { test } = require('node:test');
const assert = require('node:assert/strict');
const { World, missions, stats, cell, distance, canHit } = require('../web/engine.js');
function tick(w, seconds) {
  for (let i = 0; i < seconds * 30 && w.winner === null; i++) w.tick(1 / 30);
}
const resume = (w) => World.restore(JSON.parse(JSON.stringify(w.snapshot())));
test('Chapter III has six distinct navigable seas with working ports and land economies', () => {
  assert.equal(missions.length, 18);
  const layouts = new Set();
  for (let i = 12; i < 18; i++) {
    const w = new World(i),
      m = w.map;
    const water = w.sea.filter((v) => !v).length / w.sea.length;
    assert.ok(water > 0.34 && water < 0.72, missions[i].name + ' open water ' + water);
    layouts.add(w.sea.join(''));
    for (const team of [0, 1]) {
      const yard = w.owned(team, 'shipyard')[0];
      assert.ok(Math.abs(m.bank(yard.x, yard.y)) < 44);
      const ship = w.owned(team).find((u) => stats[u.type].ship);
      assert.ok(ship);
      for (const u of w.owned(team).filter((v) => stats[v.type].speed && !stats[v.type].air))
        assert.equal(
          (stats[u.type].ship ? w.sea : w.blocked)[cell(u.x, u.y)],
          0,
          m.biome + ' ' + u.type + ' ' + u.x + ',' + u.y
        );
      const there = w.owned(1 - team, 'shipyard')[0];
      assert.ok(distance(w.route(ship, there).at(-1), there) < 155, m.biome + ' ports connected');
    }
    tick(w, 21);
    assert.ok(w.delivered > 0 && w.events.some((e) => e.kind === 'income' && e.team), m.biome);
  }
  assert.equal(layouts.size, 6);
});
test('shipyards require coast, support ship production and paid repairs, and respect rally orders', () => {
  const w = new World(12, 0, true, false, { ai: 'siege' });
  const inland = new World(0);
  assert.match(inland.produce('patrol'), /naval/i);
  assert.match(inland.construct('shipyard', { x: 400, y: 400 }), /naval/i);
  const yard = w.owned(0, 'shipyard')[0];
  const pos = { x: yard.x, y: yard.y };
  const ship = w.owned(0, 'destroyer')[0];
  w.hit(ship, 100);
  tick(w, 1);
  assert.ok(ship.hp > stats.destroyer.hp - 100);
  assert.ok(w.sell(yard));
  assert.match(w.produce('cruiser'), /shipyard/);
  assert.match(w.placement('shipyard', w.base()), /shore/);
  assert.equal(w.construct('shipyard', pos), '');
  tick(w, 17);
  const goal = { x: 805, y: 790 };
  w.owned(0, 'shipyard')[0].rally = goal;
  assert.equal(w.produce('cruiser'), '');
  tick(w, 20);
  const cruiser = w.owned(0, 'cruiser')[0];
  assert.ok(cruiser && w.map.water(cruiser.x, cruiser.y) && distance(cruiser, goal) < 100);
});

test('submarines hide even without fog, surface on firing and are detected by powered sonar and destroyers', () => {
  const w = new World(12);
  const sub = w.spawn('sub', 1, { x: 1080, y: 667 });
  assert.equal(w.visible(sub), false);
  const sonar = w.spawn('sonar', 0, { x: 370, y: 574 });
  assert.ok(w.visible(sub));
  sonar.disabledUntil = 50;
  assert.ok(!w.visible(sub));
  const destroyer = w.owned(0, 'destroyer')[0];
  assert.ok(canHit(destroyer, { type: 'gunship' }));
  assert.ok(!canHit(sub, { type: 'tank' }));
  assert.ok(canHit(sub, destroyer));
  w.fire(sub, destroyer);
  assert.ok(w.visible(sub));
  tick(w, 5);
  assert.ok(!w.visible(sub));
  w.order([destroyer], { x: 840, y: 650 });
  tick(w, 3);
  assert.ok(w.visible(sub));
});

test('carriers launch their starting wing automatically and retain launch cooldowns across saves', () => {
  const w = new World(12);
  const carrier = w.spawn('carrier', 0, { x: 730, y: 820 });
  const enemy = w.spawn('cruiser', 1, { x: 1160, y: 739 });
  w.order([carrier], enemy, 'attack');
  tick(w, 1);
  const air = w.owned(0, 'gunship')[0];
  assert.equal(air.target, enemy);
  const copy = resume(w);
  tick(copy, 4);
  assert.ok(copy.owned(1, 'cruiser')[0].hp < stats.cruiser.hp);
  assert.equal(copy.owned(0, 'gunship').length, 1);
  for (let i = 0; i < 4; i++) w.fire(carrier, enemy);
  assert.equal(w.owned(0, 'gunship').length, 2);
});

test('landing craft carry four troops across a save and put them on the clicked island, never on water', () => {
  let w = new World(15);
  const craft = w.owned(0, 'landing')[0],
    troops = w.owned(0).filter((v) => ['tank', 'rifle', 'rocket'].includes(v.type));
  const supply = w.used(0);
  assert.equal(w.board(craft, troops), 4);
  assert.equal(w.owned(0, 'tank').length, 0);
  assert.equal(w.used(0), supply);
  w.order([craft], w.map.sites[0]);
  tick(w, 2);
  w = resume(w);
  assert.equal(w.owned(0, 'landing')[0].cargo.length, 4);
  for (let i = 0; i < 15 * 30; i++) {
    w.tick(1 / 30);
    const boat = w.owned(0, 'landing')[0];
    assert.ok(boat && !w.sea[cell(boat.x, boat.y)]);
    for (const u of w.owned(0, 'tank')) assert.equal(w.blocked[cell(u.x, u.y)], 0);
    if (w.owned(0, 'tank').length === 2) break;
  }
  assert.equal(w.owned(0, 'tank').length, 2);
  assert.ok(w.owned(0, 'tank').every((u) => distance(u, w.map.sites[0]) < 305));
  assert.equal(w.owned(0, 'landing')[0].cargo.length, 0);
});

test('naval objectives require the right forces and do not replace skirmish rules', () => {
  const patrol = new World(12);
  const buoy = patrol.targets[0];
  patrol.spawn('gunship', 0, buoy);
  patrol.objectiveTick(8);
  assert.equal(buoy.secured, false);
  patrol.spawn('patrol', 0, buoy);
  patrol.objectiveTick(6);
  assert.ok(buoy.secured);
  const raid = new World(13);
  assert.deepEqual(raid.targets, raid.owned(1, 'shipyard'));
  assert.equal(raid.targets.length, 2);
  const hunt = new World(14);
  assert.equal(hunt.targets.length, 3);
  assert.ok(hunt.targets.every((t) => !t.type));
  const finale = new World(17);
  const hq = finale.owned(1, 'hq')[0];
  assert.ok(finale.shield);
  finale.hit(hq, 5000);
  assert.equal(hq.hp, stats.hq.hp);
  finale.hit(finale.owned(1, 'carrier')[0], 5000);
  assert.ok(finale.shield);
  const relay = finale.relays[0];
  for (const u of finale.owned(1).filter((u) => distance(u, relay) < 120)) finale.hit(u, 5000);
  finale.spawn('patrol', 0, relay);
  finale.objectiveTick(9);
  assert.ok(finale.shield);
  finale.spawn('tank', 0, relay);
  finale.objectiveTick(8);
  assert.equal(finale.shield, false);
  finale.hit(hq, 5000);
  assert.equal(finale.winner, 0);
  for (let i = 12; i < 18; i++) {
    const w = new World(i, 1, true);
    assert.deepEqual(w.targets, w.owned(1, 'hq'));
    assert.equal(w.relays.length, 0);
    assert.equal(w.owned(0, 'freighter').length, 0);
  }
});

test('Blockade sails on schedule, persists the convoy and loses if two freighters sink', () => {
  const w = new World(16);
  tick(w, 29);
  assert.ok(w.targets.every((u) => u.y > 1170));
  tick(w, 5);
  assert.ok(w.targets.every((u) => u.y < 1100));
  const saved = resume(w);
  for (const v of saved.targets.slice(0, 2)) saved.hit(v, 9999);
  saved.objectiveTick(1 / 30);
  assert.equal(saved.winner, 1);
  tick(w, 85);
  assert.equal(w.winner, 1, 'leaving the convoy alone must fail');
});

test('the Pact finances ships at its yards and sends naval attack waves in skirmish', () => {
  const w = new World(12, 1, true, false, { ai: 'siege' });
  tick(w, 6);
  assert.ok(w.queue[1].some((j) => stats[j.type].ship));
  tick(w, w.nextWave);
  assert.ok(w.owned(1).some((u) => stats[u.type].ship && u.mode === 'advance'));
});
for (const [i, m] of missions.entries()) {
  if (i < 12) continue;
  test(m.name + ' can be won with a fleet on Regular', () => {
    const w = new World(i);
    const units = () =>
      w
        .owned(0)
        .filter((u) => (stats[u.type].ship || stats[u.type].air) && stats[u.type].damage && !u.carrierId);
    const boat = w.owned(0, 'landing')[0];
    if (boat) assert.equal(w.board(boat, w.owned(0)), 4);
    const build = ['destroyer', 'cruiser', 'destroyer', 'cruiser', 'destroyer', 'cruiser'][i - 12];
    assert.equal(w.produce(build), '');
    assert.equal(w.produce(i === 13 ? 'cruiser' : 'destroyer'), '');
    if (i >= 14) assert.equal(w.produce('gunship'), '');
    let prev;
    for (let s = 0; s < 300 && w.winner === null; s++) {
      if (i === 13) {
        if (s % 12 === 0) w.produce('cruiser');
        if (s >= 44 && (s - 44) % 6 === 0) {
          w.order(w.owned(0, 'cruiser'), w.targets[0], 'attack');
          w.order(
            units().filter((u) => u.type !== 'cruiser'),
            w.targets[0],
            'advance'
          );
        }
        if (s >= w.nextStrike) w.strike(w.targets[0]);
        tick(w, 1);
        continue;
      }
      if (s % 14 === 0 && s > 0) w.produce(s % 28 === 0 ? build : 'destroyer');
      if (s % 17 === 0 && s > 0 && i >= 14) w.produce('gunship');
      let p = w.targets[0];
      if (i === 16) p = { x: 1030, y: Math.max(85, Math.min(695, 1040 - (s - 30) * 29)) };
      if (i === 17 && !w.relays[0].secured && s < 35) p = w.relays[0];
      if (s % 5 === 0 || (i !== 16 && p !== prev)) {
        w.order(units(), p, 'advance');
        prev = p;
      }
      if (boat && s === 24) w.order([boat], w.relays[0]);
      if (s >= w.nextStrike && i !== 16) w.strike(p);
      tick(w, 1);
    }
    assert.equal(w.winner, 0, w.objective() + ' at ' + w.time);
  });
}

test('a landing order on the closest beach cell keeps a valid drop point', () => {
  const w = new World(15);
  const boat = w.owned(0, 'landing')[0];
  w.board(boat, w.owned(0));
  w.order([boat], { x: 650, y: 200 });
  assert.ok(boat.landAt);
  assert.equal(w.blocked[cell(boat.landAt.beach.x, boat.landAt.beach.y)], 0);
});

test('new sonar contacts signal once and remain tracked after resuming', () => {
  const w = new World(12);
  const sub = w.spawn('sub', 1, { x: 1080, y: 667 });
  tick(w, 1);
  assert.ok(!w.visible(sub));
  w.spawn('sonar', 0, { x: 370, y: 574 });
  tick(w, 1);
  assert.equal(w.events.filter((e) => e.kind === 'contact').length, 1);
  const saved = resume(w);
  tick(saved, 1);
  assert.equal(saved.events.filter((e) => e.kind === 'contact').length, 0);
});

test('Chapter III opens with increasingly frequent and larger attacking fleets', () => {
  let previous;
  for (let i = 12; i < 18; i++) {
    const w = new World(i);
    const first = w.nextWave;
    tick(w, first + 0.1);
    const size = w.owned(1).filter((u) => !u.guard && ['advance', 'attack'].includes(u.mode)).length;
    const interval = Math.round(w.nextWave - first);
    if (previous) {
      assert.ok(first < previous.first && interval < previous.interval, w.mission.name);
      assert.ok(size >= previous.size, w.mission.name);
    }
    assert.ok(new World(i, 2).nextWave < first && new World(i, 0).nextWave > first);
    previous = { first, size, interval };
  }
  assert.ok(previous.size >= 5);
});

test('the Pact can raid the home port while the player leaves the island contested', () => {
  const w = new World(17);
  tick(w, 42);
  assert.ok(!w.relays[0].secured);
  assert.ok(w.owned(1).some((u) => u.destination && u.destination.x < 600 && stats[u.type].ship));
});

test('powered sonar finds submerged contacts through fog without identifying distant surface ships', () => {
  const w = new World(12, 1, false, true);
  const site = w.spawn('sonar', 0, { x: 410, y: 650 });
  const sub = w.spawn('sub', 1, { x: 1132, y: 643 });
  const patrol = w.spawn('patrol', 1, sub);
  assert.equal(w.visible(sub), true);
  assert.equal(w.visible(patrol), false);
  w.hit(w.owned(0, 'power')[0], 9999);
  assert.ok(w.power(0).low);
  assert.equal(w.visible(sub), false);
  assert.ok(site.hp);
});

test('a skirmish convoy can deploy, build a generator and launch a ship on every coast', () => {
  for (let i = 12; i < 18; i++) {
    const w = new World(i, 1, true, true, { convoy: true });
    const site = (type) => w.map.spawns.find((e) => !e.team && e.type === type);
    assert.equal(w.deploy(w.base()), '');
    assert.equal(w.construct('power', site('power')), '');
    tick(w, 14);
    assert.equal(w.construct('shipyard', site('shipyard')), '', w.mission.name);
    tick(w, 17);
    const before = w.owned(0, 'patrol').length;
    assert.equal(w.produce('patrol'), '');
    tick(w, 7);
    assert.equal(w.owned(0, 'patrol').length, before + 1);
  }
});
