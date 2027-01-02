const { test } = require('node:test');
const assert = require('node:assert/strict');
const { World, missions, stats, cell, distance } = require('../web/engine.js');
const clock = (w, seconds) => {
  for (let i = 0; i < seconds * 30 && w.winner === null; i++) w.tick(1 / 30);
};
const army = (w) => w.owned(0).filter((e) => stats[e.type].speed && stats[e.type].damage);

function establishBase(w) {
  assert.equal(w.deploy(w.base()), '');
  assert.equal(w.construct('power', { x: 126, y: 733 }), '');
  clock(w, 9);
  assert.equal(w.construct('refinery', { x: 404, y: 924 }), '');
  clock(w, 15);
  assert.equal(w.construct('factory', { x: 533, y: 610 }), '');
}
test('all campaign and skirmish starts have accessible units, ore, production and distinct layouts', () => {
  assert.equal(missions.length, 18);
  const layouts = new Set();
  for (const [index, m] of missions.entries()) {
    const w = new World(index);
    layouts.add(w.ground.join(''));
    assert.equal(w.goal, m.goal);
    assert.equal(w.power().low, false);
    for (const u of w.entities.filter((e) => stats[e.type].speed && !stats[e.type].air))
      assert.equal(w.gridFor(u)[cell(u.x, u.y)], 0, m.name);
    if (m.convoy) establishBase(w);
    for (const team of [0, 1]) {
      assert.ok(w.owned(team, 'factory').length);
      assert.equal(w.owned(team, 'hq').length, 1);
    }
    clock(w, 3);
    assert.ok(!w.events.some((e) => e.kind === 'shot'), m.name + ' starts in weapon range');
    clock(w, 18);
    assert.ok(w.delivered >= 140, m.name);
    assert.ok(
      w.events.some((e) => e.kind === 'income' && e.team === 1),
      m.name
    );
    const skirmish = new World(index, 1, true);
    assert.equal(skirmish.goal, 'hq');
    assert.equal(skirmish.shield, false);
    skirmish.hit(skirmish.targets[0], 2000);
    assert.equal(skirmish.winner, 0);
  }
  assert.equal(layouts.size, missions.length);
});

// Follow legal orders with normal income, hostile AI and the same fixed timestep as the renderer.
// Chapter III has a separate set of naval strategies in navy.test.cjs.
for (const [i, m] of missions.slice(0, 12).entries()) {
  test(m.name + ' can be cleared on Regular without modifying the simulation', () => {
    const g = new World(i);
    if (m.convoy) {
      establishBase(g);
      clock(g, 20);
    }
    if (i === 4) assert.equal(g.construct('depot', { x: 1792, y: 480 }), '');
    if (i === 5) assert.equal(g.construct('depot', { x: 80, y: 496 }), '');
    if (i === 9) {
      assert.equal(g.construct('depot', { x: 1968, y: 640 }), '');
      assert.equal(g.construct('tower', { x: 1344, y: 208 }), '');
      assert.equal(g.construct('tower', { x: 1248, y: 688 }), '');
    }
    if (i === 10) assert.equal(g.construct('depot', { x: 276, y: 401 }), '');
    if (i === 11) {
      assert.equal(g.construct('depot', { x: 80, y: 448 }), '');
      assert.equal(g.construct('radar', { x: 128, y: 704 }), '');
    }
    const plan =
      i === 9
        ? ['rocket', 'rocket', 'gun']
        : i === 11
          ? ['gun', 'rocket']
          : m.goal === 'harvest'
            ? ['miner', 'gun', 'tank']
            : m.air
              ? ['gun', 'jet']
              : m.barracks
                ? ['gun', 'gun']
                : ['gun', 'gun', 'gun'];
    for (const t of plan) assert.equal(g.produce(t), '');
    let previousTarget = null;
    for (let t = 0; t < 30 * 360 && g.winner === null; t++) {
      if (i === 0 && t === 45 * 30) g.order(army(g), g.targets[0], 'advance');
      if (i === 2 && t === 6 * 30) g.order(army(g), { x: 1340, y: 490 }, 'advance');
      if (i === 2 && t >= 49 * 30 && t % (30 * 12) === 0) g.produce('gun');
      if (i === 3 && t === 0) g.order(army(g), g.targets[0]);
      if (i === 3 && t === 45 * 30) g.order(army(g), g.targets.at(-1), 'advance');
      if (t % (30 * 10) === 0 && [4, 5, 6, 7, 9, 11].includes(i)) {
        for (const v of g.owned(0))
          if (stats[v.type].w && !v.repairing && v.hp < stats[v.type].hp) g.repair(v);
        g.produce('gun');
        g.produce(i === 9 || i === 11 ? 'rocket' : 'tank');
      }
      if (i === 9 && t % (30 * 4) === 0) {
        const home = g.base();
        const enemy = g
          .owned(1)
          .filter((v) => stats[v.type].speed && stats[v.type].damage)
          .sort((a, b) => distance(home, a) - distance(home, b))[0];
        if (enemy && distance(home, enemy) < 650) {
          if (g.time >= g.nextStrike) g.strike(enemy);
          g.order(army(g), enemy, 'advance');
        } else g.order(army(g), { x: 1560, y: 445 }, 'advance');
      }
      if (i === 10) {
        // Hold the road before diverting two harvesters. Keep the first one earning at home.
        if (t === 50 * 30) assert.equal(g.produce('miner'), '');
        if (t % (15 * 30) === 0) {
          g.produce('gun');
          g.produce('tank');
        }
        if (t >= 45 * 30 && (t - 45 * 30) % (18 * 30) === 0) g.order(army(g), g.forwardMine, 'advance');
        if (t === 90 * 30) {
          const field = g.map.ore.find((o) => distance(o, g.targets[0]) < 1);
          assert.ok(field);
          g.order(g.owned(0, 'miner').slice(1), field, 'mine');
        }
      }
      if (i >= 4 && i !== 9 && i !== 10 && t >= 45 * 30) {
        const goal = g.targets[0];
        if (goal !== previousTarget || t % (30 * 18) === 0) {
          g.order(army(g), goal, 'advance');
          previousTarget = goal;
        }
        if (i === 8 && t % 450 === 0) g.produce('gun');
        if (i >= 5 && g.time >= g.nextStrike) assert.equal(g.strike(goal), '');
        if (g.time >= g.nextEmp && g.ready('radar')) assert.equal(g.emp(goal), '');
      }
      g.tick(1 / 30);
      for (const v of g.entities)
        if (stats[v.type].speed && !stats[v.type].air) assert.equal(g.blocked[cell(v.x, v.y)], 0);
    }
    assert.equal(g.winner, 0, g.objective());
    if (i === 1) assert.ok(g.delivered >= 2800 && g.cash[0] < g.delivered + g.mission.cash);
    if (i === 2) assert.equal(g.time, 180);
    if (i === 3) assert.ok(g.relays.every((r) => r.secured));
    if (i === 4) assert.equal(g.owned(1, 'factory').length, 0);
    if (i === 5) assert.equal(g.owned(1, 'power').length, 0);
    if (i === 10) {
      assert.ok(g.delivered >= 5600 && g.forwardMine.delivered >= 1400);
      assert.ok(g.time <= 270);
    }
  });
}
test('Chapters I and II send larger opening forces and give less time between attacks', () => {
  const openings = missions.slice(0, 12).map((m, i) => {
    const w = new World(i);
    const first = w.nextWave;
    clock(w, first + 0.1);
    const size = w.owned(1).filter((u) => u.mode === 'advance').length;
    assert.ok(size > 0, m.name);
    return { first, size, interval: Math.round(w.nextWave - first) };
  });
  for (let i = 1; i < openings.length; i++) {
    const prev = openings[i - 1];
    const current = openings[i];
    const m = missions[i];
    if (m.convoy) assert.ok(current.first > 45, 'allow time to deploy and build a factory');
    else assert.ok(current.first <= prev.first, m.name);
    assert.ok(current.size >= prev.size, m.name);
    assert.ok(current.interval <= prev.interval, m.name);
  }
  assert.ok(openings.at(-1).size > openings[0].size);
  assert.ok(openings.at(-1).interval < openings[0].interval / 2);
});

test('splitting the starting patrol cannot take every relay before the first enemy wave', () => {
  for (const index of [3, 8, 11]) {
    for (const level of [0, 1, 2]) {
      const w = new World(index, level);
      const [north, south] = w.owned(0, 'scout');
      const patrol = [north, w.owned(0, 'tank')[0], south];
      const firstWave = w.nextWave;
      for (const [i, relay] of w.relays.entries()) {
        w.order([patrol[i]], relay);
        clock(w, 3);
      }
      clock(w, firstWave - w.time);
      const label = w.mission.name + ' on ' + w.difficulty.name;
      assert.ok(w.relays.some((r) => !r.secured), label);
      assert.ok(w.events.some((e) => e.kind === 'shot' && e.team === 1), label);
    }
  }
});

test('leaving the Chapter II relays alone does not keep your base safe', () => {
  for (const index of [8, 11]) {
    const w = new World(index);
    assert.equal(w.produce('gun'), '');
    clock(w, 180);
    assert.equal(w.winner, 1, w.mission.name);
    assert.ok(w.relays.every((r) => !r.secured));
  }
});

test('Dust Run cannot be won by queuing two harvesters and two guns and waiting', () => {
  const w = new World(10);
  for (const type of ['miner', 'miner', 'gun', 'gun']) assert.equal(w.produce(type), '');
  clock(w, w.mission.deadline);
  assert.equal(w.winner, 1);
});

test('Dust Run raiders chase an exposed harvester instead of the one at home', () => {
  const w = new World(10);
  const truck = w.spawn('miner', 0, { x: 1000, y: 640 });
  w.order([truck], null, 'stop');
  clock(w, w.nextWave + 0.1);
  assert.ok(w.owned(1).some((unit) => unit.target === truck));
});

test('the Pact funds sustained Dust Run raids with a second harvester it has to train', () => {
  const w = new World(10);
  const skirmish = new World(10, 1, true);
  assert.equal(w.owned(1, 'miner').length, 1);
  assert.equal(w.cash[1], skirmish.cash[1] - stats.miner.cost);
  clock(w, 12);
  clock(skirmish, 12);
  assert.equal(w.owned(1, 'miner').length, 2);
  assert.equal(skirmish.owned(1, 'miner').length, 1);
});

test('shield blocks all HQ damage until both generators fall', () => {
  const w = new World(5);
  const hq = w.owned(1, 'hq')[0],
    [a, b] = w.targets;
  w.hit(hq, 5000);
  assert.equal(hq.hp, stats.hq.hp);
  w.hit(a, 1000);
  w.hit(hq, 5000);
  assert.equal(w.winner, null);
  w.hit(b, 1000);
  assert.equal(w.shield, false);
  assert.equal(w.targets[0], hq);
  w.hit(hq, 5000);
  assert.equal(w.winner, 0);
});
test('relay capture pauses while contested, resets on leaving and persists once won', () => {
  const w = new World(3),
    relay = w.relays[0];
  const a = w.spawn('scout', 0, relay),
    b = w.spawn('tank', 1, relay);
  w.objectiveTick(9);
  assert.equal(relay.elapsed, 0);
  b.y += 220;
  w.objectiveTick(6);
  assert.equal(relay.elapsed, 6);
  a.x -= 180;
  w.objectiveTick(0.1);
  assert.equal(relay.elapsed, 0);
  a.x += 180;
  w.objectiveTick(8);
  assert.ok(relay.secured);
  a.y -= 180;
  w.objectiveTick(2);
  assert.ok(relay.secured);
  assert.equal(w.winner, null);
});
test('barracks and factory train in parallel, with independent orders and rally points', () => {
  const w = new World();
  assert.match(w.produce('rocket'), /barracks/);
  assert.equal(w.construct('barracks', w.site('barracks', { x: 505, y: 540 })), '');
  clock(w, 10);
  const bar = w.owned(0, 'barracks')[0];
  bar.rally = { x: 600, y: 400 };
  assert.equal(w.produce('tank'), '');
  assert.equal(w.produce('rocket'), '');
  clock(w, 8.5);
  assert.equal(w.owned(0, 'tank').length, 3);
  assert.equal(w.owned(0, 'rocket')[0].mode, 'advance');
  clock(w, 1);
  assert.equal(w.owned(0, 'tank').length, 4);
});
test('low power stops sentries and halves production speed until the grid is restored', () => {
  const w = new World();
  const turret = w.owned(0, 'tower')[0];
  w.spawn('factory', 0, { x: 465, y: 539 });
  const overload = w.spawn('barracks', 0, { x: 165, y: 925 });
  const target = w.spawn('tank', 1, { x: 880, y: 760 });
  assert.equal(w.produce('gun'), '');
  assert.ok(w.power().low);
  clock(w, 1);
  assert.equal(turret.cooldown, 0);
  assert.ok(Math.abs(w.queue[0][0].left - 13.5) < 0.01);
  assert.equal(w.sell(overload), true);
  assert.equal(w.power().low, false);
  clock(w, 0.2);
  assert.ok(turret.cooldown > 0);
  assert.ok(target.hp < stats.tank.hp);
  assert.equal(w.sell(w.owned(0, 'hq')[0]), false);
});
test('repair and sale charge and refund only the proper buildings once', () => {
  const w = new World(),
    hq = w.owned(0, 'hq')[0],
    tower = w.owned(0, 'tower')[0];
  w.hit(hq, 50);
  assert.ok(w.repair(hq));
  clock(w, 1);
  assert.equal(hq.hp, stats.hq.hp);
  assert.equal(w.cash[0], 1240);
  assert.ok(w.sell(tower));
  assert.equal(w.cash[0], 1415);
  assert.equal(w.sell(tower), false);
});
test('fog reveals enemy units to scouts while base locations stay marked', () => {
  const w = new World(0, 1, false, true);
  assert.ok(w.visible(w.owned(1, 'hq')[0]));
  assert.equal(w.visible(w.owned(1, 'tank')[0]), false);
  const scout = w.owned(0, 'scout')[0],
    target = w.owned(1, 'miner')[0];
  scout.x = target.x - 420;
  scout.y = target.y;
  assert.ok(w.visible(target));
  scout.x -= 100;
  assert.equal(w.visible(target), false);
});
test('air support needs power and only hits once after travel, including across save and restore', () => {
  const w = new World(),
    tower = w.owned(1, 'tower')[0];
  assert.match(w.strike(tower), /rearming/);
  w.time = 61;
  const extra = w.spawn('factory', 0, { x: 570, y: 507 });
  w.spawn('barracks', 0, { x: 185, y: 945 });
  assert.match(w.strike(tower), /power/);
  w.sell(extra);
  assert.equal(w.strike(tower), '');
  clock(w, 1);
  assert.equal(tower.hp, 640);
  const copy = World.restore(JSON.parse(JSON.stringify(w.snapshot())));
  clock(copy, 1);
  assert.equal(copy.owned(1, 'tower')[0].hp, 300);
  clock(copy, 2);
  assert.equal(copy.owned(1, 'tower')[0].hp, 300);
  assert.equal(copy.flight, null);
  assert.match(copy.strike(tower), /rearming/);
});
test('a saved firefight restores both live target references and deterministic mission state', () => {
  const w = new World(3, 0, false, true);
  w.produce('gun');
  w.produce('rocket');
  const a = w.owned(0, 'tank')[0],
    b = w.spawn('tank', 1, { x: a.x + 80, y: a.y });
  w.order([a], b, 'attack');
  w.order([b], a, 'attack');
  clock(w, 1);
  const saved = JSON.parse(JSON.stringify(w.snapshot()));
  const other = World.restore(saved);
  const restored = other.owned(0, 'tank')[0];
  assert.equal(restored.target.target, restored);
  clock(w, 25);
  clock(other, 25);
  assert.deepEqual(JSON.parse(JSON.stringify(other.snapshot())), JSON.parse(JSON.stringify(w.snapshot())));
});
