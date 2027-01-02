const { test } = require('node:test');
const assert = require('node:assert/strict');
const { World, missions, cell, distance } = require('../web/engine.js');

test('Breakwater has three north-south causeways and the fleet channel blocks the gaps', () => {
  const w = new World(8);
  assert.ok(w.base().y < 320 && w.owned(1, 'hq')[0].y > 960);
  assert.equal(w.relays.length, 3);
  const [west, middle, east] = w.relays;
  assert.ok(west.x < 600 && east.x > 1448);
  for (const site of w.relays) {
    assert.ok(w.map.water(site.x, site.y) && w.map.onBridge(site.x, site.y));
    const dest = { x: site.x, y: site.y + 200 };
    const path = w.route({ x: site.x, y: site.y - 200 }, dest);
    assert.ok(distance(path.at(-1), dest) < 16);
  }
  for (const site of [west, east]) assert.ok(w.ground[cell((site.x + middle.x) / 2, middle.y)]);
});

test('resuming a battle from before the terrain update keeps the original crossings on every save', () => {
  const save = new World(8).snapshot();
  delete save.terrain;
  save.state.relays = [
    { x: 1043, y: 204 },
    { x: 1024, y: 640 },
    { x: 1005, y: 1076 },
  ];
  const old = World.restore(save);
  for (const w of [old, World.restore(old.snapshot())]) {
    for (const site of w.relays) assert.ok(w.map.onBridge(site.x, site.y));
    assert.equal(w.map.water(700, 640), false);
  }
  const current = new World(8);
  assert.ok(World.restore(current.snapshot()).map.water(700, 640));
});

test('the beach, bogs, volcanic vents and quarry block ground vehicles but leave an inland route', () => {
  for (const [id, x, y] of [
    [1, 1150, 130],
    [3, 1024, 640],
    [4, 1020, 390],
    [6, 890, 100],
    [7, 1024, 640],
  ]) {
    const w = new World(id);
    const name = w.mission.name;
    assert.ok(w.map.water(x, y) && w.ground[cell(x, y)], name);
    const path = w.route(w.owned(0, 'tank')[0], w.owned(1, 'hq')[0]);
    assert.ok(distance(path.at(-1), w.owned(1, 'hq')[0]) < 110, name);
    assert.equal(w.map.bridges.length, 0, name);
  }
});

test('the Storm Crown wall forces a detour but both relay gates are open', () => {
  const w = new World(11);
  assert.ok(!w.clear({ x: 920, y: 640 }, { x: 1128, y: 640 }));
  for (const site of w.relays) {
    const exit = { x: site.x < 1024 ? 965 : 1083, y: site.y };
    assert.ok(w.clear(site, exit));
  }
});

test('ground forces can reach all mines and relays on their mainland', () => {
  for (const [index, mission] of missions.entries()) {
    const w = new World(index);
    for (const team of [0, 1]) {
      const start = w.owned(team, 'tank')[0];
      const sites = w.map.naval ? w.map.ore.slice(team * 2, team * 2 + 2) : [...w.map.ore, ...w.relays];
      for (const site of sites) {
        const label = mission.name + ' at ' + site.x + ', ' + site.y;
        assert.equal(w.blocked[cell(site.x, site.y)], 0, label);
        assert.ok(distance(w.route(start, site).at(-1), site) < 16, label);
      }
    }
  }
});

test('Frost Line keeps the full length of the airstrip clear for ground traffic', () => {
  const w = new World(9);
  for (const dx of [-72, 0, 72]) {
    for (let y = 72; y <= 1208; y += 8) {
      const x = 1024 + (y - 640) * Math.tan(0.265) + dx;
      assert.equal(w.blocked[cell(x, y)], 0, 'runway obstruction at ' + x + ', ' + y);
    }
  }
});
