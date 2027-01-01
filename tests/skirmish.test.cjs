const { test } = require('node:test');
const assert = require('node:assert/strict');
const { World, stats, water, onBridge, cell, distance, bridges, ore } = require('../web/engine.js');

function run(game, seconds, check) {
  for (let i = 0; i < seconds * 30 && game.winner === null; i++) {
    game.tick(1 / 30);
    if (check) check();
  }
}
function army(game) {
  return game.owned(0).filter((v) => stats[v.type].damage && stats[v.type].speed);
}
function trainingGround() {
  const game = new World();
  game.entities = game.owned(0);
  game.opponent = () => {};
  game.remap();
  return game;
}

test('the first delivery earns 140 copper and a stopped harvester stays put', () => {
  const w = new World(),
    miner = w.owned(0, 'miner')[0];
  const initial = w.cash[0];
  run(w, 10);
  assert.equal(w.cash[0], initial + 140);
  w.order([miner], null, 'stop');
  const pos = { ...miner };
  run(w, 12);
  assert.equal(w.cash[0], initial + 140);
  assert.equal(distance(miner, pos), 0);
  w.order([miner], ore[0], 'mine');
  run(w, 15);
  assert.ok(w.cash[0] > initial + 140);
});

test('supply is reserved at purchase and released with a full refund on cancel', () => {
  const w = new World();
  assert.equal(w.used(0), 9);
  for (let i = 0; i < 3; i++) assert.equal(w.produce('gun'), '');
  assert.equal(w.used(0), 18);
  w.cash[0] += 500;
  assert.match(w.produce('scout'), /Supply/);
  w.cancel(1);
  assert.equal(w.cash[0], 950);
  assert.equal(w.used(0), 15);
  run(w, 15);
  assert.equal(w.owned(0, 'gun').length, 1);
  assert.equal(w.queue[0].length, 1);
  assert.equal(w.used(0), 15);
});

test('construction requires a clear site and grants supply only after completion', () => {
  const w = new World(),
    cash = w.cash[0];
  for (const p of [w.owned(0, 'hq')[0], ore[0], { x: 950, y: 950 }, { x: 1730, y: 385 }]) {
    assert.ok(w.construct('depot', p));
    assert.equal(w.cash[0], cash);
  }
  assert.equal(w.construct('depot', { x: 500, y: 540 }), '');
  assert.equal(w.capacity(0), 18);
  assert.equal(w.cash[0], cash - stats.depot.cost);
  run(w, 10);
  assert.equal(w.capacity(0), 28);
});

test('factory placement snaps to valid ground and enables parallel production', () => {
  const w = new World();
  const pos = w.site('factory', { x: 561, y: 540 });
  assert.ok(distance(pos, { x: 561, y: 540 }) <= 33);
  assert.equal(w.construct('factory', pos), '');
  run(w, 20);
  assert.equal(w.produce('tank'), '');
  assert.equal(w.produce('tank'), '');
  run(w, 10);
  assert.equal(w.owned(0, 'tank').length, 5);
  assert.equal(w.queue[0].length, 0);
});

for (const [n, dest] of [
  { x: 1290, y: 335 },
  { x: 1380, y: 860 },
].entries()) {
  test(
    'a five-vehicle formation crosses bridge ' + (n + 1) + ' without cutting corners or entering water',
    () => {
      const w = trainingGround(),
        group = army(w),
        crossed = new Set();
      w.order(group, dest, 'advance');
      run(w, 29, () => {
        for (const v of group) {
          assert.equal(w.blocked[cell(v.x, v.y)], 0);
          if (water(v.x, v.y)) {
            assert.ok(onBridge(v.x, v.y));
            assert.ok(Math.abs(v.y - bridges[n]) <= 52);
            crossed.add(v.id);
          }
        }
      });
      assert.equal(crossed.size, 5);
      assert.ok(group.every((v) => v.mode === 'idle' && distance(v, dest) < 120));
    }
  );
}

test('a new structure in a vehicle’s path triggers a detour', () => {
  const w = trainingGround();
  const scout = w.owned(0, 'scout')[0],
    dest = { x: 479, y: 482 };
  w.order([scout], dest);
  const rev = scout.revision;
  assert.equal(w.construct('depot', { x: 500, y: 540 }), '');
  run(w, 12, () => assert.equal(w.blocked[cell(scout.x, scout.y)], 0));
  assert.ok(scout.revision > rev);
  assert.ok(distance(scout, dest) < 30);
});

test('enemy attacks can end a match, and a finished simulation stays frozen', () => {
  const w = new World();
  run(w, 300);
  assert.equal(w.winner, 1);
  assert.ok(w.events.some((e) => e.kind === 'alert'));
  const time = w.time;
  w.tick(1 / 30);
  assert.equal(w.time, time);
});

test('the player can win with normal income, production and attack-move orders', () => {
  const w = new World();
  for (let i = 0; i < 3; i++) assert.equal(w.produce('gun'), '');
  run(w, 45);
  w.order(army(w), w.owned(1, 'hq')[0], 'advance');
  run(w, 180);
  assert.equal(w.winner, 0);
  assert.ok(w.owned(0, 'hq').length);
  assert.equal(w.owned(1, 'hq').length, 0);
});

test('a destination in dense forest lets every vehicle settle on open ground nearby', () => {
  const w = trainingGround(),
    group = army(w),
    dest = { x: 1760, y: 810 };
  w.order(group, dest, 'advance');
  run(w, 40);
  for (const v of group) {
    assert.ok(distance(v, dest) < 165);
    assert.equal(v.mode, 'idle');
    assert.equal(w.blocked[cell(v.x, v.y)], 0);
  }
});
