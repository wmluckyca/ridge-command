const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function battlefield(field) {
  const Art = {};
  runInNewContext(readFileSync(require.resolve('../web/view.js'), 'utf8'), {
    Ridge: require('../web/engine.js'),
    Art,
    window: { devicePixelRatio: 3 },
  });
  const view = Object.create(Art.Battlefield.prototype);
  Object.assign(view, { field, w: 600, h: 300, zoom: 1, unitScale: 1 });
  view.focus(900, 650);
  return view;
}

test('a late landscape layout restores the HQ framing and tap coordinates', () => {
  const field = { clientWidth: 581, clientHeight: 707 };
  const view = battlefield(field);
  view.map = { spawns: [{ type: 'hq', team: 0, x: 276, y: 795 }] };
  view.resize();
  view.home();
  assert.equal(view.y, 640); // The temporary viewport shows the entire height of the map.
  field.clientHeight = 287;
  view.resize();
  assert.deepEqual([field.width, field.height], [1162, 574]);
  assert.deepEqual([view.left, view.y, view.zoom], [0, 882, 1]);
  const tank = { type: 'tank', x: 540, y: 860 };
  const point = view.world({ x: 284, y: 132 });
  assert.equal(view.pick({ entities: [tank], visible: () => true }, point, true), tank);
});

test('temporary viewport changes preserve a manually panned and zoomed camera', () => {
  const field = { clientWidth: 581, clientHeight: 287 };
  const view = battlefield(field);
  view.resize();
  view.magnify(1.2);
  view.focus(1250, 940);
  const before = [view.x, view.y, view.zoom, view.scale];
  field.clientWidth = 267;
  field.clientHeight = 740;
  view.resize();
  field.clientWidth = 581;
  field.clientHeight = 287;
  view.resize();
  assert.deepEqual([view.x, view.y, view.zoom, view.scale], before);
});

test('duplicate or empty layout measurements do not clear the battlefield', () => {
  const field = { clientWidth: 581, clientHeight: 287 };
  const view = battlefield(field);
  view.resize();
  Object.defineProperty(field, 'width', { set: () => assert.fail('reset the drawing buffer') });
  view.resize();
  field.clientHeight = 0;
  view.resize();
  assert.equal(view.h, 287);
});

test('pan and pinch keep the same point on the map under the moving midpoint', () => {
  const view = battlefield();
  const before = { x: 125, y: 110 },
    after = { x: 178, y: 103 };
  const anchor = view.world(before);
  view.magnify(2, after, before);
  assert.equal(view.zoom, 2);
  assert.deepEqual(view.world(after), anchor);
  view.magnify(1, before, after);
  assert.deepEqual(view.world(before), anchor);
});

test('extra touch reach helps with small units without revealing hidden targets', () => {
  const view = battlefield();
  view.scale = 0.4;
  const tank = { x: 145, y: 100, type: 'tank' };
  const hidden = { x: 100, y: 100, type: 'tank' };
  const game = { entities: [hidden, tank], visible: (e) => e !== hidden };
  const p = { x: 109, y: 100 };
  assert.equal(view.pick(game, p), undefined);
  assert.equal(view.pick(game, p, true), tank);
  view.scale = 1;
  assert.equal(view.pick(game, p, true), undefined);
});

test('crossing the edge briefly does not pan or count toward the next hover', () => {
  const view = battlefield();
  view.trackEdge({ x: 598, y: 150 }, 100);
  view.scrollEdge(230, 0.05);
  view.trackEdge({ x: 550, y: 150 }, 240);
  view.scrollEdge(600, 0.05);
  view.trackEdge({ x: 598, y: 150 }, 650);
  view.scrollEdge(790, 0.05);
  assert.deepEqual([view.x, view.y], [900, 650]);
  view.scrollEdge(850, 0.05);
  assert.ok(view.x > 900);
  assert.equal(view.y, 650);
});

test('moving closer to an edge speeds up scrolling without restarting the delay', () => {
  const view = battlefield();
  view.trackEdge({ x: 18, y: 150 }, 0);
  view.scrollEdge(200, 0.05);
  const slow = 900 - view.x;
  assert.ok(slow > 0);
  view.trackEdge({ x: 1, y: 150 }, 200);
  view.scrollEdge(250, 0.05);
  const fast = 900 - slow - view.x;
  assert.ok(fast > slow);
  view.trackEdge({ x: 300, y: 150 }, 250);
  const stopped = view.x;
  view.scrollEdge(500, 0.05);
  assert.equal(view.x, stopped);
});

test('corners pan both axes, with the same speed limit at any zoom or frame rate', () => {
  for (const zoom of [1, 2]) {
    const view = battlefield();
    view.magnify(zoom);
    view.trackEdge({ x: 599, y: 1 }, 0);
    view.scrollEdge(250, 0.1);
    const dx = view.x - 900,
      dy = view.y - 650;
    assert.ok(dx > 0 && dy < 0);
    assert.ok(Math.abs(Math.hypot(dx, dy) * view.scale - 57) < 1e-6);
    view.trackEdge({ x: 1, y: 299 }, 300);
    for (let i = 1; i <= 5; i++) view.scrollEdge(450 + i * 20, 0.02);
    assert.ok(Math.abs(view.x - 900) < 1e-6 && Math.abs(view.y - 650) < 1e-6);
  }
});

test('edge scrolling stops at the world boundary', () => {
  const view = battlefield();
  view.focus(0, 0);
  view.trackEdge({ x: 0, y: 0 }, 0);
  view.scrollEdge(300, 0.1);
  assert.equal(view.left, 0);
  assert.equal(view.top, 0);
});
