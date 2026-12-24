// Emberfall Wilds — game.js : state, quests, combat actions, beacons, save/load,
// input, main loop, deterministic ?shot= scenes and ?autotest=1 checks.
(function () {
  'use strict';

  EW.newState = function (seed) {
    var state = {
      seed: seed, time: 0, elapsed: 0, dayT: 0.46, darkness: 0.4, tide: 0,
      mode: 'title', panel: '', regionId: 'village', visited: { village: true },
      player: EW.newPlayer(), world: EW.buildWorld(seed), npcs: EW.buildNpcs(),
      creatures: [], projectiles: [], particles: [], floaters: [], popups: [],
      beacons: {}, guardianDown: {}, mechanism: {}, quests: {}, trackedId: 'm1',
      achievements: {}, boss: null, banner: null, dialogue: null, prompt: '',
      camera: { x: 1700, y: 1320 }, view: { w: 1280, h: 720 }, buttons: [],
      inventory: { fish: 0, herbs: 0, ore: 0, kite: false },
      ending: null, hasSave: false, shake: 0, mealT: 0, fishT: 0, bossSpawned: false, codex: {}, difficulty: 'warden'
    };
    EW.REGIONS.forEach(function (r) { state.beacons[r.id] = false; state.mechanism[r.id] = 0; });
    EW.QUESTS.forEach(function (q) { state.quests[q.id] = { status: 'locked', progress: 0 }; });
    // The watch begins with the first main quest and the great collections open.
    ['m1', 'c1', 'c2', 'c4'].forEach(function (id) { state.quests[id].status = 'active'; });
    EW.buildCreatures(state);
    return state;
  };

  EW.popup = function (state, text, color) {
    state.popups.push({ text: text, color: color || '#f2ead8', t: 3.6 });
    if (state.popups.length > 4) state.popups.shift();
  };
  EW.award = function (state, id) {
    if (state.achievements[id]) return;
    state.achievements[id] = true;
    var a = EW.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (a) { EW.popup(state, '🏆 Achievement: ' + a.name + ' — ' + a.desc, '#ffd94d'); EW.sfx('quest'); }
  };

  // ---------- Quests ----------
  EW.questPrereqMet = function (state, q) {
    if (q.cat !== 'Main') return true;
    var idx = EW.QUESTS.indexOf(q);
    if (idx === 0) return true;
    var prev = EW.QUESTS[idx - 1];
    if (prev.cat !== 'Main') return true;
    return state.quests[prev.id].status === 'done';
  };
  EW.acceptQuest = function (state, id, quiet) {
    var q = EW.questById(id), st = state.quests[id];
    if (!q || st.status !== 'locked' || !EW.questPrereqMet(state, q)) return false;
    st.status = 'active';
    if (!quiet) { EW.popup(state, '📜 Quest accepted: ' + q.name, '#ffe9a8'); EW.sfx('quest'); }
    if (id === 's3') { var wren = EW.npcById(state, 'herbalist'); if (wren) wren.escort = true; }
    if (id === 'm6') EW.spawnBoss(state);
    return true;
  };
  EW.completeQuest = function (state, id) {
    var q = EW.questById(id), st = state.quests[id];
    if (!q || st.status === 'done') return false;
    st.status = 'done'; st.progress = Math.max(st.progress, q.need);
    state.player.gold += q.gold;
    EW.popup(state, '✅ Quest complete: ' + q.name + '  +' + q.gold + ' gold · +' + q.xp + ' XP', '#7be382');
    EW.sfx('quest');
    EW.gainXp(state, q.xp);
    if (state.trackedId === id) {
      var next = EW.QUESTS.filter(function (x) { return state.quests[x.id].status === 'active'; })[0];
      state.trackedId = next ? next.id : '';
    }
    // Unlock the next main quest automatically so the story never stalls.
    if (q.cat === 'Main') {
      var idx = EW.QUESTS.indexOf(q), nxt = EW.QUESTS[idx + 1];
      if (nxt && nxt.cat === 'Main') EW.acceptQuest(state, nxt.id);
    }
    return true;
  };
  EW.trackedQuest = function (state) {
    var q = state.trackedId ? EW.questById(state.trackedId) : null;
    if (q && state.quests[q.id].status === 'active') return q;
    var active = EW.QUESTS.filter(function (x) { return state.quests[x.id].status === 'active'; });
    return active[0] || null;
  };
  EW.questProgressText = function (state, q) {
    var st = state.quests[q.id];
    if (st.status === 'done') return 'Complete ✓';
    if (q.kind === 'beacon') {
      var reg = EW.regionById(q.region);
      if (state.beacons[q.region]) return 'Beacon lit 🔥';
      if (state.guardianDown[q.region]) return 'Guardian down — press E at the beacon';
      if (state.mechanism[q.region] >= 3) return 'Defeat the guardian at ' + reg.name;
      return 'Beacon mechanism ' + state.mechanism[q.region] + '/3 at ' + reg.name;
    }
    if (q.kind === 'boss') return state.bossSpawned ? 'Face the Mist King in Frostmere' : 'Light all 5 beacons first';
    if (q.kind === 'deliver') return 'Deliver the letter to Old Sanna (Sunken Coast)';
    if (q.kind === 'escort') return 'Escort Wren to Lantern Village — stay close';
    if (q.kind === 'lost') return state.inventory.kite ? 'Return the kite to Little Lio' : 'Search the Sunken Wreck';
    if (q.kind === 'visit') return 'Regions visited ' + Object.keys(state.visited).length + '/5';
    if (q.kind === 'level') return 'Level ' + state.player.level + '/10';
    if (q.kind === 'shard') return 'Star shards ' + state.player.shards + '/30';
    if (q.kind === 'lore') return 'Lore pages ' + state.player.lore + '/12';
    return 'Progress ' + Math.min(st.progress, q.need) + '/' + q.need;
  };
  // Central progress hook: every system reports here, quests complete themselves.
  EW.questEvent = function (state, kind, data) {
    data = data || {};
    EW.QUESTS.forEach(function (q) {
      var st = state.quests[q.id];
      if (st.status !== 'active') return;
      var hit = false;
      if (kind === 'kill' && q.kind === 'kill' && q.creature === data.creature) { st.progress++; hit = true; }
      else if (kind === q.kind && ['shard', 'lore', 'firefly', 'herb', 'ore', 'fish', 'cook', 'cave', 'escort'].indexOf(kind) >= 0) { st.progress++; hit = true; }
      else if (kind === 'visit' && q.kind === 'visit') { st.progress = data.count; hit = true; }
      else if (kind === 'level' && q.kind === 'level') { st.progress = data.level; hit = true; }
      else if (kind === 'beacon' && q.kind === 'beacon' && q.region === data.region) { st.progress = 1; hit = true; }
      else if (kind === 'boss' && q.kind === 'boss') { st.progress = 1; hit = true; }
      if (hit && st.progress >= q.need) EW.completeQuest(state, q.id);
      else if (hit && q.need > 1)
        EW.popup(state, '📜 ' + q.name + ': ' + Math.min(st.progress, q.need) + '/' + q.need, '#ffe9a8');
    });
  };
  EW.npcMarker = function (state, npc) {
    var ready = EW.QUESTS.some(function (q) {
      return q.giver === npc.id && state.quests[q.id].status === 'active' &&
        ((q.kind === 'deliver' && npc.id === 'fisher') || (q.kind === 'lost' && state.inventory.kite));
    });
    if (ready) return '?';
    var avail = EW.QUESTS.some(function (q) {
      return q.giver === npc.id && state.quests[q.id].status === 'locked' && EW.questPrereqMet(state, q);
    });
    return avail ? '!' : '';
  };
  EW.npcQuestInteract = function (state, npc) {
    // Turn-ins first.
    if (npc.id === 'fisher' && state.quests.s2.status === 'active') {
      state.dialogue = { name: npc.name, text: 'Maren’s letter… she still writes like the tide owes her money. Thank you, warden.', t: 6 };
      EW.completeQuest(state, 's2');
      return true;
    }
    if (npc.id === 'child' && state.quests.s5.status === 'active' && state.inventory.kite) {
      state.dialogue = { name: npc.name, text: 'My star kite! You found it! When I grow up I want a lantern like yours.', t: 6 };
      state.inventory.kite = false;
      EW.completeQuest(state, 's5');
      return true;
    }
    // Accept one available quest from this giver.
    for (var i = 0; i < EW.QUESTS.length; i++) {
      var q = EW.QUESTS[i];
      if (q.giver === npc.id && state.quests[q.id].status === 'locked' && EW.questPrereqMet(state, q)) {
        EW.acceptQuest(state, q.id);
        state.trackedId = q.id;
        state.dialogue = { name: npc.name, text: q.desc, t: 6.5 };
        return true;
      }
    }
    return false;
  };

  // ---------- Beacons, boss, endings ----------
  var MECHANISMS = {
    village: ['Trim the great wick', 'Polish the beacon lens', 'Ring the square bell'],
    mistwood: ['Gather the fireflies into a ring', 'Hang moss-lanterns on the pines', 'Whistle the old wood-song'],
    coast: ['Raise the tide-bell from the shallows', 'Scrape barnacles from the lens', 'Hoist the wreck’s signal flag'],
    peaks: ['Feed the first ember brazier', 'Feed the second ember brazier', 'Feed the third ember brazier'],
    frost: ['Chip the ice from the lens', 'Align the aurora mirrors', 'Thaw the wick with your lantern']
  };
  EW.beaconInteract = function (state, regionId) {
    var reg = EW.regionById(regionId);
    if (state.beacons[regionId]) {
      EW.popup(state, '🔥 ' + reg.name + ' beacon burns bright. (M map → click a lit beacon to fast-travel)', '#ffd94d');
      return 'lit';
    }
    if (state.mechanism[regionId] < 3) {
      var step = MECHANISMS[regionId][state.mechanism[regionId]];
      state.mechanism[regionId]++;
      EW.sfx('ui');
      EW.burst(state, reg.beacon.x, reg.beacon.y - 80, reg.accent, 16, 110);
      EW.popup(state, '✦ ' + step + '  (' + state.mechanism[regionId] + '/3)' +
        (state.mechanism[regionId] >= 3 ? ' — the guardian stirs!' : ''), '#ffe9a8');
      if (state.mechanism[regionId] >= 3) {
        state.creatures.forEach(function (c) {
          if (c.guardianFor === regionId && !c.dead) c.state = 'chase';
        });
        EW.sfx('boss');
      }
      return 'mechanism';
    }
    if (!state.guardianDown[regionId]) {
      EW.popup(state, '⚔ Defeat the ' + reg.name + ' guardian before lighting the beacon!', '#ff9a8a');
      return 'guardian';
    }
    return EW.lightBeacon(state, regionId) ? 'lit-now' : 'fail';
  };
  EW.lightBeacon = function (state, regionId) {
    if (state.beacons[regionId]) return false;
    state.beacons[regionId] = true;
    var reg = EW.regionById(regionId);
    EW.sfx('beacon');
    EW.burst(state, reg.beacon.x, reg.beacon.y - 90, '#ffb84d', 60, 240);
    EW.burst(state, reg.beacon.x, reg.beacon.y - 90, '#fff3cf', 30, 150);
    EW.popup(state, '🔥 BEACON LIT: ' + reg.name + '! Fast-travel unlocked (M).', '#ffd94d');
    if (state.player.talents.lamp4) { state.player.maxHp += 20; EW.healPlayer(state, 20); }
    EW.award(state, 'a1');
    var lit = EW.REGIONS.filter(function (r) { return state.beacons[r.id]; }).length;
    if (lit >= 5) {
      EW.award(state, 'a2');
      EW.acceptQuest(state, 'm6');
      EW.spawnBoss(state);
    }
    EW.questEvent(state, 'beacon', { region: regionId });
    EW.questEvent(state, 'visit', { region: regionId, count: Object.keys(state.visited).length });
    return true;
  };
  EW.spawnBoss = function (state) {
    if (state.bossSpawned) return state.boss;
    state.bossSpawned = true;
    var boss = EW.spawnCreature(state, 'mistking', 2380, 540, false);
    boss.state = 'chase';
    state.boss = boss;
    state.banner = { title: 'The Mist King', sub: 'He ate the dawn and asked for seconds', t: 3.6, color: '#cfd8e6' };
    EW.popup(state, '👑 The Mist King descends on Frostmere! (Tracked quest ◆)', '#ffd9d9');
    EW.sfx('boss');
    if (state.quests.m6.status === 'active') state.trackedId = 'm6';
    return boss;
  };
  EW.onBossDefeated = function (state) {
    EW.questEvent(state, 'boss', {});
    EW.award(state, 'a3');
    EW.triggerEnding(state);
  };
  EW.chooseEnding = function (state) {
    if (state.player.shards >= 30 && state.player.lore >= 12) return EW.ENDINGS[2];
    if (state.elapsed > 0 && state.elapsed < 25 * 60) return EW.ENDINGS[1];
    return EW.ENDINGS[0];
  };
  EW.triggerEnding = function (state, forceId) {
    var ending = forceId ? EW.ENDINGS.filter(function (e) { return e.id === forceId; })[0] : EW.chooseEnding(state);
    state.ending = ending;
    state.mode = 'ending';
    EW.sfx('ending');
    EW.saveGame(state);
    return ending;
  };

  // ---------- Combat actions ----------
  EW.lightAttack = function (state) {
    var p = state.player;
    if (p.attackCd > 0 || state.mode !== 'play' || state.panel) return false;
    p.combo = p.comboTimer > 0 ? Math.min(3, p.combo + 1) : 1;
    p.comboTimer = 1.15;
    p.attackCd = 0.34; p.attackAnim = 0.26; p.attackKind = 'light';
    EW.sfx('swing');
    var d = EW.playerDerived(p);
    var dmg = d.sword * (p.combo === 3 ? (p.talents.sword2 ? 1.9 : 1.45) : 1);
    var range = p.combo === 3 && p.talents.sword2 ? 96 : 78;
    var hitAny = false;
    state.creatures.forEach(function (c) {
      if (c.dead) return;
      var dist = EW.dist(p.x, p.y, c.x, c.y);
      if (dist > range + c.r) return;
      var ang = Math.atan2(c.y - p.y, c.x - p.x);
      var diff = Math.abs(((ang - p.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff < 1.25 || dist < 44) {
        EW.damageCreature(state, c, dmg, { knock: p.combo === 3 ? 260 : 120 });
        hitAny = true;
      }
    });
    if (hitAny && p.combo === 3) {
      p.stats.combos3++;
      if (p.stats.combos3 >= 10) EW.award(state, 'a5');
      state.shake = Math.max(state.shake, 4);
    }
    return true;
  };
  EW.heavyAttack = function (state) {
    var p = state.player;
    if (p.attackCd > 0 || p.stamina < 22 || state.mode !== 'play' || state.panel) return false;
    p.stamina -= 22; p.attackCd = 0.62; p.attackAnim = 0.26; p.attackKind = 'heavy'; p.combo = 0;
    EW.sfx('heavy');
    var d = EW.playerDerived(p);
    state.creatures.forEach(function (c) {
      if (c.dead) return;
      var dist = EW.dist(p.x, p.y, c.x, c.y);
      if (dist > 92 + c.r) return;
      var ang = Math.atan2(c.y - p.y, c.x - p.x);
      var diff = Math.abs(((ang - p.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff < 1.1 || dist < 48) EW.damageCreature(state, c, d.sword * 2.1, { knock: 380, critChance: 0.2 });
    });
    state.shake = Math.max(state.shake, 5);
    return true;
  };
  EW.shootBow = function (state) {
    var p = state.player;
    if (p.bowCd > 0 || state.mode !== 'play' || state.panel) return false;
    if (p.arrows <= 0) { EW.popup(state, 'No arrows! Buy a bundle from Bram or loot creatures.', '#ff9a8a'); return false; }
    p.arrows--; p.bowCount++;
    p.bowCd = p.talents.bow2 ? 0.3 : 0.46;
    EW.sfx('bow');
    var d = EW.playerDerived(p);
    var spread = (p.talents.bow4 && p.bowCount % 5 === 0) ? [-0.16, 0, 0.16] : [0];
    spread.forEach(function (off) {
      var a = p.aim + off;
      state.projectiles.push({ x: p.x + Math.cos(a) * 20, y: p.y - 12 + Math.sin(a) * 20,
        vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, dmg: d.bow, friendly: true,
        color: '#ffd94d', r: 5, life: 0.95, pierce: !!p.talents.bow3 });
    });
    return true;
  };
  EW.useSkill = function (state, which) {
    var p = state.player;
    if (state.mode !== 'play' || state.panel) return false;
    if (which === 'fire') {
      if (p.skills.fire > 0) return false;
      p.skills.fire = 9;
      EW.sfx('fire');
      var radius = p.talents.lamp3 ? 185 : 125;
      var dmg = (26 + EW.playerDerived(p).sword) * (p.talents.lamp3 ? 1.5 : 1);
      for (var i = 0; i < 46; i++) {
        var a = (i / 46) * Math.PI * 2;
        state.particles.push({ x: p.x + Math.cos(a) * radius * 0.55, y: p.y + Math.sin(a) * radius * 0.55,
          vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 - 60, life: 0.6, maxLife: 0.6,
          color: i % 3 ? '#ff8a2a' : '#ffd94d', r: 4.6, grav: -40 });
      }
      state.creatures.forEach(function (c) {
        if (!c.dead && EW.dist(p.x, p.y, c.x, c.y) < radius + c.r)
          EW.damageCreature(state, c, dmg, { knock: 300 });
      });
      state.shake = Math.max(state.shake, 6);
      return true;
    }
    if (which === 'heal') {
      if (p.skills.heal > 0) return false;
      p.skills.heal = 16;
      EW.sfx('heal');
      EW.healPlayer(state, 42 * (p.talents.lamp2 ? 1.6 : 1));
      EW.burst(state, p.x, p.y - 14, '#7be382', 24, 90);
      return true;
    }
    if (which === 'dash') {
      if (p.skills.dash > 0) return false;
      p.skills.dash = 7;
      EW.sfx('dash');
      var dx = Math.cos(p.aim), dy = Math.sin(p.aim);
      var fromX = p.x, fromY = p.y;
      for (var step = 0; step < 12; step++) {
        var nx = p.x + dx * 19, ny = p.y + dy * 19;
        if (EW.collides(state, nx, ny, p.r)) break;
        p.x = nx; p.y = ny;
        EW.burst(state, p.x, p.y, '#bcd6ff', 3, 40);
      }
      p.iframes = Math.max(p.iframes, 0.3);
      var dd = EW.playerDerived(p);
      state.creatures.forEach(function (c) {
        if (c.dead) return;
        // Distance from creature to the dash segment.
        var vx = p.x - fromX, vy = p.y - fromY, L = vx * vx + vy * vy || 1;
        var tt = EW.clamp(((c.x - fromX) * vx + (c.y - fromY) * vy) / L, 0, 1);
        if (EW.dist(c.x, c.y, fromX + vx * tt, fromY + vy * tt) < 52 + c.r)
          EW.damageCreature(state, c, dd.sword * 1.5, { knock: 200 });
      });
      return true;
    }
    return false;
  };
  EW.usePotion = function (state) {
    var p = state.player;
    if (p.potions <= 0) { EW.popup(state, 'No potions left — Bram sells them for 25 gold.', '#ff9a8a'); return false; }
    if (p.hp >= p.maxHp) { EW.popup(state, 'HP is already full.', '#cfd8e6'); return false; }
    p.potions--;
    EW.sfx('heal');
    EW.healPlayer(state, 45 * (p.talents.lamp2 ? 1.5 : 1));
    return true;
  };
  EW.eatMeal = function (state) {
    var p = state.player;
    if (p.meals <= 0) { EW.popup(state, 'No meals — cook at a campfire (C) or buy from Bram.', '#ff9a8a'); return false; }
    p.meals--; state.mealT = 12;
    EW.sfx('cook');
    EW.popup(state, '🍲 Warm meal eaten: regenerating HP & stamina.', '#a8e6a1');
    return true;
  };

  // ---------- Interaction ----------
  EW.nearestInteract = function (state) {
    var p = state.player, best = null, bestD = 92;
    function consider(kind, x, y, label, obj, range) {
      var d = EW.dist(p.x, p.y, x, y);
      if (d < (range || bestD) && d < bestD + 40) { if (!best || d < bestD) { best = { kind: kind, x: x, y: y, label: label, obj: obj }; bestD = d; } }
    }
    EW.REGIONS.forEach(function (r) {
      consider('beacon', r.beacon.x, r.beacon.y + 30,
        state.beacons[r.id] ? 'E — ' + r.name + ' beacon (lit)' : 'E — ' + r.name + ' beacon', r, 120);
    });
    EW.CAMPFIRES.forEach(function (f) { consider('campfire', f.x, f.y, 'E — rest & save · C — cook', f, 96); });
    state.npcs.forEach(function (n) { consider('npc', n.x, n.y, 'E — talk to ' + n.name, n, 86); });
    consider('board', 1700, 1400, 'E — quest board (accept quests)', null, 92);
    consider('pier', 860, 2140, 'E — cast a line (fishing)', null, 110);
    consider('cave', 2720, 240, 'E — enter the hidden cave', null, 104);
    consider('wreck', 640, 2260, 'E — search the sunken wreck', null, 120);
    state.world.herbs.forEach(function (h) { if (!h.got) consider('herb', h.x, h.y, 'E — gather glowherb', h, 62); });
    state.world.ores.forEach(function (o) { if (!o.got) consider('ore', o.x, o.y, 'E — mine ember ore', o, 66); });
    return best;
  };
  EW.interact = function (state) {
    var it = EW.nearestInteract(state);
    if (!it) return false;
    var p = state.player;
    if (it.kind === 'beacon') { EW.beaconInteract(state, it.obj.id); return true; }
    if (it.kind === 'campfire') {
      p.hp = p.maxHp; p.stamina = p.maxStamina;
      EW.sfx('heal'); EW.burst(state, p.x, p.y - 16, '#ffb84d', 22, 90);
      EW.saveGame(state);
      EW.popup(state, '🔥 Rested & saved at the campfire. HP restored.', '#a8e6a1');
      return true;
    }
    if (it.kind === 'npc') return EW.talkTo(state, it.obj);
    if (it.kind === 'board') {
      var accepted = [];
      EW.QUESTS.forEach(function (q) {
        if (q.cat !== 'Main' && EW.acceptQuest(state, q.id, true)) accepted.push(q.name);
      });
      EW.sfx('quest');
      EW.popup(state, accepted.length ? '📜 Board: accepted ' + accepted.length + ' quest(s) — J journal, click to track'
                                      : '📜 Board: no new quests — talk to villagers with ! markers', '#ffe9a8');
      state.panel = 'journal';
      return true;
    }
    if (it.kind === 'pier') return EW.fish(state);
    if (it.kind === 'cave') {
      EW.sfx('shard');
      EW.burst(state, p.x, p.y - 20, '#8fd0ff', 30, 130);
      if (state.quests.c5.status === 'locked') EW.acceptQuest(state, 'c5', true);
      EW.questEvent(state, 'cave', {});
      p.gold += 40;
      EW.popup(state, '❄ Hidden cave! Aurora crystals hum… +40 gold. The maps were lying.', '#8fd0ff');
      return true;
    }
    if (it.kind === 'wreck') {
      if (state.quests.s5.status === 'active' && !state.inventory.kite) {
        state.inventory.kite = true;
        EW.sfx('shard');
        EW.popup(state, '🪁 Found Lio’s star kite snagged on the mast! Return it to Little Lio.', '#ffd94d');
      } else {
        p.gold += 12; EW.sfx('coin');
        EW.popup(state, '⚓ You salvage 12 gold of old coin from the wreck.', '#ffd94d');
      }
      return true;
    }
    if (it.kind === 'herb') {
      it.obj.got = true; state.inventory.herbs++;
      EW.sfx('ui'); EW.floatText(state, p.x, p.y - 36, '+1 glowherb', '#a8e6a1', 14);
      EW.questEvent(state, 'herb', {});
      return true;
    }
    if (it.kind === 'ore') {
      it.obj.got = true; state.inventory.ore++;
      EW.sfx('hit'); EW.floatText(state, p.x, p.y - 36, '+1 ember ore', '#ffb03a', 14);
      EW.burst(state, it.x, it.y, '#ffb03a', 12, 90);
      EW.questEvent(state, 'ore', {});
      return true;
    }
    return false;
  };
  EW.fish = function (state) {
    if (state.fishT > 0) return false;
    state.fishT = 1.1;
    EW.sfx('fish');
    var roll = Math.random();
    var chance = 0.72 + (state.tide > 0.4 ? 0.14 : 0) + (state.darkness > 0.5 ? 0.06 : 0);
    if (roll < chance) {
      state.inventory.fish++;
      state.player.stats.fished++;
      EW.popup(state, '🎣 Caught a silverfin! (' + state.inventory.fish + ' in your pack — cook with C at a fire)', '#8fd0ff');
      EW.questEvent(state, 'fish', {});
    } else {
      EW.popup(state, '🎣 …an old boot. The coast has a sense of humour. Cast again (E).', '#cfd8e6');
    }
    return true;
  };
  EW.cook = function (state) {
    var p = state.player;
    var nearFire = EW.CAMPFIRES.some(function (f) { return EW.dist(p.x, p.y, f.x, f.y) < 110; });
    if (!nearFire) { EW.popup(state, 'Cooking needs a campfire — look for 🔥 on your travels.', '#ff9a8a'); return false; }
    if (state.inventory.fish <= 0 && state.inventory.herbs <= 0) {
      EW.popup(state, 'Nothing to cook: catch fish at the pier or gather Mistwood glowherbs.', '#ff9a8a');
      return false;
    }
    var recipe = EW.RECIPES.filter(function (r) {
      return state.inventory.fish >= r.fish && state.inventory.herbs >= r.herbs;
    })[0] || EW.RECIPES[2];
    state.inventory.fish -= recipe.fish; state.inventory.herbs -= recipe.herbs;
    p.meals++; p.stats.cooked++;
    state.mealHeal = recipe.heal;
    EW.sfx('cook');
    EW.popup(state, '🍲 Cooked ' + recipe.name + '! (' + p.meals + ' meals — press 5 to eat)', '#a8e6a1');
    EW.questEvent(state, 'cook', {});
    return true;
  };

  // ---------- Save / load ----------
  var SAVE_KEY = 'emberfall-wilds-save-v1';
  EW.serialize = function (state) {
    return JSON.stringify({
      v: 1, elapsed: state.elapsed, dayT: state.dayT, player: state.player,
      beacons: state.beacons, guardianDown: state.guardianDown, mechanism: state.mechanism,
      quests: state.quests, trackedId: state.trackedId, achievements: state.achievements,
      visited: state.visited, inventory: state.inventory, bossSpawned: state.bossSpawned,
      difficulty: state.difficulty, codex: state.codex,
      shards: state.world.shards.map(function (s) { return s.got ? 1 : 0; }),
      lore: state.world.lore.map(function (s) { return s.got ? 1 : 0; })
    });
  };
  EW.deserialize = function (state, json) {
    var data = JSON.parse(json);
    if (!data || data.v !== 1) return false;
    state.elapsed = data.elapsed || 0; state.dayT = data.dayT || 0.46;
    state.player = data.player;
    state.beacons = data.beacons; state.guardianDown = data.guardianDown || {};
    state.mechanism = data.mechanism || state.mechanism;
    state.quests = data.quests; state.trackedId = data.trackedId || 'm1';
    state.achievements = data.achievements || {}; state.visited = data.visited || { village: true };
    state.inventory = data.inventory || state.inventory;
    state.bossSpawned = !!data.bossSpawned;
    state.difficulty = data.difficulty || 'warden';
    state.codex = data.codex || {};
    (data.shards || []).forEach(function (v, i) { if (state.world.shards[i]) state.world.shards[i].got = !!v; });
    (data.lore || []).forEach(function (v, i) { if (state.world.lore[i]) state.world.lore[i].got = !!v; });
    state.regionId = EW.regionAt(state.player.x, state.player.y).id;
    state.camera.x = state.player.x; state.camera.y = state.player.y;
    if (state.bossSpawned && state.quests.m6.status === 'active') {
      var boss = EW.spawnCreature(state, 'mistking', 2380, 540, false);
      state.boss = boss;
    }
    return true;
  };
  EW.saveGame = function (state) {
    try { localStorage.setItem(SAVE_KEY, EW.serialize(state)); state.hasSave = true; } catch (e) { /* private mode */ }
  };
  EW.loadGame = function (state) {
    try {
      var json = localStorage.getItem(SAVE_KEY);
      if (!json) return false;
      return EW.deserialize(state, json);
    } catch (e) { return false; }
  };
  EW.clearSave = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };

  // ---------- Per-frame update ----------
  EW.update = function (state, dt, input) {
    state.time += dt;
    if (state.frozen) { // deterministic screenshot composition: weather/time only
      state.darkness = EW.clamp(0.55 - Math.sin(state.dayT * Math.PI * 2) * 0.78, 0.04, 0.92);
      state.tide = Math.sin(state.time * 0.11);
      return;
    }
    if (state.mode === 'play' && !state.panel) {
      var p = state.player;
      state.elapsed += dt;
      state.dayT = (state.dayT + dt / 480) % 1; // 8-minute day
      EW.updatePlayer(state, dt, input);
      EW.updateNpcs(state, dt);
      EW.updateCreatures(state, dt);
      EW.updateProjectiles(state, dt);
      if (state.mealT > 0) {
        state.mealT -= dt;
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + ((state.mealHeal || 60) / 12) * dt);
        state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 5 * dt);
      }
      state.fishT = Math.max(0, state.fishT - dt);
      // Night ambush: deep in Mistwood after dark, the fog occasionally sends company.
      state.ambushT = (state.ambushT || 26) - dt;
      if (state.ambushT <= 0) {
        state.ambushT = 30 + Math.random() * 26;
        if (state.regionId === 'mistwood' && state.darkness > 0.6) {
          var ambushers = 2 + Math.floor(Math.random() * 2);
          for (var ai = 0; ai < ambushers; ai++) {
            var aa = Math.random() * Math.PI * 2;
            var wolf = EW.spawnCreature(state, 'mistwolf',
              p.x + Math.cos(aa) * 330, p.y + Math.sin(aa) * 330, false);
            wolf.state = 'chase';
          }
          EW.popup(state, '🌫 Ambush! Mist Wolves pour out of the fog!', '#ff9a8a');
          EW.sfx('boss');
        }
      }
      // Ember Peaks: falling cinders occasionally scorch the careless.
      if (state.regionId === 'peaks' && Math.random() < dt * 0.14) {
        var cx = p.x + (Math.random() * 260 - 130), cy = p.y + (Math.random() * 200 - 100);
        EW.burst(state, cx, cy, '#ff8a2a', 10, 80);
        if (EW.dist(cx, cy, p.x, p.y) < 46) EW.damagePlayer(state, 7, cx, cy);
      }
      // Frostmere: standing on ice chills you; stamina drains until you reach snow.
      if (EW.tileAt(p.x, p.y, state.tide) === 'ice')
        p.stamina = Math.max(0, p.stamina - 4.5 * dt);
      // Sunken Coast: the tide rewards patient fishers with calmer water (see EW.fish).
      // Walk-over collectibles.
      state.world.shards.forEach(function (s) {
        if (!s.got && EW.dist(p.x, p.y, s.x, s.y) < 36) {
          s.got = true; p.shards++;
          EW.sfx('shard'); EW.burst(state, s.x, s.y, '#ffd94d', 18, 110);
          EW.floatText(state, p.x, p.y - 40, '★ Star shard ' + p.shards + '/30', '#ffd94d', 16);
          if (p.shards >= 15) EW.award(state, 'a6');
          EW.questEvent(state, 'shard', {});
        }
      });
      state.world.lore.forEach(function (s) {
        if (!s.got && EW.dist(p.x, p.y, s.x, s.y) < 36) {
          s.got = true; p.lore++;
          EW.sfx('quest');
          EW.floatText(state, p.x, p.y - 40, '📜 Lore page ' + p.lore + '/12', '#d9c9ff', 16);
          state.dialogue = { name: 'Lore page ' + s.n + ' of 12', text: EW.LORE_TEXTS[s.n - 1] || '', t: 7 };
          EW.questEvent(state, 'lore', {});
        }
      });
      var it = EW.nearestInteract(state);
      state.prompt = it ? it.label : '';
    }
    state.darkness = EW.clamp(0.55 - Math.sin(state.dayT * Math.PI * 2) * 0.78, 0.04, 0.92);
    state.tide = Math.sin(state.time * 0.11);
    // Camera follow with lookahead toward aim.
    var p2 = state.player;
    var tx = p2.x + Math.cos(p2.aim) * 46, ty = p2.y + Math.sin(p2.aim) * 34;
    var k = Math.min(1, dt * 5.5);
    state.camera.x += (tx - state.camera.x) * k;
    state.camera.y += (ty - state.camera.y) * k;
    state.camera.x = EW.clamp(state.camera.x, state.view.w / 2 - 160, EW.WORLD.w - state.view.w / 2 + 160);
    state.camera.y = EW.clamp(state.camera.y, state.view.h / 2 - 120, EW.WORLD.h - state.view.h / 2 + 120);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
    // Particles / floaters / popups / banner / dialogue timers.
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var pt = state.particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.grav || 0) * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (i = state.floaters.length - 1; i >= 0; i--) {
      state.floaters[i].life -= dt; state.floaters[i].y -= 34 * dt;
      if (state.floaters[i].life <= 0) state.floaters.splice(i, 1);
    }
    for (i = state.popups.length - 1; i >= 0; i--) {
      state.popups[i].t -= dt;
      if (state.popups[i].t <= 0) state.popups.splice(i, 1);
    }
    if (state.banner) { state.banner.t -= dt; if (state.banner.t <= 0) state.banner = null; }
    if (state.dialogue) { state.dialogue.t -= dt; if (state.dialogue.t <= 0) state.dialogue = null; }
    EW.audio.update(dt, state.regionId);
  };

  // ---------- Screenshot scenes (deterministic, rich, composed) ----------
  EW.setupShot = function (state, shot) {
    var p = state.player;
    state.mode = 'play'; state.panel = '';
    state.elapsed = 754; state.dayT = 0.47;
    p.level = 7; p.xp = 210; p.xpNext = 420; p.maxHp = 192; p.hp = 164;
    p.gold = 386; p.shards = 11; p.lore = 5; p.potions = 4; p.meals = 2; p.arrows = 34;
    p.equip = { weapon: 2, armor: 2, core: 2 };
    p.talentPts = 2;
    ['sword1', 'sword2', 'bow1', 'lamp1', 'lamp2'].forEach(function (id) { p.talents[id] = true; });
    p.skills = { fire: 0, heal: 5.2, dash: 0 };
    state.beacons.village = true; state.beacons.mistwood = true;
    state.guardianDown.village = true; state.guardianDown.mistwood = true;
    state.mechanism = { village: 3, mistwood: 3, coast: 1, peaks: 0, frost: 0 };
    ['m1', 'm2'].forEach(function (id) { state.quests[id].status = 'done'; state.quests[id].progress = 1; });
    ['m3', 's1', 's6', 's7', 'c1', 'c2', 'c4'].forEach(function (id) { state.quests[id].status = 'active'; });
    state.quests.s1.progress = 3; state.quests.s6.progress = 2; state.quests.s7.progress = 4;
    state.quests.c1.progress = 11; state.quests.c2.progress = 5;
    state.visited = { village: true, mistwood: true, coast: true };
    for (var i = 0; i < 11; i++) state.world.shards[i].got = true;
    for (i = 0; i < 5; i++) state.world.lore[i].got = true;
    state.achievements = { a1: true, a4: true, a7: false };
    state.banner = null; state.popups = []; state.frozen = true; state.shake = 0;

    if (shot === 'cover') {
      p.x = 1668; p.y = 1442; p.face = 1; p.aim = -0.5; p.moving = true; p.walkPh = 2.2;
      state.regionId = 'village'; state.trackedId = 'm3'; state.dayT = 0.475;
      state.banner = null;
      EW.popup(state, '✅ Quest complete: Second Light: Mistwood  +90 gold · +110 XP', '#7be382');
      // A couple of friendly beasts + sparkle near the square.
      EW.spawnCreature(state, 'lanternmoth', 1500, 1210, false);
      EW.spawnCreature(state, 'fieldhare', 1830, 1440, false);
      EW.burst(state, 1700, 1030, '#ffb84d', 24, 120);
    } else if (shot === 'battle') {
      p.x = 665; p.y = 965; p.face = 1; p.aim = -0.25; p.hp = 118; p.combo = 3; p.comboTimer = 9;
      p.attackAnim = 0.16; p.attackKind = 'light'; p.skills = { fire: 6.4, heal: 0, dash: 2.8 };
      state.regionId = 'mistwood'; state.trackedId = 's1'; state.dayT = 0.56;
      state.visited.mistwood = true;
      state.banner = null;
      var stag = state.creatures.filter(function (c) { return c.guardianFor === 'mistwood'; })[0];
      if (stag) { stag.x = 838; stag.y = 948; stag.hp = Math.round(stag.maxHp * 0.58); stag.state = 'chase'; state.boss = stag; stag.bossPhase = 1; }
      EW.spawnCreature(state, 'mistwolf', 545, 875, false).state = 'chase';
      EW.spawnCreature(state, 'mistwolf', 575, 1075, false).state = 'chase';
      EW.spawnCreature(state, 'fogimp', 905, 1035, false).state = 'chase';
      // Skill FX + damage numbers mid-flight.
      for (i = 0; i < 40; i++) {
        var a = (i / 40) * Math.PI * 2;
        state.particles.push({ x: p.x + Math.cos(a) * 105, y: p.y + Math.sin(a) * 105,
          vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 50, life: 0.8, maxLife: 0.8,
          color: i % 3 ? '#ff8a2a' : '#ffd94d', r: 4.6, grav: -30 });
      }
      EW.floatText(state, 892, 858, 'CRIT 47', '#ffd94d', 22);
      EW.floatText(state, 775, 905, '28', '#ffffff', 17);
      EW.floatText(state, 560, 830, '+18 gold', '#ffd94d', 15);
      EW.floatText(state, p.x, p.y - 44, '-12', '#ff6b5e', 18);
      state.projectiles.push({ x: 855, y: 985, vx: -260, vy: -60, dmg: 9, friendly: false, color: '#a8d8b9', r: 7, life: 1.4 });
      EW.popup(state, '🏆 Achievement: Combo Artist — Land 10 third-hit combos', '#ffd94d');
      state.prompt = '';
    } else if (shot === 'explore') {
      p.x = 1010; p.y = 2100; p.face = 1; p.aim = -0.9;
      state.regionId = 'coast'; state.trackedId = 'm3'; state.dayT = 0.42;
      state.visited = { village: true, mistwood: true, coast: true, peaks: true };
      state.beacons.coast = false;
      state.panel = 'map';
      state.banner = { title: 'Sunken Coast', sub: 'Tide, wreck and silver fish · Sea breeze', t: 99, color: '#5ec8d8' };
    } else if (shot === 'growth') {
      p.x = 1700; p.y = 1320; p.aim = 0;
      state.regionId = 'village'; state.trackedId = 'c1'; state.dayT = 0.47;
      p.talentPts = 3;
      state.panel = 'talents';
    }
    state.camera.x = p.x; state.camera.y = p.y;
    state.darkness = EW.clamp(0.55 - Math.sin(state.dayT * Math.PI * 2) * 0.78, 0.04, 0.92);
    return state;
  };

  // ---------- Autotest ----------
  EW.runAutotest = function () {
    var results = [];
    function check(name, cond) {
      results.push((cond ? 'PASS' : 'FAIL') + ' ' + name);
      if (window.console) console.log((cond ? 'PASS' : 'FAIL') + ' ' + name);
      return cond;
    }
    var s = EW.newState(7);
    s.mode = 'play';
    check('5 regions', EW.REGIONS.length === 5);
    check('24 quests (6 main/12 side/6 collection)',
      EW.QUESTS.length === 24 &&
      EW.QUESTS.filter(function (q) { return q.cat === 'Main'; }).length === 6 &&
      EW.QUESTS.filter(function (q) { return q.cat === 'Side'; }).length === 12 &&
      EW.QUESTS.filter(function (q) { return q.cat === 'Collection'; }).length === 6);
    check('18 creature types', EW.CREATURES.length === 18);
    check('12 talent skills in 3 branches', EW.SKILLS.length === 12 &&
      ['Sword', 'Bow', 'Lantern'].every(function (b) {
        return EW.SKILLS.filter(function (x) { return x.branch === b; }).length === 4;
      }));
    check('3 endings', EW.ENDINGS.length === 3);
    check('30 star shards + 12 lore pages placed', s.world.shards.length === 30 && s.world.lore.length === 12);
    check('equipment 3 slots x 3 tiers', EW.EQUIPMENT.length === 9);
    check('title numbers match data', EW.TITLE.indexOf('5 regions, 24 quests, 18 creatures, 12 skills, 3 endings') >= 0);
    // Quest completion loop: accept, progress via events, auto-complete, rewards paid.
    var goldBefore = s.player.gold;
    check('accept side quest', EW.acceptQuest(s, 's1', true));
    for (var i = 0; i < 5; i++) EW.questEvent(s, 'kill', { creature: 'mistwolf' });
    check('kill quest completes via events', s.quests.s1.status === 'done' && s.player.gold > goldBefore);
    // Combat damage.
    var wolf = EW.spawnCreature(s, 'mistwolf', s.player.x + 60, s.player.y, false);
    var hpBefore = wolf.hp;
    var dealt = EW.damageCreature(s, wolf, 20, {});
    check('combat damage applies', dealt > 0 && wolf.hp < hpBefore);
    s.player.aim = 0; s.player.attackCd = 0;
    check('light attack swings', EW.lightAttack(s) === true);
    check('bow fires a projectile', (function () {
      var n = s.projectiles.length; s.player.bowCd = 0;
      return EW.shootBow(s) && s.projectiles.length > n;
    })());
    check('fire ring skill casts + cooldown', EW.useSkill(s, 'fire') && s.player.skills.fire > 0);
    // Beacon mechanism -> guardian -> light -> main quest completes.
    EW.beaconInteract(s, 'village'); EW.beaconInteract(s, 'village'); EW.beaconInteract(s, 'village');
    check('beacon mechanism 3 steps', s.mechanism.village === 3);
    check('beacon blocked by guardian', EW.beaconInteract(s, 'village') === 'guardian' && !s.beacons.village);
    s.guardianDown.village = true;
    check('beacon lights after guardian', EW.beaconInteract(s, 'village') === 'lit-now' && s.beacons.village);
    check('main quest m1 completes + m2 unlocks', s.quests.m1.status === 'done' && s.quests.m2.status === 'active');
    // Shop + talent.
    s.player.gold = 500;
    var stock = EW.shopStock(s);
    check('shop stocks consumables + gear', stock.length === 6 && EW.buyItem(s, stock[0]) && s.player.potions > 3);
    s.player.talentPts = 1;
    s.player.talents.sword1 = true; s.player.talentPts--;
    check('talent learned boosts sword', EW.playerDerived(s.player).sword > EW.equipOf('weapon', 1).stat);
    // Save / load roundtrip.
    s.player.gold = 777; s.player.shards = 9;
    var json = EW.serialize(s);
    var s2 = EW.newState(7); s2.mode = 'play';
    check('save/load roundtrip', EW.deserialize(s2, json) && s2.player.gold === 777 &&
          s2.player.shards === 9 && s2.beacons.village === true && s2.quests.m1.status === 'done');
    // Ending trigger (all three selection paths).
    var s3 = EW.newState(7); s3.mode = 'play'; s3.elapsed = 3600;
    check('dawn ending selected', EW.chooseEnding(s3).id === 'dawn');
    s3.elapsed = 600;
    check('swift ending selected', EW.chooseEnding(s3).id === 'swift');
    s3.player.shards = 30; s3.player.lore = 12;
    check('whole-song ending selected', EW.chooseEnding(s3).id === 'whole');
    var ending = EW.triggerEnding(s3);
    check('ending screen state triggers', !!ending && s3.mode === 'ending' && !!s3.ending);
    // Boss spawn after five beacons.
    var s4 = EW.newState(7); s4.mode = 'play';
    EW.REGIONS.forEach(function (r) { s4.guardianDown[r.id] = true; s4.mechanism[r.id] = 3; EW.lightBeacon(s4, r.id); });
    check('mist king spawns after 5 beacons', s4.bossSpawned && !!s4.boss && s4.boss.id === 'mistking');
    check('codex notes cover all 18 creatures',
      EW.CREATURES.every(function (c) { return !!EW.CODEX_NOTES[c.id]; }));
    check('3 cooking recipes + sell prices', EW.RECIPES.length === 3 &&
      EW.SELL_PRICES.ore > 0 && EW.SELL_PRICES.fish > 0);
    check('3 difficulties scale foes', EW.DIFFICULTIES.length === 3 &&
      EW.DIFFICULTIES[0].foeDmg < EW.DIFFICULTIES[2].foeDmg);
    check('12 lore texts for 12 pages', EW.LORE_TEXTS.length === 12);
    // Offline guarantee is structural: no fetch/XHR in this codebase (checked by grep in CI).
    check('world bounds + regions resolve', EW.regionAt(1700, 1320).id === 'village' &&
          EW.regionAt(620, 980).id === 'mistwood' && EW.regionAt(980, 2180).id === 'coast' &&
          EW.regionAt(2820, 1220).id === 'peaks' && EW.regionAt(2380, 380).id === 'frost');
    var passed = results.filter(function (r) { return r.indexOf('PASS') === 0; }).length;
    results.push('AUTOTEST ' + passed + '/' + results.length + (passed === results.length ? ' ALL PASS' : ' FAILURES PRESENT'));
    return results;
  };

  // ---------- Boot / input / loop ----------
  EW.boot = function () {
    var canvas = document.getElementById('game');
    var g = canvas.getContext('2d');
    var params = new URLSearchParams(window.location.search);
    var seed = parseInt(params.get('seed') || '7', 10) || 7;
    var state = EW.newState(seed);
    EW.state = state;
    try { state.hasSave = !!localStorage.getItem(SAVE_KEY); } catch (e) { state.hasSave = false; }

    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      canvas.width = w; canvas.height = h;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      state.view.w = w; state.view.h = h;
    }
    window.addEventListener('resize', resize);
    resize();

    var shot = params.get('shot');
    if (shot) EW.setupShot(state, shot);
    if (params.get('autotest')) {
      var lines = EW.runAutotest();
      var pre = document.createElement('pre');
      pre.id = 'autotest-results';
      pre.textContent = lines.join('\n');
      pre.style.cssText = 'position:fixed;inset:24px;z-index:99;background:rgba(10,12,28,0.94);color:#a8e6a1;' +
        'font:15px/1.55 monospace;padding:22px;border:2px solid #ffd94d;border-radius:14px;overflow:auto';
      document.body.appendChild(pre);
      EW.setupShot(state, 'cover');
    }

    var keys = {}, input = { mx: 0, my: 0, mouseX: state.view.w / 2 + 120, mouseY: state.view.h / 2, sprint: false, block: false };
    function refreshInput() {
      input.mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      input.my = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
      input.block = !!keys.shift && !input.mx && !input.my;
      input.sprint = !!keys.shift && !!(input.mx || input.my);
    }
    window.addEventListener('keydown', function (ev) {
      var k = ev.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) ev.preventDefault();
      if (k === ' ') k = 'space';
      keys[k] = true; refreshInput();
      EW.audio.init();
      if (ev.repeat) return;
      handleKey(k);
    });
    window.addEventListener('keyup', function (ev) {
      var k = ev.key.toLowerCase();
      if (k === ' ') k = 'space';
      keys[k] = false; refreshInput();
    });
    function togglePanel(name) {
      state.panel = state.panel === name ? '' : name;
      EW.sfx('ui');
    }
    function handleKey(k) {
      if (state.mode === 'title') {
        if (k === 'enter' || k === 'space') startGame(state.hasSave);
        return;
      }
      if (state.mode === 'ending') {
        if (k === 'enter' || k === 'escape') { state.mode = 'play'; state.ending = null; }
        return;
      }
      if (k === 'escape' || k === 'p') {
        if (state.panel && state.panel !== 'pause') state.panel = '';
        else togglePanel('pause');
        return;
      }
      if (k === 'n') { EW.popup(state, EW.audio.toggleMute() ? '🔇 Muted' : '🔊 Sound on', '#cfd8e6'); return; }
      if (k === 'm') { togglePanel('map'); return; }
      if (k === 'j') { togglePanel('journal'); return; }
      if (k === 't') { togglePanel('talents'); return; }
      if (k === 'h') { togglePanel('help'); return; }
      if (k === 'b') { togglePanel('codex'); return; }
      if (k === 'i') { togglePanel('inventory'); return; }
      if (state.panel) return;
      if (k === 'e') EW.interact(state);
      else if (k === 'c') EW.cook(state);
      else if (k === 'k') EW.heavyAttack(state);
      else if (k === 'f') EW.shootBow(state);
      else if (k === 'space') EW.tryRoll(state, input);
      else if (k === '1') EW.useSkill(state, 'fire');
      else if (k === '2') EW.useSkill(state, 'heal');
      else if (k === '3') EW.useSkill(state, 'dash');
      else if (k === '4') EW.usePotion(state);
      else if (k === '5') EW.eatMeal(state);
    }
    function startGame(continueSave) {
      EW.audio.init();
      if (continueSave && EW.loadGame(state)) EW.popup(state, '🏮 Welcome back, warden. The beacons remember you.', '#ffd94d');
      state.mode = 'play'; state.panel = '';
      state.banner = { title: EW.regionById(state.regionId).name, sub: EW.regionById(state.regionId).sub, t: 3.2,
                       color: EW.regionById(state.regionId).accent };
    }
    EW._startGame = startGame;

    canvas.addEventListener('mousemove', function (ev) {
      input.mouseX = ev.clientX; input.mouseY = ev.clientY;
    });
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    canvas.addEventListener('mousedown', function (ev) {
      EW.audio.init();
      input.mouseX = ev.clientX; input.mouseY = ev.clientY;
      // Buttons first (menus, panels, skill bar, tracker).
      for (var i = state.buttons.length - 1; i >= 0; i--) {
        var b = state.buttons[i];
        if (ev.clientX >= b.x && ev.clientX <= b.x + b.w && ev.clientY >= b.y && ev.clientY <= b.y + b.h) {
          handleButton(b.action);
          return;
        }
      }
      if (state.mode !== 'play' || state.panel) return;
      if (ev.button === 2) EW.shootBow(state);
      else EW.lightAttack(state);
    });
    function handleButton(action) {
      EW.sfx('ui');
      if (action.indexOf('title:') === 0) {
        var what = action.slice(6);
        if (what === 'start') startGame(state.hasSave);
        else if (what === 'new') { EW.clearSave(); var fresh = EW.newState(seed); copyState(state, fresh); state.hasSave = false; startGame(false); }
        else if (what === 'help') { state.mode = 'play'; state.panel = 'help'; }
        else if (what === 'difficulty') {
          var order = EW.DIFFICULTIES.map(function (d) { return d.id; });
          state.difficulty = order[(order.indexOf(state.difficulty) + 1) % order.length];
          EW.popup(state, 'Difficulty: ' + EW.difficultyOf(state).name, '#ffd94d');
        }
        return;
      }
      if (action === 'ending:continue') { state.mode = 'play'; state.ending = null; return; }
      if (action.indexOf('pause:') === 0) {
        var pa = action.slice(6);
        if (pa === 'resume') state.panel = '';
        else if (pa === 'mute') EW.audio.toggleMute();
        else if (pa === 'save') { EW.saveGame(state); EW.popup(state, '💾 Saved.', '#a8e6a1'); state.panel = ''; }
        else if (pa === 'restart') { EW.clearSave(); copyState(state, EW.newState(seed)); state.mode = 'title'; state.panel = ''; state.hasSave = false; }
        else state.panel = pa;
        return;
      }
      if (action.indexOf('track:') === 0) {
        state.trackedId = action.slice(6);
        var q = EW.questById(state.trackedId);
        EW.popup(state, '◆ Tracking: ' + (q ? q.name : ''), '#ffd94d');
        return;
      }
      if (action.indexOf('travel:') === 0) {
        var reg = EW.regionById(action.slice(7));
        if (state.beacons[reg.id]) {
          state.player.x = reg.beacon.x; state.player.y = reg.beacon.y + 90;
          state.camera.x = state.player.x; state.camera.y = state.player.y;
          state.regionId = reg.id; state.visited[reg.id] = true; state.panel = '';
          state.banner = { title: reg.name, sub: reg.sub + ' · ' + reg.weather, t: 3.2, color: reg.accent };
          EW.sfx('beacon');
          EW.burst(state, state.player.x, state.player.y - 20, '#ffb84d', 30, 140);
        }
        return;
      }
      if (action.indexOf('sell:') === 0) {
        var good = action.slice(5);
        if (state.inventory[good] > 0) {
          state.inventory[good]--;
          state.player.gold += EW.SELL_PRICES[good];
          EW.sfx('coin');
          EW.popup(state, 'Sold 1 ' + good + ' for ' + EW.SELL_PRICES[good] + ' gold.', '#ffd94d');
        } else EW.popup(state, 'You have no ' + good + ' to sell.', '#ff9a8a');
        return;
      }
      if (action.indexOf('buy:') === 0) {
        var item = EW.shopStock(state).filter(function (x) { return x.id === action.slice(4); })[0];
        if (item) EW.buyItem(state, item);
        return;
      }
      if (action.indexOf('talent:') === 0) {
        var id = action.slice(7), p = state.player;
        var skill = EW.SKILLS.filter(function (x) { return x.id === id; })[0];
        if (skill && !p.talents[id] && p.talentPts > 0) {
          p.talents[id] = true; p.talentPts--;
          EW.popup(state, '✦ Learned ' + skill.name + ': ' + skill.desc, '#ffd94d');
          EW.sfx('levelup');
        }
        return;
      }
      if (action.indexOf('skill') === 0) {
        var idx = parseInt(action.slice(5), 10);
        if (idx === 0) EW.lightAttack(state);
        else if (idx === 1) EW.heavyAttack(state);
        else if (idx === 2) EW.shootBow(state);
        else if (idx === 3) EW.useSkill(state, 'fire');
        else if (idx === 4) EW.useSkill(state, 'heal');
        else if (idx === 5) EW.useSkill(state, 'dash');
        else if (idx === 6) EW.tryRoll(state, input);
        return;
      }
    }
    function copyState(dst, src) {
      Object.keys(src).forEach(function (key) { dst[key] = src[key]; });
      dst.view = { w: window.innerWidth, h: window.innerHeight };
    }

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      refreshInput();
      EW.update(state, dt, input);
      g.save();
      if (state.shake > 0) g.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      EW.render(state, g);
      g.restore();
      if (state.mode === 'title') EW.drawTitle(state, g);
      else if (state.mode === 'ending') { EW.drawHud(state, g); EW.drawEnding(state, g); }
      else EW.drawHud(state, g);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', EW.boot);
  else EW.boot();
})();
