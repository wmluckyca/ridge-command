(function () {
  'use strict';
  const { W, H, stats, clamp, distance, BUILD_RANGE, STRIKE_RADIUS } = Ridge;
  const { canvas, pencil, sprite } = Art;
  const color = ['#60caff', '#ff614f'];
  const heights = {
    hq: 117,
    factory: 105,
    refinery: 97,
    tower: 63,
    depot: 83,
    barracks: 81,
    power: 58,
    radar: 101,
    pad: 63,
    shipyard: 84,
    battery: 58,
    sonar: 77,
  };
  const TAU = Math.PI * 2;
  const edgeWidth = 24; // CSS pixels inside the battlefield
  const edgeDelay = 150; // ms before a hover starts moving the camera
  const edgeSpeed = (pos, size) =>
    pos < edgeWidth ? pos / edgeWidth - 1 : Math.max(0, 1 - (size - pos) / edgeWidth);
  const contains = (p, v) =>
    stats[v.type].w
      ? Math.abs(p.x - v.x) < stats[v.type].w * 0.52 &&
        p.y >= v.y - heights[v.type] + 10 &&
        p.y < v.y + stats[v.type].h * 0.55
      : Math.hypot(v.x - p.x, v.y - (stats[v.type].air ? 15 : 6) - p.y) < stats[v.type].r + 7;

  class Battlefield {
    constructor(field, mini) {
      this.field = field;
      this.mini = mini;
      this.c = field.getContext('2d', { alpha: false });
      this.m = mini.getContext('2d', { alpha: false });
      this.cameraTarget = { x: 541, y: 885, zoom: 1 };
      this.fx = [];
      this.scars = [];
      this.mouse = null;
      this.resize();
    }
    load(map) {
      this.fx = [];
      this.scars = [];
      this.drag = null;
      this.mouse = null;
      this.edge = null;
      if (this.map !== map) {
        this.map = map;
        this.shade = canvas(W / 4, H / 4);
        this.terrain = Art.makeTerrain(map);
        this.ripples = [];
        for (let i = 0; i < 950; i++) {
          const x = (i * 1179.3) % W,
            y = (i * 179) % H;
          if (map.water(x, y, -12) && !map.onBridge(x, y, -16))
            this.ripples.push({ x, y, width: 6 + 6 * Math.sin(i) });
        }
        this.miniBase = canvas(this.mini.width, this.mini.height);
        const ctx = this.miniBase.getContext('2d', { alpha: false });
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(this.terrain, 0, 0, this.mini.width, this.mini.height);
        ctx.fillStyle = '#101b275c';
        ctx.fillRect(0, 0, this.mini.width, this.mini.height);
      }
      this.resize();
      this.home();
    }
    resize() {
      const w = this.field.clientWidth;
      const h = this.field.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      // Assigning either canvas dimension clears its drawing buffer, even if unchanged.
      if (!w || !h || (w === this.w && h === this.h && dpr === this.dpr)) return false;
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.field.width = Math.round(this.w * this.dpr);
      this.field.height = Math.round(this.h * this.dpr);
      this.unitScale = Math.min(this.w / 1065, this.h / 770);
      if (this.h < 540) this.unitScale = Math.min(this.w / 805, this.h / 545);
      this.applyCamera();
      return true;
    }
    focus(x, y, zoom = this.zoom) {
      // A temporary viewport can clamp the camera. Keep the player's intended view for the next resize.
      this.cameraTarget = { x, y, zoom };
      this.applyCamera();
    }
    applyCamera() {
      const { x, y, zoom } = this.cameraTarget;
      this.scale = clamp(
        zoom * this.unitScale,
        Math.max(this.w / W, this.h / H),
        Math.max(2.4, this.unitScale * 2)
      );
      this.zoom = this.scale / this.unitScale;
      const hw = this.w / this.scale / 2,
        hh = this.h / this.scale / 2;
      this.x = clamp(x, hw, W - hw);
      this.y = clamp(y, hh, H - hh);
      this.left = this.x - hw;
      this.top = this.y - hh;
    }
    pan(dx, dy, dt) {
      const step = (570 * dt) / this.scale;
      this.focus(this.x + dx * step, this.y + dy * step);
    }
    trackEdge(p, now) {
      const x = edgeSpeed(p.x, this.w);
      const y = edgeSpeed(p.y, this.h);
      if (!x && !y) {
        this.edge = null;
        return;
      }
      // Sliding along the edge or into its corner keeps the original hover time.
      const sameEdge = this.edge && (x * this.edge.x > 0 || y * this.edge.y > 0);
      const length = Math.max(1, Math.hypot(x, y));
      this.edge = { x: x / length, y: y / length, ready: sameEdge ? this.edge.ready : now + edgeDelay };
    }
    scrollEdge(now, dt) {
      if (!this.edge || now <= this.edge.ready) return;
      const { x, y, ready } = this.edge;
      this.pan(x, y, Math.min(dt, (now - ready) / 1000));
    }
    home() {
      const hq = this.map.spawns.find((p) => p.type === 'hq' && !p.team);
      const sign = this.map.reverse ? -1 : 1;
      this.focus(hq.x + 260 * sign, hq.y + 87 * sign, 1);
    }
    magnify(factor, p = { x: this.w / 2, y: this.h / 2 }, from = p) {
      const pt = this.world(from);
      this.focus(this.x, this.y, this.zoom * factor);
      this.focus(pt.x + (this.w / 2 - p.x) / this.scale, pt.y + (this.h / 2 - p.y) / this.scale);
    }
    world(p) {
      return { x: this.left + p.x / this.scale, y: this.top + p.y / this.scale };
    }
    pick(game, p, touch = false) {
      if (!p) return null;
      const hit = game.entities
        .filter((v) => contains(p, v) && game.visible(v))
        .sort((a, b) => distance(p, a) - distance(p, b))[0];
      if (hit || !touch) return hit;
      // Give small mobile units a larger tap area without stealing a direct hit.
      return game.entities
        .filter((v) => stats[v.type].speed && distance(p, v) * this.scale < 18 && game.visible(v))
        .sort((a, b) => distance(p, a) - distance(p, b))[0];
    }
    visible(e, pad = 130) {
      return (
        e.x >= this.left - pad &&
        e.x <= this.left + this.w / this.scale + pad &&
        e.y >= this.top - pad &&
        e.y <= this.top + this.h / this.scale + pad
      );
    }
    pulse(p, tint = '#c4ff90') {
      this.fx.push({ kind: 'mark', x: p.x, y: p.y, tint, t: 0, life: 0.72 });
    }
    effect(e) {
      if (e.kind === 'boom' && !(this.map.naval && this.map.water(e.x, e.y))) {
        this.scars.push(e);
        if (this.scars.length > 45) this.scars.shift();
      }
      if (!this.visible(e, 350)) return;
      if (e.kind === 'contact') this.pulse(e, '#a7ffff');
      const life = { income: 1.55, ready: 1.55, boom: 1.1, shot: e.type === 'sub' ? 0.43 : 0.22, emp: 1.4 }[
        e.kind
      ];
      if (life && (!['income', 'ready'].includes(e.kind) || !e.team)) this.fx.push({ ...e, t: 0, life });
    }
    minimap(game, selected) {
      const c = this.m,
        { box, oval, poly, line } = pencil(c);
      c.drawImage(this.miniBase, 0, 0);
      c.save();
      c.scale(this.mini.width / W, this.mini.height / H);
      if (game.goal === 'escort') line('#ffe290', 15, 864, 112, 1184, 112);
      for (const o of this.map.ore) {
        poly('#ffc23e', o.x, o.y - 26, o.x + 25, o.y, o.x, o.y + 26, o.x - 25, o.y);
      }
      for (const v of game.entities) {
        if (!game.visible(v)) continue;
        const col = v.team ? '#ff5244' : '#48b6ff',
          s = stats[v.type];
        if (s.w) {
          const w = s.w * 0.76,
            h = s.h * 0.76;
          box('#0e1315db', v.x - w / 2 - 5, v.y - h / 2 - 5, w + 10, h + 10);
          box(col, v.x - w / 2, v.y - h / 2, w, h);
          if (v.type === 'hq') {
            line('white', 8, v.x - 22, v.y + 9, v.x, v.y - 11, v.x + 22, v.y + 9);
          }
        } else if (s.ship) {
          oval('#101c21', v.x, v.y, 30, 20);
          oval(selected.includes(v) ? '#bbfaff' : col, v.x, v.y, 24, 14);
        } else if (s.air) {
          poly('#111b23', v.x + 36, v.y, v.x - 24, v.y - 25, v.x - 24, v.y + 25);
          poly(col, v.x + 28, v.y, v.x - 18, v.y - 16, v.x - 18, v.y + 16);
        } else {
          oval('#11191c', v.x, v.y, 18, 18);
          oval(selected.includes(v) ? '#b9ebff' : col, v.x, v.y, 13, 13);
        }
      }
      if (game.fog) c.drawImage(this.shade, 0, 0, W, H);
      for (const p of game.targets) {
        const r = 48;
        line('#30291f', 17, p.x, p.y - r, p.x + r, p.y, p.x, p.y + r, p.x - r, p.y, p.x, p.y - r);
        line('#ffcf56', 10, p.x, p.y - r, p.x + r, p.y, p.x, p.y + r, p.x - r, p.y, p.x, p.y - r);
      }
      this.strikeWarning(c, game.enemyFlight, true);
      c.restore();
      const k = this.mini.width / W;
      const x = this.left * k + 2,
        y = this.top * k + 2,
        w = (this.w / this.scale) * k - 4,
        h = (this.h / this.scale) * k - 4;
      c.fillStyle = '#06111953';
      c.beginPath();
      c.rect(0, 0, this.mini.width, this.mini.height);
      c.rect(x, y, w, h);
      c.fill('evenodd');
      c.lineWidth = 3;
      c.strokeStyle = '#edf6f4e6';
      c.strokeRect(x, y, w, h);
      for (const u of [1, -1])
        for (const v of [1, -1]) {
          const a = x + (u < 0 ? w : 0),
            b = y + (v < 0 ? h : 0);
          line('#fff', 5, a + u * 17, b, a, b, a, b + v * 17);
        }
    }
    environment(t) {
      const c = this.c,
        { oval, box } = pencil(c);
      const tint = this.map.biome === 'ash' ? '#fff278' : '#cdf4e5';
      for (const { x, y, width } of this.ripples) {
        const wave = t * 1.7 + y;
        c.globalAlpha = 0.16 + 0.13 * Math.sin(wave);
        box(tint, x, y + 6 * Math.sin(wave * 0.5), width, 1.5);
      }
      c.globalAlpha = 1;
      for (const o of this.map.ore) {
        for (let i = 0; i < 6; i++) {
          const a = t * 0.8 + i * 13.4 + o.x;
          const x = o.x + Math.sin(Math.floor(a) * 34.1) * 48,
            y = o.y + Math.cos(Math.floor(a) * 22.03) * 28 - 8;
          const r = Math.max(0, Math.sin((a % 1) * Math.PI) - 0.7) * 19;
          box('#fff9bd', x - r, y - 1, r * 2, 2);
          box('#fffceb', x - 1, y - r, 2, r * 2);
        }
      }
      for (const e of this.scars) {
        const r = e.big ? 62 : 28;
        oval('#211b177d', e.x, e.y, r, r * 0.69);
        oval('#130f10aa', e.x, e.y, r * 0.7, r * 0.48);
        for (let j = 0; j < 19; j++)
          box(
            j % 2 ? '#534c3c' : '#2f2a23',
            e.x + Math.cos(j * 3.4) * r * 0.7,
            e.y + Math.sin(j * 7.3) * r * 0.53,
            7,
            5
          );
      }
    }
    plume(x, y, t, heavy = false) {
      const { oval } = pencil(this.c);
      for (let i = 0; i < 8; i++) {
        const u = (t * 0.44 + i * 0.125) % 1;
        this.c.globalAlpha = (1 - u) * 0.43;
        oval(
          heavy ? '#211f22' : '#ecebd8',
          x + u * 22 + Math.sin(i + u * 4) * 5 * u,
          y - u * 55,
          4 + u * 11,
          4 + u * 9
        );
      }
      this.c.globalAlpha = 1;
    }
    visibility(game) {
      const c = this.shade.getContext('2d');
      c.save();
      c.scale(0.25, 0.25);
      c.clearRect(0, 0, W, H);
      c.fillStyle = '#07152397';
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'destination-out';
      for (const v of game.entities) {
        const contact = v.team && v.type === 'sub' && game.visible(v);
        if ((v.team && !contact) || v.build) continue;
        const r = contact ? 50 : game.sight(v);
        const edge = c.createRadialGradient(v.x, v.y, r * 0.76, v.x, v.y, r + 30);
        edge.addColorStop(0, '#000');
        edge.addColorStop(1, '#0000');
        c.fillStyle = edge;
        c.fillRect(v.x - r - 30, v.y - r - 30, 2 * r + 60, 2 * r + 60);
      }
      c.restore();
      this.c.drawImage(this.shade, 0, 0, W, H);
    }
    strikeWarning(c, flight, mini = false) {
      if (!flight || flight.dropped) return;
      const remaining = flight.impact - flight.elapsed;
      c.save();
      c.translate(flight.x, flight.y);
      c.beginPath();
      c.arc(0, 0, STRIKE_RADIUS, 0, TAU);
      c.fillStyle = '#ff302438';
      c.fill();
      c.lineWidth = mini ? 16 : 5;
      c.strokeStyle = '#ff392e';
      c.stroke();
      c.beginPath();
      c.arc(0, 0, STRIKE_RADIUS, -Math.PI / 2, -Math.PI / 2 + (TAU * remaining) / flight.impact);
      c.lineWidth = mini ? 6 : 2;
      c.strokeStyle = '#fff1d4';
      c.stroke();
      if (!mini) {
        c.fillStyle = '#891c16';
        c.fillRect(-72, -STRIKE_RADIUS - 34, 144, 28);
        c.fillStyle = 'white';
        c.font = 'bold 16px Menlo, monospace';
        c.textAlign = 'center';
        c.fillText('AIRSTRIKE ' + Math.ceil(remaining) + 's', 0, -STRIKE_RADIUS - 14);
      }
      c.restore();
    }
    bomber(f, hostile = false) {
      const c = this.c,
        { poly, box, line, oval } = pencil(c);
      c.save();
      c.translate(f.x, f.y);
      if (!hostile && !f.dropped) {
        c.strokeStyle = '#ffbc59';
        c.lineWidth = 2;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.arc(0, 0, STRIKE_RADIUS, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      }
      c.rotate(0.19 + (hostile ? Math.PI : 0));
      c.translate((f.elapsed - (f.impact ?? 1.5)) * 800, 0);
      oval('#0c161e49', 38, 49, 70, 32);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(1, side);
        const trail = c.createLinearGradient(-240, 0, -40, 0);
        trail.addColorStop(0, '#ffffff00');
        trail.addColorStop(1, '#ffffffb8');
        poly(trail, -240, 29, -41, 31, -41, 34, -240, 39);
        poly('#142132', -59, 7, -28, 7, -48, 36, -65, 33);
        poly(hostile ? '#dd4633' : '#2c85d1', -54, 8, -34, 9, -48, 32, -61, 30);
        poly('#16202c', -19, 6, 33, 6, -18, 90, -43, 86);
        poly('#b7bdb6', -17, 7, 28, 7, -18, 86, -38, 84);
        poly(hostile ? '#d94129' : '#377bc4', -31, 63, -7, 63, -16, 78, -37, 78);
        line('#f7f0dd', 2, -38, 78, -16, 78);
        box('#263340', -30, 24, 51, 15);
        box('#64798b', -23, 25, 42, 9);
        box('#62a9d5', -23, 25, 8, 13);
        box('#ffb336', -42, 30, 13, 4);
        c.restore();
      }
      poly('#16202c', -68, -7, 31, -15, 61, -7, 70, 0, 61, 7, 31, 15, -68, 7);
      poly('#9daeb1', -64, -5, 30, -12, 58, -5, 65, 0, 58, 5, 30, 12, -64, 5);
      poly('#325787', 15, -8, 40, -7, 51, 0, 40, 7, 15, 8, 24, 0);
      line('#84deef', 3, 33, -6, 46, 0, 33, 6);
      box(hostile ? '#af3422' : '#2c6faa', -51, -6, 18, 12);
      box('#d5e7e8', -51, -5, 4, 10);
      c.restore();
    }
    weather(t) {
      const { biome } = this.map;
      const snow = biome === 'snow' || biome === 'airfield' || biome === 'packice';
      const storm = biome === 'citadel' || biome === 'bastion',
        dust = biome === 'highway';
      if (!snow && !storm && !dust && biome !== 'ash') return;
      const { box } = pencil(this.c);
      if (storm || dust) {
        const c = this.c;
        c.save();
        c.beginPath();
        for (let k = 0; k < (storm ? 820 : 240); k++) {
          const x = (k * 691.73 + t * (storm ? 184 : 233)) % W;
          const y = (k * 235.37 + t * (storm ? 670 : 19)) % H;
          c.moveTo(x, y);
          c.lineTo(x + (storm ? 4 : 17), y + (storm ? 15 : 1));
        }
        c.strokeStyle = storm ? '#c3e8ff38' : '#ffe19d69';
        c.lineWidth = 1.4;
        c.stroke();
        c.restore();
        return;
      }
      for (let k = 1; k < (snow ? 460 : 175); k++) {
        const x = (k * 691.73 + t * 25 + 13 * Math.sin(t + k)) % W;
        const y = (k * 235.37 + (t % H) * (snow ? 46 : -20) + H * 21) % H;
        box(snow ? '#ffffffad' : '#ffb361af', x, y, 2 + (k % 3), 2);
      }
    }
    marker(p, t, tint = '#ffce61') {
      const c = this.c,
        { poly } = pencil(c);
      const y = p.y - (heights[p.type] || 28) - 27 + 4 * Math.sin(t * 3);
      poly(
        '#181a1b',
        p.x - 14,
        y - 5,
        p.x,
        y + 1,
        p.x + 14,
        y - 5,
        p.x + 14,
        y + 3,
        p.x,
        y + 11,
        p.x - 14,
        y + 3
      );
      poly(tint, p.x - 12, y - 3, p.x, y + 3, p.x + 12, y - 3, p.x + 12, y + 2, p.x, y + 9, p.x - 12, y + 2);
    }
    objectives(game, t) {
      const c = this.c,
        { box, oval, line } = pencil(c);
      if (game.minePending) {
        const { x, y, delivered, quota } = game.forwardMine;
        c.save();
        c.beginPath();
        c.arc(x, y, 72, 0, TAU);
        c.lineWidth = 6;
        c.strokeStyle = '#231908bb';
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = '#ffcd5c';
        c.setLineDash([9, 6]);
        c.stroke();
        c.setLineDash([]);
        c.lineWidth = 6;
        c.beginPath();
        c.arc(x, y, 65, -Math.PI / 2, -Math.PI / 2 + (TAU * delivered) / quota);
        c.stroke();
        box('#10191fef', x - 59, y - 104, 118, 24);
        c.fillStyle = '#ffda78';
        c.font = 'bold 14px -apple-system, sans-serif';
        c.textAlign = 'center';
        c.fillText('Marked mine', x, y - 87);
        c.restore();
      }
      if (game.goal === 'escort') {
        c.save();
        c.setLineDash([15, 16]);
        for (const x of [915, 1024, 1133]) {
          line('#b6fbff66', 2, x, 1180, x, 112);
        }
        c.setLineDash([]);
        line('#ffcd64', 4, 858, 112, 1190, 112);
        c.fillStyle = '#fff4c2';
        c.textAlign = 'center';
        c.font = 'bold 18px -apple-system,sans-serif';
        c.fillText('Convoy exit', 1024, 88);
        for (const x of [910, 1138]) line('#ffe390', 4, x - 10, 89, x, 78, x + 10, 89);
        c.restore();
      }
      if (game.goal === 'hunt') {
        c.save();
        c.lineWidth = 2;
        c.strokeStyle = '#ffd67dbb';
        c.setLineDash([9, 6]);
        for (const p of game.targets.filter((v) => !v.type)) {
          c.beginPath();
          c.arc(p.x, p.y, 115, 0, TAU);
          c.stroke();
          oval('#ffdc7020', p.x, p.y, 115, 115);
          line('#ffe79a', 2, p.x, p.y, p.x + 115 * Math.cos(t), p.y + 115 * Math.sin(t));
        }
        c.restore();
      }
      for (const p of game.relays) {
        const buoy = game.goal === 'patrol',
          seconds = buoy ? 6 : 8;
        const color = p.secured ? '#58caff' : p.contested ? '#ff7357' : '#ffcd5c';
        c.save();
        c.translate(p.x, p.y);
        oval(p.secured ? '#3399ff32' : '#ffc3422a', 0, 0, 100, 100);
        c.strokeStyle = color;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, 100, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 7;
        c.beginPath();
        c.arc(0, 0, 92, -Math.PI / 2, TAU * (p.elapsed / seconds - 0.25));
        c.stroke();
        oval('#1d2225c9', 4, 3, 24, 12);
        if (buoy) {
          oval('#0d202a', 0, 0, 19, 11);
          oval(color, 0, -3, 16, 9);
          line('#182433', 12, 0, -6, 0, -28);
          line(color, 7, 0, -6, 0, -28);
          oval('#ffffcc', 0, -30, 6, 5);
          oval(color + '42', 0, -30, 11 + Math.sin(t * 5) * 3, 10);
        } else {
          box('#262c31', -15, -10, 30, 15);
          line('#d7dbcd', 5, -10, 0, 0, -38, 10, 0);
          line('#b4bdb9', 3, -8, -12, 7, -25, -7, -25, 8, -12);
          box(color, -5, -42, 10, 9);
        }
        box('#0a151de6', -47, 35, 94, 25);
        c.fillStyle = color;
        c.font = 'bold 13px -apple-system, sans-serif';
        c.textAlign = 'center';
        c.fillText(
          p.secured ? 'Secured' : p.contested ? 'Contested' : 'Hold ' + Math.ceil(seconds - p.elapsed) + 's',
          0,
          52
        );
        c.restore();
      }
      if (game.shield) {
        const hq = game.owned(1, 'hq')[0];
        if (hq) {
          oval('#83dfff38', hq.x, hq.y - 32, 106, 110);
          c.lineWidth = 3;
          c.strokeStyle = '#8edfff';
          c.beginPath();
          c.arc(hq.x, hq.y - 32, 108, 0, Math.PI * 2);
          c.stroke();
        }
      }
    }
    drawEntity(v, selected, hover, t, gameTime) {
      const c = this.c,
        { box, oval, line } = pencil(c),
        s = stats[v.type];
      const col = color[v.team],
        isBuilding = !!s.w;
      c.save();
      c.translate(Math.round(v.x), Math.round(v.y));
      if (selected || hover) {
        const tint = v.team ? '#ff6449' : selected ? '#93ecff' : '#ffffffcf';
        c.lineWidth = 2;
        c.strokeStyle = tint;
        if (isBuilding) {
          c.strokeRect(-s.w / 2 - 10, -s.h / 2 - 10, s.w + 20, s.h + 20);
          if (v.type === 'tower' || v.type === 'battery' || v.type === 'sonar') {
            c.setLineDash([8, 8]);
            c.beginPath();
            c.arc(0, 0, s.range || s.sonar, 0, TAU);
            c.stroke();
            c.setLineDash([]);
          }
        } else {
          const r = s.ship ? s.r * 1.62 : s.r + 11;
          if (s.sonar && selected) {
            c.save();
            c.strokeStyle = '#84f4f990';
            c.setLineDash([6, 10]);
            c.beginPath();
            c.arc(0, 0, s.sonar, 0, TAU);
            c.stroke();
            c.restore();
          }
          oval('#2142576e', 0, 0, r + 2, r * 0.74 + 1);
          c.beginPath();
          c.ellipse(0, 0, r, r * 0.74, 0, 0, TAU);
          c.stroke();
        }
      }
      if (v.build) c.globalAlpha = 0.52;
      if (s.air && v.carrierId) {
        const progress =
          v.mode === 'dock' && v.goal
            ? (distance(v, v.goal) - 12) / 85
            : (gameTime - (v.launchedAt ?? -1)) / 0.6;
        const scale = 0.28 + 0.72 * clamp(progress, 0, 1);
        c.save();
        c.scale(scale, scale);
        sprite(c, v, true, t);
        c.restore();
      } else sprite(c, v, true, t);
      c.globalAlpha = 1;
      if (v.type === 'factory' && !v.build) {
        this.plume(44, -95, t);
        this.plume(61, -95, t + 0.54);
      }
      if (v.type === 'miner' && v.mining && v.mode !== 'hold') {
        for (let k = 0; k < 7; k++) {
          const a = k * 9.4 + t * 7;
          box('#ffca4e', Math.sin(a) * 26, -14 - Math.cos(a * 1.2) * 13, 4, 3);
        }
      }
      if (v.type === 'hq' && Math.cos(t * 4) > 0) {
        oval('#ff512c4f', -54, -92, 8, 8);
        oval('#fff4cf', -54, -92, 2, 2);
      }
      if (v.hp < s.hp * 0.44 && !v.build) this.plume(-3, isBuilding ? -60 : -13, t, true);
      if (v.flash) {
        const length = s.infantry ? 18 : v.type === 'gun' ? 54 : v.type === 'scout' ? 19 : 43;
        const x = Math.cos(v.aim) * length,
          y = Math.sin(v.aim) * length * 0.78 - (v.type === 'tower' ? 30 : 11);
        const r = (12 * v.flash) / 0.14;
        oval('#ff9e267c', x, y, r + 3, r + 3);
        oval('#fff6ac', x, y, r * 0.8, r * 0.8);
      }
      const stripes = Ridge.rank(v);
      for (let i = 0; i < stripes; i++) {
        const y = -s.r - 7 - i * 5;
        line('#1e2127', 5, -27, y, -22, y - 3, -17, y);
        line('#ffcf53', 2.5, -27, y, -22, y - 3, -17, y);
      }
      if (selected || hover || v.hp < s.hp - 0.1 || v.build) {
        const w = isBuilding ? 70 : 41,
          y = isBuilding ? -heights[v.type] - 7 : -(s.r + 18);
        const ratio = v.build ? 1 - v.build / s.time : v.hp / s.hp;
        box('#121e20e3', -w / 2 - 2, y - 2, w + 4, 8);
        box('#485250', -w / 2, y, w, 4);
        box(v.build ? '#ffbb49' : ratio < 0.27 ? '#f0643d' : col, -w / 2, y, w * ratio, 4);
        for (let j = 1; j < 4; j++) box('#10161b78', -w / 2 + (j * w) / 4, y, 1, 4);
      }
      c.restore();
    }
    effects(dt) {
      const c = this.c,
        { oval, line, poly } = pencil(c);
      for (const e of this.fx) {
        e.t += dt;
        const a = clamp(e.t / e.life, 0, 1);
        c.save();
        c.translate(e.x, e.y);
        c.globalAlpha = 1 - a;
        if (e.kind === 'emp') {
          c.strokeStyle = '#adf8ff';
          c.lineWidth = 4;
          c.beginPath();
          c.arc(0, 0, 155 * Math.min(1, a * 3), 0, TAU);
          c.fillStyle = '#4adfff4d';
          c.fill();
          c.stroke();
          c.beginPath();
          c.arc(0, 0, 155 * a, 0, TAU);
          c.stroke();
        } else if (e.kind === 'mark') {
          c.strokeStyle = e.tint;
          c.lineWidth = 2.5;
          c.beginPath();
          c.ellipse(0, 0, 12 + a * 23, 8 + a * 17, 0, 0, TAU);
          c.stroke();
          for (let j = 0; j < 4; j++) {
            c.rotate(Math.PI / 2);
            line(e.tint, 3, -5, 14 + a * 10, 0, 9 + a * 10, 5, 14 + a * 10);
          }
        } else if (e.kind === 'shot') {
          const dx = e.toX - e.x,
            dy = e.toY - e.y;
          const r = Math.min(1, a * 1.8),
            z = Math.max(0, r - 0.25);
          const rise = e.type === 'tower' ? 31 : stats[e.type].air ? 18 : 12;
          line(
            e.type === 'sub' ? '#82f6ff' : '#ffb445',
            e.type === 'sub' ? 6 : 3,
            dx * z,
            dy * z - rise,
            dx * r,
            dy * r - (e.airTarget ? 16 : 11)
          );
          line('#fff7c6', 1.5, dx * z, dy * z - rise, dx * r, dy * r - (e.airTarget ? 16 : 11));
          if (r > 0.8) {
            oval('#ff9221', dx, dy - 11, 14, 11);
            oval('#ffe496', dx, dy - 13, 8, 8);
          }
        } else if (e.kind === 'boom') {
          const size = e.big ? 72 : 33;
          for (let i = 0; i < 20; i++) {
            const x = Math.cos(i * 17) * size * a * 1.4,
              y = Math.sin(i * 3.7) * size * a - a * 33;
            const rad = size * (0.21 + (i % 3) * 0.11);
            oval(a > 0.46 ? '#332f2a' : i % 2 ? '#ff791c' : '#ffbc42', x, y, rad, rad);
            if (a < 0.4) oval('#fff098', x, y, rad * 0.7, rad * 0.7);
          }
        } else {
          c.globalAlpha = Math.min(1, (1 - a) * 3);
          c.textAlign = 'center';
          c.lineWidth = 4;
          c.strokeStyle = '#131d1f';
          c.font = 'bold 17px -apple-system, sans-serif';
          c.fillStyle = e.kind === 'income' ? '#ffcd58' : 'white';
          const text = e.kind === 'income' ? '+' + e.amount : stats[e.type].name + ' ready';
          c.strokeText(text, 0, -42 - a * 32);
          c.fillText(text, 0, -42 - a * 32);
        }
        c.restore();
      }
      this.fx = this.fx.filter((e) => e.t < e.life);
    }
    draw(game, selected, placement, t, dt) {
      const c = this.c,
        { box } = pencil(c),
        scale = this.dpr * this.scale;
      c.setTransform(scale, 0, 0, scale, -this.left * scale, -this.top * scale);
      c.drawImage(this.terrain, 0, 0);
      this.environment(t);
      this.objectives(game, t);
      const low = game.power(0).low;
      const mobile = game.base();
      if (mobile?.type === 'mobile') {
        const free = !game.placement('hq', mobile, 0, mobile);
        const { w, h } = stats.hq;
        c.save();
        c.translate(mobile.x, mobile.y);
        c.fillStyle = free ? '#79ff7b22' : '#eb483c44';
        c.strokeStyle = free ? '#97ff92' : '#ff6b48';
        c.setLineDash([8, 4]);
        c.lineWidth = 2;
        c.fillRect(-w / 2, -h / 2, w, h);
        c.strokeRect(-w / 2, -h / 2, w, h);
        c.restore();
      }
      for (const v of selected) {
        if (v.rally) {
          c.save();
          c.setLineDash([6, 5]);
          c.lineWidth = 2;
          c.strokeStyle = '#96f5ff';
          c.beginPath();
          c.moveTo(v.x, v.y);
          c.lineTo(v.rally.x, v.rally.y);
          c.stroke();
          c.restore();
          this.marker(v.rally, t, '#84e5ff');
        }
      }
      const p = this.mouse ? this.world(this.mouse) : null;
      const hovered = this.pick(game, p);
      const things = game.entities
        .filter((e) => this.visible(e) && game.visible(e))
        .sort((a, b) => Number(!!stats[a.type].air) - Number(!!stats[b.type].air) || a.y - b.y);
      for (const v of things)
        this.drawEntity(v, selected.includes(v), v === hovered && !placement, t, game.time);
      for (const v of things) {
        if (v.disabledUntil > game.time) {
          c.strokeStyle = '#8af6ff';
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(v.x, v.y - 4, (stats[v.type].w || 50) * 0.65, 24 + 3 * Math.sin(t * 8), 0, 0, TAU);
          c.stroke();
          c.fillStyle = '#d8ffff';
          c.font = 'bold 15px Menlo,monospace';
          c.fillText('EMP ' + Math.ceil(v.disabledUntil - game.time), v.x - 22, v.y - 38);
        } else if (v.repairing || (!v.team && low && ['tower', 'battery', 'sonar'].includes(v.type))) {
          c.font = 'bold 23px -apple-system, sans-serif';
          c.fillStyle = v.repairing ? '#93ffb0' : '#ffd05b';
          c.fillText(v.repairing ? '+' : '⚡', v.x - 7, v.y - heights[v.type] + 12);
        }
      }
      if (game.fog) this.visibility(game);
      for (const p of game.targets) if (p.team === 1 || !p.type || p.type === 'freighter') this.marker(p, t);
      this.effects(dt);
      if (game.flight) this.bomber(game.flight);
      this.strikeWarning(c, game.enemyFlight);
      if (game.enemyFlight) this.bomber(game.enemyFlight, true);
      this.weather(t);
      if ((placement === 'strike' || placement === 'emp') && p) {
        c.save();
        c.lineWidth = 2;
        c.strokeStyle = placement === 'emp' ? '#92f1ff' : '#ffd069';
        c.beginPath();
        c.arc(p.x, p.y, placement === 'emp' ? 155 : STRIKE_RADIUS, 0, TAU);
        c.stroke();
        c.fillStyle = placement === 'emp' ? '#48dfff38' : '#f5a33438';
        c.fill();
        c.restore();
      } else if (placement && p) {
        const s = stats[placement],
          site = game.site(placement, p),
          error = game.placement(placement, site);
        c.save();
        c.strokeStyle = '#9aedff80';
        c.lineWidth = 2;
        c.setLineDash([9, 7]);
        for (const v of game.owned(0))
          if (stats[v.type].w && !v.build) {
            c.beginPath();
            c.arc(v.x, v.y, BUILD_RANGE, 0, TAU);
            c.stroke();
          }
        c.translate(site.x, site.y);
        c.setLineDash([]);
        c.strokeStyle = error ? '#ff6b48' : '#97ff92';
        box(error ? '#eb483c55' : '#79ff7b55', -s.w / 2 - 4, -s.h / 2 - 4, s.w + 8, s.h + 8);
        c.strokeRect(-s.w / 2 - 4, -s.h / 2 - 4, s.w + 8, s.h + 8);
        if (s.range || s.sonar) {
          c.beginPath();
          c.arc(0, 0, s.range || s.sonar, 0, TAU);
          c.stroke();
        }
        c.globalAlpha = 0.72;
        sprite(c, { type: placement, team: 0, aim: -0.3 });
        c.restore();
      }
      if (this.drag) {
        const { start, end } = this.drag;
        c.fillStyle = '#84dcff33';
        c.strokeStyle = '#bcf1ff';
        c.lineWidth = 1.5 / this.scale;
        c.fillRect(start.x, start.y, end.x - start.x, end.y - start.y);
        c.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
      }
      this.minimap(game, selected);
    }
  }
  Art.Battlefield = Battlefield;
})();
