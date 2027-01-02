// Pointer coordinates are local CSS pixels. The battlefield applies its own camera transform.
(function (root) {
  'use strict';
  const slop = 9,
    holdTime = 480;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  class Gestures {
    constructor(actions) {
      this.actions = actions;
      this.points = new Map();
    }
    down(id, p) {
      this.points.set(id, p);
      if (this.points.size > 1) {
        // Stay in camera mode until the last finger lifts, even after a pinch ends.
        this.mode = 'camera';
        clearTimeout(this.timer);
        this.actions.clear();
        return;
      }
      this.start = p;
      this.mode = 'tap';
      this.timer = setTimeout(() => {
        if (this.actions.inspect(p)) this.mode = 'inspect';
      }, holdTime);
    }
    move(id, p) {
      if (!this.points.has(id)) return;
      const old = this.points.get(id);
      this.points.set(id, p);
      if (this.mode === 'camera') {
        if (this.points.size !== 2) return;
        const [a, b] = this.points.keys();
        const other = this.points.get(id === a ? b : a);
        const span = (v) => Math.max(24, distance(v, other));
        this.actions.camera(span(p) / span(old), midpoint(p, other), midpoint(old, other));
        return;
      }
      if (this.mode === 'inspect') return;
      if (this.mode === 'tap' && distance(p, this.start) <= slop) return;
      clearTimeout(this.timer);
      this.mode = 'drag';
      this.actions.drag(this.start, p, false);
    }
    up(id, p) {
      if (!this.points.delete(id)) return;
      clearTimeout(this.timer);
      if (this.mode === 'tap') this.actions.tap(p);
      else if (this.mode === 'drag') this.actions.drag(this.start, p, true);
    }
    cancel() {
      clearTimeout(this.timer);
      this.points.clear();
      this.actions.clear();
    }
  }

  // A held button performs its secondary action only. A scroll performs neither action.
  function onHold(button, action) {
    let timer, start, held;
    const stop = () => {
      clearTimeout(timer);
      start = null;
    };
    button.addEventListener('pointerdown', (e) => {
      stop();
      held = false;
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      start = { x: e.clientX, y: e.clientY };
      timer = setTimeout(() => {
        if (!button.isConnected) return;
        held = true;
        action();
      }, holdTime);
    });
    button.addEventListener('pointermove', (e) => {
      if (start && distance(start, { x: e.clientX, y: e.clientY }) > slop) stop();
    });
    button.addEventListener('pointercancel', stop);
    button.addEventListener('pointerup', stop);
    button.addEventListener(
      'click',
      (e) => {
        if (held && e.detail !== 0) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        held = false;
      },
      true
    );
  }
  const api = { Gestures, onHold };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TouchControls = api;
})(globalThis);
