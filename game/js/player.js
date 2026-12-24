// Emberfall Wilds — player.js : the lantern warden: stats, movement, combat kit.
(function () {
  'use strict';

  EW.newPlayer = function () {
    return {
      x: 1700, y: 1380, vx: 0, vy: 0, r: 16, face: 1, aim: 0, walkPh: 0, moving: false,
      hp: 120, maxHp: 120, stamina: 100, maxStamina: 100,
      level: 1, xp: 0, xpNext: 80, talentPts: 1, talents: {},
      gold: 60, shards: 0, lore: 0, potions: 3, meals: 1, arrows: 40,
      equip: { weapon: 1, armor: 1, core: 1 },
      combo: 0, comboTimer: 0, attackCd: 0, attackAnim: 0, attackKind: '',
      rollT: 0, rollDx: 0, rollDy: 0, blocking: false, hurtT: 0, iframes: 0,
      bowCd: 0, bowCount: 0, skills: { fire: 0, heal: 0, dash: 0 },
      stats: { kills: 0, bowHits: 0, combos3: 0, cooked: 0, fished: 0, deaths: 0 }
    };
  };

  EW.playerDerived = function (p) {
    var w = EW.equipOf('weapon', p.equip.weapon), a = EW.equipOf('armor', p.equip.armor),
        c = EW.equipOf('core', p.equip.core);
    return {
      sword: w.stat * (p.talents.sword1 ? 1.15 : 1),
      bow: (6 + w.stat * 0.7) * (p.talents.bow1 ? 1.2 : 1),
      armor: a.stat,
      glow: (150 + c.stat * 45) * (p.talents.lamp1 ? 1.45 : 1),
      speed: 212
    };
  };

  EW.gainXp = function (state, amount) {
    var p = state.player;
    p.xp += amount;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext; p.level++; p.talentPts++;
      p.xpNext = Math.floor(80 * Math.pow(1.32, p.level - 1));
      p.maxHp += 12; p.hp = Math.min(p.maxHp, p.hp + 40);
      EW.popup(state, 'LEVEL UP!  Lv ' + p.level + '  ·  +1 talent point (T)', '#ffd94d');
      EW.sfx('levelup');
      EW.burst(state, p.x, p.y - 20, '#ffd94d', 26, 130);
      EW.questEvent(state, 'level', { level: p.level });
    }
  };

  EW.healPlayer = function (state, amount) {
    var p = state.player;
    var before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + amount);
    if (p.hp > before) EW.floatText(state, p.x, p.y - 34, '+' + Math.round(p.hp - before), '#7be382', 17);
  };

  EW.damagePlayer = function (state, raw, fromX, fromY) {
    var p = state.player;
    if (p.iframes > 0 || p.rollT > 0 || state.mode !== 'play') return 0;
    var d = EW.playerDerived(p), dmg = Math.max(1, raw - d.armor);
    if (p.blocking) {
      dmg = Math.max(1, Math.round(dmg * 0.25));
      EW.sfx('block');
      EW.burst(state, p.x, p.y - 10, '#bcd6ff', 8, 90);
      p.stamina = Math.max(0, p.stamina - 12);
    } else EW.sfx('hurt');
    p.hp -= dmg; p.hurtT = 0.35; p.iframes = 0.45;
    EW.floatText(state, p.x, p.y - 38, '-' + Math.round(dmg), '#ff6b5e', 18);
    if (fromX !== undefined) {
      var ang = Math.atan2(p.y - fromY, p.x - fromX);
      p.vx += Math.cos(ang) * 190; p.vy += Math.sin(ang) * 190;
    }
    if (p.hp <= 0) EW.playerDown(state);
    return dmg;
  };

  EW.playerDown = function (state) {
    var p = state.player;
    p.stats.deaths++;
    EW.sfx('die');
    EW.popup(state, 'The lantern gutters… you wake at the last campfire.', '#ff9a8a');
    var fire = EW.CAMPFIRES[0], best = 1e18;
    for (var i = 0; i < EW.CAMPFIRES.length; i++) {
      var dd = EW.dist(p.x, p.y, EW.CAMPFIRES[i].x, EW.CAMPFIRES[i].y);
      if (dd < best) { best = dd; fire = EW.CAMPFIRES[i]; }
    }
    p.x = fire.x + 40; p.y = fire.y + 30; p.vx = p.vy = 0;
    p.hp = p.maxHp; p.stamina = p.maxStamina; p.gold = Math.max(0, p.gold - 15);
    state.camera.x = p.x; state.camera.y = p.y;
  };

  // Movement + stamina + terrain feel (ice slides, sand/lava drag, water slows).
  EW.updatePlayer = function (state, dt, input) {
    var p = state.player, d = EW.playerDerived(p);
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.bowCd = Math.max(0, p.bowCd - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.iframes = Math.max(0, p.iframes - dt);
    p.comboTimer -= dt;
    if (p.comboTimer <= 0) p.combo = 0;
    for (var k in p.skills) p.skills[k] = Math.max(0, p.skills[k] - dt);

    var mx = input.mx, my = input.my;
    var mag = Math.sqrt(mx * mx + my * my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    p.moving = mag > 0.05;
    var tile = EW.tileAt(p.x, p.y, state.tide);
    var speedMul = tile === 'sand' ? 0.82 : (tile === 'water' ? 0.55 : (tile === 'snow' ? 0.9 : 1));
    var sprint = input.sprint && p.stamina > 1 && p.moving;
    if (sprint) { speedMul *= 1.45; p.stamina = Math.max(0, p.stamina - 26 * dt); }
    else p.stamina = Math.min(p.maxStamina, p.stamina + (p.blocking ? 6 : 17) * dt);
    p.blocking = !!input.block && p.rollT <= 0;
    if (p.blocking) speedMul *= 0.45;

    if (p.rollT > 0) {
      p.rollT -= dt;
      p.vx = p.rollDx * 430; p.vy = p.rollDy * 430;
      if (Math.random() < 0.7) EW.burst(state, p.x, p.y + 8, '#d8c9a8', 1, 30);
    } else if (tile === 'ice') {
      // Ice: velocity persists, steering is a suggestion.
      p.vx += mx * d.speed * 2.2 * dt; p.vy += my * d.speed * 2.2 * dt;
      p.vx *= Math.pow(0.35, dt); p.vy *= Math.pow(0.35, dt);
      var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy), cap = d.speed * 1.5;
      if (sp > cap) { p.vx *= cap / sp; p.vy *= cap / sp; }
    } else {
      var accel = 10;
      p.vx += (mx * d.speed * speedMul - p.vx) * Math.min(1, accel * dt);
      p.vy += (my * d.speed * speedMul - p.vy) * Math.min(1, accel * dt);
    }
    // Knockback decay is folded into vx/vy above; integrate with collision, axis separated.
    var nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (!EW.collides(state, nx, p.y, p.r)) p.x = nx; else p.vx *= 0.3;
    if (!EW.collides(state, p.x, ny, p.r)) p.y = ny; else p.vy *= 0.3;
    if (p.moving) {
      p.walkPh += dt * (sprint ? 13 : 9.5);
      if (mx !== 0) p.face = mx > 0 ? 1 : -1;
    }
    p.aim = Math.atan2(input.mouseY - state.view.h / 2, input.mouseX - state.view.w / 2);
    if (tile === 'lava' && state.time % 0.5 < dt) {
      EW.damagePlayer(state, 9);
      EW.popup(state, 'Lava crack! Keep moving, warden.', '#ff9a5e');
    }
    // Region entry banner + visit tracking.
    var reg = EW.regionAt(p.x, p.y);
    if (reg.id !== state.regionId) {
      state.regionId = reg.id;
      state.banner = { title: reg.name, sub: reg.sub + '  ·  ' + reg.weather, t: 3.2, color: reg.accent };
      state.visited[reg.id] = true;
      EW.questEvent(state, 'visit', { region: reg.id, count: Object.keys(state.visited).length });
      if (Object.keys(state.visited).length >= 5) EW.award(state, 'a7');
    }
    // Firefly collection by walking through them.
    var flies = state.world.fireflies;
    for (var i = 0; i < flies.length; i++) {
      if (!flies[i].got && EW.dist(p.x, p.y, flies[i].x, flies[i].y) < 34) {
        flies[i].got = true;
        EW.sfx('shard');
        EW.floatText(state, p.x, p.y - 36, 'Firefly caught', '#c8ffb0', 14);
        EW.questEvent(state, 'firefly', {});
      }
    }
  };

  EW.tryRoll = function (state, input) {
    var p = state.player;
    if (p.rollT > 0 || p.stamina < 18) return false;
    var dx = input.mx, dy = input.my;
    if (dx === 0 && dy === 0) { dx = Math.cos(p.aim); dy = Math.sin(p.aim); }
    var m = Math.sqrt(dx * dx + dy * dy) || 1;
    p.rollDx = dx / m; p.rollDy = dy / m; p.rollT = 0.34;
    p.stamina -= 18; p.iframes = Math.max(p.iframes, 0.36);
    EW.sfx('roll');
    return true;
  };
})();
