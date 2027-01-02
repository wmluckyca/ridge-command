// Original vehicle and building artwork. Render the static structures only once per team.
(function () {
  'use strict';
  const { canvas, pencil } = Art;
  const teams = [
    ['#0e2652', '#16488a', '#1a68bf', '#368dec', '#81cbff'],
    ['#521d20', '#902f29', '#cc3f30', '#f05c41', '#ffb582'],
  ];
  const steel = ['#181f22', '#384447', '#5d6c6d', '#899899', '#cad3c9'];
  const pale = ['#2f3634', '#555d59', '#888e82', '#c0c5b6', '#f2eed5'];
  const dark = ['#10191d', '#232e33', '#3e4b52', '#536368', '#97a9ab'];
  const ochre = ['#4c3218', '#87521b', '#c38921', '#ffb733', '#ffe08a'];
  const ink = '#101d23';
  function emblem(c, x, y, w, color) {
    const { poly } = pencil(c);
    c.save();
    c.translate(x, y);
    c.scale(w / 32, w / 32);
    poly(color, -16, 7, -5, -11, 0, -3, -7, 7);
    poly(color, -4, 7, 5, -8, 16, 7, 7, 7, 4, 2, 1, 7);
    c.restore();
  }
  function structure(c, type, team) {
    const blue = teams[team];
    const { box, poly, line, oval } = pencil(c);
    function plate(x, y, w, h, z, p = steel, d = 5) {
      const a = x + w,
        b = y + h,
        t = y - z,
        u = b - z;
      poly(
        ink,
        x - 2,
        t + d,
        x + d,
        t - 2,
        a - d,
        t - 2,
        a + 2,
        t + d,
        a + 2,
        b - d,
        a - d,
        b + 2,
        x + d,
        b + 2,
        x - 2,
        b - d
      );
      poly(p[0], x, t + d, a, t + d, a, b - d, a - d, b, x + d, b, x, b - d);
      box(p[1], x + d, u - 1, w - d * 2, z);
      poly(p[2], x, u - d, x + d, u, x + d, b, x, b - d);
      poly(p[0], a, u - d, a - d, u, a - d, b, a, b - d);
      poly(p[3], x, t + d, x + d, t, a - d, t, a, t + d, a, u - d, a - d, u, x + d, u, x, u - d);
      line(p[4], 2, x + 1, u - d, x + 1, t + d, x + d, t + 1, a - d, t + 1);
      line(p[2], 2, a - 1, t + d, a - 1, u - d, a - d, u - 1, x + d, u - 1);
      for (const k of [x + d, a - d - 2]) {
        box(p[4], k, t + 4, 2, 2);
        box(p[1], k, u - 5, 2, 2);
      }
    }
    function vent(x, y, w, h) {
      box('#c2cabc', x - 1, y - 1, w + 2, h + 2);
      box(ink, x, y, w, h);
      for (let i = 2; i < h - 1; i += 3) box('#596669', x + 2, y + i, w - 4, 1);
    }
    function stripes(x, y, w, h) {
      box(ink, x, y, w, h);
      for (let j = 0; j < w - h; j += 8)
        poly('#ffc044', x + j, y + h, x + j + 4, y + h, x + j + h + 4, y, x + j + h, y);
    }
    function silo(x, y, r, h, p, cap = false) {
      oval('#141d20a6', x + 6, y + 2, r * 1.2, r * 0.54);
      oval(p[0], x, y, r + 1, r * 0.5 + 1);
      box(p[0], x - r - 1, y - h, 2 * r + 2, h);
      for (const [u, w, i] of [
        [-1, 2, 1],
        [-1, 1.55, 2],
        [-0.8, 0.77, 3],
        [-0.66, 0.19, 4],
        [0.42, 0.37, 1],
      ]) {
        box(p[i], x + u * r, y - h, w * r, h);
        oval(p[i], x + (u + w * 0.5) * r, y - 0.03 * r, r * w * 0.5, r * 0.35);
      }
      for (const k of [0.72, 0.18]) {
        oval(p[0], x, y - k * h, r + 1, r * 0.48);
        oval(p[2], x, y - k * h - 3, r + 1, r * 0.49);
        if (k < 0.5) {
          box(p[1], x - r, y - h, r * 2, h * (1 - k) - 4);
          box(p[2], x - r * 0.95, y - h, r * 1.47, h * (1 - k) - 3);
          box(p[3], x - r * 0.76, y - h, r * 0.71, h * (1 - k) - 2);
          box(p[4], x - r * 0.57, y - h, r * 0.17, h * (1 - k) - 1);
        }
      }
      oval(p[0], x, y - h, r + 1, r * 0.6);
      oval(p[4], x, y - h - 2, r, r * 0.53);
      oval(p[3], x + 1, y - h - 3, r * 0.85, r * 0.46);
      oval(cap ? p[2] : ink, x + 1, y - h - 3, r * 0.67, r * 0.34);
    }
    function mast(x, y, h, flag = false) {
      box(ink, x - 2, y - h, 5, h);
      box('#afb9b2', x - 1, y - h, 2, h);
      if (flag) {
        poly(
          blue[1],
          x + 1,
          y - h + 2,
          x + 15,
          y - h - 1,
          x + 33,
          y - h + 3,
          x + 31,
          y - h + 22,
          x + 12,
          y - h + 20,
          x + 1,
          y - h + 23
        );
        poly(
          blue[3],
          x + 1,
          y - h + 2,
          x + 13,
          y - h - 1,
          x + 29,
          y - h + 3,
          x + 27,
          y - h + 20,
          x + 12,
          y - h + 18,
          x + 1,
          y - h + 21
        );
        emblem(c, x + 14, y - h + 10, 19, '#f0f6ec');
      } else {
        for (const j of [12, 25]) {
          box(ink, x - 7, y - h + j, 15, 3);
          box('#bec6b5', x - 7, y - h + j, 11, 1);
        }
      }
      box('#631e14', x - 3, y - h - 3, 7, 6);
      box('#ff5828', x - 2, y - h - 4, 5, 4);
      box('#ffeac1', x - 1, y - h - 4, 2, 2);
    }
    function pads(w, h) {
      for (let x = -w / 2; x < w / 2; x += 24)
        for (let y = -h / 2; y < h / 2; y += 21) {
          const a = Math.min(w / 2 - x, 24),
            b = Math.min(h / 2 - y, 21);
          box('#333831', x, y, a, b);
          box('#858575', x + 1, y + 1, a - 1, b - 1);
          box('#a8a692', x + 2, y + 1, a - 3, 1);
          box('#6c6f62', x + 1, y + 2, 1, b - 3);
        }
    }
    const { w, h } = Ridge.stats[type];
    oval('#161b1baa', 6, 4, w * 0.6, h * 0.56);
    poly(
      '#1d261d66',
      -w * 0.37,
      h * 0.48,
      w * 0.59,
      h * 0.65,
      w * 0.77,
      h * 0.19,
      w * 0.57,
      -h * 0.35,
      w * 0.19,
      -h * 0.48
    );
    pads(w + 16, h + 12);
    if (type === 'pad') {
      plate(-55, -40, 110, 80, 6, dark, 6);
      plate(-52, -37, 104, 74, 7, steel, 4);
      oval(ink, 0, -7, 40, 32);
      oval('#e3d799', 0, -7, 38, 30);
      oval(dark[2], 0, -7, 35, 27);
      for (const side of [-1, 1]) {
        box(pale[4], side * 12 - 4, -24, 8, 34);
        plate(side * 45 - 6, -30, 12, 46, 9, blue, 2);
        for (const y of [-40, 14]) {
          box(ink, side * 45 - 4, y, 8, 6);
          box('#ffb82e', side * 45 - 3, y + 1, 6, 3);
        }
      }
      box(pale[4], -12, -10, 24, 7);
      stripes(-18, 29, 36, 5);
      mast(-45, -34, 28, true);
    }
    if (type === 'radar') {
      plate(-42, -34, 84, 68, 8, dark, 6);
      plate(-37, -30, 74, 56, 16, blue);
      plate(-32, -22, 64, 40, 23, pale);
      vent(13, -19, 13, 13);
      silo(-5, -15, 19, 27, steel, true);
      line(ink, 10, -5, -42, -5, -70);
      line(steel[3], 6, -5, -42, -5, -70);
      c.save();
      c.translate(-4, -64);
      c.rotate(-0.45);
      oval(ink, 0, 0, 38, 16);
      oval(steel[2], 0, -2, 36, 14);
      oval(pale[4], 0, -6, 36, 13);
      oval('#9bbed1', 0, -6, 33, 10);
      for (const x of [-22, 0, 22]) line(steel[1], 1.8, x, -4, 0, -26);
      oval(blue[1], 0, -27, 5, 5);
      oval('#98efff', 0, -28, 3, 3);
      c.restore();
      stripes(-28, 4, 27, 5);
    }
    if (type === 'hq') {
      plate(-71, -42, 142, 86, 8, dark, 12);
      plate(-64, -35, 127, 73, 25, pale, 8);
      for (const x of [-71, 40]) {
        plate(x, -24, 31, 58, 16, blue, 5);
        vent(x + 6, -29, 19, 26);
        plate(x + 2, 31, 26, 16, 16, steel, 3);
        stripes(x + 5, 35, 20, 5);
      }
      plate(-40, -33, 80, 65, 33, blue, 11);
      // Glazed command deck, armored shutters and stepped foundation.
      box(ink, -30, -2, 60, 15);
      for (let i = 0; i < 6; i++) {
        box('#376575', -29 + i * 10, 0, 8, 10);
        box('#78b8c5', -29 + i * 10, 0, 8, 4);
        box('#baeff0', -28 + i * 10, 1, 4, 2);
      }
      box(blue[3], -31, 13, 62, 5);
      box(blue[4], -30, 13, 60, 1);
      plate(-18, 30, 36, 15, 20, dark, 3);
      box(ink, -13, 24, 26, 20);
      for (const x of [-11, 1]) {
        box(steel[2], x, 26, 10, 17);
        box(steel[3], x + 1, 26, 7, 4);
      }
      for (let i = 0; i < 4; i++) {
        box(steel[1], -16 - i, 43 + i * 3, 32 + i * 2, 3);
        box(pale[3], -16 - i, 43 + i * 3, 32 + i * 2, 1);
      }
      for (const x of [-35, 25]) {
        box('#212d30', x, 20, 10, 8);
        box('#ffbc2b', x + 2, 21, 6, 3);
      }
      plate(-33, -55, 66, 52, 11, pale, 9);
      for (const x of [-28, 16]) vent(x, -52, 12, 19);
      box(blue[2], -13, -29, 26, 12);
      emblem(c, 0, -22, 16, 'white');
      mast(48, -35, 65, true);
      mast(-54, -40, 50);
      silo(-3, -44, 16, 10, dark, true);
      // Parabolic dish on the roof.
      poly(steel[1], -13, -56, 4, -80, 15, -76, 5, -55);
      oval('#313c42', -3, -73, 21, 14);
      c.save();
      c.translate(-9, -85);
      c.rotate(-0.58);
      oval(ink, 0, 2, 33, 19);
      oval(pale[2], 0, 0, 32, 18);
      oval('#f4efdc', 0, -4, 33, 15);
      oval('#afb6af', 0, -4, 30, 12);
      oval('#d3d6c9', 0, -3, 29, 10);
      line('#596166', 2, -25, -1, 0, -25, 24, -2);
      line('#828984', 2, 0, 3, 0, -24);
      box('#23313b', -4, -29, 8, 9);
      box('#f78c2d', -2, -29, 4, 4);
      c.restore();
    }
    if (type === 'factory') {
      plate(-73, -45, 146, 91, 9, dark, 6);
      plate(-66, -43, 132, 82, 34, steel, 6);
      box(ink, -45, 2, 90, 36);
      for (let i = 0; i < 5; i++) {
        box(steel[2], -37, 5 + i * 4, 74, 3);
        box(steel[3], -37, 5 + i * 4, 74, 1);
      }
      box('#222e30', -37, 24, 74, 13);
      box('#0d1517', -32, 28, 64, 9);
      stripes(-38, 20, 76, 5);
      for (const x of [-69, 44]) {
        plate(x, -33, 25, 73, 29, blue, 4);
        vent(x + 5, -56, 15, 28);
        box(blue[4], x + 2, -15, 21, 5);
        box(blue[0], x + 3, 13, 18, 26);
        box(blue[2], x + 5, 14, 13, 22);
        box(ink, x + 5, 16, 12, 6);
        box('#ffd462', x + 6, 17, 10, 3);
        stripes(x + 2, 30, 21, 5);
      }
      plate(-46, -51, 92, 55, 23, pale, 6);
      poly('#9da89f', -44, -25, -36, -68, 32, -69, 42, -24);
      for (let j = -3; j <= 3; j++) {
        const x = j * 11;
        box('#626f6c', x, -71, 2, 48);
        box('#e0dfcd', x + 2, -69, 1, 43);
      }
      for (const y of [-56, -39]) {
        box(blue[2], -44, y, 88, 8);
        box(blue[3], -44, y, 88, 2);
      }
      plate(-18, -53, 36, 28, 8, blue, 3);
      emblem(c, 0, -45, 25, '#f4efdc');
      for (let x = -36; x < 38; x += 12) {
        box(ink, x, -16, 10, 11);
        box('#77adbc', x + 1, -14, 8, 4);
      }
      box(blue[2], -46, -3, 92, 7);
      box(blue[4], -45, -3, 89, 2);
      poly(ink, -36, 36, 36, 36, 47, 64, -47, 64);
      poly(steel[2], -34, 37, 34, 37, 44, 62, -44, 62);
      for (let y = 39; y < 63; y += 4) box('#404949', -34, y, 68, 2);
      for (const x of [-26, 19]) box('#d3b45a', x, 37, 6, 25);
      for (const x of [43, 61]) {
        silo(x, -62, 8, 29, steel);
        box('#ce5c2a', x - 8, -84, 16, 6);
        box('#fce1bd', x - 8, -77, 16, 3);
      }
    }
    if (type === 'refinery') {
      plate(-59, -36, 120, 75, 12, dark, 6);
      plate(-29, -30, 87, 62, 26, blue, 4);
      plate(-24, -50, 59, 50, 14, steel);
      vent(-21, -61, 20, 18);
      silo(35, -29, 17, 42, ochre, true);
      silo(40, 21, 15, 41, steel, true);
      for (const x of [-46, -24]) {
        silo(x, -14, 12, x === -46 ? 48 : 67, steel);
        box(blue[2], x - 12, -46, 24, 11);
        box(blue[4], x - 11, -45, 19, 2);
        box(blue[1], x + 6, -46, 6, 11);
      }
      plate(-56, 7, 38, 31, 13, steel, 3);
      stripes(-54, 27, 34, 6);
      plate(-15, 6, 40, 29, 14, ochre, 3);
      vent(-10, -2, 30, 14);
      box(ink, -13, 22, 35, 12);
      box('#e89325', -11, 24, 31, 3);
      for (let i = 0; i < 8; i++) {
        box('#212c2c', -12, 33 + i * 3, 34, 3);
        box('#9c9780', -10, 33 + i * 3, 30, 1);
      }
      for (const x of [-16, 19]) box(ochre[3], x, 32, 4, 25);
      for (const x of [-10, 10, 1]) {
        poly('#f99b21', x, 43, x + 7, 36, x + 12, 41, x + 8, 46);
        box('#ffdf65', x + 5, 39, 4, 2);
      }
      silo(11, -27, 16, 17, blue, true);
      emblem(c, 11, -47, 19, 'white');
    }
    if (type === 'tower') {
      plate(-31, -26, 62, 55, 9, dark, 10);
      plate(-24, -21, 48, 45, 13, pale, 7);
      for (const x of [-31, 16]) for (const y of [-17, 19]) plate(x, y, 15, 12, 10, blue, 2);
      silo(0, 5, 19, 20, steel, true);
      silo(0, -8, 21, 16, blue, true);
      stripes(-16, -1, 32, 5);
    }
    if (type === 'barracks') {
      plate(-51, -31, 101, 64, 7, dark);
      for (const x of [-47, 2]) {
        plate(x, -25, 46, 51, 17, pale, 4);
        poly(blue[1], x, 10, x + 22, -6, x + 45, 10, x + 44, 19, x + 21, 6, x, 19);
        poly(blue[2], x, 10, x + 22, -6, x + 22, -55, x, -38);
        poly(blue[3], x + 22, -6, x + 45, 10, x + 45, -39, x + 21, -55);
        for (const k of [0, 18, 36]) line('#192938', 2, x, -34 + k, x + 22, -49 + k, x + 45, -34 + k);
        box(ink, x + 14, 11, 17, 16);
        box('#d3bf91', x + 16, 10, 14, 3);
        box('#424944', x + 18, 15, 2, 13);
      }
      mast(-43, -40, 33, true);
      stripes(-14, 22, 28, 6);
    }
    if (type === 'power') {
      plate(-38, -29, 76, 60, 8, dark);
      plate(-32, -23, 63, 41, 19, blue);
      for (const x of [-21, 20]) {
        silo(x, -9, 14, 34, steel);
        box(ochre[3], x - 13, -36, 26, 6);
        box(ochre[1], x + 7, -36, 6, 6);
        for (let j = 0; j < 3; j++) {
          box(ink, x - 13, -24 + j * 4, 26, 2);
          box('#8bcee4', x - 9, -24 + j * 4, 14, 1);
        }
      }
      plate(-21, 0, 42, 27, 18, blue);
      plate(-12, -10, 24, 24, 6, dark, 3);
      poly('#ffcb4f', 1, -14, 7, -14, 2, -7, 7, -7, -3, 5, -1, -4, -7, -4);
      stripes(-15, 16, 32, 6);
    }
    if (type === 'depot') {
      plate(-43, -30, 86, 60, 10, dark);
      for (let j = 0; j < 3; j++) {
        const x = -41 + j * 28;
        plate(x, -23, 25, 47, 19, j === 1 ? pale : blue, 3);
        for (let k = 0; k < 6; k++) box('#081d304c', x + 4, -36 + k * 6, 18, 2);
        box(ink, x + 3, 8, 19, 11);
        box('#839192', x + 6, 9, 14, 9);
        line(steel[1], 2, x + 13, 8, x + 13, 19);
      }
      stripes(-18, 21, 36, 5);
      mast(32, -36, 38, true);
    }
  }
  const rendered = new Map();
  function drawStructure(c, type, team) {
    const key = team + type;
    if (!rendered.has(key)) {
      const buffer = canvas(480, 420),
        ctx = buffer.getContext('2d');
      ctx.scale(2, 2);
      ctx.translate(120, 136);
      structure(ctx, type, team);
      rendered.set(key, buffer);
    }
    c.drawImage(rendered.get(key), -120, -136, 240, 210);
  }
  // Draw in vehicle coordinates. The hull and weapon turn independently.
  function machine(c, type, team, angle, part, load) {
    const blue = teams[team],
      { box, poly, line, oval } = pencil(c);
    c.save();
    c.scale(1, 0.78);
    c.rotate(angle);
    const raise = (z) => c.translate(-Math.sin(angle) * z, -Math.cos(angle) * z);
    function slab(x, y, w, h, b, p, d = 3) {
      const X = x + w,
        Y = y + h;
      for (let j = 0; j <= b; j++) {
        const color = j === 0 ? ink : j < b ? p[1] : p[3];
        poly(color, x, y + d, x + d, y, X - d, y, X, y + d, X, Y - d, X - d, Y, x + d, Y, x, Y - d);
        if (j === b) {
          line(p[4], 1.3, x + 1, Y - d, x + 1, y + d, x + d, y + 1, X - d, y + 1);
          line(p[2], 1.5, X - 1, y + d, X - 1, Y - d, X - d, Y - 1, x + d, Y - 1);
        } else raise(1);
      }
    }
    function stripe(x, y, w, h) {
      box('#edf1de', x, y, w, h);
    }
    if (part === 'hull') {
      const mobile = type === 'mobile',
        miner = type === 'miner' || mobile,
        scout = type === 'scout',
        gun = type === 'gun';
      const L = miner ? 29 : scout ? 21 : gun ? 28 : 26,
        B = miner ? 19 : scout ? 14 : 19;
      for (const k of [-1, 1]) {
        const y = k * B;
        if (scout || miner) {
          for (const i of miner ? [-18, -4, 17] : [-13, 13]) {
            box('#0d181e', i - 6, y - 4, 13, 10);
            box('#303b3a', i - 4, y - 4, 9, 7);
            for (let j = 0; j < 4; j++) box('#161f23', i - 4 + j * 3, y - 4, 1, 7);
          }
        } else {
          box('#0c1518', -L, y - 5, L * 2, 12);
          box('#2c3739', -L + 1, y - 4, L * 2 - 2, 9);
          for (let j = -L + 2; j < L; j += 4) {
            box('#101719', j, y - 4, 2, 10);
            box('#606866', j, y - 4, 1, 7);
          }
        }
      }
      slab(-L + 1, -B, L * 2 - 2, 2 * B, 5, dark, 5);
      slab(-L + 1, -B + 2, L * 2 - 2, B * 2 - 4, 3, blue, 4);
      if (scout) {
        box(blue[1], -15, -10, 27, 20);
        box(steel[3], 10, -5, 9, 10);
        stripe(14, -9, 3, 18);
        slab(-11, -10, 20, 20, 4, steel, 3);
        box('#153241', 2, -9, 7, 18);
        box('#65a6b6', 3, -8, 2, 15);
        box(blue[2], -12, -10, 13, 20);
        for (let i = 0; i < 4; i++) box(steel[0], -18 + i * 2, -9, 1, 18);
      } else if (mobile) {
        slab(-28, -17, 38, 34, 7, pale, 4);
        slab(9, -14, 19, 28, 4, blue);
        box(ink, 20, -13, 6, 26);
        box('#9ecad9', 21, -10, 3, 19);
        slab(-22, -12, 28, 24, 4, blue);
        emblem(c, -9, 0, 20, 'white');
        for (const y of [-18, 12]) {
          box(ink, -28, y, 35, 6);
          for (let i = 0; i < 5; i++) box(ochre[4], -26 + i * 7, y, 4, 5);
        }
      } else if (miner) {
        slab(-28, -16, 34, 32, 6, ochre, 3);
        box('#382e22', -25, -13, 28, 26);
        for (let j = 0; j < 6; j++) box('#6b6044', -24 + j * 5, -12, 2, 24);
        if (load)
          for (let j = 0; j < 6; j++)
            for (let k = 0; k < 4; k++) {
              const x = -25 + j * 4,
                y = -11 + k * 6;
              poly('#ee8c18', x, y + 4, x + 3, y, x + 8, y + 4, x + 4, y + 7);
              box('#ffe17a', x + 2, y + 1, 3, 2);
            }
        slab(7, -15, 19, 30, 3, blue, 3);
        box('#1c343c', 20, -12, 6, 24);
        box('#83b8b9', 20, -11, 2, 21);
        stripe(10, -14, 3, 28);
        for (const j of [-13, 9]) box(ochre[3], 9, j, 6, 5);
      } else {
        for (const k of [-1, 1]) {
          const y = k * B - 3;
          box(blue[1], -L + 3, y, 2 * L - 7, 6);
          box(blue[3], -L + 4, y, 2 * L - 10, 4);
          box(blue[4], -L + 4, y, 2 * L - 10, 1);
          for (let i = -L + 12; i < L - 5; i += 11) box(blue[0], i, y, 1, 5);
          stripe(12, y, 4, 6);
        }
        box(dark[2], -L + 4, -13, 11, 26);
        for (let i = 0; i < 5; i++) box(ink, -L + 5 + i * 2, -11, 1, 22);
        stripe(14, -15, 4, 30);
        box(blue[2], L - 5, -12, 3, 24);
        if (gun) for (const y of [-15, 10]) box(ochre[3], -L + 6, y, 15, 4);
      }
      for (const j of [-1, 1]) {
        box('#171c1c', L - 4, j * (B - 6) - 3, 4, 6);
        box('#fff0ae', L - 3, j * (B - 6) - 2, 3, 4);
        box('#ff5624', -L + 1, j * (B - 6) - 2, 3, 4);
      }
    } else {
      const small = type === 'scout',
        artillery = type === 'gun',
        tower = type === 'tower';
      const length = small ? 26 : artillery ? 51 : tower ? 39 : 40;
      if (small) c.scale(0.63, 0.62);
      for (const yy of tower ? [-6, 6] : [0]) {
        const r = artillery ? 5 : 3;
        box(ink, 1, yy - r - 1, length, r * 2 + 3);
        box(steel[2], 5, yy - r, length - 6, r * 2);
        box(steel[4], 6, yy - r, length - 6, 2);
        box('#10191d', length - 6, yy - r - 1, 10, r * 2 + 3);
        box(steel[2], length - 5, yy - r, 7, r + 1);
        box('#b9c1ad', length - 5, yy - r, 6, 1);
        box(dark[2], 13, yy - r - 2, 7, r * 2 + 4);
        box(steel[3], 13, yy - r - 1, 7, r);
        if (artillery) box(ochre[3], length - 10, yy - r - 1, 4, 2 * r + 1);
      }
      const p = artillery ? pale : blue;
      slab(artillery ? -23 : -15, -13, artillery ? 35 : 30, 26, 5, p, 7);
      box(p[2], -9, -10, 18, 20);
      stripe(-6, -12, 4, 24);
      if (artillery) for (let i = 0; i < 4; i++) box(dark[1], -19 + i * 3, -8, 2, 16);
      oval(ink, -4, -1, 8, 8);
      oval(p[4], -4, -2, 7, 7);
      oval(dark[3], -4, -1, 6, 6);
      oval(dark[2], -4, -2, 4, 4);
      box('#a2b1ac', -8, -3, 7, 1.5);
      box(ink, 5, 4, 6, 5);
      box('#ffc445', 6, 4, 4, 2);
      box(p[1], 6, -9, 5, 8);
      box(p[4], 6, -9, 4, 1.5);
    }
    c.restore();
  }
  function squad(c, e) {
    const { box, oval, line } = pencil(c),
      p = teams[e.team],
      rocket = e.type === 'rocket';
    const positions = rocket
      ? [
          [-9, 1],
          [9, -3],
        ]
      : [
          [-11, 4],
          [2, -8],
          [11, 6],
        ];
    const angle = e.aim;
    for (const [x, y] of positions) {
      c.save();
      c.translate(x, y);
      const step = e.path?.length ? Math.sin((e.x + e.y + x) * 0.31) * 2.5 : 0;
      oval('#11192170', 3, 1, 10, 4);
      line(ink, 4, -2, -7, -3 + step, 1);
      line(ink, 4, 2, -7, 3 - step, 1);
      box(ink, -6, -15, 12, 11);
      box(p[2], -5, -14, 10, 8);
      box(p[4], -4, -14, 4, 6);
      c.save();
      c.translate(0, -11);
      c.rotate(angle);
      box('#1f292f', -4, -1, rocket ? 22 : 18, rocket ? 6 : 4);
      box(rocket ? '#909657' : '#67737a', 1, -1, rocket ? 15 : 10, 2);
      box('#d1ac7b', 6, 2, 3, 3);
      if (rocket) box('#f4bc4b', 13, -1, 3, 5);
      c.restore();
      oval(ink, 0, -17, 6.8, 6);
      oval('#c9a178', 0, -16, 5, 4);
      oval(p[1], 0, -19, 6, 4.8);
      oval(p[3], -1, -20, 5, 3);
      box(p[4], -3, -22, 4, 2);
      c.restore();
    }
  }
  function aircraft(c, e, shadow, time) {
    const { oval, poly, line, box } = pencil(c);
    const blue = teams[e.team],
      jet = e.type === 'jet';
    c.save();
    if (shadow) {
      oval('#111a2259', 9, 10, 34, 12);
      c.translate(0, -15 + Math.sin(3 * time + e.id) * 1.6);
    }
    c.scale(1, 0.8);
    c.rotate(e.target ? e.aim : e.angle);
    if (jet) {
      poly(ink, -26, -6, -16, -31, -7, -28, 16, -7, 38, 0, 16, 7, -7, 28, -16, 31, -26, 6);
      for (const k of [-1, 1]) {
        poly(blue[3], -22, 5 * k, -15, 28 * k, -7, 26 * k, 17, 5 * k);
        poly(blue[1], -22, 5 * k, -15, 28 * k, -7, 26 * k, -7, 19 * k, -15, 5 * k);
        line(pale[4], 3, -17, 21 * k, -2, 21 * k);
        box(ink, -28, 9 * k - 4, 23, 8);
        box(steel[2], -24, 9 * k - 3, 16, 5);
        box('#ffb749', -29, 9 * k - 2, 4, 4);
      }
      poly(pale[4], -19, -5, 12, -6, 36, 0, 12, 6, -19, 5);
      poly(blue[3], -23, -4, 13, -3, 30, 0, 13, 5, -23, 5);
      poly(ink, 4, -4, 15, -3, 21, 0, 15, 4, 4, 4);
      line('#9ce2f3', 2, 6, -2, 15, -1);
    } else {
      line(ink, 9, -37, 0, 3, 0);
      line(blue[3], 5, -37, 0, 3, 0);
      line(steel[0], 5, -33, -10, -33, 10);
      for (const k of [-1, 1]) {
        line(ink, 10, 0, k * 5, -6, k * 21);
        line(blue[3], 6, 0, k * 5, -6, k * 21);
        box(ink, -10, k * 20 - 5, 25, 10);
        box(steel[3], -9, k * 20 - 4, 18, 8);
        box(ochre[4], 10, k * 20 - 3, 4, 6);
      }
      oval(ink, 6, 0, 26, 14);
      oval(blue[3], 6, 0, 23, 12);
      oval(blue[4], 3, -4, 19, 6);
      oval('#102732', 19, 0, 10, 9);
      line('#9de6f1', 2, 17, -6, 23, -5, 25, -2);
      if (shadow) oval('#d1e7ef1e', 0, 0, 39, 39);
      c.rotate(time * 22 + 0.38);
      for (let k = 0; k < 4; k++) {
        c.rotate(Math.PI / 2);
        line('#121e28cc', 4, 0, 0, 37, 0);
        line('#cad3c5aa', 2, 7, -1, 33, -1);
        box(ochre[4], 34, -2, 4, 4);
      }
      oval(ink, 0, 0, 6, 6);
      oval(steel[4], 0, -1, 4, 4);
    }
    c.restore();
  }
  function sprite(c, e, shadow = true, time = 0) {
    const { type, team, angle, aim } = e;
    if (Navy.stats[type]) return Art.navalSprite(c, e, shadow, time);
    if (Ridge.stats[type].air) return aircraft(c, e, shadow, time);
    if (Ridge.stats[type].infantry) return squad(c, e);
    if (Ridge.stats[type].w) drawStructure(c, type, team);
    else {
      if (shadow) {
        const { oval } = pencil(c),
          r = Ridge.stats[type].r;
        oval('#151c1a63', 7, 4, r * 1.56, r * 1.01);
        oval('#10141788', 2, 1, r * 1.42, r * 0.86);
      }
      machine(c, type, team, angle, 'hull', e.load);
    }
    if (Ridge.stats[type].damage) {
      c.save();
      c.translate(0, type === 'tower' ? -27 : type === 'scout' ? -10 : -9);
      machine(c, type, team, aim, 'turret');
      c.restore();
    }
  }
  function portrait(c, type, team = 0, hangar) {
    const { width: w, height: h } = c.canvas;
    c.clearRect(0, 0, w, h);
    const building = !!Ridge.stats[type].w;
    const width = Ridge.stats[type].infantry
      ? 65
      : building
        ? ['tower', 'power', 'depot', 'barracks', 'battery', 'sonar'].includes(type)
          ? 134
          : 199
        : type === 'scout'
          ? 84
          : type === 'gun'
            ? 117
            : 101;
    const height = Ridge.stats[type].infantry
      ? 48
      : building
        ? ['tower', 'power', 'depot', 'barracks', 'battery', 'sonar'].includes(type)
          ? 126
          : 185
        : 65;
    const scale = Ridge.stats[type].ship
      ? Math.min(w / 3.27, h / 2.2) / Ridge.stats[type].r
      : Math.min(w / width, h / height);
    c.save();
    c.translate(w * 0.49, h * 0.5);
    c.scale(scale, scale);
    if (!Ridge.stats[type].ship)
      c.translate(building ? 0 : type === 'miner' ? 0 : -6, building ? (type === 'hq' ? 30 : 20) : 7);
    sprite(c, { type, team, angle: -0.47, aim: -0.32, load: 140, hangar });
    c.restore();
  }
  Object.assign(Art, { sprite, portrait, emblem, teams });
})();
