// Hand-placed roads and landmarks, with seeded terrain and vegetation.
(function () {
  'use strict';
  const { W, H, clamp, distance } = Ridge;
  function canvas(w, h) {
    const img = document.createElement('canvas');
    img.width = w;
    img.height = h;
    return img;
  }
  function pencil(c) {
    function box(color, x, y, w, h) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    function poly(color, ...xy) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
      c.closePath();
      c.fill();
    }
    function line(color, w, ...xy) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
      c.stroke();
    }
    function oval(color, x, y, rx, ry) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    }
    return { box, poly, line, oval };
  }
  let seed = 745;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rand = (min, max) => min + random() * (max - min);
  const pick = (items) => items[Math.floor(random() * items.length)];
  const noiseGrid = Float32Array.from({ length: 512 * 512 }, () => random() - 0.5);
  function noise(x, y, scale) {
    const xx = x / scale,
      yy = y / scale;
    const i = xx | 0,
      j = yy | 0;
    let u = xx - i,
      v = yy - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const a = (i & 511) + ((j & 511) << 9),
      b = ((i + 1) & 511) + ((j & 511) << 9);
    return (
      (noiseGrid[a] * (1 - u) + noiseGrid[b] * u) * (1 - v) +
      (noiseGrid[(a + 512) & 262143] * (1 - u) + noiseGrid[(b + 512) & 262143] * u) * v
    );
  }
  const roads = [
    [
      27,
      [-10, 729, 144, 730, 214, 823, 338, 862],
      [338, 862, 467, 891, 682, 937, 806, 948],
      [806, 948, 875, 950, 950, 950, 1070, 950],
      [1070, 950, 1280, 950, 1338, 838, 1490, 834],
      [1490, 834, 1690, 832, 1727, 890, 1810, 1070],
      [1810, 1070, 1840, 1148, 1910, 1178, 1918, 1300],
    ],
    [
      19,
      [530, 905, 515, 753, 544, 642, 665, 571],
      [665, 571, 704, 547, 769, 456, 803, 389],
      [803, 389, 834, 335, 917, 330, 1000, 330],
    ],
    [15, [46, 1061, 212, 1063, 279, 901, 332, 860]],
    [13, [653, 934, 704, 977, 669, 1090, 741, 1288]],
    [14, [1185, 329, 1301, 326, 1364, 429, 1517, 467]],
    [11, [126, 111, 257, 121, 292, 172, 394, 179], [394, 179, 506, 184, 633, 302, 808, 382]],
  ];
  function mapRoads(map) {
    if (!map.id) return roads;
    const y = map.offset;
    const lanes = map.bridges.length ? map.bridges : map.id === 1 ? [323, 690, 1034] : [180, 642, 950];
    const links = lanes.map((b) => {
      const dest = map.bridges.length ? map.river(b) : W / 2;
      return [22, [545, 886 + y, 710, 832 + y, dest - 230, b, dest + 42, b]];
    });
    return [
      ...links,
      [26, [-20, 770 + y, 233, 720 + y, 325, 945 + y, 545, 886 + y]],
      [14, [100, 1046 + y, 294, 1023 + y, 412, 940 + y, 545, 886 + y]],
      [17, [547, 884 + y, 490, 656 + y, 523, 448 + y, 305, -15]],
    ];
  }
  function paths(map) {
    const image = canvas(W, H),
      c = image.getContext('2d');
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let flip = 0; flip < 2; flip++) {
      for (const [r, ...list] of mapRoads(map)) {
        c.beginPath();
        c.moveTo(list[0][0], list[0][1]);
        for (const [, , x, y, x2, y2, dx, dy] of list) c.bezierCurveTo(x, y, x2, y2, dx, dy);
        for (const [width, value] of [
          [r + 31, 27],
          [r + 19, 54],
          [r + 11, 89],
          [r + 6, 136],
          [r, 166],
          [r * 0.79, 185],
          [r * 0.6, 206],
          [r * 0.31, 164],
          [r * 0.13, 151],
        ]) {
          c.lineWidth = 2 * width;
          c.strokeStyle = 'rgb(' + [value, value, value] + ')';
          c.stroke();
        }
      }
      for (const [x, y, rx, ry] of [
        [281, 804, 113, 92],
        [530, 710, 118, 90],
        [411, 1011, 100, 83],
        [721, 827, 55, 51],
        [530, 871, 190, 126],
      ]) {
        c.save();
        c.translate(x, y + map.offset);
        c.scale(rx, ry);
        const g = c.createRadialGradient(0, 0, 0.4, 0, 0, 1.5);
        g.addColorStop(0, '#a2a2a2');
        g.addColorStop(0.53, '#8b8b8b');
        g.addColorStop(1, '#65656500');
        c.fillStyle = g;
        c.fillRect(-1.5, -1.5, 3, 3);
        c.restore();
      }
      c.translate(W, H);
      c.rotate(Math.PI);
    }
    return c.getImageData(0, 0, W, H).data;
  }
  const climates = {
    pine: [
      [87, 114, 56],
      [146, 142, 68],
      [154, 127, 85],
    ],
    dunes: [
      [161, 94, 54],
      [234, 190, 115],
      [158, 109, 73],
    ],
    snow: [
      [143, 173, 192],
      [238, 244, 244],
      [117, 139, 150],
    ],
    marsh: [
      [46, 90, 71],
      [128, 151, 81],
      [145, 130, 86],
    ],
    ash: [
      [52, 56, 65],
      [115, 103, 98],
      [147, 108, 91],
    ],
    autumn: [
      [111, 104, 51],
      [192, 149, 63],
      [159, 113, 76],
    ],
  };
  function soil(c, map) {
    const { river, shore } = map;
    const [wet, arid, roadColor] = climates[map.biome];
    const image = c.createImageData(W, H),
      pixels = image.data,
      road = paths(map);
    for (let y = 0; y < H; y++) {
      const center = river(y),
        r = shore(y);
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const large = noise(x, y, 150),
          medium = noise(x, y, 45),
          patch = noise(x, y, 14),
          small = noise(x, y, 5);
        const grain = (random() - 0.5) * 19 + noise(x, y, 2.2) * 23;
        const rough = patch * 15 + small * 13 + grain * 0.42;
        const light = large * 21 + medium * 29 + rough + grain * 0.68;
        const dry = clamp(0.38 + large * 0.9 + medium * 1.15 + patch * 0.72 + small * 0.44, 0, 1);
        const dx = clamp((x + (patch * 8 + small * 8)) | 0, 0, W - 1),
          dy = clamp((y + (medium * 11 + small * 9)) | 0, 0, H - 1);
        const value = road[(dy * W + dx) * 4];
        const dirt = clamp((value + rough * 2.1 - 33) / 156, 0, 1);
        const bank = Math.abs(x - center) - r + patch * 14 + small * 6 + grain * 0.1;
        let red = wet[0] + dry * (arid[0] - wet[0]) + light,
          green = wet[1] + dry * (arid[1] - wet[1]) + light,
          blue = wet[2] + dry * (arid[2] - wet[2]) + light * 0.69;
        if (dirt > 0) {
          const shade = light * 0.68 + value * 0.11;
          red += (roadColor[0] + shade - red) * dirt;
          green += (roadColor[1] + shade - green) * dirt;
          blue += (roadColor[2] + shade - blue) * dirt;
        }
        if (bank < 43) {
          if (bank < 0) {
            const near = clamp(1 + bank / 38, 0, 1);
            const shine = noise(x, y * 6, 22) * 12 + medium * 13 + grain * 0.21;
            red = 24 + near * 30 + shine;
            green = 87 + near * 64 + shine;
            blue = 100 + near * 43 + shine;
            if (bank > -3) {
              red += 83;
              green += 70;
              blue += 48;
            }
          } else {
            const sand = clamp(1 - (bank + rough * 0.55 - 12) / 24, 0, 1);
            const wet = bank < 4 ? -43 : 0;
            red += (193 + light + wet - red) * sand;
            green += (168 + light + wet - green) * sand;
            blue += (112 + light + wet - blue) * sand;
          }
        }
        pixels[i] = red;
        pixels[i + 1] = green;
        pixels[i + 2] = blue;
        pixels[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
    return road;
  }

  function crag(c, x, y, r) {
    const { poly, oval, line } = pencil(c);
    const w = r * rand(0.78, 1.22),
      h = r * rand(0.56, 0.94);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    oval('#14241944', r * 0.29, r * 0.12, w * 1.12, h * 0.8);
    poly(
      '#3b4034',
      -w,
      -h * 0.2,
      -w * 0.58,
      -h * 0.98,
      w * 0.37,
      -h,
      w * 0.97,
      -h * 0.46,
      w * 0.91,
      h * 0.35,
      w * 0.28,
      h * 0.66,
      -w * 0.73,
      h * 0.52
    );
    poly('#65634e', -w, -h * 0.2, -w * 0.51, -h * 0.85, -w * 0.37, h * 0.26, -w * 0.72, h * 0.49);
    poly('#7f7c66', -w * 0.6, -h * 0.81, w * 0.31, -h * 0.91, w * 0.26, h * 0.42, -w * 0.45, h * 0.3);
    poly('#525144', w * 0.45, -h * 0.86, w * 0.94, -h * 0.4, w * 0.83, h * 0.26, w * 0.2, h * 0.48);
    poly(
      pick(['#a4a189', '#93917e', '#99947c']),
      -w * 0.96,
      -h * 0.36,
      -w * 0.45,
      -h * 1.16,
      w * 0.33,
      -h * 1.1,
      w * 0.8,
      -h * 0.69,
      w * 0.1,
      -h * 0.19,
      -w * 0.56,
      -h * 0.1
    );
    poly('#bdb495', -w * 0.95, -h * 0.34, -w * 0.46, -h * 1.14, w * 0.19, -h * 1.07, -w * 0.31, -h * 0.88);
    line('#535246', 1.35, -w * 0.63, -h * 0.17, -w * 0.27, -h * 0.4, -w * 0.23, -h * 0.79);
    line('#484639', 1, w * 0.4, h * 0.22, w * 0.42, -h * 0.22, w * 0.64, -h * 0.48);
    c.restore();
  }
  function pine(c, tree, biome) {
    const { x, y, h, light } = tree;
    const { box, poly } = pencil(c);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    box('#302b1c', -2, -13, 5, 14);
    box('#785637', -2, -12, 2, 12);
    if (biome === 'dunes') {
      for (const x of [-8, 0, 7]) {
        const t = h * (x === 0 ? 0.68 : 0.35);
        box('#484827', x - 3, -t, 7, t);
        box('#859447', x - 3, -t, 4, t - 2);
        box('#b3b565', x - 2, -t, 1, t - 2);
      }
      c.restore();
      return;
    }
    const greens =
      biome === 'snow'
        ? ['#222e40', '#264657', '#517487', '#96b2bc', '#c5dce2', '#fcffff']
        : biome === 'autumn' && light
          ? ['#45261a', '#7c321b', '#aa4921', '#de7027', '#ffab3c', '#f9de70']
          : biome === 'ash'
            ? ['#241f24', '#322934', '#443940', '#584c47', '#7a5b48', '#ac774b']
            : light
              ? ['#203725', '#294a28', '#38602a', '#517f35', '#729638', '#a1af51']
              : ['#132d24', '#173d2b', '#255136', '#376634', '#548143', '#839f4a'];
    for (let layer = 0; layer < 6; layer++) {
      const bottom = -h * (0.09 + layer * 0.135),
        w = h * (0.29 - layer * 0.031),
        top = bottom - h * (0.37 - layer * 0.02);
      const shift = rand(-0.06, 0.06) * w;
      poly(
        greens[0],
        shift,
        top,
        -w,
        bottom - 1,
        -w * 0.32,
        bottom - 3,
        0,
        bottom + 2,
        w * 0.51,
        bottom - 1,
        w,
        bottom - 1
      );
      for (let j = 0; j < 12; j++) {
        const z = (j % 2 ? 1 : -1) * rand(0.23, 1.07),
          dy = (1 - Math.abs(z)) * h * 0.14;
        const by = bottom + rand(-0.03, 0.052) * h - dy;
        const shade = Math.min(5, (z > 0 ? 1 : 2) + Math.floor(random() * 1.9) + Math.floor(layer / 3));
        poly(greens[shade - 1], shift, top, w * z, by, w * z * 0.61, by - 1, w * z * 0.17, by + 3);
        poly(greens[shade], shift, top, w * z, by - 3, w * z * 0.54, by - h * 0.12);
        if (z < 0)
          box(greens[Math.min(5, shade + 1)], Math.round(w * z * 0.71), Math.round(by - h * 0.11), 2, 2);
      }
    }
    poly(greens[4], 0, -h * 1.07, -h * 0.06, -h * 0.84, 0, -h * 0.94);
    c.restore();
  }

  function bridge(c, y, river) {
    const { box, line, poly, oval } = pencil(c);
    c.save();
    c.translate(Math.round(river(y)), y);
    poly('#0a1b1e77', -102, 43, 104, 43, 114, 77, -85, 79);
    box('#252f30', -119, -53, 238, 112);
    for (const x of [-109, -53, 41, 98]) {
      box('#2c3431', x, -58, 16, 124);
      box('#58605b', x, 51, 11, 14);
      box('#909181', x, 48, 11, 6);
    }
    for (let x = -119; x < 119; x += 17) {
      box(pick(['#767975', '#77786e', '#828379']), x, -45, 16, 91);
      box('#b5afa180', x, -45, 1, 91);
    }
    for (const sy of [-1, 1]) {
      const a = sy * 49;
      box('#1f282b', -121, a - 4, 242, 10);
      box('#c3bc9f', -121, a - 6, 242, 5);
      box('#50544c', -122, a - 2, 244, 4);
      for (let x = -110; x < 120; x += 22) {
        box('#333b37', x, a - 10, 5, 11);
        box('#b4b5a5', x, a - 10, 4, 3);
      }
      box('#686a60', -121, a - 12, 242, 3);
      box('#d0c8ab', -121, a - 12, 242, 1);
      box('#272c29a8', -121, sy * 36, 242, 2);
      for (let x = -135; x <= 107; x += 236) {
        box('#393c33', x, a - 9, 31, 16);
        box('#a9a18c', x, a - 10, 31, 8);
        for (let k = 0; k < 4; k++)
          poly('#e6ad45', x + k * 7, a - 1, x + k * 7 + 4, a - 1, x + k * 7 + 8, a + 7, x + k * 7 + 4, a + 7);
      }
    }
    for (const sy of [-1, 1]) {
      for (const v of [15, 29]) box('#2427282c', -118, sy * v - 3, 236, 6);
      line('#d0c7a98c', 2, -119, sy * 33, 119, sy * 33);
    }
    for (let x = -111; x < 117; x += 25) box('#e8c75dbb', x, -2, 14, 3);
    for (let n = 0; n < 230; n++) oval('#292a251e', rand(-128, 128), rand(-34, 34), rand(1, 5), 1);
    for (const side of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = side * 123;
        box('#212628', x - 3, sy * 50 - 22, 6, 17);
        box('#ffbf46', x - 2, sy * 50 - 24, 4, 5);
        box('#fff5bb', x - 1, sy * 50 - 24, 2, 2);
      }
    c.restore();
  }

  function copper(c, x, y) {
    const { oval, poly, box } = pencil(c);
    for (let i = 0; i < 140; i++) {
      const a = random() * Math.PI * 2,
        r = Math.sqrt(random());
      oval(
        pick(['#5a432e7d', '#795132ac', '#af672e93', '#a680409c']),
        x + Math.sin(a) * r * 78,
        y + Math.cos(a) * r * 51,
        rand(3, 16),
        rand(1, 8)
      );
    }
    const chunks = [];
    for (let i = 0; i < 95; i++) {
      const a = random() * Math.PI * 2,
        r = Math.sqrt(random());
      chunks.push({
        x: Math.round(x + Math.sin(a) * r * 76),
        y: Math.round(y + Math.cos(a) * r * 47),
        h: rand(4, 14) * (1.5 - 0.73 * r),
      });
    }
    chunks.sort((a, b) => a.y - b.y);
    for (const { x, y, h } of chunks) {
      const w = h * 0.56,
        t = x + rand(-0.6, 0.6) * h;
      oval('#52341dc7', x + 2, y + 1, w + 2, h * 0.33);
      poly(
        '#793611',
        x - w,
        y - 1,
        x - w * 0.8,
        y - h * 0.64,
        t,
        y - h * 1.3,
        x + w,
        y - h * 0.67,
        x + w,
        y - 1,
        x,
        y + 1
      );
      poly('#d66a18', x - w, y - 2, x - w * 0.8, y - h * 0.63, t, y - h * 1.23, x + 1, y - h * 0.6, x, y);
      poly('#f7a72b', t, y - h * 1.23, x + w, y - h * 0.66, x, y - h * 0.42, x - w * 0.8, y - h * 0.63);
      poly('#ffe883', x - w * 0.8, y - h * 0.63, t, y - h * 1.23, t + 1, y - h * 0.8, x, y - h * 0.55);
      poly('#f48c1e', x + 1, y - h * 0.5, x + w, y - h * 0.66, x + 2, y - 0.5);
      box('#ffed9b', t - 1, y - h * 1.22, 2, 2);
    }
  }
  function outpostDetails(c) {
    const { box, line, oval, poly } = pencil(c);
    // Sections of gabion wall and concrete barricades around each yard.
    for (const [x, y, count, angle] of [
      [153, 696, 5, -0.14],
      [135, 729, 3, 1.54],
      [345, 685, 3, 0],
      [566, 607, 2, 0.08],
      [636, 670, 3, 1.32],
      [327, 1102, 4, 0.11],
      [810, 784, 3, 1.4],
      [461, 1096, 2, -0.02],
    ]) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      for (let j = 0; j < count; j++) {
        box('#2d301f55', 2, 0, 34, 12);
        box('#474235', 0, -4, 33, 10);
        box('#8c8774', 1, -4, 30, 7);
        box('#c8bda5', 1, -7, 30, 6);
        for (const dx of [3, 25]) box('#635c4a', dx, -6, 3, 3);
        if (j % 2 === 0)
          for (let k = 0; k < 3; k++)
            poly('#35362f', 7 + k * 6, -1, 10 + k * 6, -1, 7 + k * 6, 4, 4 + k * 6, 4);
        c.translate(34, 0);
      }
      c.restore();
    }
    for (const [x, y] of [
      [183, 846],
      [379, 776],
      [395, 742],
      [653, 775],
      [511, 1069],
      [478, 1085],
      [254, 695],
      [449, 638],
    ]) {
      for (let j = 0; j < 3; j++) {
        const dx = x + (j % 2) * 16,
          dy = y + 12 * (j >> 1);
        oval('#272d2199', dx + 10, dy + 5, 12, 7);
        box('#453623', dx, dy - 9, 15, 17);
        box('#836240', dx + 1, dy - 4, 12, 10);
        box('#b39964', dx, dy - 10, 13, 8);
        for (const n of [2, 10]) box('#50432e', dx + n, dy - 10, 2, 15);
        line('#b89255', 1, dx + 1, dy + 4, dx + 12, dy - 3);
      }
    }
  }
  function makeTerrain(map) {
    const { groves, rocks, shore, ore, river, bridges, biome } = map;
    seed = 5538841 + map.id * 573;
    const img = canvas(W, H),
      c = img.getContext('2d', { alpha: false });
    const { box, oval, line, poly } = pencil(c),
      road = soil(c, map);
    for (let j = 0; j < 48000; j++) {
      const x = (random() * W) | 0,
        y = (random() * H) | 0,
        d = Math.abs(x - river(y)) - shore(y);
      if (d < -4) {
        box(pick(['#88ede636', '#16424a4f', '#a8e4ce36']), x, y, rand(3, 19), 1);
        continue;
      }
      if (road[4 * (y * W + x)] > 116 || d < 18 || random() < 0.23) {
        const w = rand(1, 4);
        box('#44382662', x, y, w, rand(0.5, 2.5));
        box('#fff1b750', x, y - 1, w * 0.63, 1);
        continue;
      }
      const color = pick(
        biome === 'snow'
          ? ['#ffffffd0', '#61849750', '#bed6e7af']
          : biome === 'ash'
            ? ['#2e242b98', '#6954568a', '#aa4b2775']
            : biome === 'dunes'
              ? ['#91582d8c', '#b899608b', '#fbdb90a1']
              : ['#a9a24c9c', '#5d632e88', '#3a581da1', '#a0ab4b8c', '#ebcd706e']
      );
      const h = rand(1, 5);
      if (random() < 0.75) {
        box('#31441f47', x - 1, y, rand(2, 6), 1.6);
        poly(
          color,
          x - 3,
          y - h,
          x,
          y - 1,
          x + 2,
          y - h * 1.5,
          x + 2,
          y - 1,
          x + 5,
          y - h,
          x + 1,
          y + 1,
          x - 1,
          y
        );
      } else oval(color, x, y, rand(1.5, 6), rand(0.4, 1.7));
    }
    for (let j = 0; bridges.length && j < 650; j++) {
      const y = random() * H,
        x = river(y) + (random() < 0.5 ? 1 : -1) * (shore(y) + rand(-7, 18));
      crag(c, x, y, rand(1.5, random() < 0.13 ? 12 : 5));
    }
    for (const b of bridges) bridge(c, b, river);
    c.save();
    c.translate(0, map.offset);
    outpostDetails(c);
    c.restore();
    c.save();
    c.translate(W, H);
    c.rotate(Math.PI);
    c.translate(0, map.offset);
    outpostDetails(c);
    c.restore();
    for (const o of ore) copper(c, o.x, o.y);
    const foliage = [];
    for (const g of groves) {
      for (let j = 0; j < g.r * g.r * 0.026; j++) {
        const a = random() * Math.PI * 2,
          r = Math.sqrt(random()) * g.r;
        const x = g.x + Math.cos(a) * r,
          y = g.y + Math.sin(a) * r;
        if (Math.abs(x - river(y)) < shore(y) + 21) continue;
        oval(
          pick(biome === 'snow' ? ['#3d56692d', '#627c9b42'] : ['#2e451f4d', '#2931214f', '#55613278']),
          x,
          y,
          rand(9, 28),
          rand(6, 17)
        );
      }
      for (let j = 0; j < g.r * g.r * 0.0074 + 1; j++) {
        const a = random() * Math.PI * 2,
          r = Math.sqrt(random()) * g.r;
        const x = g.x + Math.cos(a) * r,
          y = g.y + Math.sin(a) * r;
        if (Math.abs(x - river(y)) < shore(y) + 14 || ore.some((o) => distance(o, { x, y }) < 74)) continue;
        const h = rand(38, 86) * (r > g.r * 0.9 ? 0.8 : 1);
        foliage.push({ x, y, h, light: random() < 0.43 });
        oval('#161e20a3', x, y, h * 0.28, h * 0.13);
        poly(
          '#14201d80',
          x - 7,
          y,
          x + h * 0.13,
          y + h * 0.22,
          x + h * 0.22,
          y + h * 0.17,
          x + h * 0.61,
          y + h * 0.34,
          x + h * 0.45,
          y,
          x + h * 0.36,
          y - h * 0.05,
          x + h * 0.33,
          y - h * 0.14,
          x + 5,
          y - 11
        );
      }
    }
    for (const g of rocks) {
      for (let j = 0; j < g.r * 0.8; j++) {
        const a = random() * Math.PI * 2,
          r = Math.sqrt(random()) * g.r;
        const x = g.x + Math.cos(a) * r,
          y = g.y + Math.sin(a) * r * 0.83;
        foliage.push({ x, y, rock: rand(0.12, 0.49) * g.r });
      }
    }
    foliage.sort((a, b) => a.y - b.y);
    for (const tree of foliage) tree.rock ? crag(c, tree.x, tree.y, tree.rock) : pine(c, tree, biome);
    return img;
  }
  window.Art = { canvas, pencil, makeTerrain };
})();
