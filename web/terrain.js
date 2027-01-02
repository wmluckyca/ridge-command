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
    if (map.naval) {
      const y = map.spawns[0].y;
      return [
        [16, [-20, y + 52, 130, y + 19, 254, y + 62, 478, y - 46]],
        [11, [231, y - 165, 276, y - 63, 240, y + 84, 249, y + 169]],
      ];
    }
    if (map.horizontal)
      return [
        [30, [-10, 389, 450, 390, 1400, 395, 2060, 390]],
        ...map.bridges.map((x) => [26, [x, 390, x, 480, x, 550, x, 644]]),
        [20, [233, 210, 493, 179, 580, 345, 588, 390]],
      ];
    if (map.biome === 'citadel' || map.biome === 'airfield') return [];
    const y = map.offset;
    const routes = {
      dunes: [325, 690, 980],
      marsh: [347, 948],
      ash: [178, 640, 1102],
      coast: [532, 748],
      quarry: [390, 890],
      highway: [637],
    };
    const lanes = map.bridges.length ? map.bridges : routes[map.biome];
    const links = lanes.map((b) => {
      const dest = map.bridges.length ? map.river(b) : W / 2;
      return [22, [545 + map.shift, 886 + y, 710 + map.shift, 832 + y, dest - 230, b, dest + 42, b]];
    });
    return [
      ...links,
      [26, [-20, 770 + y, 233, 720 + y, 325, 945 + y, 545 + map.shift, 886 + y]],
      [14, [100, 1046 + y, 294, 1023 + y, 412, 940 + y, 545 + map.shift, 886 + y]],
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
      for (const { x, y, type } of map.spawns) {
        if (flip || !['hq', 'factory', 'refinery', 'tower'].includes(type)) continue;
        const rx = type === 'tower' ? 55 : 112,
          ry = rx * 0.8;
        c.save();
        c.translate(x, y);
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
    strait: [
      [63, 103, 53],
      [166, 150, 80],
      [153, 127, 89],
    ],
    docklands: [
      [84, 98, 98],
      [140, 123, 101],
      [120, 117, 104],
    ],
    packice: [
      [140, 180, 204],
      [232, 239, 241],
      [122, 151, 168],
    ],
    atoll: [
      [43, 110, 61],
      [144, 171, 79],
      [172, 142, 91],
    ],
    sound: [
      [40, 81, 75],
      [127, 136, 86],
      [123, 109, 83],
    ],
    bastion: [
      [66, 65, 77],
      [143, 115, 97],
      [109, 99, 95],
    ],
    pine: [
      [87, 114, 56],
      [146, 142, 68],
      [154, 127, 85],
    ],
    dunes: [
      [193, 136, 66],
      [255, 221, 142],
      [168, 110, 59],
    ],
    snow: [
      [143, 173, 192],
      [238, 244, 244],
      [117, 139, 150],
    ],
    marsh: [
      [45, 73, 54],
      [146, 167, 74],
      [140, 125, 76],
    ],
    ash: [
      [49, 46, 56],
      [103, 84, 83],
      [124, 90, 82],
    ],
    autumn: [
      [111, 104, 51],
      [192, 149, 63],
      [159, 113, 76],
    ],
    coast: [
      [44, 107, 84],
      [144, 178, 104],
      [175, 151, 100],
    ],
    quarry: [
      [124, 54, 39],
      [213, 121, 77],
      [202, 148, 104],
    ],
    harbor: [
      [64, 83, 92],
      [117, 136, 136],
      [86, 91, 96],
    ],
    airfield: [
      [94, 136, 172],
      [194, 225, 239],
      [126, 153, 168],
    ],
    highway: [
      [161, 79, 54],
      [239, 156, 91],
      [162, 92, 62],
    ],
    citadel: [
      [50, 59, 76],
      [93, 101, 118],
      [74, 83, 98],
    ],
  };
  // Deep water, shallows and the material exposed along the edge.
  const shores = {
    strait: [
      [17, 79, 99],
      [65, 166, 148],
      [206, 177, 122],
    ],
    docklands: [
      [28, 56, 78],
      [89, 132, 141],
      [148, 145, 127],
    ],
    packice: [
      [26, 74, 126],
      [124, 209, 232],
      [216, 239, 246],
    ],
    atoll: [
      [13, 101, 149],
      [74, 222, 199],
      [239, 208, 143],
    ],
    sound: [
      [18, 57, 68],
      [75, 134, 131],
      [138, 142, 120],
    ],
    bastion: [
      [45, 52, 91],
      [103, 122, 167],
      [165, 130, 119],
    ],
    pine: [
      [24, 87, 100],
      [54, 151, 143],
      [193, 168, 112],
    ],
    dunes: [
      [14, 111, 119],
      [87, 197, 162],
      [218, 201, 132],
    ],
    snow: [
      [24, 72, 117],
      [93, 187, 225],
      [196, 224, 240],
    ],
    marsh: [
      [29, 58, 52],
      [73, 111, 63],
      [126, 132, 69],
    ],
    ash: [
      [240, 70, 8],
      [255, 163, 32],
      [63, 50, 53],
    ],
    autumn: [
      [47, 84, 104],
      [88, 141, 145],
      [208, 162, 93],
    ],
    coast: [
      [13, 81, 115],
      [58, 200, 182],
      [235, 213, 157],
    ],
    quarry: [
      [41, 67, 68],
      [106, 137, 110],
      [121, 58, 39],
    ],
    harbor: [
      [16, 47, 73],
      [48, 111, 139],
      [135, 136, 129],
    ],
  };
  function soil(c, map) {
    const { biome } = map;
    const [wet, arid, roadColor] = climates[biome];
    const [deep, shallow, beach] = shores[biome] || shores.pine;
    const desert = biome === 'dunes' || biome === 'highway';
    const paved = ['harbor', 'citadel', 'docklands', 'bastion'].includes(biome);
    const coast = biome === 'coast' || biome === 'atoll';
    const image = c.createImageData(W, H),
      pixels = image.data,
      road = paths(map);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const large = noise(x + map.id * 521, y, 150),
          medium = noise(x, y + map.id * 317, 45),
          patch = noise(x, y, 14),
          small = noise(x, y, 5);
        const grain = (random() - 0.5) * 19 + noise(x, y, 2.2) * 23;
        const rough = patch * 15 + small * 13 + grain * 0.42;
        let light = large * 21 + medium * 29 + rough + grain * 0.68;
        let dry = clamp(0.38 + large * 0.9 + medium * 1.15 + patch * 0.72 + small * 0.44, 0, 1);
        if (desert) {
          const wind = y + x * 0.31 + large * 150 + medium * 16;
          dry = 0.52 + large * 0.6 + medium * 0.33;
          light = light * 0.65 + Math.sin(wind * 0.05) * 10 + Math.sin(wind * 0.71) * 4;
        }
        if (paved) {
          const seam = x % 81 === 0 || y % 63 === 0;
          light = light * 0.6 + (seam ? -30 : noise(x - (x % 81), y - (y % 63), 55) * 21);
          dry = 0.46 + large * 0.8 + patch * 0.29;
        }
        const dx = clamp((x + (patch * 8 + small * 8)) | 0, 0, W - 1),
          dy = clamp((y + (medium * 11 + small * 9)) | 0, 0, H - 1);
        const value = road[(dy * W + dx) * 4];
        const dirt = clamp((value + rough * 2.1 - 33) / 156, 0, 1);
        const bank = map.bank(x, y) + patch * 14 + small * 6 + grain * 0.1;
        let red = wet[0] + dry * (arid[0] - wet[0]) + light,
          green = wet[1] + dry * (arid[1] - wet[1]) + light,
          blue = wet[2] + dry * (arid[2] - wet[2]) + light * 0.69;
        if (dirt > 0) {
          const shade = light * 0.68 + value * 0.11;
          red += (roadColor[0] + shade - red) * dirt;
          green += (roadColor[1] + shade - green) * dirt;
          blue += (roadColor[2] + shade - blue) * dirt;
        }
        if (bank < (coast ? 94 : 43)) {
          if (bank < 0) {
            const near = clamp(1 + bank / (coast ? 103 : map.naval ? 86 : 44), 0, 1);
            let shine = noise(x, y * 6, 22) * 12 + medium * 13 + grain * 0.21;
            if (map.naval) {
              shine += large * 24 + noise(x + y * 0.5, y * 3, 64) * 14;
              if (bank > -23 && Math.sin(bank * 0.46 + medium * 6) + patch > 1.06) shine += 60 * near;
            }
            if (coast && Math.sin(bank * 0.17 + medium * 2) + patch > 1.05) shine += 97 * near;
            if (biome === 'ash') shine = Math.min(0, patch * 360 + small * 115) + medium * 50;
            red = deep[0] + near * (shallow[0] - deep[0]) + shine;
            green = deep[1] + near * (shallow[1] - deep[1]) + shine;
            blue = deep[2] + near * (shallow[2] - deep[2]) + shine;
            if (bank > -3) {
              red += 83;
              green += 70;
              blue += 48;
            }
          } else {
            const sand = clamp(1 - (bank + rough * 0.55 - (coast ? 48 : 12)) / (coast ? 46 : 24), 0, 1);
            const tint = bank < 4 ? light - 43 : light;
            red += (beach[0] + tint - red) * sand;
            green += (beach[1] + tint - green) * sand;
            blue += (beach[2] + tint - blue) * sand;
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

  // The same faceted rock silhouette takes its color from the local geology.
  const sandstone = ['#683e2e', '#9d5b39', '#bb7042', '#80442e', '#d8965e', '#ffd89c'];
  const granite = ['#273645', '#4f677a', '#708693', '#465766', '#a6c1d2', '#f3fbff'];
  const basalt = ['#211e26', '#433542', '#58434b', '#392f39', '#72585d', '#997373'];
  const stone = {
    packice: granite,
    bastion: basalt,
    atoll: sandstone,
    snow: granite,
    airfield: granite,
    dunes: sandstone,
    highway: sandstone,
    quarry: sandstone,
    ash: basalt,
    citadel: basalt,
    harbor: granite,
  };
  function crag(c, x, y, r, biome) {
    const { poly, oval, line } = pencil(c);
    const w = r * rand(0.78, 1.22),
      h = r * rand(0.56, 0.94);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    oval('#14241944', r * 0.29, r * 0.12, w * 1.12, h * 0.8);
    const colors = stone[biome] || ['#3b4034', '#65634e', '#7f7c66', '#525144', '#a4a189', '#bdb495'];
    poly(
      colors[0],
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
    poly(colors[1], -w, -h * 0.2, -w * 0.51, -h * 0.85, -w * 0.37, h * 0.26, -w * 0.72, h * 0.49);
    poly(colors[2], -w * 0.6, -h * 0.81, w * 0.31, -h * 0.91, w * 0.26, h * 0.42, -w * 0.45, h * 0.3);
    poly(colors[3], w * 0.45, -h * 0.86, w * 0.94, -h * 0.4, w * 0.83, h * 0.26, w * 0.2, h * 0.48);
    poly(
      colors[4],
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
    poly(colors[5], -w * 0.95, -h * 0.34, -w * 0.46, -h * 1.14, w * 0.19, -h * 1.07, -w * 0.31, -h * 0.88);
    if (random() < 0.5)
      poly(
        '#22122024',
        -w * 0.91,
        -h * 0.34,
        -w * 0.45,
        -h * 1.15,
        w * 0.33,
        -h * 1.1,
        w * 0.8,
        -h * 0.69,
        w * 0.1,
        -h * 0.2
      );
    line('#535246', 1.35, -w * 0.63, -h * 0.17, -w * 0.27, -h * 0.4, -w * 0.23, -h * 0.79);
    line('#484639', 1, w * 0.4, h * 0.22, w * 0.42, -h * 0.22, w * 0.64, -h * 0.48);
    c.restore();
  }
  function treeCrown(c, tree, biome) {
    const { x, y, h, light } = tree;
    const { box, poly, oval, line } = pencil(c);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    box('#302b1c', -2, -13, 5, 14);
    box('#785637', -2, -12, 2, 12);
    if (biome === 'highway') {
      // Low, windblown yucca along the road.
      for (let j = 0; j < 16; j++) {
        const angle = rand(0.2, 3.5);
        const dx = Math.cos(angle) * h * 0.41,
          dy = -Math.sin(angle) * h * rand(0.25, 0.59);
        poly('#493b21', -3, 0, dx, dy, 8, -9, 3, 0);
        poly(light ? '#a29645' : '#787137', -2, 0, dx, dy, 3, -9);
        line('#d5b96a', 1, 0, -5, dx, dy);
      }
      c.restore();
      return;
    }
    if (biome === 'dunes') {
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (const [x, y] of [
        [-13, -h * 0.32],
        [13, -h * 0.47],
        [0, -h * 0.72],
      ]) {
        const elbow = x < 0 ? -h * 0.14 : -h * 0.27;
        line('#3f4528', x ? 8 : 12, 0, x ? elbow : 0, x, elbow - 4, x, y);
        line(light ? '#73934b' : '#647d3c', x ? 6 : 9, 0, x ? elbow : -1, x, elbow - 4, x, y);
        line('#adc16a', 2, -2, x ? elbow : -2, x - 2, elbow - 4, x - 2, y);
      }
      c.restore();
      return;
    }
    if (biome === 'marsh' || (biome === 'autumn' && light)) {
      const leaves =
        biome === 'marsh'
          ? ['#24372a', '#374920', '#4e672f', '#748e38', '#a0ad4d']
          : pick([
              ['#4a251e', '#7e311d', '#b44a1a', '#dd7621', '#f8aa35'],
              ['#562e17', '#92501d', '#be7620', '#e29d25', '#ffd661'],
            ]);
      c.scale(h / 68, h / 68);
      for (const [x, y, r] of [
        [-13, -28, 16],
        [12, -27, 17],
        [0, -40, 22],
        [-3, -56, 14],
      ]) {
        oval(leaves[0], x, y + 4, r, r * 0.93);
        for (let j = 0; j < 23; j++) {
          const a = rand(0, 6.28),
            u = Math.cos(a),
            v = Math.sin(a);
          const shade = Math.max(1, Math.round(2.3 - v - u * 0.67));
          oval(leaves[shade], x + u * r * 0.66, y + v * r * 0.58, r * 0.45, r * 0.5);
          box(leaves[Math.min(shade + 1, 4)], x + u * r * 0.89, y + v * r * 0.9, 3, 3);
        }
        oval(leaves[3], x - 2, y - 4, r * 0.6, r * 0.48);
      }
      c.restore();
      return;
    }
    const greens =
      biome === 'snow' || biome === 'airfield'
        ? ['#222e40', '#264657', '#517487', '#96b2bc', '#c5dce2', '#fcffff']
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

  function bridge(c, b, map) {
    const { box, line, poly, oval } = pencil(c);
    c.save();
    if (map.horizontal) {
      c.translate(b, H / 2);
      c.rotate(Math.PI / 2);
      c.scale(1.55, 1);
    } else c.translate(Math.round(map.river(b)), b);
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
    const { groves, rocks, ore, bridges, biome } = map;
    seed = 5538841 + map.id * 573;
    const img = canvas(W, H),
      c = img.getContext('2d', { alpha: false });
    const { box, oval, line, poly } = pencil(c),
      road = soil(c, map);
    for (let j = 0; j < 48000; j++) {
      const x = (random() * W) | 0,
        y = (random() * H) | 0,
        d = map.bank(x, y);
      if (d < -4) {
        box(
          biome === 'ash' ? '#ffe48588' : pick(['#88ede636', '#16424a4f', '#a8e4ce36']),
          x,
          y,
          rand(3, 19),
          1
        );
        continue;
      }
      if (['citadel', 'harbor', 'quarry'].includes(biome)) {
        box(random() < 0.5 ? '#24191928' : '#ffeec32b', x, y, rand(1, 6), 1.5);
        continue;
      }
      if (road[4 * (y * W + x)] > 116 || d < 18 || random() < 0.23) {
        const w = rand(1, 4);
        box('#44382662', x, y, w, rand(0.5, 2.5));
        box('#fff1b750', x, y - 1, w * 0.63, 1);
        continue;
      }
      const color = pick(
        biome === 'snow' || biome === 'airfield' || biome === 'packice'
          ? ['#ffffffd0', '#61849750', '#bed6e7af']
          : biome === 'ash'
            ? ['#2e242b98', '#6954568a', '#aa4b2775']
            : biome === 'dunes' || biome === 'highway'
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
    for (let j = 0; j < 19000; j++) {
      const x = random() * W,
        y = random() * H;
      const d = map.bank(x, y);
      if (d > -7 && d < 18 && !map.horizontal) crag(c, x, y, rand(1.5, random() < 0.13 ? 12 : 5), biome);
    }
    if (map.naval) Art.seascape(c, map, rand);
    else Art.landmarks(c, map, rand);
    for (const b of bridges) bridge(c, b, map);
    if (!map.naval && !['coast', 'harbor', 'citadel', 'airfield'].includes(biome)) {
      for (const flip of [false, true]) {
        c.save();
        if (flip) {
          c.translate(W, H);
          c.rotate(Math.PI);
        }
        c.translate(map.shift, map.offset);
        outpostDetails(c);
        c.restore();
      }
    }
    for (const o of ore) copper(c, o.x, o.y);
    const foliage = [];
    for (const g of groves) {
      if (biome === 'atoll') continue;
      if (['harbor', 'citadel', 'quarry', 'docklands', 'bastion'].includes(biome)) {
        Art.industrialBlock(c, g, { docklands: 'harbor', bastion: 'citadel' }[biome] || biome, rand);
        continue;
      }
      for (let j = 0; j < g.r * g.r * 0.026; j++) {
        const a = random() * Math.PI * 2,
          r = Math.sqrt(random()) * g.r;
        const x = g.x + Math.cos(a) * r,
          y = g.y + Math.sin(a) * r;
        if (map.water(x, y, 21)) continue;
        oval(
          pick(biome === 'snow' ? ['#3d56692d', '#627c9b42'] : ['#2e451f4d', '#2931214f', '#55613278']),
          x,
          y,
          rand(9, 28),
          rand(6, 17)
        );
      }
      const density = biome === 'dunes' || biome === 'highway' ? 0.0034 : 0.0074;
      for (let j = 0; j < g.r * g.r * density + 1; j++) {
        const a = random() * Math.PI * 2,
          r = Math.sqrt(random()) * g.r;
        const x = g.x + Math.cos(a) * r,
          y = g.y + Math.sin(a) * r;
        if (map.water(x, y, 14) || ore.some((o) => distance(o, { x, y }) < 74)) continue;
        const h = rand(38, 86) * (r > g.r * 0.9 ? 0.8 : 1);
        foliage.push({ x, y, h, light: random() < (biome === 'autumn' ? 0.82 : 0.43) });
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
    for (const tree of foliage)
      tree.rock
        ? crag(c, tree.x, tree.y, tree.rock, biome)
        : treeCrown(c, tree, biome === 'packice' ? 'snow' : biome);
    return img;
  }
  window.Art = { canvas, pencil, makeTerrain };
})();
