const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { Gestures, onHold } = require('../web/touch.js');

function controls() {
  const events = [];
  const input = new Gestures({
    tap: (point) => events.push(['order', point]),
    drag: (from, to, done) => events.push(['drag', from, to, done]),
    camera: (scale, to, from) => events.push(['camera', scale, to, from]),
    clear: () => events.push(['clear']),
    inspect: () => events.push(['inspect']),
  });
  return { input, events };
}

test('a shaky tap gives one order and a drag only commits a selection on release', () => {
  const { input, events } = controls();
  const start = { x: 30, y: 22 },
    near = { x: 33, y: 25 },
    end = { x: 88, y: 67 };
  input.down(1, start);
  input.move(1, near);
  input.up(1, near);
  input.down(2, start);
  input.move(2, end);
  input.up(2, end);
  assert.deepEqual(events, [
    ['order', near],
    ['drag', start, end, false],
    ['drag', start, end, true],
  ]);
});

test('canceling a gesture drops the preview and ignores later pointer releases', () => {
  const { input, events } = controls();
  const start = { x: 10, y: 25 },
    end = { x: 60, y: 10 };
  input.down(1, start);
  input.move(1, end);
  input.cancel();
  input.up(1, end);
  assert.deepEqual(events, [['drag', start, end, false], ['clear']]);
});

test('holding a unit inspects it without also issuing an order', async () => {
  const { input, events } = controls();
  const p = { x: 10, y: 10 };
  input.down(1, p);
  await new Promise((resolve) => setTimeout(resolve, 540));
  input.up(1, p);
  assert.deepEqual(events, [['inspect']]);
});

test('a held production button suppresses the follow-up click but accepts the next tap', async () => {
  const button = new EventTarget();
  button.isConnected = true;
  const actions = [];
  onHold(button, () => actions.push('inspect'));
  button.addEventListener('click', () => actions.push('buy'));
  const send = (type) =>
    button.dispatchEvent(
      Object.assign(new Event(type), {
        pointerType: 'touch',
        isPrimary: true,
        detail: 1,
        clientX: 20,
        clientY: 20,
      })
    );
  send('pointerdown');
  await new Promise((resolve) => setTimeout(resolve, 540));
  send('pointerup');
  send('click');
  assert.deepEqual(actions, ['inspect']);
  send('pointerdown');
  send('pointerup');
  send('click');
  assert.deepEqual(actions, ['inspect', 'buy']);
});

test('a second finger cancels the selection box and cannot issue a stray order on release', () => {
  const { input, events } = controls();
  input.down(1, { x: 10, y: 40 });
  input.move(1, { x: 30, y: 40 });
  input.down(2, { x: 90, y: 40 });
  input.move(2, { x: 150, y: 40 });
  input.up(2, { x: 150, y: 40 });
  input.move(1, { x: 55, y: 60 });
  input.up(1, { x: 55, y: 60 });
  assert.equal(events[0][0], 'drag');
  assert.equal(events[1][0], 'clear');
  assert.deepEqual(events[2], ['camera', 2, { x: 90, y: 40 }, { x: 60, y: 40 }]);
  assert.ok(events.every(([kind]) => kind !== 'order' && kind !== 'inspect'));
  input.down(3, { x: 0, y: 0 });
  input.up(3, { x: 1, y: 1 });
  assert.deepEqual(events.at(-1), ['order', { x: 1, y: 1 }]);
});

function battlefield() {
  const Art = {};
  runInNewContext(readFileSync(require.resolve('../web/view.js'), 'utf8'), {
    Ridge: require('../web/engine.js'),
    Art,
  });
  const view = Object.create(Art.Battlefield.prototype);
  Object.assign(view, { w: 600, h: 300, zoom: 1, unitScale: 1 });
  view.focus(900, 650);
  return view;
}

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
