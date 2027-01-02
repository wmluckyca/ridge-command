// Original top-down ships, harbor equipment and shoreline details.
(function () {
  'use strict';
  const { pencil, teams } = Art;
  const ink = '#0e1c26',
    light = '#e8efe5',
    gold = '#ffbf42';

  function mount(c, x, y, angle, scale, twin) {
    const { box, oval, line } = pencil(c);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    oval(ink, 1, 0, 7, 7);
    for (const d of twin ? [-2, 2] : [0]) {
      line(ink, 3, 4, d, 19, d);
      line('#c6d3cc', 1.4, 3, d - 0.65, 17, d - 0.65);
    }
    box('#526678', -5, -5, 11, 10);
    box('#b6c6ca', -5, -5, 11, 6);
    box(light, -4, -5, 9, 1.6);
    box('#3c5363', -2, -2, 3, 3);
    c.restore();
  }

  function harbor(c, e, p, time) {
    const { box, oval, line } = pencil(c);
    const yard = e.type === 'shipyard',
      gun = e.type === 'battery';
    if (yard && e.team) c.scale(-1, 1);
    function pier(x, y, w, h) {
      box('#121f28a6', x + 4, y + 7, w + 3, h + 2);
      box(ink, x - 2, y - 2, w + 4, h + 6);
      box('#52626a', x, y, w, h);
      box('#8a9b99', x, y, w, h - 4);
      box('#d9e2d2', x, y, w, 2);
      for (let i = 6; i < w - 4; i += 10) box('#29364066', x + i, y + 2, 1, h - 6);
      for (const i of [x + 3, x + w - 8]) {
        box(ink, i, y + h - 7, 5, 6);
        box(gold, i, y + h - 7, 5, 3);
      }
    }
    function hut(x, y, w, h) {
      box(ink, x - 2, y - 2, w + 4, h + 5);
      box(p[1], x, y, w, h);
      box(p[3], x, y, w, h * 0.54);
      box(p[4], x, y, w, 3);
      box(p[0], x + 2, y + h * 0.6, w - 4, 8);
      for (let i = 3; i < w - 6; i += 7) box('#a1ecff', x + i, y + h * 0.6, 5, 4);
      for (let i = 2; i < w - 3; i += 6) box(p[2], x + i, y + 4, 2, h * 0.54 - 4);
    }
    if (yard) {
      // Twin floating slips flanking an open launch channel.
      pier(-58, -50, 45, 102);
      for (const y of [-46, 29]) {
        pier(-16, y, 77, 20);
        for (let i = -11; i < 60; i += 14) {
          box(ink, i, y + 3, 6, 9);
          box(gold, i, y + 3, 6, 4);
        }
      }
      hut(-55, -22, 39, 47);
      Art.emblem(c, -35, -8, 20, light);
      box('#233844', -11, 23, 25, 11);
      box(p[3], -10, 22, 23, 7);
      // Cantilever truss, hanging hook and counterweight.
      line(ink, 12, -28, -30, -16, -74, 3, -30);
      line('#bc7027', 8, -28, -30, -16, -74, 3, -30);
      line(gold, 3, -30, -30, -18, -74, 1, -30);
      line(ink, 3, -38, -55, -15, -80, 51, -54);
      box(ink, -40, -59, 96, 14);
      box(gold, -38, -57, 91, 10);
      for (let x = -36; x < 48; x += 12) line('#834617', 2, x, -56, x + 6, -48, x + 12, -56);
      box(light, -38, -57, 92, 2);
      hut(-33, -62, 24, 27);
      line(ink, 2, 46, -49, 46, -19, 41, -16, 38, -20);
      box(gold, 42, -26, 8, 6);
      oval('#ff6c49', -15, -80, 3, 3);
      return;
    }
    pier(-32, -24, 64, 53);
    hut(-27, -28, 54, 46);
    if (gun) {
      oval(ink, 0, -18, 27, 24);
      oval(p[3], 0, -21, 24, 21);
      oval(p[0], 0, -21, 19, 17);
      mount(c, 0, -22, e.aim, 2.7, true);
    } else {
      line(ink, 9, 0, -14, 0, -52);
      line(light, 4, -1, -14, -1, -52);
      oval(ink, 0, -43, 28, 13);
      oval('#718897', 0, -46, 28, 12);
      oval(light, 0, -49, 28, 11);
      oval('#22384b', 0, -49, 24, 8);
      oval('#33d7ce', 0, -49, 19, 5);
      line(ink, 3, -22, -48, 0, -66, 22, -48);
      const dx = 14 * Math.cos(time * 2);
      line(light, 2, 0, -48, dx, -64);
      oval('#ff8c55', dx, -65, 3, 3);
    }
  }

  function ship(c, e, p, shadow, t) {
    const { box, oval, poly, line } = pencil(c);
    const { type, angle, aim } = e;
    const carrier = type === 'carrier',
      heavy = type === 'cruiser',
      sub = type === 'sub',
      ramp = type === 'landing';
    const length = {
      patrol: 25,
      destroyer: 35,
      cruiser: 41,
      sub: 34,
      landing: 34,
      carrier: 55,
      freighter: 37,
    }[type];
    const beam = carrier ? 19 : sub ? 8 : ramp ? 15 : heavy ? 16 : Math.round(length * 0.34);
    const a = length,
      b = beam;
    c.rotate(angle);
    if (shadow) {
      oval('#061d2a8f', -1, 3, a + 3, b + 2);
      if (e.path?.length) {
        for (const side of [-1, 1]) {
          poly('#b7faff38', a, 0, -a, side * b, -a - 34, side * (b + 14));
          for (let i = 0; i < 14; i++) {
            const u = ((i + 7 * t) % 14) / 14;
            oval(
              '#dcfcffa0',
              a - (2 * a + 33) * u,
              side * (b * Math.min(1, u * 4) + u * u * 13 + Math.sin(i) * 2),
              4 - 2 * u,
              1.4
            );
          }
        }
        line('#ddffff79', 5, -a, 0, -a - 34, 0);
      }
    }
    if (sub) {
      poly(ink, -a + 2, -14, -a + 14, 0, -a + 2, 14);
      box(p[3], -a + 3, -12, 3, 24);
      oval(ink, 0, 0, a, b);
      oval('#3a505c', 0, -2, a - 3, b - 3);
      line('#859aa1', 1.5, -a + 10, -5, a - 10, -5);
      box(p[3], 12, -7, 6, 14);
      box(ink, -9, -6, 17, 11);
      box(p[2], -7, -6, 14, 8);
      box(p[4], -7, -6, 13, 2);
      line(light, 2, 0, 0, 0, -11, 5, -11);
      return;
    }
    function hull(fill, inset) {
      const x = a - inset,
        y = b - inset;
      const bow = carrier || ramp ? x - 4 : x * 0.44;
      const tip = carrier || ramp ? y - 3 : 2;
      poly(fill, -x, -y + 3, -x + 5, -y, bow, -y, x, -tip, x, tip, bow, y, -x + 5, y, -x, y - 3);
    }
    hull(ink, 0);
    hull(p[3], 2);
    hull(carrier ? '#536571' : '#8c9da1', 4);
    line(
      '#e4f1e8',
      1.5,
      -a + 5,
      -b + 2,
      a * (carrier || ramp ? 0.85 : 0.45),
      -b + 2,
      a - 2,
      carrier || ramp ? -b + 5 : 0
    );
    const cabin = (x, y, w, h) => {
      box(ink, x - 1, y - 1, w + 3, h + 3);
      box(p[1], x, y, w, h);
      box(p[3], x, y, w - 4, h - 1);
      box(p[4], x, y, w - 3, 2);
      for (let j = 1; j < h - 1; j += 4) box('#d7faff', x + w - 3, y + j, 2, 2);
    };
    if (carrier) {
      for (let i = -44; i < 34; i += 11) box(gold, i, 0, 7, 1.5);
      for (const y of [-14, 14]) box(light, -48, y, 96, 1);
      for (let i = -47; i < -39; i += 3) box(light, i, 0, 1.5, 12);
      line(light, 2, 36, -6, 44, 0, 36, 6);
      cabin(-50, -18, 14, 12);
      box('#d0dfdb', -49, -17, 9, 7);
      oval(ink, -45, -14, 3, 3);
      const aboard = e.hangar ?? Ridge.stats.carrier.wing.map((type, berth) => ({ type, berth }));
      for (const plane of aboard) {
        const { x, y } = Navy.deckPosition(plane.berth);
        c.save();
        c.translate(x, y);
        oval('#192632aa', 0, 1, 10, 5);
        c.scale(0.28, 0.23);
        Art.sprite(c, { type: plane.type, team: e.team, angle: 0 }, false);
        c.restore();
      }
    } else if (ramp || type === 'freighter') {
      cabin(-a + 4, -b + 4, 12, 2 * b - 8);
      const n = ramp ? e.cargo?.length || 0 : 6;
      box('#26323a', -a + 18, -b + 4, 2 * a - 25, 2 * b - 8);
      for (let i = 0; i < (ramp ? 4 : 6); i++) {
        const x = -a + 20 + Math.floor(i / 2) * (ramp ? 19 : 15),
          y = i % 2 ? 1 : -b + 5;
        box(i < n ? (ramp ? gold : ['#ce743e', '#efc053', '#92ad9f'][i % 3]) : '#52636b', x, y, 13, b - 6);
        for (let j = 2; j < 13; j += 4) box('#08131d70', x + j, y + 1, 1, b - 8);
      }
      if (ramp) for (let j = -11; j < 12; j += 4) box(j % 8 === 1 ? gold : ink, a - 6, j, 4, 4);
    } else {
      const small = type === 'patrol';
      if (heavy) {
        for (const j of [-9, 6]) box(gold, -a + 4, j, 20, 3);
        box('#455663', -21, -6, 9, 12);
      }
      const w = small ? 14 : 19;
      cabin(-w * 0.67, 4 - b, w, b * 2 - 8);
      box('#dee6dd', -w * 0.55, 5 - b, w - 8, 2 * b - 11);
      box('#233846', -w * 0.46, 7 - b, w - 12, b * 2 - 15);
      if (!small) {
        for (let i = 0; i < 2; i++) oval(ink, -16, 3 - i * 7, 3, 3);
        line(ink, 2, -6, 0, -6, -b - 3);
        line(light, 1.6, -10, -b - 2, -2, -b - 2);
        if (heavy) mount(c, -a + 10, 0, aim - angle, 1.1, true);
        else {
          oval(ink, -a + 10, 0, 6, 6);
          oval(light, -a + 10, -1, 5, 5);
          line('#33a6d2', 2, -a + 13, -3, -a + 7, 2);
        }
      }
      mount(c, a * 0.41, 0, aim - angle, small ? 0.73 : heavy ? 1.2 : 1, !small);
    }
  }
  function navalSprite(c, e, shadow, t) {
    const p = teams[e.team];
    c.save();
    if (Navy.stats[e.type].ship) ship(c, e, p, shadow, t);
    else harbor(c, e, p, t);
    c.restore();
  }
  function seascape(c, map, rand) {
    const { box, oval, line, poly } = pencil(c);
    const { biome, bank } = map;
    // Use the same signed coastline as ship navigation for the surf and ice edge.
    for (let i = 0; i < 4300; i++) {
      const x = rand(0, 2048),
        y = rand(0, 1280),
        d = bank(x, y);
      if (d < -27) {
        const w = rand(4, 17);
        line('#e7ffff30', 1.4, x - w, y + 2, x - 3, y, x + 3, y + 1, x + w, y - 1);
        if (biome === 'packice' && d > -108 && i % 3 === 0) {
          const r = rand(3, 17);
          poly('#79bada', x - r, y, x + r, y - 4, x + r * 0.8, y + 5, x - r * 0.7, y + 7);
          poly(
            '#eaffff',
            x - r,
            y,
            x - r * 0.6,
            y - r * 0.5,
            x + r * 0.36,
            y - r * 0.46,
            x + r,
            y - 4,
            x + r * 0.6,
            y + 2,
            x - r * 0.6,
            y + 4
          );
        }
        if (biome === 'atoll' && d > -90 && i % 3 === 0) {
          for (let j = 0; j < 10; j++)
            oval('#11675d42', x + rand(-10, 10), y + rand(-6, 6), rand(1, 5), rand(1, 4));
        }
      }
    }
    if (biome === 'atoll') {
      for (const grove of map.groves) {
        const { x, y } = grove;
        const h = rand(38, 66);
        line('#473828', 6, x, y, x - 11, y - h * 0.58, x - 8, y - h);
        line('#c3996e', 2, x - 2, y, x - 13, y - h * 0.58, x - 10, y - h);
        for (let i = 0; i < 8; i++) {
          c.save();
          c.translate(x - 8, y - h);
          c.rotate(0.79 * i);
          poly('#145438', 0, 0, 14, -9, 26, -7, 34, 0, 18, -2, 12, 3);
          line('#93b944', 2, 0, 0, 17, -6, 30, -4);
          c.restore();
        }
      }
    }
    if (biome === 'strait' || biome === 'sound') {
      for (const sign of [1, -1]) {
        const x = sign > 0 ? 44 : 2004;
        let y = sign > 0 ? 0 : 1280;
        while (bank(x, y) > 35 && y >= 0 && y <= 1280) y += sign;
        // A striped lighthouse at each headland.
        oval('#1927338c', x + 11, y + 3, 31, 12);
        oval(ink, x, y, 22, 11);
        poly(light, x - 17, y, x - 10, y - 57, x + 10, y - 57, x + 17, y);
        for (const dy of [20, 45]) box('#be4834', x - 14, y - dy, 28, 10);
        box(ink, x - 17, y - 64, 34, 11);
        box(gold, x - 12, y - 74, 24, 11);
        poly('#622c24', x - 16, y - 74, x, y - 85, x + 16, y - 74);
        const halo = c.createRadialGradient(x, y - 69, 3, x, y - 69, 48);
        halo.addColorStop(0, '#ffdf73d6');
        halo.addColorStop(1, '#ffc25500');
        oval(halo, x, y - 69, 48, 48);
      }
    }
    if (biome === 'docklands' || biome === 'bastion') {
      const dock = biome === 'docklands';
      for (let x = 32; x < 2048; x += 32) {
        for (let y = 24; y < 1280; y += 24) {
          const d = bank(x, y);
          if (d < 17 || d > 42) continue;
          box('#12192480', x - 14, y - 7, 32, 24);
          box(dock ? '#899392' : '#58525a', x - 16, y - 12, 31, 23);
          box('#dcdac991', x - 16, y - 12, 31, 2);
          if (dock)
            for (let j = 0; j < 4; j++) line('#f8c152', 2, x - 14 + j * 8, y + 7, x - 8 + j * 8, y - 1);
          else
            for (const dx of [-14, 6]) {
              box(ink, x + dx, y - 8, 8, 12);
              box('#a09288', x + dx, y - 9, 8, 7);
            }
        }
      }
    }
  }
  Object.assign(Art, { navalSprite, seascape });
})();
