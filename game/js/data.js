// Emberfall Wilds — data.js : every countable thing in the title lives here.
// 5 regions, 24 quests, 18 creatures, 12 skills, 3 endings. Autotest asserts these.
var EW = window.EW = window.EW || {};
(function () {
  'use strict';
  EW.WORLD = { w: 3400, h: 2600, tile: 40 };
  EW.TITLE = 'Emberfall Wilds — 5 regions, 24 quests, 18 creatures, 12 skills, 3 endings';

  // Beacon positions double as region hearts and fast-travel nodes.
  EW.REGIONS = [
    { id: 'village', name: 'Lantern Village', sub: 'Hearth of the Wardens', x: 1700, y: 1320, beacon: { x: 1700, y: 1120 },
      weather: 'Clear dusk', icon: '☀', ground: ['#5d8a4a', '#679653', '#548044', '#6f9e58'], accent: '#ffb84d',
      desc: 'NPCs, shop, quest board and a campfire that saves your journey.' },
    { id: 'mistwood', name: 'Mistwood', sub: 'Where the fog hunts back', x: 620, y: 980, beacon: { x: 620, y: 820 },
      weather: 'Thick fog', icon: '≋', ground: ['#3d5c46', '#44664e', '#37523f', '#4a6e53'], accent: '#9fe8c0',
      desc: 'Fireflies, ambush beasts and trees that lean the wrong way.' },
    { id: 'coast', name: 'Sunken Coast', sub: 'Tide, wreck and silver fish', x: 980, y: 2180, beacon: { x: 980, y: 2020 },
      weather: 'Sea breeze', icon: '≈', ground: ['#c9b078', '#d4ba82', '#bfa56c', '#dec48e'], accent: '#5ec8d8',
      desc: 'A drowned ship, a moving tide line and the best fishing in the Wilds.' },
    { id: 'peaks', name: 'Ember Peaks', sub: 'Stone that remembers fire', x: 2820, y: 1220, beacon: { x: 2820, y: 1040 },
      weather: 'Ash fall', icon: '✦', ground: ['#6b5548', '#755e4f', '#604a3e', '#7d6756'], accent: '#ff7a3c',
      desc: 'Lava cracks breathe underfoot; ember ore glows in the cliff walls.' },
    { id: 'frost', name: 'Frostmere', sub: 'Aurora over black ice', x: 2380, y: 380, beacon: { x: 2380, y: 300 },
      weather: 'Snowfall', icon: '❄', ground: ['#cfdde8', '#dbe7f0', '#c2d2df', '#e6eff6'], accent: '#8fd0ff',
      desc: 'Sliding ice, aurora ribbons and a cave the maps refuse to draw.' }
  ];
  EW.regionById = function (id) { for (var i = 0; i < EW.REGIONS.length; i++) if (EW.REGIONS[i].id === id) return EW.REGIONS[i]; return EW.REGIONS[0]; };

  // 18 creature types. ai: patrol | chase | ranged | pack | flee | boss
  EW.CREATURES = [
    { id: 'mistwolf', name: 'Mist Wolf', hp: 42, dmg: 8, speed: 118, xp: 22, gold: 6, ai: 'pack', region: 'mistwood', color: '#8fa3b8', dark: '#5d7186', r: 17, desc: 'Hunts in threes; the fog is its fourth.' },
    { id: 'fogimp', name: 'Fog Imp', hp: 28, dmg: 6, speed: 96, xp: 16, gold: 9, ai: 'ranged', region: 'mistwood', color: '#a8d8b9', dark: '#5f9473', r: 14, desc: 'Throws condensed mist that stings like nettles.' },
    { id: 'thornboar', name: 'Thorn Boar', hp: 70, dmg: 12, speed: 104, xp: 30, gold: 8, ai: 'chase', region: 'mistwood', color: '#7a5c44', dark: '#523d2c', r: 20, desc: 'Charges first, apologises never.' },
    { id: 'lanternmoth', name: 'Lantern Moth', hp: 18, dmg: 3, speed: 82, xp: 10, gold: 4, ai: 'flee', region: 'village', color: '#ffd98a', dark: '#c79a3f', r: 12, desc: 'Drinks lamplight; harmless, mostly.' },
    { id: 'fieldhare', name: 'Dusk Hare', hp: 16, dmg: 2, speed: 150, xp: 8, gold: 3, ai: 'flee', region: 'village', color: '#c9b8a3', dark: '#97826b', r: 12, desc: 'Faster than your regrets.' },
    { id: 'brinecrab', name: 'Brine Crab', hp: 55, dmg: 10, speed: 62, xp: 26, gold: 14, ai: 'patrol', region: 'coast', color: '#e07a52', dark: '#a84f31', r: 19, desc: 'Sideways, armoured, extremely territorial.' },
    { id: 'tidewraith', name: 'Tide Wraith', hp: 64, dmg: 13, speed: 88, xp: 38, gold: 18, ai: 'ranged', region: 'coast', color: '#7fd4e0', dark: '#3f8b99', r: 17, desc: 'A drowned sailor who never got the message.' },
    { id: 'gullfiend', name: 'Gull Fiend', hp: 30, dmg: 7, speed: 132, xp: 18, gold: 7, ai: 'chase', region: 'coast', color: '#eef2f4', dark: '#9fb2ba', r: 14, desc: 'Steals chips, then dignity.' },
    { id: 'emberhound', name: 'Ember Hound', hp: 78, dmg: 15, speed: 126, xp: 44, gold: 16, ai: 'pack', region: 'peaks', color: '#ff8a4d', dark: '#b34a1e', r: 19, desc: 'Its pawprints smoulder for an hour.' },
    { id: 'ashgolem', name: 'Ash Golem', hp: 150, dmg: 20, speed: 52, xp: 70, gold: 30, ai: 'patrol', region: 'peaks', color: '#8a7a6e', dark: '#574a40', r: 26, desc: 'Slow as geology, hits like it too.' },
    { id: 'cindersprite', name: 'Cinder Sprite', hp: 34, dmg: 11, speed: 108, xp: 32, gold: 15, ai: 'ranged', region: 'peaks', color: '#ffb03a', dark: '#c46a14', r: 14, desc: 'A spark with opinions.' },
    { id: 'frostfox', name: 'Frost Fox', hp: 48, dmg: 11, speed: 142, xp: 36, gold: 17, ai: 'chase', region: 'frost', color: '#e8f2fa', dark: '#9db9cc', r: 16, desc: 'Nine tails in legend, one very cold bite in fact.' },
    { id: 'icewight', name: 'Ice Wight', hp: 92, dmg: 16, speed: 76, xp: 54, gold: 24, ai: 'ranged', region: 'frost', color: '#a9d6f2', dark: '#5d8fb5', r: 19, desc: 'It remembers being warm and resents you for it.' },
    { id: 'snowowl', name: 'Aurora Owl', hp: 26, dmg: 5, speed: 120, xp: 20, gold: 10, ai: 'flee', region: 'frost', color: '#d9e6f5', dark: '#7d97b5', r: 13, desc: 'Feathers shimmer green under the aurora.' },
    { id: 'miststag', name: 'Mist Stag', hp: 110, dmg: 17, speed: 112, xp: 66, gold: 28, ai: 'chase', region: 'mistwood', color: '#b9c9b0', dark: '#71856a', r: 23, desc: 'Antlers of woven fog; guardian of the deep wood.' },
    { id: 'wreckknight', name: 'Wreck Knight', hp: 170, dmg: 21, speed: 68, xp: 90, gold: 45, ai: 'patrol', region: 'coast', color: '#6e7f8c', dark: '#3e4c57', r: 24, desc: 'Still guarding a cargo of nothing.' },
    { id: 'peakdrake', name: 'Peak Drake', hp: 210, dmg: 24, speed: 98, xp: 120, gold: 60, ai: 'chase', region: 'peaks', color: '#c94f3d', dark: '#7e2b1f', r: 28, desc: 'Small for a dragon. Large for your problem.' },
    { id: 'mistking', name: 'The Mist King', hp: 520, dmg: 26, speed: 86, xp: 400, gold: 300, ai: 'boss', region: 'frost', color: '#cfd8e6', dark: '#6d7f9c', r: 36, desc: 'He ate the dawn and asked for seconds.' }
  ];
  EW.creatureById = function (id) { for (var i = 0; i < EW.CREATURES.length; i++) if (EW.CREATURES[i].id === id) return EW.CREATURES[i]; return EW.CREATURES[0]; };

  // 12 talent skills, 3 branches. cost = talent points; tier gates by points spent in branch.
  EW.SKILLS = [
    { id: 'sword1', branch: 'Sword', name: 'Keen Edge', desc: '+15% sword damage', icon: '⚔' },
    { id: 'sword2', branch: 'Sword', name: 'Combo Flow', desc: '3rd combo hit +60% & wider', icon: '🌀' },
    { id: 'sword3', branch: 'Sword', name: 'Executioner', desc: '+40% vs foes below 30% HP', icon: '✂' },
    { id: 'sword4', branch: 'Sword', name: 'Blade Storm', desc: 'Dash Slash leaves a cutting wake', icon: '🌪' },
    { id: 'bow1', branch: 'Bow', name: 'Steady Hand', desc: '+20% bow damage', icon: '🏹' },
    { id: 'bow2', branch: 'Bow', name: 'Swift Nock', desc: 'Bow fires 35% faster', icon: '➶' },
    { id: 'bow3', branch: 'Bow', name: 'Piercing Shot', desc: 'Arrows pierce every foe', icon: '➹' },
    { id: 'bow4', branch: 'Bow', name: 'Starfall Volley', desc: 'Every 5th arrow splits in three', icon: '✦' },
    { id: 'lamp1', branch: 'Lantern', name: 'Bright Wick', desc: 'Lantern glow +45%, fog thins', icon: '🏮' },
    { id: 'lamp2', branch: 'Lantern', name: 'Warm Heart', desc: 'Heal skill +60%, potions +50%', icon: '❤' },
    { id: 'lamp3', branch: 'Lantern', name: 'Ember Ring+', desc: 'Fire Ring +50% radius & damage', icon: '🔥' },
    { id: 'lamp4', branch: 'Lantern', name: 'Dawnbearer', desc: 'Beacons grant +20 max HP each', icon: '☀' }
  ];

  // Equipment: 3 slots x 3 tiers.
  EW.EQUIPMENT = [
    { slot: 'weapon', tier: 1, name: 'Warden Shortsword', stat: 10, price: 0, icon: '🗡' },
    { slot: 'weapon', tier: 2, name: 'Emberbrand Blade', stat: 18, price: 220, icon: '⚔' },
    { slot: 'weapon', tier: 3, name: 'Dawnforged Greatblade', stat: 29, price: 560, icon: '🌅' },
    { slot: 'armor', tier: 1, name: 'Travel Leathers', stat: 3, price: 0, icon: '🧥' },
    { slot: 'armor', tier: 2, name: 'Mistweave Coat', stat: 7, price: 200, icon: '🥼' },
    { slot: 'armor', tier: 3, name: 'Aurora Plate', stat: 12, price: 520, icon: '🛡' },
    { slot: 'core', tier: 1, name: 'Candle Core', stat: 1, price: 0, icon: '🕯' },
    { slot: 'core', tier: 2, name: 'Firefly Core', stat: 2, price: 180, icon: '✨' },
    { slot: 'core', tier: 3, name: 'Starheart Core', stat: 4, price: 480, icon: '💫' }
  ];
  EW.equipOf = function (slot, tier) {
    for (var i = 0; i < EW.EQUIPMENT.length; i++) if (EW.EQUIPMENT[i].slot === slot && EW.EQUIPMENT[i].tier === tier) return EW.EQUIPMENT[i];
    return EW.EQUIPMENT[0];
  };

  EW.NPCS = [
    { id: 'elder', name: 'Elder Maren', role: 'Quest giver', x: 1620, y: 1240, color: '#c95f7a', line: 'Five beacons, warden. Light them, and the mist must knock before entering.' },
    { id: 'smith', name: 'Bram the Smith', role: 'Shopkeeper', x: 1810, y: 1300, color: '#e08a3c', line: 'Steel, plate and lantern cores. Coin first, compliments after.' },
    { id: 'cook', name: 'Pell the Cook', role: 'Cooking', x: 1560, y: 1420, color: '#7ab648', line: 'Bring me fish or herbs and I will make the road taste shorter.' },
    { id: 'fisher', name: 'Old Sanna', role: 'Fishing contest', x: 860, y: 2050, color: '#4d9db8', line: 'Silverfin run at dusk. Beat three and the coast respects you.' },
    { id: 'herbalist', name: 'Wren', role: 'Herbalist', x: 760, y: 1120, color: '#69b87a', line: 'Mistwood herbs glow faintly. So do the things that guard them.' },
    { id: 'miner', name: 'Karg', role: 'Miner', x: 2660, y: 1330, color: '#b85c4d', line: 'Ember ore, warden. Chip it where the cliff sweats light.' },
    { id: 'child', name: 'Little Lio', role: 'Lost & found', x: 1760, y: 1470, color: '#f2c14e', line: 'I lost my kite near the coast. It had a star on it. Please?' },
    { id: 'bard', name: 'Fen the Bard', role: 'Lore keeper', x: 1460, y: 1180, color: '#9a6fc9', line: 'Twelve lore pages, scattered like a torn song. Sing them home.' }
  ];

  // 24 quests: 6 main, 12 side, 6 collection. kind drives the progress hook in game.js.
  // target: {x,y} marker; need: count for kill/collect kinds; giver: npc id ('' = board/beacon).
  function Q(id, cat, name, kind, region, x, y, need, gold, xp, giver, desc, creature) {
    return { id: id, cat: cat, name: name, kind: kind, region: region, x: x, y: y, need: need || 1,
             gold: gold, xp: xp, giver: giver || '', desc: desc, creature: creature || '' };
  }
  EW.QUESTS = [
    // --- 6 main ---
    Q('m1', 'Main', 'First Light: Lantern Village', 'beacon', 'village', 1700, 1120, 1, 60, 60, 'elder', 'Defeat the lantern guardian and relight the village beacon.'),
    Q('m2', 'Main', 'Second Light: Mistwood', 'beacon', 'mistwood', 620, 820, 1, 90, 110, 'elder', 'Solve the firefly ring, then face the Mist Stag.'),
    Q('m3', 'Main', 'Third Light: Sunken Coast', 'beacon', 'coast', 980, 2020, 1, 120, 160, 'elder', 'Raise the tide-bell, then break the Wreck Knight.'),
    Q('m4', 'Main', 'Fourth Light: Ember Peaks', 'beacon', 'peaks', 2820, 1040, 1, 160, 220, 'elder', 'Feed three ember braziers and duel the Peak Drake.'),
    Q('m5', 'Main', 'Fifth Light: Frostmere', 'beacon', 'frost', 2380, 300, 1, 220, 300, 'elder', 'Cross the sliding ice and thaw the aurora beacon.'),
    Q('m6', 'Main', 'The Mist King', 'boss', 'frost', 2380, 520, 1, 400, 500, 'elder', 'All five beacons burn. Now end the thing that ate the dawn.', 'mistking'),
    // --- 12 side ---
    Q('s1', 'Side', 'Wolves at the Fence', 'kill', 'mistwood', 900, 1150, 5, 70, 60, 'elder', 'Cull 5 Mist Wolves prowling the village fence.', 'mistwolf'),
    Q('s2', 'Side', 'A Letter for Sanna', 'deliver', 'coast', 860, 2050, 1, 50, 45, 'elder', 'Carry Elder Maren’s sealed letter to Old Sanna on the coast.'),
    Q('s3', 'Side', 'Escort Wren Home', 'escort', 'mistwood', 1500, 1300, 1, 90, 80, 'herbalist', 'Walk Wren from Mistwood back to Lantern Village. Stay close.'),
    Q('s4', 'Side', 'Clear the Crab Rocks', 'kill', 'coast', 1200, 2220, 6, 80, 70, 'fisher', 'Brine Crabs have claimed the fishing rocks. Reclaim them.', 'brinecrab'),
    Q('s5', 'Side', 'Lio’s Lost Kite', 'lost', 'coast', 640, 2240, 1, 45, 40, 'child', 'Find the star kite snagged on the Sunken Coast wreck.'),
    Q('s6', 'Side', 'Silverfin Contest', 'fish', 'coast', 860, 2050, 3, 110, 90, 'fisher', 'Catch 3 silverfin at the coast fishing spot (press E at the pier).'),
    Q('s7', 'Side', 'Herbs for the Cookpot', 'herb', 'mistwood', 700, 1080, 6, 65, 55, 'cook', 'Gather 6 glowherbs in Mistwood (E beside a glowing plant).'),
    Q('s8', 'Side', 'Ore for Bram', 'ore', 'peaks', 2700, 1180, 5, 120, 100, 'miner', 'Mine 5 ember ore from glowing cliff nodes in the Peaks.'),
    Q('s9', 'Side', 'Boar Trouble', 'kill', 'mistwood', 520, 1240, 4, 85, 75, 'herbalist', 'Thorn Boars are trampling Wren’s herb beds. Thin them out.', 'thornboar'),
    Q('s10', 'Side', 'Hounds of the Ash', 'kill', 'peaks', 2920, 1400, 5, 140, 120, 'miner', 'Ember Hounds circle Karg’s camp at night. Break the pack.', 'emberhound'),
    Q('s11', 'Side', 'Foxfire Pelts', 'kill', 'frost', 2200, 460, 4, 150, 130, 'bard', 'Frost Foxes haunt the aurora fields. Fen wants their story.', 'frostfox'),
    Q('s12', 'Side', 'Supper for the Village', 'cook', 'village', 1560, 1420, 3, 75, 65, 'cook', 'Cook 3 meals at any campfire (C near a fire) for Pell.'),
    // --- 6 collection ---
    Q('c1', 'Collection', 'Thirty Star Shards', 'shard', 'village', 1700, 1120, 30, 300, 250, 'bard', 'Star shards fell across all five regions. Gather all 30.'),
    Q('c2', 'Collection', 'The Torn Song (Lore)', 'lore', 'village', 1460, 1180, 12, 260, 220, 'bard', 'Recover 12 lore pages and let Fen sing the Wilds whole.'),
    Q('c3', 'Collection', 'Firefly Census', 'firefly', 'mistwood', 620, 980, 10, 90, 80, 'herbalist', 'Catch 10 drifting fireflies in Mistwood (walk through them).'),
    Q('c4', 'Collection', 'Beacon Tourist', 'visit', 'village', 1700, 1120, 5, 100, 90, '', 'Stand at all 5 region beacons, lit or not.'),
    Q('c5', 'Collection', 'Hidden Cave of Frostmere', 'cave', 'frost', 2720, 240, 1, 180, 160, 'bard', 'Find the cave the maps refuse to draw, east of the Frostmere beacon.'),
    Q('c6', 'Collection', 'Master of the Wilds', 'level', 'village', 1700, 1320, 10, 250, 200, 'elder', 'Reach level 10, a warden in full. (Auto-completes.)')
  ];
  EW.questById = function (id) { for (var i = 0; i < EW.QUESTS.length; i++) if (EW.QUESTS[i].id === id) return EW.QUESTS[i]; return null; };

  EW.ENDINGS = [
    { id: 'dawn', name: 'Ending I — Dawn Restored', cond: 'Light all 5 beacons and defeat the Mist King.',
      text: 'Five beacons answer one another across the dusk, and for the first time in a hundred years the sun bothers to rise. Lantern Village hangs your lantern in the square. It is never allowed to go out.' },
    { id: 'swift', name: 'Ending II — The Swift Warden', cond: 'Defeat the Mist King within 25 minutes of starting.',
      text: 'You outran the mist itself. Bards will argue about your route for decades; the beacons, still warm, simply agree you were never really in danger. (You were. Constantly.)' },
    { id: 'whole', name: 'Ending III — The Whole Song', cond: 'Finish with all 30 star shards and 12 lore pages collected.',
      text: 'Fen sings the torn song whole under a sky stitched with starlight. Every region hears its own verse. The Wilds are not just lit — they are remembered, which is stronger.' }
  ];

  EW.ACHIEVEMENTS = [
    { id: 'a1', name: 'First Flame', desc: 'Light your first beacon' },
    { id: 'a2', name: 'All Five Burning', desc: 'Light every beacon' },
    { id: 'a3', name: 'Mist Slayer', desc: 'Defeat the Mist King' },
    { id: 'a4', name: 'Sharpshooter', desc: 'Land 25 bow hits' },
    { id: 'a5', name: 'Combo Artist', desc: 'Land 10 third-hit combos' },
    { id: 'a6', name: 'Star Gatherer', desc: 'Collect 15 star shards' },
    { id: 'a7', name: 'Well Travelled', desc: 'Visit all 5 regions' },
    { id: 'a8', name: 'Rich Warden', desc: 'Hold 500 gold at once' }
  ];

  EW.SHOP = [
    { id: 'potion', name: 'Ember Potion', price: 25, icon: '🧪', desc: 'Restore 45 HP (key 4)' },
    { id: 'meal', name: 'Trail Meal', price: 15, icon: '🍲', desc: 'Restore HP + stamina over time' },
    { id: 'arrow', name: 'Bundle of Arrows', price: 12, icon: '➶', desc: '+20 arrows for the bow' }
  ];

  // Deterministic RNG so ?seed=7 screenshots compose identically every run.
  EW.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  };
  EW.hash2 = function (x, y) {
    var h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  };
  EW.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  EW.dist = function (ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); };
  EW.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  };
})();

// ---- Lore pages: the torn song Fen wants sung whole (12 pages, one per pickup) ----
EW.LORE_TEXTS = [
  'Page 1 — “When the dawn was young, five lanterns held the roads apart from the mist.”',
  'Page 2 — “The first warden trimmed her wick with a fishbone and laughed at the dark.”',
  'Page 3 — “Mistwood fireflies are not insects. They are punctuation in a sentence the forest keeps writing.”',
  'Page 4 — “The tide-bell of the Sunken Coast rings under water, for sailors who still listen.”',
  'Page 5 — “Ember Peaks were once a dragon’s kitchen. The ore is what the soup left behind.”',
  'Page 6 — “Frostmere ice remembers every footprint, including the ones that were never made.”',
  'Page 7 — “A beacon does not fight the mist. It simply refuses to agree with it.”',
  'Page 8 — “Star shards fell the night the Mist King ate the dawn. He has been picking his teeth since.”',
  'Page 9 — “Wardens cook at campfires because a warm meal is a small, portable sunrise.”',
  'Page 10 — “The aurora is the sky practising its handwriting. Frostmere is where it signs its name.”',
  'Page 11 — “If you meet yourself on the road at dusk, nod politely. It is probably the mist, learning manners.”',
  'Page 12 — “And when all five burn together, the song ends where it began: with somebody lighting a lantern.”'
];
EW.TIPS = [
  'Tip: lit beacons are fast-travel points — open the map (M) and click one.',
  'Tip: the third sword hit is a finisher. Chain clicks, do not mash and pray.',
  'Tip: blocking (hold Shift standing still) cuts damage to a quarter.',
  'Tip: ice in Frostmere slides. Steer early, brake never, enjoy the ride.',
  'Tip: campfires save, heal and cook. Fish + fire = a meal that regenerates you.',
  'Tip: night makes mist beasts bolder and farther-seeing. Your lantern pushes back.',
  'Tip: star shards (★) and lore pages (📜) show on the full map.',
  'Tip: talent points arrive every level — press T and spend them.',
  'Tip: the quest board accepts every available side quest at once.',
  'Tip: dodge roll (Space) passes through attacks unharmed.',
  'Tip: Bram sells gear tiers. A better lantern core literally widens your light.',
  'Tip: three endings wait: Dawn, Swift (under 25 minutes) and the Whole Song.'
];
EW.NPC_CHATTER = {
  elder: ['The mist knocks louder every year, warden. Answer with light.',
          'Your grandmother lit the village beacon with one match and a grudge.'],
  smith: ['Emberbrand steel sings when it cools. Yours is humming already.',
          'Armour is just a promise you wear. Keep it polished.'],
  cook: ['Silverfin, glowherb, a pinch of ash-salt. That is the whole recipe and half my heart.',
         'Nobody fights well hungry. It is the first law of the road.'],
  fisher: ['Tide goes out, tide comes in, crabs keep the change.',
           'I once caught a boot with a love letter in it. Threw both back.'],
  herbalist: ['Glowherbs hum near fireflies. Follow the hum, mind the boars.',
              'Mistwood is kind if you walk like you belong to it.'],
  miner: ['The cliff sweats light where the ore is rich. Chip gently, it bruises.',
          'Ember hounds hate the smell of cooked fish. Remember that.'],
  child: ['When I grow up I will have a lantern AND a kite. Both. At once.',
          'The bard says stars are just lanterns that got promoted.'],
  bard: ['Every region has a verse. Every warden becomes a rhyme.',
         'Sing while you walk. The mist hates being harmonised at.']
};

// ---- Cooking recipes (campfire, key C): best available recipe is cooked first ----
EW.RECIPES = [
  { id: 'stew', name: 'Silverfin Glowstew', fish: 1, herbs: 1, heal: 90, desc: 'Fish + glowherb: a portable sunrise in a bowl.' },
  { id: 'grill', name: 'Grilled Silverfin', fish: 1, herbs: 0, heal: 60, desc: 'Crisp skin, smoky heart, road-ready.' },
  { id: 'broth', name: 'Glowherb Broth', fish: 0, herbs: 1, heal: 45, desc: 'Tastes faintly of fireflies and courage.' }
];
// Sell prices at Bram's shop for gathered goods.
EW.SELL_PRICES = { ore: 18, fish: 14, herbs: 10 };
EW.CODEX_NOTES = {
  mistwolf: 'Pack hunter. Break the circle with a dodge roll, then punish the loner.',
  fogimp: 'Keeps its distance and spits mist. Close fast or answer with the bow.',
  thornboar: 'Charges in straight lines. Sidestep, combo, repeat.',
  lanternmoth: 'Harmless light-drinker. The village guardian grew fat on beacon glow.',
  fieldhare: 'Pure speed. Only the bow (or luck) catches dinner.',
  brinecrab: 'Armoured sideways menace. Heavy attacks crack the shell best.',
  tidewraith: 'Ranged ghost of the wreck. Its bolts are slow; your roll is faster.',
  gullfiend: 'Aerial thief. Fire Ring grounds a whole flock at once.',
  emberhound: 'Pack hunter of the Peaks. Smells cooked fish from a mile away.',
  ashgolem: 'Geology with fists. Kite it, never trade blows.',
  cindersprite: 'Living spark, ranged. Dash Slash closes the gap beautifully.',
  frostfox: 'Fast on ice, faster than you. Fight it on snow, not the lake.',
  icewight: 'Aurora-cold ranged wraith. Block its bolts or roll through them.',
  snowowl: 'Shy aurora bird. A lore-keeper’s favourite, a hunter’s frustration.',
  miststag: 'Guardian of Mistwood. Antlers first, questions never.',
  wreckknight: 'Guardian of the Coast. Still salutes a captain long drowned.',
  peakdrake: 'Guardian of the Peaks. Small dragon, enormous attitude.',
  mistking: 'He ate the dawn. Three phases, summoned servants, mist-bolt fans. Bring potions.'
};

// ---- Difficulty: chosen on the title screen, saved with the game ----
EW.DIFFICULTIES = [
  { id: 'story', name: 'Story', desc: 'Gentle mist. Creatures deal 65% damage, you deal +20%.',
    foeDmg: 0.65, foeHp: 0.85, playerDmg: 1.2 },
  { id: 'warden', name: 'Warden', desc: 'The intended watch. Balanced damage both ways.',
    foeDmg: 1, foeHp: 1, playerDmg: 1 },
  { id: 'nightmare', name: 'Nightmare Mist', desc: 'The fog is furious. Creatures +45% damage, +30% HP, richer gold.',
    foeDmg: 1.45, foeHp: 1.3, playerDmg: 1 }
];
EW.difficultyOf = function (state) {
  for (var i = 0; i < EW.DIFFICULTIES.length; i++)
    if (EW.DIFFICULTIES[i].id === (state && state.difficulty)) return EW.DIFFICULTIES[i];
  return EW.DIFFICULTIES[1];
};
