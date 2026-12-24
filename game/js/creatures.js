// Emberfall Wilds — creatures.js : 18 types, distinct AI, elites, guardians, the Mist King.
(function () {
  'use strict';

  var SPAWNS = [
    // [creatureId, x, y, elite]
    ['mistwolf', 900, 1150], ['mistwolf', 960, 1080], ['mistwolf', 840, 1220],
    ['mistwolf', 520, 700], ['mistwolf', 700, 1300], ['fogimp', 640, 760], ['fogimp', 420, 1080],
    ['thornboar', 520, 1240], ['thornboar', 600, 1180], ['thornboar', 380, 900], ['thornboar', 760, 1420],
    ['lanternmoth', 1580, 1080], ['lanternmoth', 1860, 1500], ['fieldhare', 1420, 1520], ['fieldhare', 2020, 1180],
    ['brinecrab', 1200, 2220], ['brinecrab', 1280, 2160], ['brinecrab', 1120, 2300], ['brinecrab', 1450, 2240],
    ['brinecrab', 760, 2320], ['brinecrab', 560, 2140], ['tidewraith', 820, 1980], ['tidewraith', 1180, 2040],
    ['gullfiend', 1020, 2100], ['gullfiend', 700, 2040],
    ['emberhound', 2920, 1400], ['emberhound', 2980, 1320], ['emberhound', 2860, 1480],
    ['emberhound', 2620, 960], ['emberhound', 3060, 1150], ['ashgolem', 2760, 1420], ['ashgolem', 3000, 900],
    ['cindersprite', 2680, 1080], ['cindersprite', 2960, 1240],
    ['frostfox', 2200, 460], ['frostfox', 2280, 380], ['frostfox', 2080, 520], ['frostfox', 2560, 420],
    ['icewight', 2480, 520], ['icewight', 2220, 240], ['snowowl', 2320, 300], ['snowowl', 2620, 360],
    ['miststag', 620, 760, 1], ['wreckknight', 980, 1960, 1], ['peakdrake', 2820, 980, 1],
    ['mistwolf', 620, 900, 1], ['icewight', 2380, 420, 1],
    ['mistwolf', 1040, 760], ['fogimp', 880, 1480], ['thornboar', 1080, 1320],
    ['lanternmoth', 1320, 1080], ['fieldhare', 2140, 1520], ['fieldhare', 1260, 1640],
    ['brinecrab', 1680, 2260], ['tidewraith', 1480, 2060], ['gullfiend', 1760, 2140],
    ['emberhound', 2480, 1500], ['ashgolem', 3120, 1620], ['cindersprite', 2560, 820],
    ['frostfox', 2860, 300], ['icewight', 1980, 420], ['snowowl', 2080, 200],
    ['mistwolf', 340, 560], ['brinecrab', 300, 2320], ['emberhound', 3220, 760]
  ];

  EW.spawnCreature = function (state, id, x, y, elite, guardianFor) {
    var def = EW.creatureById(id);
    var mul = (elite ? 2.1 : 1) * EW.difficultyOf(state).foeHp;
    var c = {
      id: id, def: def, name: (elite ? 'Elite ' : '') + def.name,
      x: x, y: y, homeX: x, homeY: y, vx: 0, vy: 0, r: def.r * (elite ? 1.25 : 1),
      hp: Math.round(def.hp * mul), maxHp: Math.round(def.hp * mul),
      dmg: Math.round(def.dmg * (elite ? 1.35 : 1) * EW.difficultyOf(state).foeDmg), elite: !!elite,
      guardianFor: guardianFor || '', state: 'idle', ph: Math.random() * 6.28,
      atkCd: 0, shootCd: 1 + Math.random(), hurtT: 0, face: 1, dead: false, respawnT: 0,
      wanderT: Math.random() * 3, tx: x, ty: y, bossPhase: 0
    };
    state.creatures.push(c);
    return c;
  };

  EW.buildCreatures = function (state) {
    state.creatures = [];
    for (var i = 0; i < SPAWNS.length; i++)
      EW.spawnCreature(state, SPAWNS[i][0], SPAWNS[i][1], SPAWNS[i][2], SPAWNS[i][3]);
    // Beacon guardians: one named elite per beacon (village gets a moth-swarm alpha).
    EW.spawnCreature(state, 'lanternmoth', 1700, 1040, true, 'village');
    EW.spawnCreature(state, 'miststag', 620, 740, true, 'mistwood');
    EW.spawnCreature(state, 'wreckknight', 980, 1940, true, 'coast');
    EW.spawnCreature(state, 'peakdrake', 2820, 960, true, 'peaks');
    EW.spawnCreature(state, 'icewight', 2380, 400, true, 'frost');
  };

  EW.damageCreature = function (state, c, raw, opts) {
    opts = opts || {};
    if (c.dead) return 0;
    var p = state.player, dmg = raw * EW.difficultyOf(state).playerDmg;
    if (p.talents.sword3 && !opts.bow && c.hp < c.maxHp * 0.3) dmg *= 1.4;
    var crit = Math.random() < (opts.critChance || 0.12);
    if (crit) dmg *= 1.7;
    dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
    c.hp -= dmg; c.hurtT = 0.22; c.state = 'chase';
    EW.floatText(state, c.x + (Math.random() * 24 - 12), c.y - c.r - 8,
                 (crit ? 'CRIT ' : '') + dmg, crit ? '#ffd94d' : '#ffffff', crit ? 21 : 16);
    EW.burst(state, c.x, c.y, c.def.color, crit ? 14 : 7, 110);
    EW.sfx(crit ? 'crit' : 'hit');
    if (opts.knock) {
      var ang = Math.atan2(c.y - p.y, c.x - p.x);
      c.vx += Math.cos(ang) * opts.knock; c.vy += Math.sin(ang) * opts.knock;
    }
    if (c.hp <= 0) EW.killCreature(state, c);
    return dmg;
  };

  EW.killCreature = function (state, c) {
    c.dead = true; c.respawnT = c.guardianFor || c.def.ai === 'boss' ? 0 : 45;
    var p = state.player;
    p.stats.kills++;
    state.codex[c.id] = (state.codex[c.id] || 0) + 1;
    EW.burst(state, c.x, c.y, c.def.color, 30, 170);
    EW.burst(state, c.x, c.y, '#ffffff', 12, 90);
    var gold = Math.round(c.def.gold * (c.elite ? 2.4 : 1) * (0.8 + Math.random() * 0.5) *
      (state.difficulty === 'nightmare' ? 1.5 : 1));
    p.gold += gold;
    EW.floatText(state, c.x, c.y - 30, '+' + gold + ' gold', '#ffd94d', 15);
    EW.gainXp(state, Math.round(c.def.xp * (c.elite ? 2 : 1)));
    if (Math.random() < 0.16) { p.potions++; EW.floatText(state, c.x, c.y - 48, '+1 potion', '#ff9ad5', 14); }
    if (Math.random() < 0.2) { p.arrows += 6; EW.floatText(state, c.x, c.y - 62, '+6 arrows', '#bcd6ff', 13); }
    if (p.gold >= 500) EW.award(state, 'a8');
    EW.questEvent(state, 'kill', { creature: c.id });
    if (c.guardianFor) {
      state.guardianDown[c.guardianFor] = true;
      EW.popup(state, c.name + ' falls! The ' + EW.regionById(c.guardianFor).name + ' beacon can be lit (E).', '#ffd94d');
      EW.sfx('quest');
    }
    if (c.def.ai === 'boss') EW.onBossDefeated(state);
    if (state.boss === c) state.boss = null;
  };

  function moveToward(state, c, tx, ty, speed, dt) {
    var ang = Math.atan2(ty - c.y, tx - c.x);
    c.face = Math.cos(ang) >= 0 ? 1 : -1;
    var nx = c.x + (Math.cos(ang) * speed + c.vx) * dt;
    var ny = c.y + (Math.sin(ang) * speed + c.vy) * dt;
    if (!EW.collides(state, nx, c.y, c.r)) c.x = nx;
    if (!EW.collides(state, c.x, ny, c.r)) c.y = ny;
  }

  EW.updateCreatures = function (state, dt) {
    var p = state.player;
    for (var i = 0; i < state.creatures.length; i++) {
      var c = state.creatures[i];
      if (c.dead) {
        if (c.respawnT > 0) {
          c.respawnT -= dt;
          if (c.respawnT <= 0 && EW.dist(c.homeX, c.homeY, p.x, p.y) > 520) {
            c.dead = false; c.hp = c.maxHp; c.x = c.homeX; c.y = c.homeY; c.state = 'idle';
          } else if (c.respawnT <= 0) c.respawnT = 4;
        }
        continue;
      }
      c.ph += dt * 4; c.hurtT = Math.max(0, c.hurtT - dt);
      c.atkCd = Math.max(0, c.atkCd - dt); c.shootCd = Math.max(0, c.shootCd - dt);
      c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt);
      var d = EW.dist(c.x, c.y, p.x, p.y);
      var aggro = c.def.ai === 'boss' ? 620 : (c.elite ? 380 : 300);
      var nightBonus = state.darkness > 0.55 ? 60 : 0;
      if (c.def.ai === 'flee') {
        if (d < 190) {
          var fa = Math.atan2(c.y - p.y, c.x - p.x);
          moveToward(state, c, c.x + Math.cos(fa) * 120, c.y + Math.sin(fa) * 120, c.def.speed, dt);
        } else wander(state, c, dt);
        continue;
      }
      if (d < aggro + nightBonus && state.mode === 'play') c.state = 'chase';
      if (d > aggro + 260 && c.def.ai !== 'boss') c.state = 'idle';
      if (c.state !== 'chase') { wander(state, c, dt); continue; }
      // --- combat AI by type ---
      if (c.def.ai === 'ranged') {
        if (d < 190) moveToward(state, c, c.x + (c.x - p.x), c.y + (c.y - p.y), c.def.speed * 0.85, dt);
        else if (d > 320) moveToward(state, c, p.x, p.y, c.def.speed, dt);
        else c.face = p.x >= c.x ? 1 : -1;
        if (c.shootCd <= 0 && d < 380) {
          c.shootCd = 2.1;
          var sa = Math.atan2(p.y - c.y, p.x - c.x);
          state.projectiles.push({ x: c.x, y: c.y - 8, vx: Math.cos(sa) * 300, vy: Math.sin(sa) * 300,
                                   dmg: c.dmg, friendly: false, color: c.def.color, r: 7, life: 1.6 });
        }
      } else if (c.def.ai === 'pack') {
        // Pack members flank: offset target perpendicular by index parity.
        var side = (i % 2 === 0 ? 1 : -1) * 56;
        var pa = Math.atan2(p.y - c.y, p.x - c.x) + Math.PI / 2;
        var tx = d > 90 ? p.x + Math.cos(pa) * side : p.x;
        var ty = d > 90 ? p.y + Math.sin(pa) * side : p.y;
        moveToward(state, c, tx, ty, c.def.speed, dt);
        melee(state, c, d, dt);
      } else if (c.def.ai === 'boss') {
        bossAI(state, c, d, dt);
      } else { // chase / patrol
        moveToward(state, c, p.x, p.y, c.def.speed, dt);
        melee(state, c, d, dt);
      }
    }
  };

  function wander(state, c, dt) {
    c.wanderT -= dt;
    if (c.wanderT <= 0) {
      c.wanderT = 2 + Math.random() * 3;
      var a = Math.random() * 6.28, r = 40 + Math.random() * 130;
      c.tx = c.homeX + Math.cos(a) * r; c.ty = c.homeY + Math.sin(a) * r;
    }
    if (EW.dist(c.x, c.y, c.tx, c.ty) > 12)
      moveToward(state, c, c.tx, c.ty, c.def.speed * 0.35, dt);
  }
  function melee(state, c, d, dt) {
    if (d < c.r + 30 && c.atkCd <= 0) {
      c.atkCd = 1.05;
      EW.damagePlayer(state, c.dmg, c.x, c.y);
    }
  }
  function bossAI(state, c, d, dt) {
    state.boss = c;
    var p = state.player;
    var phase = c.hp < c.maxHp * 0.33 ? 2 : (c.hp < c.maxHp * 0.66 ? 1 : 0);
    if (phase !== c.bossPhase) {
      c.bossPhase = phase;
      EW.popup(state, 'The Mist King ' + (phase === 1 ? 'calls the fog closer!' : 'is furious — mist bolts everywhere!'), '#cfd8e6');
      EW.sfx('boss');
      for (var s = 0; s < 3 + phase * 2; s++)
        EW.spawnCreature(state, phase === 2 ? 'icewight' : 'fogimp',
                         c.x + Math.cos(s * 2.1) * 170, c.y + Math.sin(s * 2.1) * 170, false);
    }
    moveToward(state, c, p.x, p.y, c.def.speed * (1 + phase * 0.22), dt);
    melee(state, c, d, dt);
    if (c.shootCd <= 0 && d < 560) {
      c.shootCd = phase === 2 ? 1.5 : 2.3;
      var n = 3 + phase * 2, base = Math.atan2(p.y - c.y, p.x - c.x);
      for (var k = 0; k < n; k++) {
        var a = base + (k - (n - 1) / 2) * 0.22;
        state.projectiles.push({ x: c.x, y: c.y - 14, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320,
                                 dmg: 16, friendly: false, color: '#cfd8e6', r: 9, life: 2 });
      }
      EW.sfx('fire');
    }
  }

  EW.updateProjectiles = function (state, dt) {
    var p = state.player;
    for (var i = state.projectiles.length - 1; i >= 0; i--) {
      var pr = state.projectiles[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      var kill = pr.life <= 0;
      if (!kill && pr.friendly) {
        for (var j = 0; j < state.creatures.length; j++) {
          var c = state.creatures[j];
          if (c.dead) continue;
          if (EW.dist(pr.x, pr.y, c.x, c.y) < c.r + pr.r) {
            EW.damageCreature(state, c, pr.dmg, { bow: true, knock: 60 });
            p.stats.bowHits++;
            if (p.stats.bowHits >= 25) EW.award(state, 'a4');
            if (!pr.pierce) { kill = true; break; }
          }
        }
      } else if (!kill && !pr.friendly) {
        if (EW.dist(pr.x, pr.y, p.x, p.y) < p.r + pr.r) {
          EW.damagePlayer(state, pr.dmg, pr.x - pr.vx * 0.05, pr.y - pr.vy * 0.05);
          kill = true;
        }
      }
      if (kill) state.projectiles.splice(i, 1);
    }
  };
})();
