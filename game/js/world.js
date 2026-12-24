// Emberfall Wilds — world.js : terrain, roads, props, collectibles, region logic.
(function () {
  'use strict';
  var W = EW.WORLD;

  // Region lookup by position. Priority order carves the map into five readable lands.
  EW.regionAt = function (x, y) {
    if (y > 1920) return EW.regionById('coast');
    if (y < 640 && x > 1750) return EW.regionById('frost');
    if (x > 2350 && y >= 640) return EW.regionById('peaks');
    if (x < 1180) return EW.regionById('mistwood');
    if (y < 640) return EW.regionById('mistwood');
    return EW.regionById('village');
  };

  // Roads connect village to every beacon; distance to a road segment paints dirt.
  EW.ROADS = [
    [1700, 1320, 1700, 1120], [1700, 1250, 620, 900], [1600, 1450, 980, 2050],
    [1850, 1250, 2820, 1100], [1900, 1100, 2380, 360], [620, 900, 980, 2050],
    [2820, 1100, 2380, 360]
  ];
  function segDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1;
    var t = EW.clamp(((px - x1) * dx + (py - y1) * dy) / L, 0, 1);
    return EW.dist(px, py, x1 + dx * t, y1 + dy * t);
  }
  EW.roadDist = function (x, y) {
    var m = 1e9;
    for (var i = 0; i < EW.ROADS.length; i++) {
      var r = EW.ROADS[i], d = segDist(x, y, r[0], r[1], r[2], r[3]);
      if (d < m) m = d;
    }
    return m;
  };

  // Tile kind at a world point: drives colour, movement (ice slide, lava, water) and fishing.
  EW.tileAt = function (x, y, tide) {
    var reg = EW.regionAt(x, y), n = EW.hash2(Math.floor(x / 40), Math.floor(y / 40));
    if (EW.roadDist(x, y) < 34) return 'road';
    if (reg.id === 'coast') {
      var shore = 2330 + Math.sin(x * 0.004) * 70 + (tide || 0) * 46;
      if (y > shore) return 'water';
      if (y > shore - 150) return 'sand';
      return n < 0.12 ? 'sand' : 'grass';
    }
    if (reg.id === 'frost') {
      if (EW.dist(x, y, 2380, 520) < 300 && n > 0.25) return 'ice';
      return n < 0.08 ? 'ice' : 'snow';
    }
    if (reg.id === 'peaks') {
      if (n > 0.965) return 'lava';
      if (n < 0.1) return 'rock';
      return 'ash';
    }
    if (reg.id === 'mistwood') {
      if (EW.dist(x, y, 480, 1420) < 150) return 'water';
      return n < 0.14 ? 'moss' : 'grass';
    }
    if (EW.dist(x, y, 2050, 1580) < 120) return 'water'; // village pond
    return n < 0.1 ? 'flowers' : 'grass';
  };

  EW.buildWorld = function (seed) {
    var rnd = EW.rng(seed * 7919 + 13), props = [], i, x, y, reg;
    // Houses ring the village square; each has a roof colour and a lit window.
    var roofs = ['#b8543f', '#8a5aa0', '#3f7a8c', '#c98a3c', '#7a9a4a', '#a04a6a'];
    var houseAt = [[1520, 1150], [1880, 1160], [1480, 1360], [1920, 1400], [1580, 1560], [1840, 1580],
                   [1400, 1240], [2000, 1260], [1660, 1620], [2050, 1480], [1360, 1480], [1960, 1080]];
    for (i = 0; i < houseAt.length; i++)
      props.push({ kind: 'house', x: houseAt[i][0], y: houseAt[i][1], w: 92, h: 74, roof: roofs[i % roofs.length], solid: 34 });
    // Market stalls + quest board + campfires (save / cook points).
    props.push({ kind: 'stall', x: 1780, y: 1240, solid: 22 });
    props.push({ kind: 'stall', x: 1630, y: 1330, solid: 22 });
    props.push({ kind: 'board', x: 1700, y: 1400, solid: 14 });
    EW.CAMPFIRES = [
      { x: 1700, y: 1470, region: 'village' }, { x: 700, y: 1010, region: 'mistwood' },
      { x: 900, y: 2120, region: 'coast' }, { x: 2720, y: 1260, region: 'peaks' },
      { x: 2300, y: 440, region: 'frost' }
    ];
    // Shipwreck on the coast, hidden cave mouth in Frostmere, fishing pier.
    props.push({ kind: 'wreck', x: 640, y: 2260, solid: 46 });
    props.push({ kind: 'cave', x: 2720, y: 240, solid: 30 });
    props.push({ kind: 'pier', x: 860, y: 2160, solid: 0 });
    // Vegetation / rocks scattered by region, kept off roads and beacons.
    for (i = 0; i < 640; i++) {
      x = 60 + rnd() * (W.w - 120); y = 60 + rnd() * (W.h - 120);
      reg = EW.regionAt(x, y);
      if (EW.roadDist(x, y) < 70) continue;
      var nearBeacon = false;
      for (var b = 0; b < EW.REGIONS.length; b++)
        if (EW.dist(x, y, EW.REGIONS[b].beacon.x, EW.REGIONS[b].beacon.y) < 130) nearBeacon = true;
      if (nearBeacon) continue;
      if (EW.dist(x, y, 1700, 1320) < 300) continue; // keep the village square readable
      var nearFire = false;
      for (var cf = 0; cf < EW.CAMPFIRES.length; cf++)
        if (EW.dist(x, y, EW.CAMPFIRES[cf].x, EW.CAMPFIRES[cf].y) < 110) nearFire = true;
      if (nearFire) continue;
      var t = EW.tileAt(x, y, 0);
      if (t === 'water' || t === 'lava' || t === 'road') continue;
      var roll = rnd();
      if (reg.id === 'mistwood' || reg.id === 'village') {
        if (roll < (reg.id === 'village' ? 0.42 : 0.72)) props.push({ kind: reg.id === 'mistwood' ? 'pinetree' : 'tree', x: x, y: y, s: 0.8 + rnd() * 0.7, solid: 10 });
        else if (roll < 0.86) props.push({ kind: 'bush', x: x, y: y, s: 0.7 + rnd() * 0.6, solid: 0 });
        else props.push({ kind: 'rock', x: x, y: y, s: 0.6 + rnd() * 0.8, solid: 12 });
      } else if (reg.id === 'frost') {
        if (roll < 0.45) props.push({ kind: 'snowpine', x: x, y: y, s: 0.8 + rnd() * 0.7, solid: 10 });
        else if (roll < 0.7) props.push({ kind: 'icerock', x: x, y: y, s: 0.7 + rnd() * 0.9, solid: 14 });
        else props.push({ kind: 'snowman', x: x, y: y, s: 1, solid: 10 });
      } else if (reg.id === 'peaks') {
        if (roll < 0.55) props.push({ kind: 'rock', x: x, y: y, s: 0.9 + rnd() * 1.2, solid: 16 });
        else if (roll < 0.75) props.push({ kind: 'deadtree', x: x, y: y, s: 0.9 + rnd() * 0.6, solid: 8 });
        else props.push({ kind: 'crystal', x: x, y: y, s: 0.7 + rnd() * 0.7, solid: 8 });
      } else { // coast
        if (roll < 0.4) props.push({ kind: 'palm', x: x, y: y, s: 0.9 + rnd() * 0.6, solid: 9 });
        else if (roll < 0.65) props.push({ kind: 'rock', x: x, y: y, s: 0.6 + rnd() * 0.9, solid: 12 });
        else props.push({ kind: 'shell', x: x, y: y, s: 1, solid: 0 });
      }
    }
    // Lantern posts along roads — the warden's breadcrumbs.
    for (i = 0; i < EW.ROADS.length; i++) {
      var r = EW.ROADS[i], steps = Math.floor(EW.dist(r[0], r[1], r[2], r[3]) / 260);
      for (var s2 = 1; s2 < steps; s2++) {
        var t2 = s2 / steps;
        props.push({ kind: 'lamp', x: r[0] + (r[2] - r[0]) * t2 + 44, y: r[1] + (r[3] - r[1]) * t2, solid: 6 });
      }
    }
    props.sort(function (a, b2) { return a.y - b2.y; });

    // Collectibles: exactly 30 star shards, 12 lore pages, plus quest nodes.
    var shards = [], lore = [], herbs = [], ores = [], fireflies = [];
    var shardSpots = [
      [1700, 1030], [1500, 1300], [1950, 1350], [2050, 1560], [1350, 1150], [620, 720],
      [420, 950], [820, 1250], [480, 1420], [950, 700], [300, 700], [980, 1930],
      [640, 2180], [1300, 2280], [420, 2080], [1560, 2150], [2820, 940], [2620, 1120],
      [3050, 1350], [2750, 1550], [3150, 900], [2380, 210], [2120, 360], [2720, 260],
      [2960, 480], [2050, 180], [1100, 480], [900, 1620], [2300, 1750], [1700, 820]
    ];
    for (i = 0; i < shardSpots.length; i++) shards.push({ x: shardSpots[i][0], y: shardSpots[i][1], got: false });
    var loreSpots = [[1460, 1120], [700, 900], [520, 1180], [900, 1980], [700, 2300], [1250, 2100],
                     [2700, 1180], [2950, 1180], [2600, 1450], [2250, 300], [2550, 480], [1850, 1200]];
    for (i = 0; i < loreSpots.length; i++) lore.push({ x: loreSpots[i][0], y: loreSpots[i][1], got: false, n: i + 1 });
    for (i = 0; i < 14; i++) herbs.push({ x: 380 + rnd() * 700, y: 700 + rnd() * 800, got: false });
    for (i = 0; i < 12; i++) ores.push({ x: 2500 + rnd() * 700, y: 800 + rnd() * 800, got: false });
    for (i = 0; i < 16; i++) fireflies.push({ x: 350 + rnd() * 800, y: 650 + rnd() * 900, got: false, ph: rnd() * 6.28 });

    // Landmarks for the full map.
    var landmarks = [
      { name: 'Quest Board', x: 1700, y: 1400 }, { name: 'Bram’s Shop', x: 1810, y: 1300 },
      { name: 'Campfire', x: 1700, y: 1470 }, { name: 'Sunken Wreck', x: 640, y: 2260 },
      { name: 'Fishing Pier', x: 860, y: 2160 }, { name: 'Hidden Cave', x: 2720, y: 240 },
      { name: 'Aurora Fields', x: 2200, y: 380 }, { name: 'Ember Cliffs', x: 2900, y: 1250 },
      { name: 'Firefly Hollow', x: 620, y: 980 }
    ];
    return { props: props, shards: shards, lore: lore, herbs: herbs, ores: ores,
             fireflies: fireflies, landmarks: landmarks };
  };

  // Solid collision: circle vs prop circles + world bounds + deep water.
  EW.collides = function (state, x, y, r) {
    if (x < 40 + r || y < 40 + r || x > W.w - 40 - r || y > W.h - 40 - r) return true;
    var props = state.world.props;
    for (var i = 0; i < props.length; i++) {
      var p = props[i];
      if (!p.solid) continue;
      if (Math.abs(p.x - x) > 90 || Math.abs(p.y - y) > 90) continue;
      if (EW.dist(x, y, p.x, p.y) < p.solid + r * 0.7) return true;
    }
    return false;
  };
})();
