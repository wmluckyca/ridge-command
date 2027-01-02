// Static scenery is painted once into the terrain canvas, including the minimap and briefing art.
(function () {
  'use strict';
  const { W, H } = Ridge;

  function at(c, x, y, angle, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    draw();
    c.restore();
  }

  function light(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function timber(c) {
    const { box, oval } = Art.pencil(c);
    // Rafts of cut timber tied up along the logging road.
    for (const [x, y, a] of [
      [1161, 145, 1.62],
      [1056, 535, 1.83],
      [919, 1097, 1.87],
    ]) {
      at(c, x, y, a, () => {
        oval('#11272480', 1, -3, 67, 27);
        for (let j = -2; j <= 2; j++) {
          const d = -54 + Math.sin(j * 12) * 9;
          box('#392519', d, j * 9 - 4, 108, 10);
          box('#926237', d + 2, j * 9 - 3, 105, 7);
          box('#cd995e', d + 4, j * 9 - 3, 102, 2);
          oval('#ecc47f', d, j * 9, 2.6, 4);
        }
        for (const u of [-32, 32]) {
          box('#382916', u, -23, 5, 46);
          box('#c4b585', u, -23, 2, 46);
        }
      });
    }
  }

  function oasis(c, rand) {
    const { poly, line, oval } = Art.pencil(c);
    for (const [x, y] of [
      [942, 106],
      [972, 166],
      [1021, 194],
      [1160, 220],
      [1184, 235],
      [1398, 211],
      [1354, 137],
      [1284, 63],
    ]) {
      oval('#55351e44', x + 21, y + 8, 38, 9);
      line('#58432b', 8, x, y, x - 8, y - 32, x, y - 62);
      line('#c39053', 3, x - 2, y - 3, x - 10, y - 31, x - 2, y - 60);
      at(c, x, y - 62, rand(-0.4, 0.4), () => {
        for (let j = 0; j < 10; j++) {
          c.rotate(0.63);
          const r = rand(31, 54);
          poly('#254634', 0, 0, 17, -11, r * 0.8, -8, r, 1, 23, 0, 9, 7);
          poly(j % 2 ? '#748f36' : '#4d7f3a', 0, 0, 15, -12, r - 9, -8, r, 1, 21, -4);
          line('#b7bd57', 1.5, 0, 0, 20, -6, r - 6, -3);
        }
      });
    }
  }

  function ice(c, map, rand) {
    const { poly, line } = Art.pencil(c);
    for (let i = 0; i < 550; i++) {
      const y = rand(0, H),
        x = rand(710, 1360),
        r = rand(8, 42);
      if (!map.water(x, y, -r) || map.onBridge(x, y, -r - 12)) continue;
      at(c, x, y, rand(-0.7, 0.7), () => {
        c.scale(r, r * 0.64);
        poly('#194466', -1, 0, -0.32, -0.8, 0.81, -0.45, 1.1, 0.52, 0.31, 1, -0.83, 0.69);
        poly('#85c6e1', -1, -0.18, -0.52, -0.84, 0.68, -0.7, 1.03, 0.3, 0.32, 0.81, -0.8, 0.5);
        poly('#d8ecf4', -1, -0.29, -0.48, -1, 0.73, -0.79, 1, 0.07, 0.24, 0.55, -0.82, 0.28);
        line('#ffffff', 0.08, -0.97, -0.29, -0.48, -0.96, 0.69, -0.76);
      });
    }
  }

  function reeds(c, map, rand) {
    const { oval, line } = Art.pencil(c);
    for (let j = 0; j < 12000; j++) {
      const x = rand(0, W),
        y = rand(0, H),
        d = map.bank(x, y);
      if (d < -15 || d > 15 || map.onBridge(x, y, -14)) continue;
      if (d < -6) {
        oval('#25442ee0', x, y, 8, 4);
        oval('#83a443', x - 1, y - 2, 6, 3);
        continue;
      }
      for (let i = 0; i < 7; i++) {
        const u = x + rand(-10, 10),
          h = rand(8, 29);
        line(i % 2 ? '#55632d' : '#a4a546', 2, u, y, u + rand(-6, 6), y - h);
        if (i === 0) line('#594026', 3, u, y - h + 4, u, y - h - 4);
      }
    }
  }

  function delta(c, map, rand) {
    const { oval } = Art.pencil(c);
    reeds(c, map, rand);
    for (const [x, y, a] of [
      [963, 404, 0.31],
      [1129, 470, -0.35],
      [940, 838, -0.5],
      [1070, 922, 0.42],
    ]) {
      at(c, x, y, a, () => {
        for (let i = 0; i < 120; i++) {
          const v = rand(-61, 61),
            u = rand(-1, 1) * (1 - (v * v) / 3800);
          oval('#b8c38446', u * 22, v, rand(6, 18), rand(4, 9));
          oval('#d4b566', u * 14, v * 0.64, rand(4, 11), rand(2, 6));
          if (i % 3 === 0) oval('#787439', u * 12, v * 0.52, 5, 4);
        }
      });
    }
  }

  function vents(c, map, rand) {
    const { line, oval } = Art.pencil(c);
    // Dark shelves of cooling basalt and thin, glowing cracks along the vents.
    for (let j = 0; j < 450; j++) {
      const x = rand(790, 1260),
        y = rand(185, 1100),
        d = map.bank(x, y);
      if (d < -10) {
        oval('#4d243957', x, y, rand(3, 18), rand(2, 8));
        continue;
      }
      if (Math.abs(d) > 9) continue;
      light(c, x, y, 74, '#ff530040');
      const a = rand(0, Math.PI * 2);
      const path = [x, y];
      for (let k = 1; k <= 6; k++)
        path.push(x + Math.cos(a) * k * 15 + rand(-10, 10), y + Math.sin(a) * k * 12 + rand(-9, 9));
      line('#301f29', 8, ...path);
      line('#cb451c', 4, ...path);
      line('#ffb437', 1.5, ...path);
    }
  }

  function landing(c) {
    const { box, poly, line, oval } = Art.pencil(c);
    for (const [x, y, a] of [
      [178, 128, -0.24],
      [881, 255, -0.18],
      [994, 255, 0.12],
    ]) {
      at(c, x, y, a, () => {
        oval('#072a38aa', 6, 12, 42, 96);
        poly('#243636', -34, -77, -22, -94, 22, -94, 34, -77, 34, 85, -34, 85);
        box('#879486', -31, -76, 62, 155);
        box('#384849', -23, -53, 46, 133);
        for (let y = -45; y < 74; y += 6) box('#57655c', -21, y, 42, 4);
        box('#25363b', -25, -80, 50, 28);
        box('#9ca493', -22, -87, 44, 25);
        for (let x = -17; x < 18; x += 13) box('#204051', x, -67, 10, 5);
        for (const x of [-30, 25]) {
          box('#c0c4a9', x, -72, 4, 145);
          for (let y = -48; y < 70; y += 30) oval('#273035', x + 2, y, 4, 10);
        }
        box('#464c46', -25, 75, 50, 37);
        for (let k = 0; k < 6; k++) line('#9b9c85', 3, -24, 77 + k * 6, 24, 77 + k * 6);
        line('#dfc78a', 3, -18, 91, 0, 100, 18, 91);
      });
    }
  }

  function rail(c, x, y, angle, length) {
    const { box } = Art.pencil(c);
    at(c, x, y, angle, () => {
      box('#3e312d69', 0, -24, length, 48);
      for (let j = 0; j < length; j += 13) {
        box('#3e3029', j, -19, 7, 39);
        box('#856147', j, -19, 5, 37);
      }
      for (const n of [-12, 12]) {
        box('#231f20', 0, n, length, 5);
        box('#aaa397', 0, n - 1, length, 3);
      }
    });
  }

  function quarry(c, map, rand) {
    const { line, box } = Art.pencil(c);
    // Benches step down into three flooded cuts. Leave a gap for each haul road.
    for (const [cx, cy, rx, ry] of map.pools) {
      for (let j = 0; j < 5; j++) {
        const path = [];
        for (let k = 0; k <= 42; k++) {
          const a = k * 0.133 + j * 0.14;
          const f = 1 + 0.04 * Math.sin(a * 5) + rand(-0.025, 0.025);
          path.push(cx + (rx + 20 + j * 29) * Math.cos(a) * f, cy + (ry + 13 + j * 20) * Math.sin(a) * f);
        }
        line('#62291dba', 20, ...path);
        at(c, 0, -4, 0, () => line('#a65636', 14, ...path));
        at(c, 0, -9, 0, () => line('#e79c65', 5, ...path));
      }
    }
    for (const flip of [false, true]) {
      at(c, flip ? W : 0, flip ? H : 0, flip ? Math.PI : 0, () => {
        rail(c, -15, 914, -0.127, 691);
        rail(c, 198, 887, -0.41, 282);
        for (const [x, y] of [
          [672, 827],
          [456, 775],
        ]) {
          box('#332d29', x - 8, y - 26, 16, 54);
          for (let j = 0; j < 4; j++) box('#ddac4d', x - 6, y - 25 + j * 14, 12, 7);
        }
        // Conveyor from the two silos to the rim of the open pit.
        at(c, 899, 867, 0.38, () => {
          box('#392925aa', -14, -65, 45, 102);
          box('#473e36', -21, -75, 42, 101);
          for (let k = -71; k < 26; k += 11) box('#88715e', -20, k, 40, 6);
          for (const u of [-20, 17]) box('#ddb25f', u, -76, 4, 101);
        });
      });
    }
  }

  function harbor(c) {
    const { box, line, oval, poly } = Art.pencil(c);
    for (const south of [false, true]) {
      at(c, south ? W : 0, south ? H : 0, south ? Math.PI : 0, () => {
        line('#e1bc68a3', 3, 0, 448, W, 448);
        c.setLineDash([24, 16]);
        line('#e0ddd0a6', 3, 0, 390, W, 390);
        c.setLineDash([]);
        for (const x of [180, 715, 1310, 1828]) {
          for (let j = 0; j < 7; j++) line('#ede5c485', 7, x + j * 13, 428, x + 15 + j * 13, 410);
        }
        box('#0c2433af', 0, 498, W, 39);
        for (let x = 0; x < W; x += 64) {
          box('#353f47', x, 472, 63, 48);
          box('#899399', x, 472, 63, 33);
          box('#bbc6c2', x, 473, 63, 3);
          box('#424c50', x, 491, 63, 10);
          for (let j = 0; j < 64; j += 16)
            poly('#d6a23d', x + j, 491, x + j + 8, 491, x + j + 13, 501, x + j + 5, 501);
          oval('#19232b', x + 31, 514, 12, 7);
          oval('#56616a', x + 30, 511, 6, 4);
        }
        for (const x of [160, 811, 1432, 1907]) {
          box('#0d2534aa', x - 13, 507, 50, 92);
          box('#464f54', x - 22, 479, 44, 108);
          box('#7e8686', x - 21, 474, 42, 106);
          for (let y = 486; y < 577; y += 23) box('#565d61', x - 21, y, 42, 2);
          for (const u of [-18, 12]) {
            box('#232e39', x + u, 564, 7, 10);
            box('#fdbd67', x + u, 563, 6, 4);
          }
        }
      });
    }
    // Quayside gantry cranes. The jibs extend over the water between the crossings.
    for (const [x, y, a] of [
      [181, 501, 0.67],
      [1163, 777, -0.94],
      [1900, 498, 2.22],
    ]) {
      at(c, x, y, a, () => {
        line('#0b232786', 24, 11, 16, 161, 16);
        box('#263439', -46, -20, 79, 48);
        box('#ca7e2a', -46, -25, 79, 39);
        box('#ffc16a', -46, -25, 79, 5);
        box('#55483c', -35, -20, 43, 29);
        for (const s of [-11, 11]) line('#efaa41', 5, 6, s, 148, s);
        line('#ffdb80', 2, 6, -13, 148, -13);
        for (let i = 6; i < 134; i += 22) line('#bc6d26', 4, i, -10, i + 12, 10, i + 23, -10);
        box('#e8b265', 139, -14, 13, 27);
        box('#323334', 144, -7, 9, 12);
        box('#e4d2a9', -17, -18, 28, 28);
        box('#3a535e', -14, -15, 23, 9);
        box('#5d645e', -12, -2, 13, 9);
      });
    }
  }

  function runway(c, map, rand) {
    const { box, line, oval } = Art.pencil(c);
    at(c, W / 2, H / 2, map.runwayAngle, () => {
      box('#b4cbdbbb', -111, -610, 222, 1220);
      box('#556578', -93, -603, 186, 1206);
      box('#39475a', -76, -600, 152, 1200);
      for (let n = -580; n < 600; n += 37) box('#84929925', -76, n, 152, 2);
      for (let n = -390; n < 400; n += 49) box('#d9e3eb', -3, n, 6, 30);
      for (const s of [-1, 1]) {
        line('#edf8ff', 3, s * 70, -594, s * 70, 594);
        for (let n = -578; n < 600; n += 58) {
          box('#303c49', s * 88 - 4, n, 8, 9);
          light(c, s * 88, n, 14, '#84e3ffcf');
          box('#f3ffff', s * 88 - 2, n, 4, 4);
        }
      }
      for (let j = 0; j < 2; j++) {
        box('#d0dce1', -71, -583, 142, 6);
        for (let x = -60; x <= 60; x += 15) if (x !== 0) box('#d0dce1', x - 4, -568, 8, 55);
        for (const s of [-1, 1]) {
          box('#c3d3db', s * 46 - 11, -363, 22, 70);
          for (let j = 0; j < 36; j++) {
            const x = rand(11, 38) * s;
            box('#141d2721', x, -346 + rand(-56, 43), rand(1, 6), rand(26, 146));
          }
        }
        c.font = 'bold 66px monospace';
        c.textAlign = 'center';
        c.fillStyle = '#c8dae1';
        c.fillText(j ? '02' : '20', 0, -438);
        c.rotate(Math.PI);
      }
      for (let j = 0; j < 2050; j++) {
        const x = rand(-100, 100);
        oval('#e6f6ff43', x, rand(-604, 604), rand(1, 3), rand(1, 5));
      }
    });
  }

  function highway(c, rand) {
    const { box, line, poly, oval } = Art.pencil(c);
    at(c, W / 2, H / 2, 0.066, () => {
      box('#723d27a1', -1100, -76, 2200, 152);
      box('#494449', -1100, -66, 2200, 132);
      box('#645957', -1100, -57, 2200, 114);
      for (const s of [-1, 1]) {
        line('#ebbb59', 2, -1100, s * 4, 1100, s * 4);
        line('#e6d3b1', 3, -1100, s * 51, 1100, s * 51);
        for (let x = -1040; x < 1060; x += 48) box('#f5e2c885', x, s * 28, 25, 2);
        for (let x = -1040; x < 1060; x += 136) {
          line('#312e3088', 1, x, s * 66, x + 17, s * 42, x + 3, s * 20, x + 11, 0);
          box('#352d29', x - 2, s * 69 - 4, 9, 9);
          box('#f1c18d', x - 3, s * 69 - 6, 7, 7);
        }
        for (const x of [-620, 244, 816]) {
          for (let i = 0; i < 3; i++) {
            const u = (x + i * 15) * s;
            poly(
              '#fff3b999',
              u,
              16 * s,
              u + 10 * s,
              27 * s,
              u,
              38 * s,
              u + 6 * s,
              38 * s,
              u + 16 * s,
              27 * s,
              u + 6 * s,
              16 * s
            );
          }
        }
      }
      for (let j = 0; j < 5400; j++) {
        const x = rand(-1070, 1070),
          y = rand(-82, 82);
        const drift = Math.abs(y) > 53 + 19 * Math.sin(x * 0.018);
        oval(drift ? '#d591575d' : '#1717212c', x, y, rand(1, drift ? 19 : 7), rand(1, 3));
      }
      for (const [x, y, a] of [
        [-351, 38, -0.13],
        [197, -39, 0.18],
        [611, 22, 0.09],
      ]) {
        at(c, x, y, a, () => {
          for (const v of [-10, 10])
            for (let i = 0; i < 9; i++) box('#16192218', rand(-13, 8), v + rand(-3, 3), rand(64, 164), 4);
        });
      }
    });
  }

  function citadel(c, map) {
    const { box, line, poly } = Art.pencil(c);
    // Broad avenues line up with both relay gates.
    for (const path of [
      [-30, 412, W + 30, 412],
      [-30, 868, W + 30, 868],
      [712, -20, 712, 1320],
      [1336, -20, 1336, 1320],
    ]) {
      line('#282d3c', 110, ...path);
      line('#848c93', 103, ...path);
      line('#384252', 92, ...path);
      c.setLineDash([20, 16]);
      line('#c8b184ac', 3, ...path);
      c.setLineDash([]);
    }
    for (const { x, y } of map.sites) {
      at(c, x, y, 0, () => {
        for (let k = 0; k < 4; k++) {
          for (let u = -36; u < 40; u += 13) box('#c4c3ad88', u, 102, 7, 32);
          c.rotate(Math.PI / 2);
        }
      });
    }
    for (const [x, y] of [
      [865, 412],
      [1183, 868],
    ]) {
      for (const side of [-1, 1]) {
        const base = y + side * 79;
        box('#252d39', x - 66, base - 12, 132, 24);
        for (let j = -64; j < 60; j += 16)
          poly('#c79547', x + j, base + 8, x + j + 8, base - 8, x + j + 16, base - 8, x + j + 8, base + 8);
      }
    }
    for (const path of map.walls) {
      c.lineJoin = 'round';
      for (const [y, width, color] of [
        [18, 74, '#131b28a0'],
        [0, 61, '#182231'],
        [-9, 58, '#2e394a'],
        [-24, 55, '#8e9599'],
        [-22, 47, '#505b69'],
        [-22, 29, '#303947'],
      ]) {
        at(c, y > 0 ? 14 : 0, y, 0, () => line(color, width, ...path));
      }
      for (let i = 0; i < path.length; i += 2) {
        const x = path[i],
          y = path[i + 1];
        box('#222a3c', x - 32, y - 38, 64, 68);
        box('#4d5160', x - 29, y, 58, 25);
        box('#9a9e9d', x - 31, y - 58, 62, 61);
        box('#4e586c', x - 28, y - 54, 56, 54);
        box('#222c3b', x - 19, y - 45, 38, 34);
        for (let k = -13; k < 16; k += 6) box('#5e6876', x + k, y - 42, 3, 28);
        for (const u of [-25, 20]) {
          light(c, x + u, y + 3, 20, '#ff4e206e');
          box('#ff7342', x + u - 2, y + 1, 7, 6);
          box('#ffdeb7', x + u - 1, y + 1, 5, 2);
        }
        poly('#d8a353', x - 7, y + 10, x, y + 5, x + 7, y + 10, x + 7, y + 14, x, y + 9, x - 7, y + 14);
      }
    }
  }

  function industrialBlock(c, { x, y, r }, biome, rand) {
    const { box, poly, oval } = Art.pencil(c);
    at(c, x, y, 0, () => {
      const w = Math.round(r * 0.85),
        h = Math.round(r * 0.67);
      poly('#16212a73', -w, h, w, h, w, -h, w + 38, -h + 26, w + 38, h + 26, -w + 33, h + 26);
      if (biome === 'harbor') {
        const colors = ['#9a5639', '#aa8341', '#4f7978', '#78756c'];
        for (let n = -h + 10; n <= h; n += 36) {
          const color = colors[Math.floor(rand(0, colors.length))];
          box('#272d32', -w, n - 29, 2 * w, 37);
          box(color, 1 - w, n - 28, 2 * w - 3, 31);
          box('#141b234d', 1 - w, n - 4, 2 * w - 3, 9);
          for (let k = 5 - w; k < w - 3; k += 6) box('#ffebb343', k, n - 26, 2, 21);
          box('#f9e6b75e', 1 - w, n - 27, 2 * w - 3, 2);
        }
        return;
      }
      if (biome === 'quarry') {
        for (const u of [-w * 0.48, w * 0.48]) {
          const radius = w * 0.47;
          oval('#342c2b', u, h * 0.52, radius, radius * 0.6);
          box('#656161', u - radius, -h * 0.7, 2 * radius, h * 1.23);
          box('#ce8a38', u - radius, -h * 0.19, 2 * radius, h * 0.32);
          box('#35242355', u + radius * 0.3, -h * 0.7, radius * 0.7, h * 1.23);
          oval('#cbc2a6', u, -h * 0.7, radius, radius * 0.62);
          oval('#74665b', u, -h * 0.7, radius * 0.73, radius * 0.45);
          oval('#b7a38b', u, -h * 0.66, radius * 0.68, radius * 0.39);
          oval('#59493e', u - 3, -h * 0.76, 6, 4);
        }
        return;
      }
      const height = Math.min(74, r * 0.84);
      box('#191e2b', -w, -h - height, 2 * w, 2 * h + height);
      for (let j = h - height + 5; j < h - 6; j += 15) {
        box('#343d4b', -w + 3, j, 2 * w - 6, 11);
        for (let k = 6 - w; k < w - 10; k += 13)
          box(rand(0, 1) < 0.21 ? '#d3a568' : '#101a26', k, j + 2, 8, 6);
      }
      box('#838b95', -w, -h - height, 2 * w, 2 * h);
      box('#4f5868', -w + 4, -h - height + 4, 2 * w - 8, 2 * h - 8);
      for (let i = 0; i < 2; i++) {
        const u = -w + 9 + i * 24,
          v = -h - height + 11;
        box('#29303e', u, v, 21, 28);
        box('#79808a', u, v - 5, 20, 25);
        for (let k = 0; k < 5; k++) box('#394450', u + 3, v + 4 * k, 14, 2);
      }
      box('#191f28', w - 12, -height - 49, 3, 63);
      light(c, w - 11, -height - 50, 14, '#ff543579');
      box('#ff9772', w - 13, -height - 51, 5, 4);
    });
  }
  function landmarks(c, map, rand) {
    if (map.terrainVersion === 1) return;
    switch (map.biome) {
      case 'pine':
        return timber(c);
      case 'dunes':
        return oasis(c, rand);
      case 'snow':
        return ice(c, map, rand);
      case 'marsh':
        return reeds(c, map, rand);
      case 'ash':
        return vents(c, map, rand);
      case 'autumn':
        return delta(c, map, rand);
      case 'coast':
        return landing(c);
      case 'quarry':
        return quarry(c, map, rand);
      case 'harbor':
        return harbor(c);
      case 'airfield':
        return runway(c, map, rand);
      case 'highway':
        return highway(c, rand);
      case 'citadel':
        return citadel(c, map);
    }
  }
  Object.assign(Art, { landmarks, industrialBlock });
})();
