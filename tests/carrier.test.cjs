const { test } = require('node:test');
const assert = require('node:assert/strict');
const { World, stats, distance } = require('../web/engine.js');

function tick(world, seconds) {
  for (let i = 0; i < seconds * 30; i++) world.tick(1 / 30);
}

const resume = (world) => World.restore(JSON.parse(JSON.stringify(world.snapshot())));

test('launch deploys the two embarked gunships once, without consuming extra supply', () => {
  const world = new World(12);
  const before = world.used(0);
  const ship = world.spawn('carrier', 0, { x: 730, y: 820 });
  const flight = world.launch(ship);
  assert.deepEqual(
    flight.map((u) => u.type),
    ['gunship', 'gunship']
  );
  assert.deepEqual(world.owned(0, 'gunship'), flight);
  assert.equal(world.used(0), before + stats.carrier.supply);
  assert.deepEqual(world.launch(ship), []);
  const copy = resume(world);
  assert.deepEqual(copy.launch(copy.owned(0, 'carrier')[0]), []);
});

test('a veteran interceptor lands on a moving ship, travels aboard and relaunches after save and resume', () => {
  let w = new World(12);
  let ship = w.spawn('carrier', 0, { x: 760, y: 1130 });
  const jet = w.spawn('jet', 0, { x: 150, y: 1130 });
  jet.kills = 5;
  const supply = w.used(0);
  w.order([ship], { x: 730, y: 595 });
  assert.equal(w.dock(ship, [jet]), 1);
  tick(w, 1);
  assert.equal(w.owned(0, 'jet').length, 1);
  assert.ok(jet.x > 300);
  w = resume(w);
  ship = w.owned(0, 'carrier')[0];
  tick(w, 3);
  assert.equal(w.owned(0, 'jet').length, 0);
  assert.equal(w.used(0), supply);
  const landing = { x: ship.x, y: ship.y };
  tick(w, 3.5);
  assert.ok(distance(ship, landing) > 100);
  w = resume(w);
  ship = w.owned(0, 'carrier')[0];
  const veteran = w.launch(ship).find((u) => u.id === jet.id);
  assert.equal(veteran.kills, 5);
  assert.ok(distance(ship, veteran) < 50);
  assert.equal(w.used(0), supply);
});

test('recall holds the deck under fire, rearms in three seconds and repairs damage aboard', () => {
  const w = new World(12);
  const ship = w.spawn('carrier', 0, { x: 730, y: 820 });
  const flight = w.launch(ship);
  w.order(flight, { x: 365, y: 910 });
  tick(w, 2);
  w.hit(flight[0], 110);
  const damaged = flight[0].hp;
  assert.equal(w.recall(ship), 2);
  assert.ok(distance(flight[0], ship) > 200);
  tick(w, 2.5);
  assert.equal(w.airborne(ship).length, 0);
  assert.deepEqual(w.launch(ship), []);
  tick(w, 3);
  assert.ok(ship.hangar[0].hp > damaged);
  tick(w, 4);
  assert.equal(w.airborne(ship).length, 0);
  const repaired = w.launch(ship);
  assert.equal(repaired.length, 2);
  assert.ok(repaired.every((u) => u.hp === stats.gunship.hp && u.cooldown <= 0));
});

test('six berths include aircraft returning or on patrol, and a sunk ship loses only its passengers', () => {
  const w = new World(12);
  const ship = w.spawn('carrier', 0, { x: 720, y: 1100 });
  const original = w.launch(ship);
  w.order(original, { x: 200, y: 1080 });
  const jets = Array.from({ length: 5 }, (_, i) => w.spawn('jet', 0, { x: 590, y: 940 + i * 50 }));
  const enemy = w.spawn('jet', 1, { x: 1800, y: 300 });
  assert.equal(w.dock(ship, [ship, enemy, ...jets]), 4);
  assert.equal(w.dock(ship, jets), 0);
  tick(w, 1.5);
  assert.equal(ship.hangar.length, 4);
  assert.equal(w.recall(ship), 2);
  const losses = w.losses;
  const supply = w.used(0);
  w.hit(ship, 5000);
  tick(w, 0.1);
  assert.equal(w.losses, losses + 5);
  assert.equal(w.used(0), supply - stats.jet.supply * 4);
  assert.equal(w.owned(0, 'jet').length, 1);
  assert.ok(original.every((u) => u.hp > 0 && !u.carrierId && u.mode === 'idle'));
  assert.deepEqual(w.launch(ship), []);
});

test('an old naval save keeps airborne gunships and supplies only the missing starting aircraft', () => {
  const w = new World(12);
  const ship = w.spawn('carrier', 0, { x: 730, y: 820 });
  const supply = w.used(0);
  const existing = w.spawn('gunship', 0, ship);
  existing.carrierId = ship.id;
  const save = w.snapshot();
  delete save.units.find((u) => u.id === ship.id).hangar;
  const restored = World.restore(save);
  const carrier = restored.owned(0, 'carrier')[0];
  assert.equal(restored.launch(carrier).length, 1);
  assert.equal(restored.airborne(carrier).length, 2);
  assert.equal(restored.used(0), supply);
  assert.equal(restored.recall(carrier), 2);
});

test('a direct carrier attack releases a held interceptor against aircraft and respects EMP', () => {
  const w = new World(12);
  const ship = w.spawn('carrier', 0, { x: 720, y: 1100 });
  const jet = w.spawn('jet', 0, ship);
  w.dock(ship, [jet]);
  tick(w, 4);
  const enemy = w.spawn('gunship', 1, { x: 1080, y: 1100 });
  w.order([ship], enemy, 'attack');
  ship.disabledUntil = w.time + 1;
  assert.deepEqual(w.launch(ship), []);
  tick(w, 0.5);
  assert.equal(w.airborne(ship).length, 0);
  tick(w, 1);
  assert.equal(w.airborne(ship).length, 1);
  assert.equal(w.airborne(ship)[0].id, jet.id);
  assert.equal(w.airborne(ship)[0].target, enemy);
  assert.equal(ship.hangar.length, 2);
});

test('a single ready aircraft can sortie, leaving the other aboard in its original berth', () => {
  const w = new World(12);
  const ship = w.spawn('carrier', 0, { x: 720, y: 1100 });
  const [first, second] = ship.hangar;
  const [plane] = w.launch(ship, { plane: first });
  assert.deepEqual(
    ship.hangar.map((u) => u.id),
    [second.id]
  );
  assert.equal(plane.id, first.id);
  assert.deepEqual(w.launch(ship, { plane: first }), []);
  tick(w, 1);
  assert.ok(distance(ship, plane) > 55);
  assert.equal(w.recall(ship), 1);
  tick(w, 1.5);
  assert.deepEqual(
    ship.hangar.map((u) => u.id),
    [first.id, second.id]
  );
});

test('all six aircraft touch down at their own spots when recalled together', () => {
  const w = new World(12);
  const ship = w.spawn('carrier', 0, { x: 725, y: 1100 });
  const extra = ['jet', 'gunship', 'jet', 'gunship'].map((type, i) =>
    w.spawn(type, 0, { x: 210, y: 800 + i * 60 })
  );
  w.dock(ship, extra);
  tick(w, 8);
  const flight = w.launch(ship);
  assert.equal(flight.length, 6);
  const spots = flight.map(({ x, y }) => ({ x, y }));
  tick(w, 2);
  assert.equal(w.recall(ship), 6);
  tick(w, 3);
  assert.equal(ship.hangar.length, 6);
  for (const u of ship.hangar) assert.ok(distance(u, spots[u.berth]) < 15);
});
