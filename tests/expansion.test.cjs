const { test } = require('node:test');
const assert = require('node:assert/strict');
const { World, missions, stats, rank, canHit, cell, distance } = require('../web/engine.js');
function tick(g, seconds) {
  for (let j = 0; j < seconds * 30; j++) g.tick(1 / 30);
}
const copy = (g) => World.restore(JSON.parse(JSON.stringify(g.snapshot())));

test('every skirmish map has a legal mobile HQ start and the convoy tech tree can be unlocked', () => {
  for (const [index, m] of missions.entries()) {
    const w = new World(index, 1, true, false, { faction: 'sky', convoy: true });
    assert.equal(w.owned(0, 'factory').length, 0);
    assert.match(w.produce('tank'), /Deploy/);
    assert.equal(w.deploy(w.base()), '', m.name);
    assert.equal(w.base().type, 'hq');
    assert.equal(w.requirement('power'), null);
    assert.equal(w.requirement('refinery'), 'power');
    assert.equal(w.requirement('factory'), 'refinery');
    assert.equal(w.blocked[cell(w.base().x, w.base().y)], 1);
    assert.ok(w.deploy(w.base()));
  }
});
test('a mobile HQ can move and save before deploying, keeps its damage and must be defended', () => {
  const w = new World(6),
    truck = w.base();
  const { x, y } = truck;
  w.order([truck], { x: x + 100, y });
  tick(w, 2);
  const game = copy(w);
  assert.ok(distance(game.base(), { x, y }) > 70);
  assert.match(game.deploy(game.base()), /occupied/);
  game.order([game.base()], { x: x - 90, y });
  tick(game, 4);
  game.hit(game.base(), 650);
  assert.equal(game.deploy(game.base()), '');
  assert.equal(game.base().hp, 925);
  w.hit(truck, 9999);
  assert.equal(w.winner, 1);
});
test('faction bonuses, resources and enemy attack timings differ and survive saves', () => {
  const make = (faction, ai) => new World(0, 1, true, false, { faction, ai, funds: 3000 });
  const a = make('guard', 'standard'),
    b = make('frontier', 'rush'),
    c = make('sky', 'siege');
  assert.equal(a.cash[0], 3000);
  assert.equal(b.cash[1], 3000);
  assert.ok(b.nextWave < a.nextWave && a.nextWave < c.nextWave);
  assert.equal(a.trainingTime('tank'), 7.2);
  assert.equal(b.trainingTime('tank'), 9);
  assert.equal(c.owned(0, 'jet').length, 1);
  assert.equal(c.trainingTime('jet'), 8);
  tick(b, 10);
  assert.equal(b.delivered, 175);
  const restored = copy(c);
  assert.equal(restored.faction, 'sky');
  assert.equal(restored.ai, 'siege');
});
test('a paused order can be resumed or refunded without blocking another job', () => {
  const w = new World();
  w.produce('gun');
  w.queue[0][0].paused = true;
  w.produce('scout');
  tick(w, 6);
  const g = copy(w);
  assert.equal(g.queue[0].length, 1);
  assert.equal(g.queue[0][0].left, stats.gun.time);
  assert.equal(g.jobs()[0], null);
  g.queue[0][0].paused = false;
  tick(g, 1);
  assert.ok(g.queue[0][0].left < stats.gun.time);
  const cash = g.cash[0];
  g.cancel(0);
  assert.equal(g.cash[0], cash + stats.gun.cost);
});
test('aircraft cross water directly and have dedicated counters', () => {
  const w = new World();
  assert.match(w.produce('gunship'), /helipad/);
  const aircraft = w.spawn('gunship', 0, { x: 780, y: 630 });
  w.order([aircraft], { x: 1250, y: 630 });
  assert.equal(aircraft.path.length, 1);
  tick(w, 1.75);
  assert.ok(w.map.water(aircraft.x, aircraft.y));
  assert.equal(canHit({ type: 'tank' }, aircraft), false);
  assert.equal(canHit({ type: 'rocket' }, aircraft), true);
  assert.equal(canHit({ type: 'jet' }, aircraft), true);
  assert.equal(canHit(aircraft, { type: 'jet' }), false);
  tick(w, 2);
  assert.ok(aircraft.x > 1220);
});
test('EMP needs a powered radar, interrupts factories and wears off after restoring', () => {
  const w = new World(11);
  const target = w.owned(1, 'factory')[0];
  assert.match(w.emp(target), /radar/);
  assert.equal(w.construct('radar', { x: 128, y: 704 }), '');
  assert.match(w.emp(target), /radar/);
  tick(w, 14);
  assert.match(w.emp(target), /recharging/);
  w.nextEmp = w.time;
  for (const power of w.owned(0, 'power')) w.hit(power, 900);
  assert.match(w.emp(target), /power/);
  w.spawn('power', 0, { x: 207, y: 525 });
  assert.equal(w.emp(target), '');
  assert.equal(
    w.owned(0).some((v) => v.disabledUntil > 0),
    false
  );
  assert.equal(w.ready('factory', 1), false);
  const g = copy(w);
  tick(g, 9);
  assert.equal(g.ready('factory', 1), false);
  tick(g, 2);
  assert.equal(g.ready('factory', 1), true);
  assert.match(g.emp(target), /recharging/);
});
test('ground troops secure both uplinks before the last HQ takes damage', () => {
  const w = new World(11);
  const enemy = w.owned(1, 'hq')[0];
  for (const point of w.relays) {
    const defenders = w.owned(1).filter((v) => distance(v, point) <= 100);
    assert.ok(defenders.length);
    for (const unit of defenders) w.hit(unit, stats[unit.type].hp);
    w.spawn('gunship', 0, point);
  }
  w.objectiveTick(9);
  assert.ok(w.relays.every((r) => !r.contested && !r.secured));
  assert.ok(w.shield);
  w.hit(enemy, 9999);
  assert.equal(enemy.hp, stats.hq.hp);
  for (const point of w.relays) w.spawn('rifle', 0, point);
  w.objectiveTick(9);
  assert.equal(w.enemyFlight, null);
  assert.equal(w.shield, false);
  assert.equal(w.winner, null);
  assert.deepEqual(w.targets, [enemy]);
  w.hit(enemy, 9999);
  assert.equal(w.winner, 0);
});
test('Storm Crown warns a massed capture force, lets it scatter and hits only once across a save', () => {
  const w = new World(11);
  const site = w.relays[0];
  for (const v of w.owned(1)) if (distance(v, site) <= 100) w.hit(v, stats[v.type].hp);
  const patrol = [-50, 0, 50].map((dx) => w.spawn('tank', 0, { x: site.x + dx, y: site.y }));
  tick(w, 1);
  assert.ok(w.events.some((e) => e.kind === 'alert' && /airstrike/i.test(e.text)));
  w.order([patrol[0]], { x: site.x - 250, y: site.y });
  tick(w, 3);
  assert.ok(patrol.every((v) => v.hp === stats.tank.hp));
  const restored = copy(w);
  tick(restored, 6);
  const hp = patrol.map((unit) => restored.owned(0).find((v) => v.id === unit.id)?.hp);
  assert.deepEqual(hp, [stats.tank.hp, stats.tank.hp - 225, stats.tank.hp - 225]);
  assert.ok(restored.relays[0].secured);
  assert.equal(restored.enemyFlight, null);
});

test('a helipad without power or disabled by EMP cannot launch a relay airstrike', () => {
  for (const outage of ['power', 'emp']) {
    const w = new World(11);
    const relay = w.relays[0];
    for (const v of w.owned(1)) if (distance(v, relay) <= 100) w.hit(v, stats[v.type].hp);
    if (outage === 'power') {
      w.hit(w.owned(1, 'power')[0], stats.power.hp);
      assert.ok(w.power(1).low);
    } else {
      w.spawn('radar', 0, { x: 128, y: 704 });
      w.nextEmp = 0;
      assert.equal(w.emp(w.owned(1, 'pad')[0]), '');
    }
    for (const dx of [-50, 0, 50]) w.spawn('tank', 0, { x: relay.x + dx, y: relay.y });
    tick(w, 9);
    assert.ok(relay.secured);
    assert.ok(!w.events.some((e) => e.kind === 'alert' && /airstrike/i.test(e.text)));
  }
});

test('rank accrues on kills, stops after three stripes, and improves weapon damage', () => {
  const w = new World();
  const tank = w.owned(0, 'tank')[0];
  for (let i = 0; i < 8; i++) {
    const t = w.spawn('scout', 1, { x: 800, y: 800 });
    t.hp = 1;
    w.fire(tank, t);
    assert.equal(rank(tank), Math.min(3, Math.floor((i + 1) / 2)));
  }
  const other = w.owned(1, 'tank')[0];
  w.fire(tank, other);
  assert.ok(Math.abs(stats.tank.hp - other.hp - 44 * 1.36) < 0.001);
  assert.equal(rank(copy(w).owned(0, 'tank')[0]), 3);
});
test('Dust Run credits the pickup site only at delivery, even after rerouting and resuming', () => {
  const w = new World(10, 1, false, false, { faction: 'frontier' });
  const home = w.owned(0, 'miner')[0];
  const field = w.map.ore.find((p) => distance(p, w.targets[0]) < 1);
  w.hit(w.owned(1, 'tower')[0], stats.tower.hp);
  const forward = w.spawn('miner', 0, field);
  tick(w, 5);
  assert.equal(home.load, 175);
  assert.equal(forward.load, 175);
  w.order([home], field, 'mine');
  w.order([forward], w.map.ore[0], 'mine');
  const g = copy(w);
  tick(g, 3);
  assert.equal(g.delivered, 175);
  assert.equal(g.forwardMine.delivered, 0);
  tick(g, 8);
  assert.equal(g.delivered, 350);
  assert.equal(g.forwardMine.delivered, 175);
  assert.equal(copy(g).forwardMine.delivered, 175);
});

test('Dust Run saves from before the marked mine retain the original quota', () => {
  const save = new World(10).snapshot();
  delete save.state.forwardMine;
  save.state.delivered = 5600;
  const w = World.restore(save);
  w.objectiveTick(1 / 30);
  assert.equal(w.winner, 0);
});

test('Dust Run checks both copper quotas on the last tick and neither in skirmish', () => {
  for (const [amount, fromMine, result] of [
    [5599, 1400, 1],
    [5600, 1399, 1],
    [5600, 1400, 0],
  ]) {
    const g = new World(10);
    g.time = 270;
    g.delivered = amount;
    g.forwardMine.delivered = fromMine;
    g.objectiveTick(1 / 30);
    assert.equal(g.winner, result);
  }
  const skirmish = new World(10, 1, true);
  assert.equal(skirmish.forwardMine, undefined);
  skirmish.time = 271;
  skirmish.objectiveTick(1 / 30);
  assert.equal(skirmish.winner, null);
});
test('a previous campaign snapshot without expansion settings restores with its queue intact', () => {
  const w = new World(0);
  w.produce('tank');
  const save = w.snapshot();
  delete save.options;
  delete save.state.nextEmp;
  const g = World.restore(save);
  assert.equal(g.nextEmp, 45);
  assert.equal(g.faction, null);
  tick(g, 10);
  assert.equal(g.owned(0, 'tank').length, 4);
});
