// Each operation owns its terrain, deployment, objectives and computer strategy.
(function (root) {
  'use strict';
  const W = 2048,
    H = 1280;
  const river = (y) => W / 2 + 125 * Math.cos((y * Math.PI) / H) + 37 * Math.sin((y * Math.PI * 4) / H);
  const shore = (y) => 65 + 7 * Math.sin(y * 0.029) + 4 * Math.cos(y * 0.013);
  const bridges = [330, 950];
  const mirror = (p) => ({ x: W - p.x, y: H - p.y });
  const ore = [
    [128, 1028],
    [673, 448],
    [370, 170],
    [759, 1148],
  ].flatMap(([x, y]) => [{ x, y }, mirror({ x, y })]);
  // The same clearings and footprints drive scenery, building placement and navigation.
  const groves = [
    [44, 622, 100],
    [168, 542, 97],
    [289, 499, 75],
    [360, 545, 41],
    [24, 847, 57],
    [54, 1198, 80],
    [220, 1254, 66],
    [480, 1248, 93],
    [583, 1196, 46],
    [803, 632, 58],
    [755, 685, 31],
    [825, 558, 41],
    [715, 1056, 28],
    [589, 1112, 33],
    [520, 330, 43],
    [433, 280, 43],
    [582, 128, 76],
    [734, 48, 89],
    [932, 174, 60],
    [140, 70, 138],
    [66, 303, 84],
    [318, 358, 40],
    [902, 443, 34],
    [859, 489, 25],
  ].flatMap(([x, y, r]) => [
    { x, y, r },
    { x: W - x, y: H - y, r },
  ]);
  const rocks = [
    [252, 589, 50],
    [301, 569, 31],
    [40, 930, 34],
    [313, 1189, 42],
    [363, 1208, 30],
    [799, 747, 29],
    [765, 603, 32],
    [908, 485, 41],
    [765, 208, 55],
    [837, 178, 37],
    [616, 55, 56],
    [200, 240, 55],
    [125, 249, 30],
    [454, 413, 40],
    [789, 1251, 28],
  ].flatMap(([x, y, r]) => [
    { x, y, r },
    { x: W - x, y: H - y, r },
  ]);
  // Each attack adds one unit to the wave limit, starting with the first attack.
  const missions = [
    {
      name: 'Ridgeline',
      role: 'Assault',
      biome: 'pine',
      goal: 'hq',
      objective: 'Destroy the enemy HQ',
      brief:
        'The Ember Pact controls the eastern bank. Cross either bridge and take out their headquarters. Keep your artillery behind your tanks.',
      victory: 'The eastern bank is secure. Our harvesters can reach the southern mines.',
      offset: 0,
      cash: 1250,
      first: 70,
      interval: 53,
      wave: 2,
      enemy: ['tank', 'scout', 'tank', 'gun', 'tank', 'scout'],
    },
    {
      name: 'Amber Flats',
      role: 'Supply run',
      biome: 'dunes',
      pools: [
        [1150, 120, 209, 107],
        [1310, 184, 125, 63],
      ],
      goal: 'harvest',
      quota: 2800,
      objective: 'Deliver 2,800 copper',
      brief:
        'Our convoy needs fuel. Deliver 2,800 copper while raiders hunt your refineries. Build a second harvester. Copper you spend still counts.',
      victory: 'The convoy is loaded. The high pass is our next stop.',
      offset: -162,
      cash: 1000,
      first: 48,
      interval: 44,
      wave: 2,
      skirmish: { first: 32, interval: 36, wave: 2 },
      enemy: ['scout', 'scout', 'tank', 'scout', 'tank'],
      focus: 'refinery',
      ore: [
        [128, 866],
        [416, 1116],
        [710, 305],
        [806, 934],
      ],
      woods: [
        [45, 498, 62],
        [170, 292, 39],
        [398, 1200, 30],
        [768, 1078, 42],
        [615, 104, 48],
        [930, 546, 25],
      ],
      stone: [
        [55, 82, 125],
        [180, 134, 85],
        [280, 206, 82],
        [348, 238, 48],
        [480, 246, 49],
        [588, 190, 48],
        [30, 1198, 127],
        [143, 1131, 53],
        [682, 1150, 54],
        [681, 1062, 47],
        [656, 1011, 29],
        [834, 465, 46],
        [893, 422, 61],
        [966, 414, 74],
        [1000, 45, 74],
        [842, 568, 33],
        [948, 980, 40],
        [934, 1061, 65],
        [878, 1162, 76],
      ],
    },
    {
      name: 'White Pass',
      role: 'Last stand',
      biome: 'snow',
      pools: [
        [1095, 110, 194, 298],
        [932, 1130, 176, 268],
      ],
      goal: 'hold',
      duration: 180,
      objective: 'Hold your HQ for 3 minutes',
      brief:
        'Guard the eastern outpost until the convoy clears the pass. Cover the central bridge with sentries and keep enough power for your defenses.',
      victory: 'The last trucks cleared the pass. Two relay crews are waiting in the lowlands.',
      offset: 28,
      reverse: true,
      cash: 1400,
      first: 38,
      interval: 40,
      wave: 2,
      skirmish: { first: 22, interval: 31, wave: 2 },
      enemy: ['scout', 'tank', 'tank', 'gun', 'tank'],
      focus: 'hq',
      crossings: [640],
      bend: 74,
      width: 78,
      ore: [
        [123, 1054],
        [635, 448],
        [415, 193],
        [642, 1128],
      ],
      woods: [
        [57, 495, 89],
        [177, 535, 75],
        [268, 504, 85],
        [345, 469, 38],
        [91, 66, 131],
        [253, 173, 62],
        [357, 297, 39],
        [601, 98, 87],
        [837, 35, 80],
        [698, 231, 81],
        [879, 301, 78],
        [888, 408, 52],
        [771, 519, 42],
        [58, 849, 49],
        [77, 1210, 73],
        [409, 1249, 64],
        [597, 1221, 55],
        [885, 942, 50],
        [823, 1034, 60],
        [761, 742, 31],
      ],
      stone: [
        [99, 318, 48],
        [222, 294, 53],
        [420, 411, 56],
        [855, 99, 54],
        [834, 198, 75],
        [790, 299, 56],
        [299, 605, 51],
        [385, 575, 27],
        [852, 831, 59],
        [813, 780, 31],
        [304, 1187, 45],
        [884, 1195, 65],
      ],
    },
    {
      name: 'Twin Signals',
      role: 'Capture',
      biome: 'marsh',
      pools: [
        [1024, 640, 268, 135],
        [831, 752, 155, 138],
        [1214, 531, 155, 138],
        [90, 1108, 285, 137],
        [1872, 115, 249, 133],
        [1960, 236, 120, 86],
      ],
      goal: 'capture',
      objective: 'Capture both relays',
      brief:
        'Hold each ring for eight seconds with ground troops. Take the southern relay first, then clear the northern guard. Secured sites stay yours.',
      victory: 'Both relays are live. Their transmissions pinpoint two hidden arms factories.',
      offset: -460,
      shift: 155,
      cash: 1300,
      first: 36,
      interval: 37,
      wave: 2,
      skirmish: { first: 33, interval: 38, wave: 1 },
      enemy: ['rifle', 'rocket', 'scout', 'tank', 'rifle', 'gun'],
      barracks: true,
      // Relay coordinates followed by the units stationed inside the ring.
      relays: [
        [688, 1020],
        [1380, 233, 'tank', 'rifle'],
      ],
      ore: [
        [233, 585],
        [470, 1020],
        [930, 135],
      ],
      woods: [
        [81, 122, 96],
        [229, 74, 125],
        [382, 109, 73],
        [489, 87, 50],
        [706, 551, 60],
        [565, 872, 81],
        [629, 830, 43],
        [618, 1217, 76],
        [858, 1245, 64],
        [188, 943, 84],
        [103, 976, 55],
        [52, 1124, 97],
        [312, 1209, 63],
        [40, 581, 39],
        [787, 672, 48],
        [805, 434, 57],
        [978, 867, 48],
      ],
      stone: [
        [109, 277, 45],
        [280, 236, 31],
        [750, 750, 39],
        [827, 820, 52],
        [456, 922, 30],
        [903, 446, 52],
        [239, 812, 40],
        [715, 1197, 43],
        [537, 1163, 60],
        [940, 1182, 46],
      ],
    },
    {
      name: 'Cinder Basin',
      role: 'Sabotage',
      biome: 'ash',
      pools: [
        [1020, 390, 150, 104],
        [1114, 313, 86, 69],
        [1037, 887, 161, 116],
      ],
      goal: 'raid',
      objective: 'Destroy both factories',
      brief:
        'Strike west through the basalt cuts. The Pact has two vehicle factories. Split your forces or destroy them one at a time before their armor overwhelms you.',
      victory: 'Both assembly lines are down. Only the Pact command post remains.',
      offset: -120,
      reverse: true,
      cash: 1450,
      first: 34,
      interval: 35,
      wave: 2,
      skirmish: { first: 49, interval: 37, wave: 2 },
      enemy: ['tank', 'gun', 'scout', 'tank', 'tank'],
      focus: 'factory',
      ore: [
        [128, 908],
        [391, 1180],
        [698, 164],
        [854, 730],
      ],
      woods: [
        [69, 511, 44],
        [290, 247, 55],
        [130, 1125, 66],
        [582, 1139, 46],
        [894, 615, 40],
        [812, 72, 67],
        [667, 949, 44],
        [311, 70, 54],
      ],
      stone: [
        [36, 121, 119],
        [148, 211, 67],
        [208, 316, 54],
        [278, 390, 65],
        [330, 428, 39],
        [447, 58, 65],
        [865, 300, 64],
        [946, 350, 55],
        [982, 460, 55],
        [1003, 536, 44],
        [884, 481, 31],
        [810, 1032, 83],
        [755, 1122, 71],
        [665, 1201, 85],
        [221, 1241, 94],
        [65, 778, 34],
        [355, 1071, 34],
        [795, 840, 39],
        [755, 885, 29],
        [63, 1048, 41],
      ],
    },
    {
      name: 'Ember Delta',
      role: 'Delta siege',
      biome: 'autumn',
      pools: [
        [967, 402, 122, 174],
        [1136, 476, 124, 114],
        [903, 852, 106, 127],
        [1082, 916, 146, 139],
        [1048, 1280, 248, 117],
      ],
      goal: 'siege',
      objective: 'Disable the shield, then destroy HQ',
      brief:
        'Two generators shield the enemy HQ. Destroy both, then finish the assault. Use the three bridges to flank their sentries. Expect mixed armor and infantry.',
      victory: 'The shield is down and the Pact has surrendered the delta. The ridge is yours.',
      offset: -242,
      cash: 1650,
      first: 32,
      interval: 33,
      wave: 3,
      skirmish: { first: 55, interval: 38, wave: 2 },
      enemy: ['rifle', 'tank', 'rocket', 'gun', 'tank', 'tank'],
      barracks: true,
      crossings: [174, 640, 1106],
      bend: 46,
      width: 66,
      ore: [
        [128, 786],
        [343, 1086],
        [741, 298],
        [769, 705],
      ],
      woods: [
        [66, 111, 104],
        [218, 74, 86],
        [375, 129, 71],
        [677, 94, 52],
        [866, 386, 62],
        [868, 469, 39],
        [879, 947, 67],
        [766, 1016, 60],
        [809, 1235, 65],
        [593, 1179, 96],
        [404, 1210, 36],
        [77, 1166, 119],
        [69, 996, 82],
        [41, 639, 51],
        [786, 833, 39],
        [671, 790, 43],
        [339, 922, 48],
      ],
      stone: [
        [71, 361, 55],
        [278, 270, 60],
        [455, 107, 45],
        [812, 450, 44],
        [857, 528, 30],
        [695, 1188, 46],
        [272, 998, 40],
        [525, 957, 44],
        [791, 948, 41],
        [878, 98, 42],
        [831, 758, 27],
      ],
    },
    // Chapter II. Keep the first six indices stable for existing medals and saves.
    {
      name: 'Pine Landing',
      role: 'Beachhead',
      biome: 'coast',
      goal: 'hq',
      convoy: true,
      objective: 'Deploy and destroy the enemy HQ',
      brief:
        'Deploy your mobile HQ with D. Build a generator, a refinery near copper and a factory. Follow the coast east and destroy the enemy HQ.',
      victory: 'The northern road is open. The Pact is moving its ore reserves into the quarry.',
      offset: -92,
      cash: 2800,
      first: 72,
      interval: 31,
      wave: 3,
      skirmish: { first: 98, interval: 43, wave: 2 },
      enemy: ['tank', 'scout', 'gun', 'tank', 'rocket'],
      barracks: true,
      ore: [
        [130, 939],
        [602, 465],
        [890, 838],
      ],
      woods: [
        [66, 334, 123],
        [228, 438, 80],
        [352, 375, 49],
        [425, 310, 77],
        [535, 220, 80],
        [579, 119, 55],
        [697, 76, 60],
        [849, 477, 72],
        [796, 593, 54],
        [947, 1145, 67],
        [389, 1219, 100],
        [101, 1176, 86],
        [451, 521, 39],
        [668, 1006, 39],
      ],
      stone: [
        [293, 297, 39],
        [790, 380, 35],
        [265, 1080, 38],
        [607, 1043, 58],
        [441, 1100, 46],
        [76, 586, 50],
      ],
    },
    {
      name: 'Red Quarry',
      role: 'Interdiction',
      biome: 'quarry',
      pools: [
        [1024, 640, 126, 79],
        [466, 1260, 161, 75],
        [1582, 20, 161, 75],
      ],
      goal: 'interdict',
      objective: 'Destroy both enemy refineries',
      brief:
        'Two refineries supply the western garrison. Strike them both. A helipad and a gunship are ready at your base. Keep aircraft away from enemy sentries.',
      victory: 'Both refineries are offline. We can reach the harbor before their tanks refuel.',
      offset: -282,
      shift: 96,
      reverse: true,
      cash: 1800,
      first: 28,
      interval: 29,
      wave: 3,
      skirmish: { first: 36, interval: 34, wave: 2 },
      air: true,
      enemy: ['scout', 'tank', 'gun', 'tank', 'scout'],
      focus: 'miner',
      ore: [
        [223, 777],
        [877, 231],
        [862, 1115],
        [672, 686],
        [127, 218],
      ],
      woods: [
        [42, 618, 68],
        [320, 450, 43],
        [515, 1029, 56],
        [899, 887, 60],
      ],
      stone: [
        [60, 92, 115],
        [224, 59, 70],
        [409, 108, 54],
        [530, 163, 42],
        [802, 341, 64],
        [870, 265, 40],
        [955, 251, 50],
        [960, 660, 59],
        [806, 789, 41],
        [720, 936, 54],
        [563, 1002, 37],
        [555, 1137, 48],
        [334, 1189, 94],
        [184, 1135, 45],
        [57, 1033, 43],
        [504, 304, 55],
        [266, 395, 56],
      ],
    },
    {
      name: 'Breakwater',
      role: 'Three relays',
      biome: 'harbor',
      goal: 'capture',
      objective: 'Hold all three relay sites',
      brief:
        'Clear the guards and hold each crossing for eight seconds with ground troops. Leave a reserve at home to stop raids on your HQ.',
      victory: 'Three relays are transmitting. A distress signal from the highlands is coming through.',
      offset: -215,
      cash: 1900,
      first: 26,
      interval: 27,
      wave: 3,
      skirmish: { first: 27, interval: 34, wave: 2 },
      barracks: true,
      focus: 'hq',
      enemy: ['rifle', 'tank', 'rocket', 'gun', 'tank'],
      crossings: [414, 1024, 1634],
      width: 134,
      relays: [
        [414, 640, 'rocket'],
        [1024, 640, 'tank'],
        [1634, 640, 'rocket'],
      ],
      ore: [
        [113, 272],
        [1080, 164],
        [1802, 359],
      ],
      woods: [
        [70, 241, 102],
        [240, 109, 86],
        [438, 309, 66],
        [756, 149, 50],
        [904, 433, 56],
        [824, 494, 35],
        [746, 840, 60],
        [790, 902, 49],
        [918, 880, 45],
        [614, 1117, 85],
        [107, 1012, 124],
        [226, 1210, 80],
      ],
      stone: [
        [80, 469, 53],
        [415, 180, 49],
        [454, 976, 44],
        [864, 1025, 42],
        [723, 961, 33],
        [571, 986, 32],
      ],
    },
    {
      name: 'Frost Line',
      role: 'Air defense',
      biome: 'airfield',
      runwayAngle: -0.265,
      goal: 'hold',
      duration: 210,
      objective: 'Protect HQ for 3:30',
      brief:
        'Hold the eastern airfield for three and a half minutes. Watch both ends of the runway. Train rocket teams, interceptors and sentries to stop gunships.',
      victory: 'The last civilians made it across the pass. The airfield is ours.',
      offset: 12,
      reverse: true,
      cash: 1900,
      first: 23,
      interval: 25,
      wave: 3,
      skirmish: { first: 23, interval: 29, wave: 3 },
      barracks: true,
      air: true,
      enemy: ['gunship', 'rocket', 'tank', 'gun', 'gunship', 'tank'],
      focus: 'hq',
      ore: [
        [130, 1041],
        [358, 243],
        [674, 510],
        [746, 1194],
      ],
      woods: [
        [124, 133, 115],
        [305, 48, 70],
        [445, 415, 56],
        [725, 96, 106],
        [851, 330, 69],
        [842, 784, 47],
        [589, 1110, 60],
        [160, 1215, 56],
        [104, 634, 70],
        [298, 524, 45],
      ],
      stone: [
        [73, 442, 112],
        [207, 388, 69],
        [327, 379, 41],
        [538, 149, 50],
        [645, 267, 87],
        [722, 320, 55],
        [837, 714, 48],
        [899, 685, 42],
        [948, 1188, 85],
        [467, 1190, 44],
      ],
    },
    {
      name: 'Dust Run',
      role: 'Timed convoy',
      biome: 'highway',
      goal: 'harvest',
      quota: 5600,
      forwardMine: { index: 5, quota: 1400 }, // Eastern deposit of the third mirrored pair.
      deadline: 270,
      objective: 'Deliver 5,600 in 4:30, including 1,400 from the marked mine',
      brief:
        'Deliver 5,600 copper in 4:30, including 1,400 from the marked mine. Clear the sentry, then select a harvester and click the marked copper.',
      victory: 'The convoy beat the dust storm. The ridge guard has the supplies for one final push.',
      offset: -264,
      cash: 1550,
      first: 21,
      interval: 23,
      wave: 3,
      skirmish: { first: 25, interval: 31, wave: 2 },
      barracks: true,
      enemy: ['scout', 'rocket', 'tank', 'gun', 'tank', 'rocket'],
      focus: 'miner',
      ore: [
        [137, 791],
        [590, 982],
        [886, 660],
        [515, 163],
      ],
      woods: [
        [212, 85, 67],
        [771, 212, 42],
        [352, 1143, 64],
        [726, 935, 45],
        [829, 717, 42],
      ],
      stone: [
        [57, 1195, 120],
        [240, 1070, 91],
        [334, 984, 54],
        [402, 937, 33],
        [465, 897, 36],
        [887, 1169, 90],
        [981, 958, 75],
        [841, 1005, 52],
        [936, 465, 89],
        [710, 311, 62],
        [168, 218, 71],
        [307, 279, 42],
        [69, 407, 33],
        [651, 1120, 33],
      ],
    },
    {
      name: 'Storm Crown',
      role: 'Final offensive',
      biome: 'citadel',
      walls: [
        [680, -16, 680, 144, 848, 248, 848, 300],
        [884, 524, 884, 574, 964, 574, 1084, 706, 1164, 706, 1164, 756],
        [1200, 980, 1200, 1032, 1368, 1136, 1368, 1296],
      ],
      goal: 'stronghold',
      objective: 'Take both relays, then destroy HQ',
      brief:
        'Clear the relay guards. Send one or two ground units into each ring to avoid airstrikes. Once the shield drops, destroy the enemy HQ.',
      victory: 'The Pact has withdrawn. Every crossing from Pine Landing to Storm Crown is in your hands.',
      offset: -111,
      cash: 2200,
      first: 18,
      interval: 21,
      wave: 4,
      skirmish: { first: 37, interval: 32, wave: 3 },
      barracks: true,
      air: true,
      enemy: ['tank', 'rocket', 'gunship', 'gun', 'tank', 'rocket'],
      focus: 'factory',
      relays: [
        [746, 412, 'tank', 'rocket'],
        [1302, 868, 'tank', 'rocket'],
      ],
      ore: [
        [126, 922],
        [337, 129],
        [632, 1144],
        [810, 730],
      ],
      woods: [
        [35, 245, 132],
        [239, 339, 74],
        [391, 382, 54],
        [544, 217, 76],
        [732, 82, 74],
        [893, 172, 51],
        [908, 545, 67],
        [622, 1003, 55],
        [379, 1179, 78],
        [125, 1148, 81],
        [78, 589, 55],
        [464, 479, 62],
      ],
      stone: [
        [122, 79, 53],
        [186, 139, 52],
        [397, 228, 55],
        [638, 85, 55],
        [863, 1126, 55],
        [760, 1079, 64],
        [901, 1092, 49],
        [157, 1037, 44],
        [848, 586, 48],
      ],
    },
  ];
  function pairs(list) {
    return list.flatMap(([x, y, r]) => [
      { x, y, r },
      { ...mirror({ x, y }), r },
    ]);
  }
  // Signed distance from the edge lets art, navigation and construction share one outline.
  function shoreline(m, channel) {
    if (m.biome === 'coast') {
      const coast = Float32Array.from(
        { length: W + 1 },
        (_, x) =>
          161 +
          72 * Math.cos(x * 0.006) +
          27 * Math.sin(x * 0.013) +
          159 * Math.exp(-(((x - 870) / 320) ** 2))
      );
      return (x, y) => y - coast[Math.max(0, Math.min(W, Math.round(x)))];
    }
    if (!m.pools) return channel;
    return (x, y) => {
      let d = channel(x, y);
      for (const [cx, cy, rx, ry] of m.pools) {
        const u = (x - cx) / rx,
          v = (y - cy) / ry;
        d = Math.min(d, (Math.sqrt(u * u + v * v) - 1) * Math.min(rx, ry));
      }
      return d;
    };
  }
  function makeMap(m, id, terrainVersion = 2) {
    const crossings = id === 0 ? bridges : m.crossings || [];
    const horizontal = m.biome === 'harbor';
    const center = horizontal
      ? () => H / 2
      : id === 0
        ? river
        : crossings.length
          ? (y) => W / 2 + m.bend * Math.cos((y * Math.PI) / H) + 21 * Math.sin((y * 4 * Math.PI) / H)
          : () => -1000;
    const width =
      id === 0 ? shore : (y) => (m.width || 0) + 6 * Math.sin(y * 0.024) + 4 * Math.cos(y * 0.034);
    const channel = !crossings.length
      ? () => Infinity
      : horizontal
        ? (x, y) => Math.abs(y - center(x)) - width(x)
        : (x, y) => Math.abs(x - center(y)) - width(y);
    const bank = shoreline(m, channel);
    const water = (x, y, pad = 0) => bank(x, y) < pad;
    const onBridge = (x, y, pad = 0) =>
      horizontal
        ? Math.abs(y - H / 2) <= 184 && crossings.some((b) => Math.abs(x - b) <= 52 - pad)
        : crossings.some((b) => Math.abs(y - b) <= 52 - pad && Math.abs(x - center(b)) <= 150);
    const sites = (m.relays || []).map(([x, y]) => ({ x, y }));
    const deposits = id === 0 ? ore : pairs(m.ore);
    const outpost = horizontal
      ? [
          ['hq', 465, 156],
          ['factory', 660, 202],
          ['refinery', 273, 245],
          ['tower', 804, 352],
          ['miner', 225, 357],
          ['tank', 455, 335],
          ['tank', 518, 373],
          ['tank', 562, 321],
          ['barracks', 857, 150],
          ['rifle', 707, 349],
        ]
      : [
          ['hq', 276, 795],
          ['factory', 533, 702],
          ['refinery', 404, 1016],
          ['tower', 725, 832],
          ['miner', 266, 1048],
          ['tank', 540, 860],
          ['tank', 607, 892],
          ['tank', 555, 942],
        ];
    if (m.barracks && !horizontal) outpost.push(['barracks', 172, 954]);
    const spawns = [];
    for (let team = 0; team < 2; team++) {
      const east = !!team !== !!m.reverse;
      const own = [...outpost];
      if (!team && horizontal) own.push(['scout', 612, 409], ['scout', 366, 408]);
      else if (!team) own.push(['scout', 620, 823], ['scout', 666, 931]);
      if (m.barracks && !horizontal) own.push(['rifle', 463, 855]);
      if (team && m.goal === 'raid')
        own.push(['factory', 570, 402], ['power', 396, 610], ['depot', 185, 565]);
      if (team && m.goal === 'siege')
        own.push(['power', 644, 505], ['power', 609, 1150], ['tower', 724, 1059], ['depot', 363, 612]);
      if (team && m.goal === 'interdict') own.push(['refinery', 369, 496], ['power', 568, 524]);
      if (m.air) {
        own.push(['pad', 377, 623], ['power', 207, 636]);
        if (!team || m.goal !== 'interdict') own.push(['gunship', 398, 681]);
      }
      if (team && m.goal === 'stronghold') own.push(['tower', 574, 1060], ['depot', 603, 541]);
      if (!team && m.goal === 'hold') own.push(['tower', 680, 671]);
      for (const [type, x, y] of own) {
        const pos = { x: x + (m.shift || 0), y: horizontal ? y : y + m.offset };
        spawns.push({ team, type, ...(east ? mirror(pos) : pos) });
      }
    }
    // Use overlapping footprints along each wall, just like rocks on the outdoor maps.
    const walls = m.walls || [];
    const masonry = [];
    for (const wall of walls) {
      for (let i = 2; i < wall.length; i += 2) {
        const x = wall[i - 2],
          y = wall[i - 1],
          dx = wall[i] - x,
          dy = wall[i + 1] - y;
        const steps = Math.ceil(Math.hypot(dx, dy) / 16);
        for (let j = 0; j <= steps; j++)
          masonry.push({ x: x + (dx * j) / steps, y: y + (dy * j) / steps, r: 27 });
      }
    }
    const terrain = (list) =>
      pairs(list).filter(
        (g) =>
          !water(g.x, g.y, g.r + 13) &&
          (m.runwayAngle == null ||
            Math.abs((g.x - W / 2) * Math.cos(m.runwayAngle) + (g.y - H / 2) * Math.sin(m.runwayAngle)) >
              g.r + 98) &&
          !masonry.some((o) => Math.hypot(o.x - g.x, o.y - g.y) < g.r + 36) &&
          !sites.some((o) => Math.hypot(o.x - g.x, o.y - g.y) < g.r + 95) &&
          !deposits.some((o) => Math.hypot(o.x - g.x, o.y - g.y) < g.r + 65) &&
          !spawns.some(
            (s) =>
              Math.hypot(s.x - g.x, s.y - g.y) <
              g.r + (['hq', 'factory', 'refinery'].includes(s.type) ? 83 : 48)
          )
      );
    return {
      id,
      terrainVersion,
      biome: m.biome,
      offset: m.offset,
      shift: m.shift || 0,
      reverse: m.reverse,
      spawns,
      sites,
      pools: m.pools || [],
      runwayAngle: m.runwayAngle,
      walls,
      masonry,
      ore: deposits,
      river: center,
      shore: width,
      bridges: crossings,
      horizontal,
      bank,
      water,
      onBridge,
      groves: id === 0 ? groves : terrain(m.woods),
      rocks: id === 0 ? rocks : terrain(m.stone),
    };
  }
  const navy = typeof module !== 'undefined' ? require('./navy.js') : root.Navy;
  const maps = missions.map((m, id) => makeMap(m, id));
  for (const m of navy.missions) {
    maps.push(navy.makeMap(m, missions.length));
    missions.push(m);
  }
  // Old checkpoints contain positions and in-flight paths on the original terrain.
  function originalBattlefield(id) {
    const previous = {
      2: {
        ore: [
          [123, 1054],
          [635, 448],
          [415, 193],
          [750, 1182],
        ],
      },
      3: {
        offset: -330,
        crossings: [252, 1028],
        bend: -106,
        width: 54,
        ore: [
          [128, 698],
          [355, 1055],
          [734, 130],
          [892, 737],
        ],
      },
      5: {
        ore: [
          [128, 786],
          [343, 1086],
          [741, 298],
          [878, 796],
        ],
      },
      6: {
        biome: 'pine',
        crossings: [248, 785],
        bend: -78,
        width: 86,
        brief:
          'Deploy your mobile HQ with D. Build a generator, a refinery near copper and a factory. Cross either bridge and destroy the enemy HQ.',
        ore: [
          [130, 939],
          [652, 376],
          [255, 145],
          [828, 1070],
        ],
      },
      7: {
        biome: 'ash',
        offset: -153,
        ore: [
          [136, 885],
          [650, 256],
          [761, 1140],
          [918, 505],
        ],
      },
      8: {
        biome: 'marsh',
        crossings: [204, 640, 1076],
        bend: 0,
        width: 70,
        relays: [
          [1043, 204],
          [1024, 640],
          [1005, 1076],
        ],
        ore: [
          [120, 812],
          [393, 1139],
          [747, 372],
          [556, 108],
        ],
      },
      9: {
        biome: 'snow',
        runwayAngle: null,
        crossings: [465, 974],
        bend: 89,
        width: 93,
        brief:
          'Defend the eastern pass for three and a half minutes. Gunships can cross the gorge anywhere. Train rocket teams, interceptors and sentries to stop them.',
      },
      10: { biome: 'dunes' },
      11: { biome: 'autumn', crossings: [390, 895], bend: -47, width: 87 },
    };
    const mission = { ...missions[id], shift: 0, pools: null, walls: null, ...previous[id] };
    return { mission, map: makeMap(mission, id, 1) };
  }
  const api = { missions, maps, mirror, originalBattlefield };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Campaign = api;
})(globalThis);
