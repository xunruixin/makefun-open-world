// Emberfall Wilds — hud.js : dense HUD, minimap, panels (map/journal/talents/shop/help).
(function () {
  'use strict';
  var rr = EW.rr;

  function panel(g, x, y, w, h, alpha) {
    g.fillStyle = 'rgba(16,18,36,' + (alpha === undefined ? 0.82 : alpha) + ')';
    rr(g, x, y, w, h, 14); g.fill();
    g.strokeStyle = 'rgba(255,205,120,0.5)'; g.lineWidth = 1.6; g.stroke();
  }
  EW.hudPanel = panel;
  function bar(g, x, y, w, h, frac, color, label) {
    g.fillStyle = 'rgba(10,10,24,0.78)'; rr(g, x - 2, y - 2, w + 4, h + 4, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, x, y, w, h, 5); g.fill();
    if (frac > 0.01) { g.fillStyle = color; rr(g, x, y, Math.max(8, w * EW.clamp(frac, 0, 1)), h, 5); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, y + 2, Math.max(0, w * EW.clamp(frac, 0, 1) - 6), 3);
    if (label) {
      g.font = 'bold 11.5px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff';
      g.fillText(label, x + w / 2, y + h - 3.5);
    }
  }
  EW.hudBar = bar;

  EW.drawHud = function (state, g) {
    var vw = state.view.w, vh = state.view.h, p = state.player, t = state.time;
    state.buttons = [];

    // ---- Top-left: portrait, bars, level ----
    panel(g, 14, 12, 330, 104);
    // Portrait medallion.
    g.fillStyle = '#2e6e8e'; g.beginPath(); g.arc(56, 54, 31, 0, 6.29); g.fill();
    g.strokeStyle = '#ffd94d'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(56, 50, 16, 0, 6.29); g.fill();
    g.fillStyle = '#ffb84d';
    g.beginPath(); g.ellipse(56, 38, 22, 7, 0, 0, 6.29); g.fill();
    rr(g, 44, 20, 24, 18, 6); g.fill();
    g.fillStyle = '#26304a';
    g.beginPath(); g.arc(50, 50, 2.4, 0, 6.29); g.arc(62, 50, 2.4, 0, 6.29); g.fill();
    g.strokeStyle = '#a86a4a'; g.lineWidth = 2;
    g.beginPath(); g.arc(56, 55, 6, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = '#ffd98a'; rr(g, 78, 66, 13, 17, 3); g.fill();
    g.strokeStyle = '#3e3a52'; g.lineWidth = 2; g.strokeRect(78, 66, 13, 17);
    g.textAlign = 'left';
    g.fillStyle = '#ffd94d'; g.font = 'bold 16px system-ui, sans-serif';
    g.fillText('Emberfall Warden', 98, 36);
    g.fillStyle = '#cfd8e6'; g.font = 'bold 12px system-ui, sans-serif';
    g.fillText('Lv ' + p.level + (p.talentPts > 0 ? '   ✦ ' + p.talentPts + ' talent pt (T)' : ''), 248, 36);
    var hpFrac = p.hp / p.maxHp;
    bar(g, 98, 44, 232, 17, hpFrac, hpFrac < 0.28 ? '#e04a3a' : '#e05a6e',
        'HP  ' + Math.ceil(p.hp) + ' / ' + p.maxHp);
    bar(g, 98, 66, 232, 13, p.stamina / p.maxStamina, '#5ec86e', 'Stamina ' + Math.round(p.stamina));
    bar(g, 98, 84, 232, 13, p.xp / p.xpNext, '#9a6fc9', 'XP ' + p.xp + ' / ' + p.xpNext);
    if (hpFrac < 0.28 && state.mode === 'play') {
      g.fillStyle = 'rgba(224,60,40,' + (0.10 + Math.sin(t * 6) * 0.06) + ')';
      g.fillRect(0, 0, vw, vh);
    }

    // ---- Top-center: clock, weather, region, beacons ----
    var reg = EW.regionById(state.regionId);
    panel(g, vw / 2 - 196, 12, 392, 56);
    var dayFrac = state.dayT; // 0 dawn .. 1 next dawn
    var hh = Math.floor((6 + dayFrac * 24) % 24), mm = Math.floor(((6 + dayFrac * 24) % 1) * 60);
    g.textAlign = 'center';
    g.fillStyle = '#ffd94d'; g.font = 'bold 17px system-ui, sans-serif';
    g.fillText((state.darkness > 0.55 ? '🌙 ' : '☀ ') + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm +
               '   ' + reg.icon + ' ' + reg.weather, vw / 2, 36);
    g.fillStyle = '#cfd8e6'; g.font = 'bold 12.5px system-ui, sans-serif';
    var lit = EW.REGIONS.filter(function (r) { return state.beacons[r.id]; }).length;
    g.fillText(reg.name + '   ·   Beacons ' + lit + '/5   ·   ' + EW.fmtTime(state.elapsed) + ' played', vw / 2, 57);
    // Day arc.
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3;
    g.beginPath(); g.arc(vw / 2 - 168, 44, 15, Math.PI, 0); g.stroke();
    var sunA = Math.PI + dayFrac * Math.PI;
    g.fillStyle = state.darkness > 0.55 ? '#dfe8ff' : '#ffd94d';
    g.beginPath(); g.arc(vw / 2 - 168 + Math.cos(sunA) * 15, 44 + Math.sin(sunA) * 15, 4.6, 0, 6.29); g.fill();

    // ---- Top-right: minimap ----
    drawMinimap(state, g, vw - 224, 12, 210, 160);

    // ---- Right: quest tracker ----
    drawTracker(state, g, vw - 300, 208, 286);

    // ---- Bottom-left: currencies + consumables ----
    panel(g, 14, vh - 96, 252, 82);
    g.textAlign = 'left'; g.font = 'bold 15px system-ui, sans-serif';
    g.fillStyle = '#ffd94d'; g.fillText('🪙 ' + p.gold + ' gold', 28, vh - 66);
    g.fillStyle = '#ffe9a8'; g.fillText('★ ' + p.shards + '/30 shards', 150, vh - 66);
    g.fillStyle = '#d9c9ff'; g.fillText('📜 ' + p.lore + '/12 lore', 28, vh - 42);
    g.fillStyle = '#ffb8d9'; g.fillText('🧪 ' + p.potions + '  (4)', 150, vh - 42);
    g.fillStyle = '#bcd6ff'; g.font = 'bold 12.5px system-ui, sans-serif';
    g.fillText('🍲 ' + p.meals + ' meals (5)    ➶ ' + p.arrows + ' arrows', 28, vh - 22);

    // ---- Bottom-center: skill bar ----
    drawSkillBar(state, g, vw / 2, vh - 14);

    // ---- Bottom-right: controls hint ----
    panel(g, vw - 300, vh - 96, 286, 82, 0.66);
    g.fillStyle = '#cfd8e6'; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left';
    g.fillText('WASD move · Click sword · K heavy · Space roll', vw - 286, vh - 70);
    g.fillText('Shift block/sprint · RMB/F bow · 1/2/3 skills', vw - 286, vh - 50);
    g.fillText('E interact · M map · J journal · T talents · B codex', vw - 286, vh - 30);

    // ---- Boss bar ----
    if (state.boss && !state.boss.dead) {
      var b = state.boss, bw = Math.min(760, vw - 320);
      panel(g, vw / 2 - bw / 2 - 14, 80, bw + 28, 58, 0.86);
      g.textAlign = 'center'; g.fillStyle = '#ffd9d9'; g.font = 'bold 18px system-ui, sans-serif';
      g.fillText('👑 ' + b.name + '   ·   phase ' + (b.bossPhase + 1) + '/3', vw / 2, 104);
      bar(g, vw / 2 - bw / 2, 112, bw, 16, b.hp / b.maxHp, '#c93a5e',
          Math.ceil(b.hp) + ' / ' + b.maxHp);
    }

    // ---- Region banner ----
    if (state.banner && state.banner.t > 0) {
      var ba = EW.clamp(state.banner.t, 0, 1);
      g.globalAlpha = ba;
      g.textAlign = 'center';
      g.font = 'bold 46px Georgia, serif';
      g.lineWidth = 7; g.strokeStyle = 'rgba(16,14,34,0.85)';
      g.strokeText(state.banner.title, vw / 2, 168);
      g.fillStyle = state.banner.color || '#ffd94d';
      g.fillText(state.banner.title, vw / 2, 168);
      g.font = 'italic 17px Georgia, serif';
      g.strokeText(state.banner.sub, vw / 2, 194);
      g.fillStyle = '#f2ead8'; g.fillText(state.banner.sub, vw / 2, 194);
      g.strokeStyle = state.banner.color || '#ffd94d'; g.lineWidth = 2.4;
      var tw = g.measureText(state.banner.title).width;
      g.beginPath(); g.moveTo(vw / 2 - tw / 2 - 70, 156); g.lineTo(vw / 2 - tw / 2 - 16, 156);
      g.moveTo(vw / 2 + tw / 2 + 16, 156); g.lineTo(vw / 2 + tw / 2 + 70, 156); g.stroke();
      g.globalAlpha = 1;
    }

    // ---- Popups (quest complete / achievement / level) ----
    var py = state.banner ? 216 : (state.boss ? 150 : 150);
    state.popups.forEach(function (pop) {
      g.globalAlpha = EW.clamp(pop.t, 0, 1);
      g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center';
      var w = g.measureText(pop.text).width + 44;
      panel(g, vw / 2 - w / 2, py, w, 38, 0.9);
      g.fillStyle = pop.color; g.fillText(pop.text, vw / 2, py + 25);
      g.globalAlpha = 1;
      py += 46;
    });

    // ---- Interact prompt + dialogue ----
    if (state.prompt && state.mode === 'play' && !state.panel) {
      g.font = 'bold 15px system-ui, sans-serif'; g.textAlign = 'center';
      var pw = g.measureText(state.prompt).width + 40;
      panel(g, vw / 2 - pw / 2, vh - 168, pw, 36, 0.9);
      g.fillStyle = '#ffe9a8'; g.fillText(state.prompt, vw / 2, vh - 145);
    }
    if (state.dialogue && state.dialogue.t > 0) {
      panel(g, vw / 2 - 340, vh - 250, 680, 74, 0.92);
      g.textAlign = 'left'; g.fillStyle = '#ffd94d'; g.font = 'bold 15px system-ui, sans-serif';
      g.fillText(state.dialogue.name, vw / 2 - 318, vh - 222);
      g.fillStyle = '#f2ead8'; g.font = '14.5px system-ui, sans-serif';
      wrapText(g, state.dialogue.text, vw / 2 - 318, vh - 200, 636, 19, 2);
    }

    // Edge arrow toward the tracked quest when it is off-screen.
    var tq = EW.trackedQuest(state);
    if (tq && state.mode === 'play' && !state.panel) {
      var qx = tq.x - state.camera.x + vw / 2, qy = tq.y - state.camera.y + vh / 2;
      if (qx < 30 || qx > vw - 30 || qy < 30 || qy > vh - 30) {
        var ang = Math.atan2(qy - vh / 2, qx - vw / 2);
        var ex = EW.clamp(qx, 56, vw - 56), ey = EW.clamp(qy, 96, vh - 130);
        g.save(); g.translate(ex, ey); g.rotate(ang);
        g.fillStyle = '#ffd94d';
        g.beginPath(); g.moveTo(17, 0); g.lineTo(-9, -10); g.lineTo(-4, 0); g.lineTo(-9, 10);
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(20,18,36,0.8)'; g.lineWidth = 2; g.stroke();
        g.restore();
        g.font = 'bold 11.5px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd94d';
        g.fillText(Math.round(EW.dist(p.x, p.y, tq.x, tq.y) / 10) + 'm', ex, ey + 28);
      }
    }
    if (state.panel === 'map') drawFullMap(state, g);
    else if (state.panel === 'journal') drawJournal(state, g);
    else if (state.panel === 'talents') drawTalents(state, g);
    else if (state.panel === 'shop') drawShop(state, g);
    else if (state.panel === 'help') drawHelp(state, g);
    else if (state.panel === 'codex') drawCodex(state, g);
    else if (state.panel === 'inventory') drawInventory(state, g);
    else if (state.panel === 'pause') drawPause(state, g);
  };

  function wrapText(g, text, x, y, maxW, lh, maxLines) {
    var words = String(text).split(' '), line = '', lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(test).width > maxW && line) {
        g.fillText(line, x, y + lines * lh); lines++; line = words[i];
        if (lines >= maxLines) return;
      } else line = test;
    }
    if (line && lines < maxLines) g.fillText(line, x, y + lines * lh);
  }
  EW.wrapText = wrapText;

  function drawSkillBar(state, g, cx, bottom) {
    var p = state.player;
    var slots = [
      { icon: '⚔', label: 'Sword', key: 'Click', cd: p.attackCd, max: 0.34 },
      { icon: '🪓', label: 'Heavy', key: 'K', cd: 0, max: 1 },
      { icon: '🏹', label: 'Bow ' + p.arrows, key: 'F', cd: p.bowCd, max: p.talents.bow2 ? 0.3 : 0.46 },
      { icon: '🔥', label: 'Fire Ring', key: '1', cd: p.skills.fire, max: 9 },
      { icon: '❤', label: 'Heal', key: '2', cd: p.skills.heal, max: 16 },
      { icon: '💨', label: 'Dash Slash', key: '3', cd: p.skills.dash, max: 7 },
      { icon: '🌀', label: 'Roll', key: 'Spc', cd: 0, max: 1 },
      { icon: '🛡', label: 'Block', key: 'Shift', cd: 0, max: 1 }
    ];
    var sw = 64, gap = 7, total = slots.length * sw + (slots.length - 1) * gap;
    var x0 = cx - total / 2, y0 = bottom - 78;
    panel(g, x0 - 12, y0 - 10, total + 24, 92, 0.8);
    slots.forEach(function (s, i) {
      var x = x0 + i * (sw + gap);
      var ready = s.cd <= 0.01;
      g.fillStyle = ready ? 'rgba(52,58,96,0.95)' : 'rgba(30,32,54,0.95)';
      rr(g, x, y0, sw, 56, 10); g.fill();
      g.strokeStyle = ready ? 'rgba(255,217,77,0.75)' : 'rgba(140,150,180,0.4)';
      g.lineWidth = 1.8; g.stroke();
      g.textAlign = 'center'; g.font = '24px system-ui, sans-serif';
      g.fillStyle = '#fff'; g.fillText(s.icon, x + sw / 2, y0 + 32);
      if (!ready) {
        var frac = EW.clamp(s.cd / s.max, 0, 1);
        g.fillStyle = 'rgba(8,8,20,0.66)';
        g.fillRect(x + 3, y0 + 3, sw - 6, (56 - 6) * frac);
        g.fillStyle = '#fff'; g.font = 'bold 15px system-ui, sans-serif';
        g.fillText(s.cd.toFixed(1), x + sw / 2, y0 + 34);
      }
      g.fillStyle = '#ffd94d'; g.font = 'bold 10.5px system-ui, sans-serif';
      g.fillText(s.key, x + sw / 2, y0 + 50);
      g.fillStyle = '#cfd8e6'; g.font = '10px system-ui, sans-serif';
      g.fillText(s.label, x + sw / 2, y0 + 72);
      state.buttons.push({ x: x, y: y0, w: sw, h: 56, action: 'skill' + i });
    });
    // Combo indicator.
    if (p.combo > 0) {
      g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 16px system-ui, sans-serif';
      g.fillText('COMBO ×' + p.combo + (p.combo >= 3 ? '  FINISHER!' : ''), cx, y0 - 20);
    }
  }

  function mapProject(x, y, mx, my, mw, mh) {
    return [mx + (x / EW.WORLD.w) * mw, my + (y / EW.WORLD.h) * mh];
  }
  function drawMapBase(state, g, mx, my, mw, mh, detailed) {
    // Region washes.
    var washes = { village: '#4d7a42', mistwood: '#33503e', coast: '#c2a878', peaks: '#6e5546', frost: '#c9d9e6' };
    g.save();
    rr(g, mx, my, mw, mh, 10); g.clip();
    g.fillStyle = washes.village; g.fillRect(mx, my, mw, mh);
    var boxes = [
      ['frost', 1750, 0, 1650, 640], ['peaks', 2350, 640, 1050, 1280],
      ['mistwood', 0, 0, 1180, 1920], ['coast', 0, 1920, 3400, 680], ['village', 1180, 640, 1170, 1280]
    ];
    boxes.forEach(function (b) {
      var a = mapProject(b[1], b[2], mx, my, mw, mh), c = mapProject(b[1] + b[3], b[2] + b[4], mx, my, mw, mh);
      g.fillStyle = washes[b[0]]; g.fillRect(a[0], a[1], c[0] - a[0], c[1] - a[1]);
    });
    // Sea.
    g.fillStyle = '#357fa6';
    var sea = mapProject(0, 2380, mx, my, mw, mh);
    g.fillRect(mx, sea[1], mw, my + mh - sea[1]);
    // Roads.
    g.strokeStyle = 'rgba(230,205,160,0.85)'; g.lineWidth = detailed ? 3.4 : 2;
    EW.ROADS.forEach(function (r) {
      var a = mapProject(r[0], r[1], mx, my, mw, mh), b = mapProject(r[2], r[3], mx, my, mw, mh);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    });
    // Explored tint: unexplored regions get a mist veil on the full map.
    if (detailed) {
      boxes.forEach(function (b) {
        if (state.visited[b[0]]) return;
        var a = mapProject(b[1], b[2], mx, my, mw, mh), c = mapProject(b[1] + b[3], b[2] + b[4], mx, my, mw, mh);
        g.fillStyle = 'rgba(210,220,235,0.42)'; g.fillRect(a[0], a[1], c[0] - a[0], c[1] - a[1]);
      });
    }
    // Decorative glyphs: pines in Mistwood, peaks in Ember, waves at sea, snow in Frostmere.
    if (detailed) {
      g.font = '15px system-ui, sans-serif'; g.textAlign = 'center';
      var glyphs = [
        ['🌲', 320, 620], ['🌲', 520, 1380], ['🌲', 880, 560], ['🌲', 240, 1560],
        ['⛰', 2780, 820], ['⛰', 3020, 1520], ['🌋', 2920, 1180],
        ['❄', 2150, 220], ['❄', 2620, 180], ['❄', 2920, 420],
        ['🌊', 620, 2470], ['🌊', 1500, 2500], ['🌊', 2400, 2470],
        ['🏠', 1560, 1260], ['🏠', 1880, 1420], ['🌳', 1320, 980]
      ];
      glyphs.forEach(function (gl) {
        var pt = mapProject(gl[1], gl[2], mx, my, mw, mh);
        g.fillText(gl[0], pt[0], pt[1]);
      });
    }
    g.restore();
    g.strokeStyle = 'rgba(255,205,120,0.6)'; g.lineWidth = 2;
    rr(g, mx, my, mw, mh, 10); g.stroke();
  }

  function drawMinimap(state, g, mx, my, mw, mh) {
    panel(g, mx - 8, my - 8, mw + 16, mh + 34, 0.88);
    drawMapBase(state, g, mx, my, mw, mh, false);
    var p = state.player;
    // Beacons.
    EW.REGIONS.forEach(function (r) {
      var pt = mapProject(r.beacon.x, r.beacon.y, mx, my, mw, mh);
      g.fillStyle = state.beacons[r.id] ? '#ffb84d' : '#8a93a8';
      g.beginPath(); g.arc(pt[0], pt[1], 4.6, 0, 6.29); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
    });
    // Tracked quest + route.
    var q = EW.trackedQuest(state);
    if (q) {
      var a = mapProject(p.x, p.y, mx, my, mw, mh), b = mapProject(q.x, q.y, mx, my, mw, mh);
      g.strokeStyle = 'rgba(255,217,77,0.95)'; g.lineWidth = 2.2; g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ffd94d';
      g.save(); g.translate(b[0], b[1]); g.rotate(Math.PI / 4); g.fillRect(-4.6, -4.6, 9.2, 9.2); g.restore();
    }
    // NPCs + nearby hostiles.
    state.npcs.forEach(function (n) {
      var pt = mapProject(n.x, n.y, mx, my, mw, mh);
      g.fillStyle = '#a8e6a1'; g.beginPath(); g.arc(pt[0], pt[1], 2.6, 0, 6.29); g.fill();
    });
    state.creatures.forEach(function (c) {
      if (c.dead || EW.dist(c.x, c.y, p.x, p.y) > 700) return;
      var pt = mapProject(c.x, c.y, mx, my, mw, mh);
      g.fillStyle = c.elite ? '#ffb03a' : '#ff6b5e';
      g.beginPath(); g.arc(pt[0], pt[1], c.elite ? 3.6 : 2.4, 0, 6.29); g.fill();
    });
    // Player arrow.
    var pp = mapProject(p.x, p.y, mx, my, mw, mh);
    g.save(); g.translate(pp[0], pp[1]); g.rotate(p.aim);
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(8, 0); g.lineTo(-5, -5); g.lineTo(-2.4, 0); g.lineTo(-5, 5); g.closePath(); g.fill();
    g.strokeStyle = '#26304a'; g.lineWidth = 1.4; g.stroke(); g.restore();
    g.fillStyle = '#f2ead8'; g.font = 'bold 11.5px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('🗺 ' + EW.regionById(state.regionId).name + '  ·  M full map', mx + mw / 2, my + mh + 19);
  }

  function drawTracker(state, g, x, y, w) {
    var active = EW.QUESTS.filter(function (q) { return state.quests[q.id].status === 'active'; });
    var tracked = EW.trackedQuest(state);
    var rows = active.slice(0, 4);
    var h = 40 + Math.max(1, rows.length) * 44 + 8;
    panel(g, x, y, w, h, 0.84);
    g.textAlign = 'left'; g.fillStyle = '#ffd94d'; g.font = 'bold 14px system-ui, sans-serif';
    g.fillText('📜 Quests  (' + active.length + ' active · J journal)', x + 14, y + 24);
    if (!rows.length) {
      g.fillStyle = '#cfd8e6'; g.font = '12.5px system-ui, sans-serif';
      g.fillText('Visit the quest board or Elder Maren (! markers).', x + 14, y + 48);
      return;
    }
    rows.forEach(function (q, i) {
      var ry = y + 40 + i * 44, st = state.quests[q.id];
      var isTracked = tracked && tracked.id === q.id;
      if (isTracked) { g.fillStyle = 'rgba(255,217,77,0.14)'; rr(g, x + 7, ry - 4, w - 14, 42, 8); g.fill(); }
      g.fillStyle = isTracked ? '#ffd94d' : '#f2ead8'; g.font = 'bold 13px system-ui, sans-serif';
      g.fillText((isTracked ? '◆ ' : '◇ ') + q.name, x + 14, ry + 13);
      g.fillStyle = '#b9c4d8'; g.font = '11.5px system-ui, sans-serif';
      var dist = Math.round(EW.dist(state.player.x, state.player.y, q.x, q.y) / 10);
      var sub = q.cat + ' · ' + EW.questProgressText(state, q) + ' · ' + dist + 'm ' +
                 EW.compass(state.player.x, state.player.y, q.x, q.y);
      while (g.measureText(sub).width > w - 28 && sub.length > 12) sub = sub.slice(0, -2);
      g.fillText(sub, x + 14, ry + 30);
      state.buttons.push({ x: x + 7, y: ry - 4, w: w - 14, h: 42, action: 'track:' + q.id });
    });
  }
  EW.compass = function (x1, y1, x2, y2) {
    var a = Math.atan2(-(y2 - y1), x2 - x1) * 180 / Math.PI;
    var dirs = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
    return dirs[Math.round(((a + 360) % 360) / 45) % 8];
  };

  function drawFullMap(state, g) {
    var vw = state.view.w, vh = state.view.h;
    g.fillStyle = 'rgba(8,10,24,0.62)'; g.fillRect(0, 0, vw, vh);
    panel(g, 70, 44, vw - 140, vh - 88, 0.95);
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 26px Georgia, serif';
    g.fillText('🗺  Emberfall Wilds — 5 regions', vw / 2, 84);
    g.fillStyle = '#cfd8e6'; g.font = '13px system-ui, sans-serif';
    g.fillText('Click a lit beacon to fast-travel · ◆ tracked quest · ★ shard · 📜 lore · veiled = unexplored · M/Esc close', vw / 2, 106);
    var mx = 110, my = 122, mw = vw - 220, mh = vh - 230;
    drawMapBase(state, g, mx, my, mw, mh, true);
    var p = state.player, q = EW.trackedQuest(state);
    if (q) {
      var a = mapProject(p.x, p.y, mx, my, mw, mh), b = mapProject(q.x, q.y, mx, my, mw, mh);
      g.strokeStyle = '#ffd94d'; g.lineWidth = 3; g.setLineDash([8, 6]);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]);
    }
    // Region labels.
    EW.REGIONS.forEach(function (r) {
      var pt = mapProject(r.x, r.y, mx, my, mw, mh);
      if (r.id === 'coast') { pt[1] -= 40; pt[0] += 185; }
      if (r.id === 'frost') pt[1] += 6;
      g.font = 'bold 17px Georgia, serif'; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = 'rgba(16,14,34,0.8)';
      g.strokeText(r.name, pt[0], pt[1] + 44);
      g.fillStyle = '#fff'; g.fillText(r.name, pt[0], pt[1] + 44);
      g.font = '11.5px system-ui, sans-serif';
      g.strokeText(r.weather + (state.visited[r.id] ? '' : ' · unexplored'), pt[0], pt[1] + 62);
      g.fillStyle = '#ffe9a8'; g.fillText(r.weather + (state.visited[r.id] ? '' : ' · unexplored'), pt[0], pt[1] + 62);
    });
    // Landmarks.
    state.world.landmarks.forEach(function (lm) {
      var pt = mapProject(lm.x, lm.y, mx, my, mw, mh);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(pt[0], pt[1], 3.4, 0, 6.29); g.fill();
      g.font = '11px system-ui, sans-serif'; g.textAlign = 'left';
      g.lineWidth = 3; g.strokeStyle = 'rgba(16,14,34,0.8)';
      g.strokeText(lm.name, pt[0] + 7, pt[1] + 4);
      g.fillStyle = '#f2ead8'; g.fillText(lm.name, pt[0] + 7, pt[1] + 4);
    });
    // Shards / lore remaining.
    state.world.shards.forEach(function (s) {
      if (s.got) return;
      var pt = mapProject(s.x, s.y, mx, my, mw, mh);
      g.fillStyle = '#ffd94d'; g.font = '12px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('★', pt[0], pt[1] + 4);
    });
    state.world.lore.forEach(function (s) {
      if (s.got) return;
      var pt = mapProject(s.x, s.y, mx, my, mw, mh);
      g.fillStyle = '#d9c9ff'; g.font = '11px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('📜', pt[0], pt[1] + 4);
    });
    // Quest markers (active).
    EW.QUESTS.forEach(function (qq) {
      if (state.quests[qq.id].status !== 'active') return;
      var pt = mapProject(qq.x, qq.y, mx, my, mw, mh);
      var isT = q && q.id === qq.id;
      g.fillStyle = isT ? '#ffd94d' : 'rgba(255,233,168,0.85)';
      g.save(); g.translate(pt[0], pt[1] - 12); g.rotate(Math.PI / 4);
      var sz = isT ? 8 : 5.5; g.fillRect(-sz, -sz, sz * 2, sz * 2); g.restore();
      if (isT) {
        g.font = 'bold 12.5px system-ui, sans-serif'; g.textAlign = 'center';
        g.lineWidth = 3.4; g.strokeStyle = 'rgba(16,14,34,0.85)';
        g.strokeText(qq.name, pt[0], pt[1] - 26);
        g.fillStyle = '#ffd94d'; g.fillText(qq.name, pt[0], pt[1] - 26);
      }
    });
    // Beacons (clickable fast-travel when lit).
    EW.REGIONS.forEach(function (r) {
      var pt = mapProject(r.beacon.x, r.beacon.y, mx, my, mw, mh);
      var lit = state.beacons[r.id];
      g.fillStyle = lit ? '#ffb84d' : '#69738a';
      g.beginPath(); g.arc(pt[0], pt[1], 11, 0, 6.29); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.stroke();
      g.font = '13px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#26304a';
      g.fillText(lit ? '🔥' : '○', pt[0], pt[1] + 4.5);
      if (lit) state.buttons.push({ x: pt[0] - 16, y: pt[1] - 16, w: 32, h: 32, action: 'travel:' + r.id });
    });
    // NPCs + player.
    state.npcs.forEach(function (n) {
      var pt = mapProject(n.x, n.y, mx, my, mw, mh);
      g.fillStyle = '#a8e6a1'; g.beginPath(); g.arc(pt[0], pt[1], 4, 0, 6.29); g.fill();
    });
    var pp = mapProject(p.x, p.y, mx, my, mw, mh);
    g.save(); g.translate(pp[0], pp[1]); g.rotate(p.aim);
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -8); g.lineTo(-4, 0); g.lineTo(-8, 8); g.closePath(); g.fill();
    g.strokeStyle = '#26304a'; g.lineWidth = 2; g.stroke(); g.restore();
    g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff';
    g.fillText('YOU', pp[0], pp[1] - 18);
  }

  function drawJournal(state, g) {
    var vw = state.view.w, vh = state.view.h;
    g.fillStyle = 'rgba(8,10,24,0.62)'; g.fillRect(0, 0, vw, vh);
    panel(g, 90, 40, vw - 180, vh - 80, 0.96);
    var done = EW.QUESTS.filter(function (q) { return state.quests[q.id].status === 'done'; }).length;
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 25px Georgia, serif';
    g.fillText('📜 Quest Journal — 24 quests (' + done + ' complete)', vw / 2, 78);
    g.fillStyle = '#cfd8e6'; g.font = '12.5px system-ui, sans-serif';
    g.fillText('6 main · 12 side · 6 collection — click an active quest to track it · J/Esc close', vw / 2, 99);
    var cats = ['Main', 'Side', 'Collection'];
    var colW = (vw - 220) / 3;
    cats.forEach(function (cat, ci) {
      var x = 110 + ci * colW;
      g.textAlign = 'left'; g.fillStyle = ['#ffb84d', '#a8e6a1', '#d9c9ff'][ci];
      g.font = 'bold 16px system-ui, sans-serif';
      g.fillText(cat + ' quests', x + 6, 130);
      var list = EW.QUESTS.filter(function (q) { return q.cat === cat; });
      list.forEach(function (q, i) {
        var y = 142 + i * 41, st = state.quests[q.id];
        var tracked = state.trackedId === q.id;
        g.fillStyle = tracked ? 'rgba(255,217,77,0.16)' :
          (st.status === 'done' ? 'rgba(90,160,100,0.14)' : 'rgba(255,255,255,0.05)');
        rr(g, x, y, colW - 14, 37, 8); g.fill();
        var icon = st.status === 'done' ? '✅' : (st.status === 'active' ? (tracked ? '◆' : '◇') : '🔒');
        g.fillStyle = st.status === 'done' ? '#9ad8a4' : (st.status === 'active' ? '#f2ead8' : '#8a93a8');
        g.font = 'bold 12.5px system-ui, sans-serif';
        g.fillText(icon + ' ' + q.name, x + 9, y + 16);
        g.font = '11px system-ui, sans-serif'; g.fillStyle = '#b9c4d8';
        var sub = st.status === 'locked' ? 'Talk to ' + (q.giver ? EW.npcName(q.giver) : 'the quest board') :
          EW.questProgressText(state, q) + ' · ' + q.gold + 'g · ' + q.xp + 'xp · ' + EW.regionById(q.region).name;
        g.fillText(sub, x + 9, y + 31);
        if (st.status === 'active')
          state.buttons.push({ x: x, y: y, w: colW - 14, h: 37, action: 'track:' + q.id });
      });
    });
    // Achievements strip.
    var ay = vh - 108;
    g.textAlign = 'left'; g.fillStyle = '#ffd94d'; g.font = 'bold 14px system-ui, sans-serif';
    g.fillText('🏆 Achievements', 116, ay);
    EW.ACHIEVEMENTS.forEach(function (a, i) {
      var x = 116 + i * ((vw - 232) / 8);
      var got = !!state.achievements[a.id];
      g.fillStyle = got ? 'rgba(255,217,77,0.2)' : 'rgba(255,255,255,0.05)';
      rr(g, x, ay + 10, (vw - 232) / 8 - 8, 44, 8); g.fill();
      g.fillStyle = got ? '#ffd94d' : '#8a93a8'; g.font = 'bold 11px system-ui, sans-serif';
      g.fillText((got ? '🏆 ' : '○ ') + a.name, x + 7, ay + 28);
      g.font = '9.5px system-ui, sans-serif'; g.fillStyle = '#b9c4d8';
      wrapText(g, a.desc, x + 7, ay + 42, (vw - 232) / 8 - 20, 11, 1);
    });
  }
  EW.npcName = function (id) {
    for (var i = 0; i < EW.NPCS.length; i++) if (EW.NPCS[i].id === id) return EW.NPCS[i].name;
    return 'someone';
  };

  function drawTalents(state, g) {
    var vw = state.view.w, vh = state.view.h, p = state.player;
    g.fillStyle = 'rgba(8,10,24,0.62)'; g.fillRect(0, 0, vw, vh);
    panel(g, 90, 40, vw - 180, vh - 80, 0.96);
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 25px Georgia, serif';
    g.fillText('✦ Talent Tree — 12 skills, 3 branches', vw / 2, 78);
    g.fillStyle = '#cfd8e6'; g.font = '13.5px system-ui, sans-serif';
    g.fillText('Level ' + p.level + ' · ' + p.talentPts + ' talent point(s) to spend — click a glowing skill · T/Esc close', vw / 2, 100);
    var branches = ['Sword', 'Bow', 'Lantern'];
    var icons = { Sword: '⚔ Sword', Bow: '🏹 Bow', Lantern: '🏮 Lantern' };
    var colW = (vw - 240) / 3;
    branches.forEach(function (branch, ci) {
      var x = 120 + ci * colW;
      g.textAlign = 'center'; g.fillStyle = ['#ffb8a8', '#a8d8ff', '#ffe9a8'][ci];
      g.font = 'bold 18px system-ui, sans-serif';
      g.fillText(icons[branch], x + colW / 2 - 8, 136);
      var list = EW.SKILLS.filter(function (s) { return s.branch === branch; });
      list.forEach(function (s, i) {
        var y = 150 + i * 98;
        var owned = !!p.talents[s.id];
        var prevOwned = i === 0 || !!p.talents[list[i - 1].id];
        var canBuy = !owned && prevOwned && p.talentPts > 0;
        if (i > 0) {
          g.strokeStyle = owned || prevOwned ? 'rgba(255,217,77,0.8)' : 'rgba(140,150,180,0.35)';
          g.lineWidth = 3.4;
          g.beginPath(); g.moveTo(x + colW / 2 - 8, y - 14); g.lineTo(x + colW / 2 - 8, y + 2); g.stroke();
        }
        g.fillStyle = owned ? 'rgba(255,190,80,0.26)' : (canBuy ? 'rgba(90,200,140,0.22)' : 'rgba(255,255,255,0.05)');
        rr(g, x, y, colW - 16, 90, 12); g.fill();
        g.strokeStyle = owned ? '#ffd94d' : (canBuy ? '#7be382' : 'rgba(140,150,180,0.4)');
        g.lineWidth = 2; g.stroke();
        g.textAlign = 'left';
        g.font = '26px system-ui, sans-serif'; g.fillStyle = '#fff';
        g.fillText(s.icon, x + 14, y + 40);
        g.font = 'bold 15.5px system-ui, sans-serif';
        g.fillStyle = owned ? '#ffd94d' : '#f2ead8';
        g.fillText(s.name + (owned ? '  ✓' : ''), x + 54, y + 32);
        g.font = '12px system-ui, sans-serif'; g.fillStyle = '#b9c4d8';
        wrapText(g, s.desc, x + 54, y + 52, colW - 84, 15, 2);
        g.font = 'bold 11.5px system-ui, sans-serif';
        g.fillStyle = owned ? '#9ad8a4' : (canBuy ? '#7be382' : '#8a93a8');
        g.fillText(owned ? 'LEARNED' : (prevOwned ? (p.talentPts > 0 ? 'CLICK TO LEARN · 1 pt' : 'Need a talent point') : 'Learn the skill above first'), x + 14, y + 80);
        if (canBuy) state.buttons.push({ x: x, y: y, w: colW - 16, h: 90, action: 'talent:' + s.id });
      });
    });
    // Equipment strip.
    var ey = vh - 122, d = EW.playerDerived(p);
    g.textAlign = 'left'; g.fillStyle = '#ffd94d'; g.font = 'bold 14.5px system-ui, sans-serif';
    g.fillText('🎒 Equipment (upgrade at Bram’s shop)', 120, ey);
    ['weapon', 'armor', 'core'].forEach(function (slot, i) {
      var eq = EW.equipOf(slot, p.equip[slot]);
      var x = 120 + i * ((vw - 240) / 3);
      g.fillStyle = 'rgba(255,255,255,0.06)'; rr(g, x, ey + 10, (vw - 240) / 3 - 14, 46, 9); g.fill();
      g.fillStyle = '#f2ead8'; g.font = 'bold 13.5px system-ui, sans-serif';
      g.fillText(eq.icon + ' ' + eq.name, x + 12, ey + 31);
      g.fillStyle = '#b9c4d8'; g.font = '11.5px system-ui, sans-serif';
      g.fillText(slot + ' · tier ' + eq.tier + '/3 · power ' + eq.stat, x + 12, ey + 48);
    });
    g.fillStyle = '#cfd8e6'; g.font = '12px system-ui, sans-serif';
    g.fillText('Sword dmg ' + Math.round(d.sword) + ' · Bow dmg ' + Math.round(d.bow) + ' · Armour ' + d.armor +
               ' · Lantern glow ' + Math.round(d.glow), 120, ey + 76);
  }

  function drawShop(state, g) {
    var vw = state.view.w, vh = state.view.h, p = state.player;
    g.fillStyle = 'rgba(8,10,24,0.62)'; g.fillRect(0, 0, vw, vh);
    panel(g, vw / 2 - 360, 64, 720, vh - 128, 0.96);
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 25px Georgia, serif';
    g.fillText('🔨 Bram the Smith — Shop', vw / 2, 106);
    g.fillStyle = '#cfd8e6'; g.font = '14px system-ui, sans-serif';
    g.fillText('You have 🪙 ' + p.gold + ' gold · click to buy · Esc close', vw / 2, 130);
    var stock = EW.shopStock(state);
    stock.forEach(function (item, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = vw / 2 - 332 + col * 340, y = 150 + row * 104;
      var afford = p.gold >= item.price && item.kind !== 'owned';
      g.fillStyle = afford ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
      rr(g, x, y, 324, 92, 12); g.fill();
      g.strokeStyle = afford ? 'rgba(255,217,77,0.55)' : 'rgba(140,150,180,0.3)';
      g.lineWidth = 1.8; g.stroke();
      g.textAlign = 'left'; g.font = '30px system-ui, sans-serif'; g.fillStyle = '#fff';
      g.fillText(item.icon, x + 16, y + 48);
      g.font = 'bold 15px system-ui, sans-serif'; g.fillStyle = '#f2ead8';
      g.fillText(item.name, x + 60, y + 32);
      g.font = '12px system-ui, sans-serif'; g.fillStyle = '#b9c4d8';
      wrapText(g, item.desc, x + 60, y + 52, 248, 15, 2);
      g.font = 'bold 14px system-ui, sans-serif';
      g.fillStyle = item.kind === 'owned' ? '#9ad8a4' : (afford ? '#ffd94d' : '#ff9a8a');
      g.fillText(item.kind === 'owned' ? 'OWNED ✓' : '🪙 ' + item.price + ' gold', x + 16, y + 80);
      if (item.kind !== 'owned')
        state.buttons.push({ x: x, y: y, w: 324, h: 92, action: 'buy:' + item.id });
    });
    var sellY = 150 + 3 * 104;
    g.textAlign = 'left'; g.fillStyle = '#ffd94d'; g.font = 'bold 14.5px system-ui, sans-serif';
    g.fillText('Sell gathered goods:', vw / 2 - 332, sellY + 6);
    [['ore', '⛏ Ember ore'], ['fish', '🎣 Silverfin'], ['herbs', '🌿 Glowherb']].forEach(function (good, i) {
      var x = vw / 2 - 332 + i * 228, y = sellY + 16;
      var have = state.inventory[good[0]] || 0;
      g.fillStyle = have > 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
      rr(g, x, y, 212, 52, 10); g.fill();
      g.strokeStyle = 'rgba(255,217,77,0.45)'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#f2ead8'; g.font = 'bold 13.5px system-ui, sans-serif';
      g.fillText(good[1] + ' ×' + have, x + 14, y + 23);
      g.fillStyle = '#ffd94d'; g.font = '12px system-ui, sans-serif';
      g.fillText('click to sell · ' + EW.SELL_PRICES[good[0]] + ' gold each', x + 14, y + 42);
      state.buttons.push({ x: x, y: y, w: 212, h: 52, action: 'sell:' + good[0] });
    });
    g.textAlign = 'center'; g.fillStyle = '#b9c4d8'; g.font = '12.5px system-ui, sans-serif';
    g.fillText('Gear: weapon / armour / lantern core, 3 tiers each. Creatures also drop potions & arrows.', vw / 2, vh - 92);
  }

  function drawHelp(state, g) {
    var vw = state.view.w, vh = state.view.h;
    g.fillStyle = 'rgba(8,10,24,0.66)'; g.fillRect(0, 0, vw, vh);
    panel(g, vw / 2 - 400, 48, 800, vh - 96, 0.96);
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 25px Georgia, serif';
    g.fillText('🏮 How to play Emberfall Wilds', vw / 2, 90);
    g.fillStyle = '#f2ead8'; g.font = '14px system-ui, sans-serif';
    g.fillText('You are the night warden. Relight the 5 region beacons, then face the Mist King.', vw / 2, 116);
    var rows = [
      ['Move', 'WASD / arrow keys (Shift sprint — also block when standing)'],
      ['Aim', 'Mouse — sword, bow and skills strike toward the cursor'],
      ['Sword combo', 'Left click — chain 3 hits for a finisher'],
      ['Heavy attack', 'K — slow, huge, knockback (costs stamina)'],
      ['Bow', 'F or right click — arrows are limited, buy/find more'],
      ['Dodge roll', 'Space — brief invincibility, costs stamina'],
      ['Block', 'Hold Shift — cuts damage to a quarter'],
      ['Skills', '1 Fire Ring · 2 Heal · 3 Dash Slash (cooldowns on the bar)'],
      ['Interact', 'E — talk, accept/turn in quests, light beacons, fish, gather'],
      ['Campfire', 'E saves + rests · C cooks a meal from fish/herbs'],
      ['Items', '4 potion · 5 meal'],
      ['Panels', 'M map (click lit beacon = fast travel) · J journal · T talents · B codex'],
      ['Pause / mute', 'P or Esc · N mute'],
      ['Endings', 'Dawn (all beacons) · Swift (<25 min) · Whole Song (all collectibles)']
    ];
    rows.forEach(function (r, i) {
      var y = 152 + i * 31;
      g.textAlign = 'right'; g.fillStyle = '#ffd94d'; g.font = 'bold 13.5px system-ui, sans-serif';
      g.fillText(r[0], vw / 2 - 196, y);
      g.textAlign = 'left'; g.fillStyle = '#e6ecf5'; g.font = '13.5px system-ui, sans-serif';
      g.fillText(r[1], vw / 2 - 178, y);
    });
    g.textAlign = 'center'; g.fillStyle = '#b9c4d8'; g.font = '12.5px system-ui, sans-serif';
    g.fillText('Ice slides, lava burns, fog hides ambushes, night makes beasts bold. Your lantern is your best friend. H/Esc close.', vw / 2, vh - 76);
  }

  function drawPause(state, g) {
    var vw = state.view.w, vh = state.view.h;
    g.fillStyle = 'rgba(8,10,24,0.6)'; g.fillRect(0, 0, vw, vh);
    panel(g, vw / 2 - 220, vh / 2 - 190, 440, 380, 0.96);
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 30px Georgia, serif';
    g.fillText('🏮 Paused', vw / 2, vh / 2 - 132);
    g.fillStyle = '#cfd8e6'; g.font = '13.5px system-ui, sans-serif';
    g.fillText(EW.TITLE, vw / 2, vh / 2 - 104);
    var items = [
      ['resume', '▶  Resume'], ['map', '🗺  World map'], ['journal', '📜  Quest journal'],
      ['talents', '✦  Talent tree'], ['help', '❓  How to play'],
      ['mute', EW.audio.muted ? '🔇  Unmute' : '🔊  Mute'],
      ['save', '💾  Save now'], ['restart', '↺  New game (clears save)']
    ];
    items.forEach(function (it, i) {
      var y = vh / 2 - 82 + i * 40;
      g.fillStyle = 'rgba(255,255,255,0.07)'; rr(g, vw / 2 - 170, y, 340, 33, 9); g.fill();
      g.strokeStyle = 'rgba(255,217,77,0.4)'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = '#f2ead8'; g.font = 'bold 15px system-ui, sans-serif';
      g.fillText(it[1], vw / 2, y + 22);
      state.buttons.push({ x: vw / 2 - 170, y: y, w: 340, h: 33, action: 'pause:' + it[0] });
    });
  }

  EW.drawTitle = function (state, g) {
    var vw = state.view.w, vh = state.view.h, t = state.time;
    g.fillStyle = 'rgba(10,12,30,0.45)'; g.fillRect(0, 0, vw, vh);
    g.textAlign = 'center';
    g.font = 'bold 64px Georgia, serif';
    g.lineWidth = 9; g.strokeStyle = 'rgba(16,14,34,0.9)';
    g.strokeText('EMBERFALL WILDS', vw / 2, 150);
    var grad = g.createLinearGradient(0, 96, 0, 156);
    grad.addColorStop(0, '#ffe9a8'); grad.addColorStop(1, '#ff9a3c');
    g.fillStyle = grad; g.fillText('EMBERFALL WILDS', vw / 2, 150);
    g.font = 'italic 19px Georgia, serif'; g.fillStyle = '#f2ead8';
    g.fillText('5 regions · 24 quests · 18 creatures · 12 skills · 3 endings', vw / 2, 186);
    g.font = '15px system-ui, sans-serif'; g.fillStyle = '#cfd8e6';
    g.fillText('Relight the five beacons of a dusk continent and dispel the mist beasts.', vw / 2, 216);
    // Floating lanterns.
    for (var i = 0; i < 14; i++) {
      var lx = (EW.hash2(i, 41) * vw + Math.sin(t * 0.7 + i * 2) * 18 + vw) % vw;
      var ly = 90 + EW.hash2(i, 43) * (vh - 220) + Math.sin(t * 1.1 + i) * 10;
      g.fillStyle = 'rgba(255,190,90,0.25)'; g.beginPath(); g.arc(lx, ly, 17, 0, 6.29); g.fill();
      g.fillStyle = '#ffd98a'; rr(g, lx - 5.5, ly - 8, 11, 15, 3); g.fill();
    }
    var diff = EW.difficultyOf(state);
    var items = [
      ['start', state.hasSave ? '▶  Continue your watch' : '▶  Begin the watch'],
      ['difficulty', '🌫  Difficulty: ' + diff.name + '  (click to change)'],
      ['new', '↺  New game'], ['help', '❓  How to play']
    ];
    state.buttons = [];
    items.forEach(function (it, i2) {
      var y = 252 + i2 * 60;
      g.fillStyle = i2 === 0 ? 'rgba(255,170,60,0.92)' : 'rgba(22,24,48,0.9)';
      rr(g, vw / 2 - 190, y, 380, 50, 13); g.fill();
      g.strokeStyle = '#ffd94d'; g.lineWidth = 2; g.stroke();
      g.fillStyle = i2 === 0 ? '#2a1c08' : '#f2ead8';
      g.font = 'bold 19px system-ui, sans-serif';
      g.fillText(it[1], vw / 2, y + 33);
      state.buttons.push({ x: vw / 2 - 190, y: y, w: 380, h: 50, action: 'title:' + it[0] });
    });
    g.fillStyle = '#b9c4d8'; g.font = '13px system-ui, sans-serif';
    g.fillText('WASD move · mouse aim · click sword · E interact · M map · J journal · T talents', vw / 2, vh - 66);
    g.fillText('Fully offline · no downloads · progress saves in your browser', vw / 2, vh - 42);
    g.fillStyle = '#ffe9a8'; g.font = 'italic 13px Georgia, serif';
    g.fillText(EW.TIPS[Math.floor(t / 6) % EW.TIPS.length], vw / 2, vh - 18);
  };

  EW.drawEnding = function (state, g) {
    var vw = state.view.w, vh = state.view.h, e = state.ending;
    if (!e) return;
    g.fillStyle = 'rgba(10,12,30,0.72)'; g.fillRect(0, 0, vw, vh);
    panel(g, vw / 2 - 420, 70, 840, vh - 140, 0.97);
    g.textAlign = 'center';
    g.font = '52px system-ui, sans-serif'; g.fillStyle = '#ffd94d';
    g.fillText('🌅', vw / 2, 150);
    g.font = 'bold 34px Georgia, serif';
    g.fillText(e.name, vw / 2, 198);
    g.fillStyle = '#cfd8e6'; g.font = 'italic 14.5px Georgia, serif';
    g.fillText(e.cond, vw / 2, 226);
    g.fillStyle = '#f2ead8'; g.font = '16px Georgia, serif';
    // centred wrap
    var words = e.text.split(' '), line = '', ly = 268;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(test).width > 700 && line) { g.fillText(line, vw / 2, ly); ly += 25; line = words[i]; }
      else line = test;
    }
    if (line) g.fillText(line, vw / 2, ly);
    var p = state.player;
    var done = EW.QUESTS.filter(function (q) { return state.quests[q.id].status === 'done'; }).length;
    var stats = [
      ['Time', EW.fmtTime(state.elapsed)], ['Level', p.level], ['Quests', done + '/24'],
      ['Beacons', EW.REGIONS.filter(function (r) { return state.beacons[r.id]; }).length + '/5'],
      ['Shards', p.shards + '/30'], ['Lore', p.lore + '/12'],
      ['Kills', p.stats.kills], ['Gold', p.gold], ['Deaths', p.stats.deaths]
    ];
    stats.forEach(function (s, i2) {
      var col = i2 % 3, row = Math.floor(i2 / 3);
      var x = vw / 2 - 330 + col * 230, y = ly + 46 + row * 62;
      g.fillStyle = 'rgba(255,255,255,0.06)'; rr(g, x, y, 200, 52, 10); g.fill();
      g.fillStyle = '#b9c4d8'; g.font = '11.5px system-ui, sans-serif';
      g.fillText(s[0].toUpperCase(), x + 100, y + 20);
      g.fillStyle = '#ffd94d'; g.font = 'bold 19px system-ui, sans-serif';
      g.fillText(String(s[1]), x + 100, y + 43);
    });
    var by = ly + 46 + 3 * 62 + 16;
    g.fillStyle = 'rgba(255,170,60,0.92)'; rr(g, vw / 2 - 190, by, 380, 48, 12); g.fill();
    g.strokeStyle = '#ffd94d'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#2a1c08'; g.font = 'bold 17px system-ui, sans-serif';
    g.fillText('▶  Keep exploring the Wilds', vw / 2, by + 31);
    state.buttons = [{ x: vw / 2 - 190, y: by, w: 380, h: 48, action: 'ending:continue' }];
  };
  function drawCodex(state, g) {
    var vw = state.view.w, vh = state.view.h;
    g.fillStyle = 'rgba(8,10,24,0.62)'; g.fillRect(0, 0, vw, vh);
    panel(g, 70, 36, vw - 140, vh - 72, 0.96);
    var seen = EW.CREATURES.filter(function (c) { return (state.codex[c.id] || 0) > 0; }).length;
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 25px Georgia, serif';
    g.fillText('📖 Creature Codex — 18 types (' + seen + ' defeated)', vw / 2, 74);
    g.fillStyle = '#cfd8e6'; g.font = '12.5px system-ui, sans-serif';
    g.fillText('Patrol · chase · ranged · pack · flee · boss — every beast of the Wilds, catalogued · B/Esc close', vw / 2, 96);
    var cols = 3, rows = 6;
    var cw = (vw - 190) / cols, ch = (vh - 170) / rows;
    EW.CREATURES.forEach(function (c, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var x = 95 + col * cw, y = 112 + row * ch;
      var kills = state.codex[c.id] || 0;
      g.fillStyle = kills > 0 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
      rr(g, x, y, cw - 14, ch - 10, 10); g.fill();
      g.strokeStyle = c.ai === 'boss' ? 'rgba(255,120,150,0.7)' : 'rgba(140,150,180,0.35)';
      g.lineWidth = 1.5; g.stroke();
      // Portrait dot in creature colours.
      g.fillStyle = c.color; g.beginPath(); g.arc(x + 26, y + 30, 16, 0, 6.29); g.fill();
      g.fillStyle = c.dark; g.beginPath(); g.arc(x + 26, y + 36, 10, 0, 6.29); g.fill();
      g.fillStyle = '#ffb03a';
      g.beginPath(); g.arc(x + 21, y + 27, 2.4, 0, 6.29); g.arc(x + 31, y + 27, 2.4, 0, 6.29); g.fill();
      g.textAlign = 'left';
      g.fillStyle = kills > 0 ? '#f2ead8' : '#aab4c8'; g.font = 'bold 14px system-ui, sans-serif';
      g.fillText(c.name + (kills > 0 ? '  ×' + kills : ''), x + 52, y + 24);
      g.fillStyle = '#b9c4d8'; g.font = '11px system-ui, sans-serif';
      g.fillText(EW.regionById(c.region).name + ' · AI: ' + c.ai + ' · HP ' + c.hp + ' · DMG ' + c.dmg, x + 52, y + 41);
      g.font = '11px system-ui, sans-serif'; g.fillStyle = '#93a2ba';
      wrapText(g, EW.CODEX_NOTES[c.id] || c.desc, x + 14, y + 62, cw - 42, 13.5, 2);
    });
  }

  function drawInventory(state, g) {
    var vw = state.view.w, vh = state.view.h, p = state.player, d = EW.playerDerived(p);
    g.fillStyle = 'rgba(8,10,24,0.62)'; g.fillRect(0, 0, vw, vh);
    panel(g, vw / 2 - 430, 44, 860, vh - 88, 0.96);
    g.textAlign = 'center'; g.fillStyle = '#ffd94d'; g.font = 'bold 25px Georgia, serif';
    g.fillText('🎒 Warden’s Pack & Stats', vw / 2, 84);
    g.fillStyle = '#cfd8e6'; g.font = '12.5px system-ui, sans-serif';
    g.fillText('Level ' + p.level + ' · ' + EW.difficultyOf(state).name + ' difficulty · ' +
               EW.fmtTime(state.elapsed) + ' played · I/Esc close', vw / 2, 106);
    // Left: pack contents.
    var pack = [
      ['🪙', 'Gold', p.gold], ['★', 'Star shards', p.shards + ' / 30'],
      ['📜', 'Lore pages', p.lore + ' / 12'], ['🧪', 'Ember potions (4)', p.potions],
      ['🍲', 'Trail meals (5)', p.meals], ['➶', 'Arrows', p.arrows],
      ['🎣', 'Silverfin', state.inventory.fish], ['🌿', 'Glowherbs', state.inventory.herbs],
      ['⛏', 'Ember ore', state.inventory.ore],
      ['🪁', 'Star kite', state.inventory.kite ? 'carried' : '—']
    ];
    g.textAlign = 'left'; g.fillStyle = '#ffb84d'; g.font = 'bold 16px system-ui, sans-serif';
    g.fillText('Pack', vw / 2 - 396, 142);
    pack.forEach(function (row, i) {
      var y = 156 + i * 38;
      g.fillStyle = 'rgba(255,255,255,0.05)'; rr(g, vw / 2 - 400, y, 380, 32, 8); g.fill();
      g.font = '16px system-ui, sans-serif'; g.fillStyle = '#fff';
      g.fillText(row[0], vw / 2 - 386, y + 22);
      g.font = '13.5px system-ui, sans-serif'; g.fillStyle = '#e6ecf5';
      g.fillText(row[1], vw / 2 - 354, y + 21);
      g.textAlign = 'right'; g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#ffd94d';
      g.fillText(String(row[2]), vw / 2 - 36, y + 21);
      g.textAlign = 'left';
    });
    // Right: combat stats + recipes + records.
    var rx = vw / 2 + 24;
    g.fillStyle = '#ffb84d'; g.font = 'bold 16px system-ui, sans-serif';
    g.fillText('Combat', rx, 142);
    var stats = [
      ['Sword damage', Math.round(d.sword)], ['Bow damage', Math.round(d.bow)],
      ['Armour', d.armor], ['Lantern glow radius', Math.round(d.glow)],
      ['Move speed', d.speed], ['Max HP', p.maxHp],
      ['Talent points', p.talentPts], ['Skills learned', Object.keys(p.talents).length + ' / 12']
    ];
    stats.forEach(function (row, i) {
      var y = 156 + i * 38;
      g.fillStyle = 'rgba(255,255,255,0.05)'; rr(g, rx, y, 380, 32, 8); g.fill();
      g.font = '13.5px system-ui, sans-serif'; g.fillStyle = '#e6ecf5';
      g.fillText(row[0], rx + 16, y + 21);
      g.textAlign = 'right'; g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#ffd94d';
      g.fillText(String(row[1]), rx + 364, y + 21);
      g.textAlign = 'left';
    });
    var ry = 156 + 8 * 38 + 22;
    g.fillStyle = '#ffb84d'; g.font = 'bold 16px system-ui, sans-serif';
    g.fillText('Campfire recipes (C)', rx, ry);
    EW.RECIPES.forEach(function (r, i) {
      g.font = '12.5px system-ui, sans-serif'; g.fillStyle = '#e6ecf5';
      g.fillText('🍲 ' + r.name + ' — +' + r.heal + ' HP', rx + 4, ry + 24 + i * 34);
      g.fillStyle = '#93a2ba'; g.font = '11px system-ui, sans-serif';
      g.fillText(r.desc, rx + 24, ry + 39 + i * 34);
    });
    g.fillStyle = '#b9c4d8'; g.font = '12px system-ui, sans-serif';
    g.fillText('Records: ' + p.stats.kills + ' kills · ' + p.stats.bowHits + ' bow hits · ' +
               p.stats.combos3 + ' finishers · ' + p.stats.fished + ' fish · ' +
               p.stats.cooked + ' meals cooked · ' + p.stats.deaths + ' falls',
               vw / 2 - 396, vh - 76);
  }

})();
