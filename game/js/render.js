// Emberfall Wilds — render.js : layered canvas world (terrain, props, actors, light, weather).
(function () {
  'use strict';
  var TILE = 40;

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  EW.rr = rr;

  EW.render = function (state, g) {
    var vw = state.view.w, vh = state.view.h, cam = state.camera, t = state.time;
    // Sky / parallax distant mountains behind the world edge.
    var sky = g.createLinearGradient(0, 0, 0, vh);
    var dusk = state.darkness;
    sky.addColorStop(0, dusk > 0.6 ? '#1c2440' : '#7fb2d9');
    sky.addColorStop(0.55, dusk > 0.6 ? '#3a3358' : '#f2c48d');
    sky.addColorStop(1, dusk > 0.6 ? '#57406a' : '#f7ddae');
    g.fillStyle = sky; g.fillRect(0, 0, vw, vh);
    drawMountains(state, g, vw, vh);
    if (state.regionId === 'frost' || cam.y < 700) drawAurora(state, g, vw);

    var ox = vw / 2 - cam.x, oy = vh / 2 - cam.y;
    drawTerrain(state, g, ox, oy, vw, vh, t);
    drawRoute(state, g, ox, oy);
    drawCollectibles(state, g, ox, oy, t);
    drawBeacons(state, g, ox, oy, t);
    // Depth-sorted actors + props in view.
    var drawables = [];
    var props = state.world.props;
    for (var i = 0; i < props.length; i++) {
      var pr = props[i];
      if (pr.x + ox < -140 || pr.x + ox > vw + 140 || pr.y + oy < -180 || pr.y + oy > vh + 120) continue;
      drawables.push({ y: pr.y, kind: 'prop', o: pr });
    }
    state.npcs.forEach(function (n) { drawables.push({ y: n.y, kind: 'npc', o: n }); });
    state.creatures.forEach(function (c) { if (!c.dead) drawables.push({ y: c.y, kind: 'creature', o: c }); });
    drawables.push({ y: state.player.y, kind: 'player', o: state.player });
    drawables.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < drawables.length; i++) {
      var d = drawables[i];
      if (d.kind === 'prop') drawProp(state, g, d.o, d.o.x + ox, d.o.y + oy, t);
      else if (d.kind === 'npc') drawNpc(state, g, d.o, d.o.x + ox, d.o.y + oy, t);
      else if (d.kind === 'creature') drawCreature(state, g, d.o, d.o.x + ox, d.o.y + oy, t);
      else drawPlayer(state, g, d.o, d.o.x + ox, d.o.y + oy, t);
    }
    // Escort indicator: a heart tether between Wren and the warden.
    state.npcs.forEach(function (n) {
      if (!n.escort) return;
      g.strokeStyle = 'rgba(255,150,190,0.65)'; g.lineWidth = 2.4; g.setLineDash([6, 7]);
      g.beginPath(); g.moveTo(n.x + ox, n.y + oy - 30);
      g.lineTo(state.player.x + ox, state.player.y + oy - 30); g.stroke(); g.setLineDash([]);
      g.font = '17px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('💗', (n.x + state.player.x) / 2 + ox, (n.y + state.player.y) / 2 + oy - 44 + Math.sin(t * 4) * 3);
    });
    // Fishing line while a cast is in the water.
    if (state.fishT > 0) {
      var fp = state.player;
      g.strokeStyle = 'rgba(240,248,255,0.85)'; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(fp.x + ox + 14, fp.y + oy - 26);
      g.quadraticCurveTo(fp.x + ox + 70, fp.y + oy - 66, fp.x + ox + 118, fp.y + oy + 26 + Math.sin(t * 5) * 4);
      g.stroke();
      g.fillStyle = '#e05a4d';
      g.beginPath(); g.arc(fp.x + ox + 118, fp.y + oy + 26 + Math.sin(t * 5) * 4, 5, 0, 6.29); g.fill();
      g.fillStyle = '#fff'; g.beginPath();
      g.arc(fp.x + ox + 118, fp.y + oy + 24 + Math.sin(t * 5) * 4, 2.2, 0, 6.29); g.fill();
    }
    drawProjectiles(state, g, ox, oy);
    drawParticles(state, g, ox, oy);
    drawLighting(state, g, vw, vh, ox, oy, t);
    drawWeather(state, g, vw, vh, t);
    drawFloaters(state, g, ox, oy);
  };

  function drawMountains(state, g, vw, vh) {
    var cam = state.camera;
    for (var layer = 0; layer < 2; layer++) {
      var par = layer === 0 ? 0.08 : 0.16, base = 150 + layer * 70;
      g.fillStyle = layer === 0 ? 'rgba(90,100,140,0.55)' : 'rgba(70,80,115,0.7)';
      g.beginPath(); g.moveTo(0, vh);
      for (var x = 0; x <= vw; x += 40) {
        var wx = x + cam.x * par;
        var h = base + Math.sin(wx * 0.004 + layer * 2) * 55 + Math.sin(wx * 0.011) * 26;
        g.lineTo(x, vh - h + cam.y * par * 0.35);
      }
      g.lineTo(vw, vh); g.closePath(); g.fill();
      // Snow caps on the far layer.
      if (layer === 0) {
        g.fillStyle = 'rgba(240,246,252,0.8)';
        for (x = 20; x < vw; x += 160) {
          var wx2 = x + cam.x * par;
          var hy = vh - (base + Math.sin(wx2 * 0.004) * 55 + Math.sin(wx2 * 0.011) * 26) + cam.y * par * 0.35;
          g.beginPath(); g.moveTo(x - 16, hy + 22); g.lineTo(x, hy); g.lineTo(x + 16, hy + 22);
          g.lineTo(x + 6, hy + 14); g.lineTo(x, hy + 20); g.lineTo(x - 7, hy + 13); g.closePath(); g.fill();
        }
      }
    }
  }
  function drawAurora(state, g, vw) {
    var t = state.time;
    for (var band = 0; band < 3; band++) {
      g.beginPath();
      for (var x = 0; x <= vw; x += 24) {
        var y = 46 + band * 30 + Math.sin(x * 0.006 + t * 0.5 + band * 1.7) * 26;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.strokeStyle = ['rgba(90,255,180,0.34)', 'rgba(120,200,255,0.28)', 'rgba(200,140,255,0.22)'][band];
      g.lineWidth = 17 - band * 4; g.lineCap = 'round'; g.stroke();
    }
  }

  function drawTerrain(state, g, ox, oy, vw, vh, t) {
    var x0 = Math.max(0, Math.floor((-ox) / TILE) * TILE), y0 = Math.max(0, Math.floor((-oy) / TILE) * TILE);
    var x1 = Math.min(EW.WORLD.w, x0 + vw + TILE * 2), y1 = Math.min(EW.WORLD.h, y0 + vh + TILE * 2);
    for (var y = y0; y < y1; y += TILE) {
      for (var x = x0; x < x1; x += TILE) {
        var reg = EW.regionAt(x + 20, y + 20);
        var kind = EW.tileAt(x + 20, y + 20, state.tide);
        var n = EW.hash2(x / TILE, y / TILE);
        var col;
        if (kind === 'road') col = n < 0.5 ? '#b59a6b' : '#ac8f60';
        else if (kind === 'water') col = (Math.sin(t * 1.6 + (x + y) * 0.02) > 0.55) ? '#3f8fb5' : '#357fa6';
        else if (kind === 'sand') col = n < 0.5 ? '#dcc288' : '#d2b878';
        else if (kind === 'snow') col = reg.ground[Math.floor(n * 4) % 4];
        else if (kind === 'ice') col = n < 0.5 ? '#b9d9ec' : '#a8cde6';
        else if (kind === 'lava') col = Math.sin(t * 3 + x * 0.05) > 0 ? '#ff6a2a' : '#e64f1a';
        else if (kind === 'rock' || kind === 'ash') col = reg.ground[Math.floor(n * 4) % 4];
        else if (kind === 'moss') col = '#41684c';
        else if (kind === 'flowers') col = '#6da356';
        else col = reg.ground[Math.floor(n * 4) % 4];
        g.fillStyle = col;
        g.fillRect(x + ox, y + oy, TILE + 1, TILE + 1);
        // Detail flecks: grass blades, snow sparkle, lava glow seams, road stones.
        var fx = x + ox + 6 + n * 26, fy = y + oy + 8 + ((n * 7) % 1) * 24;
        if (kind === 'grass' || kind === 'moss' || kind === 'flowers') {
          g.strokeStyle = 'rgba(30,70,35,0.35)'; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(fx, fy + 6); g.lineTo(fx - 2, fy - 3);
          g.moveTo(fx + 4, fy + 6); g.lineTo(fx + 6, fy - 4); g.stroke();
          if (kind === 'flowers') {
            g.fillStyle = ['#ff9ad5', '#ffd94d', '#ffffff'][Math.floor(n * 3) % 3];
            g.beginPath(); g.arc(fx + 9, fy, 2.6, 0, 6.29); g.fill();
          }
        } else if (kind === 'snow' || kind === 'ice') {
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.fillRect(fx, fy, 2.4, 2.4);
          if (kind === 'ice') { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(fx - 8, fy + 8); g.lineTo(fx + 10, fy - 4); g.stroke(); }
        } else if (kind === 'lava') {
          g.fillStyle = 'rgba(255,210,90,0.9)';
          g.beginPath(); g.arc(fx, fy, 3 + Math.sin(t * 4 + x) * 1.2, 0, 6.29); g.fill();
        } else if (kind === 'road') {
          g.fillStyle = 'rgba(120,95,60,0.5)';
          g.beginPath(); g.ellipse(fx, fy, 4.5, 3, 0, 0, 6.29); g.fill();
        } else if (kind === 'water') {
          g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.6;
          g.beginPath(); g.arc(fx, fy, 6, 0.2, 2.4); g.stroke();
        }
      }
    }
    // World edge cliffs.
    g.strokeStyle = 'rgba(60,50,70,0.8)'; g.lineWidth = 10;
    g.strokeRect(20 + ox, 20 + oy, EW.WORLD.w - 40, EW.WORLD.h - 40);
  }

  function drawRoute(state, g, ox, oy) {
    var q = EW.trackedQuest(state);
    if (!q) return;
    var p = state.player;
    g.save();
    g.strokeStyle = 'rgba(255,217,77,0.9)'; g.lineWidth = 3.4;
    g.setLineDash([10, 9]); g.lineDashOffset = -state.time * 36;
    g.beginPath(); g.moveTo(p.x + ox, p.y + oy);
    // Gentle curve via a midpoint lifted perpendicular, reads as a journey line.
    var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2 - 60;
    g.quadraticCurveTo(mx + ox, my + oy, q.x + ox, q.y + oy);
    g.stroke(); g.setLineDash([]);
    // Destination beacon pillar + pulsing ring + diamond marker.
    var dx = q.x + ox, dy = q.y + oy, pulse = 1 + Math.sin(state.time * 4) * 0.16;
    var grad = g.createLinearGradient(0, dy - 170, 0, dy);
    grad.addColorStop(0, 'rgba(255,217,77,0)'); grad.addColorStop(1, 'rgba(255,217,77,0.4)');
    g.fillStyle = grad; g.fillRect(dx - 11, dy - 170, 22, 170);
    g.strokeStyle = '#ffd94d'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(dx, dy, 30 * pulse, 12 * pulse, 0, 0, 6.29); g.stroke();
    g.fillStyle = '#ffd94d';
    g.save(); g.translate(dx, dy - 46 - Math.sin(state.time * 3) * 5); g.rotate(Math.PI / 4);
    g.fillRect(-8, -8, 16, 16); g.restore();
    g.restore();
  }

  function drawCollectibles(state, g, ox, oy, t) {
    var i, s;
    for (i = 0; i < state.world.shards.length; i++) {
      s = state.world.shards[i]; if (s.got) continue;
      var bob = Math.sin(t * 2.6 + i) * 4;
      g.save(); g.translate(s.x + ox, s.y + oy + bob);
      g.fillStyle = 'rgba(255,217,77,0.3)'; g.beginPath(); g.arc(0, 0, 17, 0, 6.29); g.fill();
      g.fillStyle = '#ffd94d';
      g.beginPath();
      for (var k = 0; k < 10; k++) {
        var a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 5 : 11;
        if (k === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r); else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath(); g.fill(); g.restore();
    }
    for (i = 0; i < state.world.lore.length; i++) {
      s = state.world.lore[i]; if (s.got) continue;
      g.save(); g.translate(s.x + ox, s.y + oy + Math.sin(t * 2 + i * 2) * 3);
      g.fillStyle = '#f5ecd7'; rr(g, -9, -12, 18, 24, 2); g.fill();
      g.strokeStyle = '#9a6fc9'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = '#8a7a5c'; g.lineWidth = 1.4;
      for (var ln = 0; ln < 4; ln++) { g.beginPath(); g.moveTo(-5, -6 + ln * 5); g.lineTo(5, -6 + ln * 5); g.stroke(); }
      g.restore();
    }
    for (i = 0; i < state.world.herbs.length; i++) {
      s = state.world.herbs[i]; if (s.got) continue;
      g.fillStyle = 'rgba(140,255,170,0.35)'; g.beginPath(); g.arc(s.x + ox, s.y + oy, 15, 0, 6.29); g.fill();
      g.strokeStyle = '#5ec86e'; g.lineWidth = 2.4;
      for (var h = -1; h <= 1; h++) {
        g.beginPath(); g.moveTo(s.x + ox + h * 6, s.y + oy + 7);
        g.quadraticCurveTo(s.x + ox + h * 9, s.y + oy - 6, s.x + ox + h * 12, s.y + oy - 13); g.stroke();
      }
      g.fillStyle = '#c8ffb0'; g.beginPath(); g.arc(s.x + ox, s.y + oy - 13, 3.4, 0, 6.29); g.fill();
    }
    for (i = 0; i < state.world.ores.length; i++) {
      s = state.world.ores[i]; if (s.got) continue;
      g.fillStyle = '#6e5a4c';
      g.beginPath(); g.moveTo(s.x + ox - 15, s.y + oy + 10); g.lineTo(s.x + ox - 6, s.y + oy - 13);
      g.lineTo(s.x + ox + 9, s.y + oy - 9); g.lineTo(s.x + ox + 16, s.y + oy + 10); g.closePath(); g.fill();
      g.fillStyle = Math.sin(t * 3 + i * 2) > 0 ? '#ffb03a' : '#ff8a2a';
      g.beginPath(); g.arc(s.x + ox - 3, s.y + oy - 2, 4, 0, 6.29); g.arc(s.x + ox + 7, s.y + oy + 3, 3, 0, 6.29); g.fill();
    }
    for (i = 0; i < state.world.fireflies.length; i++) {
      s = state.world.fireflies[i]; if (s.got) continue;
      var fx = s.x + ox + Math.sin(t * 1.7 + s.ph) * 22, fy = s.y + oy + Math.cos(t * 2.3 + s.ph) * 15 - 14;
      var glow = 0.55 + Math.sin(t * 4 + s.ph * 3) * 0.45;
      g.fillStyle = 'rgba(220,255,150,' + (0.25 * glow) + ')';
      g.beginPath(); g.arc(fx, fy, 11, 0, 6.29); g.fill();
      g.fillStyle = 'rgba(240,255,180,' + glow + ')';
      g.beginPath(); g.arc(fx, fy, 2.8, 0, 6.29); g.fill();
    }
    // Campfires.
    EW.CAMPFIRES.forEach(function (f, idx) {
      var cx = f.x + ox, cy = f.y + oy;
      g.fillStyle = 'rgba(255,160,60,0.22)'; g.beginPath(); g.arc(cx, cy, 44 + Math.sin(t * 5 + idx) * 5, 0, 6.29); g.fill();
      g.strokeStyle = '#7a5c44'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - 14, cy + 8); g.lineTo(cx + 14, cy + 2);
      g.moveTo(cx + 14, cy + 9); g.lineTo(cx - 13, cy + 1); g.stroke();
      for (var fl = 0; fl < 3; fl++) {
        var fh = 20 + Math.sin(t * 9 + fl * 2.1 + idx) * 6 - fl * 4;
        g.fillStyle = ['#ff7a2a', '#ffb03a', '#ffe08a'][fl];
        g.beginPath(); g.moveTo(cx - 8 + fl * 3, cy + 4);
        g.quadraticCurveTo(cx - 2 + fl * 2, cy - fh * 0.6, cx + Math.sin(t * 7 + fl) * 3, cy - fh);
        g.quadraticCurveTo(cx + 7 - fl * 2, cy - fh * 0.5, cx + 8 - fl * 3, cy + 4);
        g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('CAMPFIRE · E save · C cook', cx, cy + 30);
    });
  }

  function drawBeacons(state, g, ox, oy, t) {
    EW.REGIONS.forEach(function (reg) {
      var bx = reg.beacon.x + ox, by = reg.beacon.y + oy;
      var lit = state.beacons[reg.id];
      if (bx < -220 || bx > state.view.w + 220 || by < -340 || by > state.view.h + 160) return;
      // Stone plaza.
      g.fillStyle = 'rgba(150,145,160,0.85)';
      g.beginPath(); g.ellipse(bx, by + 16, 74, 30, 0, 0, 6.29); g.fill();
      g.strokeStyle = 'rgba(90,85,105,0.8)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(bx, by + 16, 54, 21, 0, 0, 6.29); g.stroke();
      if (lit) {
        var beam = g.createLinearGradient(0, by - 320, 0, by);
        beam.addColorStop(0, 'rgba(255,190,80,0)'); beam.addColorStop(1, 'rgba(255,190,80,0.45)');
        g.fillStyle = beam; g.fillRect(bx - 15, by - 320, 30, 320);
        g.fillStyle = 'rgba(255,180,70,0.20)';
        g.beginPath(); g.arc(bx, by - 96, 92 + Math.sin(t * 3) * 8, 0, 6.29); g.fill();
      }
      // Tower (slight oblique: front face + side shade + roof).
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath(); g.ellipse(bx + 8, by + 20, 44, 13, 0, 0, 6.29); g.fill();
      g.fillStyle = '#8d8aa0'; g.fillRect(bx - 24, by - 92, 48, 108);
      g.fillStyle = '#74718c'; g.fillRect(bx + 10, by - 92, 14, 108);
      g.fillStyle = '#a5a2b8';
      for (var row = 0; row < 4; row++) g.fillRect(bx - 24, by - 70 + row * 26, 48, 3);
      g.fillStyle = lit ? '#ffb84d' : '#5d5a70';
      g.beginPath(); g.moveTo(bx - 34, by - 92); g.lineTo(bx, by - 132); g.lineTo(bx + 34, by - 92); g.closePath(); g.fill();
      // Lantern chamber.
      g.fillStyle = '#4a4763'; rr(g, bx - 17, by - 104, 34, 30, 4); g.fill();
      var flick = lit ? 0.85 + Math.sin(t * 7) * 0.15 : 0.16;
      g.fillStyle = 'rgba(255,205,90,' + flick + ')';
      g.beginPath(); g.arc(bx, by - 89, lit ? 11 : 6, 0, 6.29); g.fill();
      g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(bx, by - 89, lit ? 5 : 2.5, 0, 6.29); g.fill();
      // Door + banner in region accent.
      g.fillStyle = '#4a3826'; rr(g, bx - 9, by - 26, 18, 42, 8); g.fill();
      g.fillStyle = reg.accent; g.fillRect(bx - 30, by - 84, 9, 34);
      g.beginPath(); g.moveTo(bx - 30, by - 50); g.lineTo(bx - 25.5, by - 42); g.lineTo(bx - 21, by - 50); g.closePath(); g.fill();
      g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillStyle = 'rgba(20,18,36,0.72)'; rr(g, bx - 78, by + 34, 156, 21, 10); g.fill();
      g.fillStyle = lit ? '#ffd94d' : '#cfd8e6';
      g.fillText((lit ? '🔥 ' : '○ ') + reg.name + ' Beacon', bx, by + 49);
    });
  }

  function shadow(g, x, y, rx) {
    g.fillStyle = 'rgba(20,30,25,0.28)';
    g.beginPath(); g.ellipse(x, y, rx, rx * 0.36, 0, 0, 6.29); g.fill();
  }

  function drawProp(state, g, p, x, y, t) {
    var s = p.s || 1;
    switch (p.kind) {
      case 'house': {
        shadow(g, x + 6, y + 38, 56);
        g.fillStyle = '#e8dcc4'; g.fillRect(x - 46, y - 18, 92, 56);
        g.fillStyle = '#d9c9a8'; g.fillRect(x + 24, y - 18, 22, 56);
        g.fillStyle = '#8a6a4a';
        for (var beamI = -1; beamI <= 1; beamI++) g.fillRect(x + beamI * 30 - 3, y - 18, 6, 56);
        g.fillStyle = p.roof;
        g.beginPath(); g.moveTo(x - 56, y - 16); g.lineTo(x, y - 62); g.lineTo(x + 56, y - 16); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.beginPath(); g.moveTo(x, y - 62); g.lineTo(x + 56, y - 16); g.lineTo(x + 24, y - 16); g.closePath(); g.fill();
        g.fillStyle = '#6e5136'; rr(g, x - 11, y + 2, 22, 36, 9); g.fill();
        g.fillStyle = '#ffd98a';
        g.fillRect(x - 36, y - 6, 16, 16); g.fillRect(x + 22, y - 6, 16, 16);
        g.strokeStyle = '#8a6a4a'; g.lineWidth = 2;
        g.strokeRect(x - 36, y - 6, 16, 16); g.strokeRect(x + 22, y - 6, 16, 16);
        g.fillStyle = '#9a958c'; g.fillRect(x + 26, y - 58, 13, 26);
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.arc(x + 34 + Math.sin(t * 1.4 + x) * 4, y - 68 - (t * 9 + x) % 22, 5, 0, 6.29); g.fill();
        break;
      }
      case 'stall': {
        shadow(g, x, y + 24, 42);
        g.fillStyle = '#a8794d'; g.fillRect(x - 36, y - 2, 72, 26);
        g.fillStyle = '#c95f4d';
        for (var aw = 0; aw < 4; aw++) { g.fillStyle = aw % 2 ? '#f2e4c8' : '#c95f4d'; g.fillRect(x - 40 + aw * 20, y - 34, 20, 18); }
        g.fillStyle = '#7a5c44'; g.fillRect(x - 38, y - 34, 5, 40); g.fillRect(x + 33, y - 34, 5, 40);
        ['#ffb03a', '#e05a4d', '#7ab648', '#ffd94d'].forEach(function (c, i) {
          g.fillStyle = c; g.beginPath(); g.arc(x - 24 + i * 16, y + 6, 6.5, 0, 6.29); g.fill();
        });
        break;
      }
      case 'board': {
        shadow(g, x, y + 22, 30);
        g.fillStyle = '#7a5c44'; g.fillRect(x - 4, y - 6, 8, 30);
        g.fillStyle = '#a8794d'; rr(g, x - 34, y - 46, 68, 44, 4); g.fill();
        g.fillStyle = '#5d4630'; rr(g, x - 40, y - 54, 80, 12, 4); g.fill();
        ['#f5ecd7', '#ffe9a8', '#f5ecd7', '#ffd9d9'].forEach(function (c, i) {
          g.fillStyle = c; g.fillRect(x - 28 + (i % 2) * 30, y - 40 + Math.floor(i / 2) * 20, 22, 15);
        });
        g.fillStyle = '#fff'; g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText('QUEST BOARD · E', x, y + 38);
        break;
      }
      case 'tree': case 'pinetree': case 'snowpine': case 'palm': case 'deadtree': {
        shadow(g, x + 8 * s, y + 6, 30 * s);
        g.strokeStyle = '#6e5136'; g.lineWidth = 7 * s; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + (p.kind === 'palm' ? 10 * s : 0), y - 26 * s); g.stroke();
        if (p.kind === 'tree') {
          [['#3f7a3a', 0, -52, 30], ['#4d8f42', -20, -38, 22], ['#5da34e', 20, -40, 23], ['#6fb45a', 2, -66, 20]].forEach(function (b) {
            g.fillStyle = b[0]; g.beginPath(); g.arc(x + b[1] * s, y + b[2] * s, b[3] * s, 0, 6.29); g.fill();
          });
          g.fillStyle = '#e05a4d';
          [[-14, -48], [12, -58], [20, -34]].forEach(function (f) { g.beginPath(); g.arc(x + f[0] * s, y + f[1] * s, 3.4 * s, 0, 6.29); g.fill(); });
        } else if (p.kind === 'palm') {
          g.strokeStyle = '#3f9a52'; g.lineWidth = 5 * s;
          for (var fr = 0; fr < 6; fr++) {
            var fa = -2.6 + fr * 0.52 + Math.sin(t * 1.6 + x) * 0.05;
            g.beginPath(); g.moveTo(x + 10 * s, y - 28 * s);
            g.quadraticCurveTo(x + 10 * s + Math.cos(fa) * 26 * s, y - 28 * s + Math.sin(fa) * 20 * s - 8,
                               x + 10 * s + Math.cos(fa) * 40 * s, y - 28 * s + Math.sin(fa) * 30 * s + 10);
            g.stroke();
          }
        } else if (p.kind === 'deadtree') {
          g.strokeStyle = '#4a3a30'; g.lineWidth = 4 * s;
          [[-22, -52], [20, -58], [4, -70]].forEach(function (b) {
            g.beginPath(); g.moveTo(x, y - 24 * s); g.lineTo(x + b[0] * s, y + b[1] * s); g.stroke();
          });
        } else {
          var cols = p.kind === 'snowpine' ? ['#2e5c50', '#37705f', '#e8f2fa'] : ['#274d38', '#2f5c42', '#386e4e'];
          for (var tier = 0; tier < 3; tier++) {
            g.fillStyle = cols[tier];
            var tw = (34 - tier * 8) * s, ty = y - (24 + tier * 24) * s;
            g.beginPath(); g.moveTo(x - tw, ty); g.lineTo(x, ty - 34 * s); g.lineTo(x + tw, ty); g.closePath(); g.fill();
          }
        }
        break;
      }
      case 'bush': {
        g.fillStyle = '#4d8f42';
        g.beginPath(); g.arc(x, y - 8 * s, 15 * s, 0, 6.29); g.arc(x - 12 * s, y - 4 * s, 11 * s, 0, 6.29);
        g.arc(x + 12 * s, y - 4 * s, 11 * s, 0, 6.29); g.fill();
        g.fillStyle = '#ff9ad5';
        g.beginPath(); g.arc(x - 6 * s, y - 14 * s, 3, 0, 6.29); g.arc(x + 8 * s, y - 10 * s, 3, 0, 6.29); g.fill();
        break;
      }
      case 'rock': case 'icerock': case 'crystal': {
        shadow(g, x, y + 8 * s, 22 * s);
        if (p.kind === 'crystal') {
          g.fillStyle = '#ff8a4d';
          [[0, -34, 10], [-13, -20, 7], [13, -24, 8]].forEach(function (c) {
            g.beginPath(); g.moveTo(x + c[0] * s - c[2] * s, y + 6);
            g.lineTo(x + c[0] * s, y + c[1] * s); g.lineTo(x + c[0] * s + c[2] * s, y + 6); g.closePath(); g.fill();
          });
          g.fillStyle = 'rgba(255,210,120,0.85)';
          g.beginPath(); g.arc(x, y - 18 * s, 4 * s, 0, 6.29); g.fill();
        } else {
          g.fillStyle = p.kind === 'icerock' ? '#a9c9de' : '#8a8578';
          g.beginPath(); g.moveTo(x - 20 * s, y + 8 * s); g.lineTo(x - 10 * s, y - 16 * s);
          g.lineTo(x + 8 * s, y - 22 * s); g.lineTo(x + 21 * s, y + 8 * s); g.closePath(); g.fill();
          g.fillStyle = p.kind === 'icerock' ? '#d6e9f5' : '#a39c8c';
          g.beginPath(); g.moveTo(x - 10 * s, y - 16 * s); g.lineTo(x + 8 * s, y - 22 * s);
          g.lineTo(x + 12 * s, y - 4 * s); g.lineTo(x - 4 * s, y - 2 * s); g.closePath(); g.fill();
        }
        break;
      }
      case 'lamp': {
        g.strokeStyle = '#3e3a52'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x, y - 34); g.stroke();
        g.fillStyle = 'rgba(255,190,90,0.28)'; g.beginPath(); g.arc(x, y - 40, 19, 0, 6.29); g.fill();
        g.fillStyle = '#ffd98a'; rr(g, x - 6, y - 48, 12, 15, 3); g.fill();
        g.strokeStyle = '#3e3a52'; g.lineWidth = 2; g.strokeRect(x - 6, y - 48, 12, 15);
        break;
      }
      case 'wreck': {
        shadow(g, x, y + 26, 78);
        g.save(); g.translate(x, y); g.rotate(-0.14);
        g.fillStyle = '#7a5c44';
        g.beginPath(); g.moveTo(-84, 6); g.lineTo(84, 6); g.lineTo(58, 34); g.lineTo(-52, 34); g.closePath(); g.fill();
        g.fillStyle = '#94714f'; g.fillRect(-84, -8, 168, 16);
        g.strokeStyle = '#5d4630'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(-18, -6); g.lineTo(-30, -96); g.stroke();
        g.fillStyle = 'rgba(240,232,214,0.92)';
        g.beginPath(); g.moveTo(-30, -96); g.lineTo(26, -70); g.lineTo(-24, -40); g.closePath(); g.fill();
        g.fillStyle = '#c95f4d'; g.fillRect(-84, 12, 168, 7);
        g.restore();
        g.fillStyle = '#fff'; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText('SUNKEN WRECK', x, y + 58);
        break;
      }
      case 'cave': {
        shadow(g, x, y + 16, 56);
        g.fillStyle = '#7d8ea0';
        g.beginPath(); g.moveTo(x - 62, y + 18); g.lineTo(x - 38, y - 52); g.lineTo(x + 30, y - 66);
        g.lineTo(x + 64, y + 18); g.closePath(); g.fill();
        g.fillStyle = '#e8f2fa';
        g.beginPath(); g.moveTo(x - 38, y - 52); g.lineTo(x + 30, y - 66); g.lineTo(x + 44, y - 38); g.lineTo(x - 18, y - 34); g.closePath(); g.fill();
        g.fillStyle = '#141a2c';
        g.beginPath(); g.ellipse(x, y - 4, 24, 30, 0, Math.PI, 0); g.lineTo(x + 24, y + 18); g.lineTo(x - 24, y + 18); g.closePath(); g.fill();
        g.fillStyle = 'rgba(140,220,255,0.8)';
        g.beginPath(); g.arc(x - 8, y - 8, 3, 0, 6.29); g.arc(x + 10, y + 2, 2.4, 0, 6.29); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText('HIDDEN CAVE · E', x, y + 40);
        break;
      }
      case 'pier': {
        g.fillStyle = '#94714f';
        for (var pl = 0; pl < 6; pl++) g.fillRect(x - 26, y + pl * 17, 52, 13);
        g.fillStyle = '#6e5136';
        g.fillRect(x - 30, y, 7, 104); g.fillRect(x + 23, y, 7, 104);
        g.fillStyle = '#fff'; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText('🎣 FISHING PIER · E', x, y - 12);
        break;
      }
      case 'snowman': {
        shadow(g, x, y + 8, 18);
        g.fillStyle = '#f4f9fd';
        g.beginPath(); g.arc(x, y - 4, 15, 0, 6.29); g.arc(x, y - 26, 10.5, 0, 6.29); g.fill();
        g.fillStyle = '#e07a3c';
        g.beginPath(); g.moveTo(x + 3, y - 27); g.lineTo(x + 17, y - 24); g.lineTo(x + 3, y - 22); g.closePath(); g.fill();
        g.fillStyle = '#26304a';
        g.beginPath(); g.arc(x - 3, y - 30, 1.8, 0, 6.29); g.arc(x + 4, y - 30, 1.8, 0, 6.29); g.fill();
        g.strokeStyle = '#6e5136'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x - 12, y - 12); g.lineTo(x - 26, y - 24);
        g.moveTo(x + 12, y - 12); g.lineTo(x + 26, y - 22); g.stroke();
        break;
      }
      case 'shell': {
        g.fillStyle = '#f2d9c9';
        g.beginPath(); g.arc(x, y, 7, Math.PI, 0); g.closePath(); g.fill();
        g.strokeStyle = '#d9a88c'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x, y - 7); g.moveTo(x + 6, y); g.lineTo(x, y - 7); g.stroke();
        break;
      }
    }
  }

  function drawFigure(g, x, y, opts) {
    // Shared chibi figure: legs, coat, head, hair/hat. opts: color, face, walkPh, scale, hat
    var s = opts.scale || 1, bob = opts.moving ? Math.abs(Math.sin(opts.walkPh)) * 3.4 : Math.sin(opts.ph || 0) * 1.2;
    var legSwing = opts.moving ? Math.sin(opts.walkPh) * 9 : 0;
    shadow(g, x, y + 17 * s, 17 * s);
    g.strokeStyle = '#3a3f55'; g.lineWidth = 6.4 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 5 * s, y + 4 * s); g.lineTo(x - 5 * s + legSwing * s, y + 16 * s);
    g.moveTo(x + 5 * s, y + 4 * s); g.lineTo(x + 5 * s - legSwing * s, y + 16 * s); g.stroke();
    g.fillStyle = opts.color;
    rr(g, x - 13 * s, y - 22 * s - bob, 26 * s, 30 * s, 9 * s); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.22)';
    rr(g, x - 13 * s, y - 22 * s - bob, 11 * s, 30 * s, 9 * s); g.fill();
    g.fillStyle = opts.belt || '#5d4630'; g.fillRect(x - 13 * s, y - 2 * s - bob, 26 * s, 5 * s);
    // Head.
    g.fillStyle = '#f2c9a0';
    g.beginPath(); g.arc(x, y - 33 * s - bob, 11.5 * s, 0, 6.29); g.fill();
    g.fillStyle = opts.hair || '#4a3526';
    g.beginPath(); g.arc(x, y - 37 * s - bob, 11.5 * s, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    if (opts.hat) {
      g.fillStyle = opts.hat;
      g.beginPath(); g.ellipse(x, y - 41 * s - bob, 16 * s, 5 * s, 0, 0, 6.29); g.fill();
      rr(g, x - 9 * s, y - 54 * s - bob, 18 * s, 14 * s, 5 * s); g.fill();
    }
    g.fillStyle = '#26304a';
    g.beginPath(); g.arc(x + opts.face * 4 * s - 3.4 * s, y - 32 * s - bob, 1.7 * s, 0, 6.29);
    g.arc(x + opts.face * 4 * s + 3.4 * s, y - 32 * s - bob, 1.7 * s, 0, 6.29); g.fill();
    g.strokeStyle = '#a86a4a'; g.lineWidth = 1.6 * s;
    g.beginPath(); g.arc(x + opts.face * 3 * s, y - 27.5 * s - bob, 3.4 * s, 0.25, Math.PI - 0.25); g.stroke();
    return bob;
  }

  function drawNpc(state, g, n, x, y, t) {
    var hats = { elder: '#7a4a8c', smith: '#5d4630', cook: '#f2ede2', fisher: '#d9b84a', herbalist: '#3f7a4a', miner: '#c98a3c', child: null, bard: '#9a6fc9' };
    drawFigure(g, x, y, { color: n.color, face: n.face, ph: n.ph, scale: n.id === 'child' ? 0.78 : 1,
                           hat: hats[n.id], moving: n.escort, walkPh: t * 9 });
    // Quest marker: ! available, ? ready, none otherwise.
    var mark = EW.npcMarker(state, n);
    if (mark) {
      g.fillStyle = mark === '?' ? '#7be382' : '#ffd94d';
      g.beginPath(); g.arc(x, y - 72 + Math.sin(t * 4) * 3, 11, 0, 6.29); g.fill();
      g.fillStyle = '#26304a'; g.font = 'bold 15px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(mark, x, y - 67 + Math.sin(t * 4) * 3);
    }
    g.font = 'bold 11.5px system-ui, sans-serif'; g.textAlign = 'center';
    var label = n.name + ' · ' + n.role;
    var w = g.measureText(label).width + 14;
    g.fillStyle = 'rgba(20,18,36,0.66)'; rr(g, x - w / 2, y + 22, w, 17, 8); g.fill();
    g.fillStyle = '#f2ead8'; g.fillText(label, x, y + 34.5);
  }

  function drawPlayer(state, g, p, x, y, t) {
    if (p.iframes > 0 && Math.floor(t * 18) % 2 === 0 && p.rollT <= 0) g.globalAlpha = 0.45;
    var rolling = p.rollT > 0;
    g.save();
    if (rolling) { g.translate(x, y - 8); g.rotate((0.34 - p.rollT) / 0.34 * Math.PI * 2 * (p.rollDx >= 0 ? 1 : -1)); g.translate(-x, -(y - 8)); }
    var bob = drawFigure(g, x, y, { color: '#2e6e8e', face: p.face, moving: p.moving, walkPh: p.walkPh,
                                    hat: '#ffb84d', hair: '#3a2a1e', belt: '#ffd94d' });
    // Scarf.
    g.strokeStyle = '#e05a4d'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - p.face * 8, y - 24 - bob);
    g.quadraticCurveTo(x - p.face * 22, y - 18 - bob + Math.sin(t * 6) * 3, x - p.face * 30, y - 8 - bob); g.stroke();
    // Lantern in off-hand (the whole point of the game) with glow.
    var lx = x - p.face * 19, ly = y - 6 - bob + Math.sin(t * 3.2) * 2;
    g.fillStyle = 'rgba(255,190,90,0.30)'; g.beginPath(); g.arc(lx, ly, 30, 0, 6.29); g.fill();
    g.strokeStyle = '#3e3a52'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(x - p.face * 11, y - 14 - bob); g.lineTo(lx, ly - 9); g.stroke();
    g.fillStyle = '#ffd98a'; rr(g, lx - 6.5, ly - 9, 13, 17, 3); g.fill();
    g.strokeRect(lx - 6.5, ly - 9, 13, 17);
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(lx, ly, 3.6, 0, 6.29); g.fill();
    // Sword arm + swing arc.
    var swing = p.attackAnim > 0 ? (1 - p.attackAnim / 0.26) : 0;
    var baseAng = p.aim;
    if (p.attackAnim > 0) {
      var arcA = baseAng - 1.15 + swing * 2.3;
      g.fillStyle = p.attackKind === 'heavy' ? 'rgba(255,150,60,0.42)' : 'rgba(190,225,255,0.45)';
      g.beginPath(); g.moveTo(x, y - 14);
      g.arc(x, y - 14, p.attackKind === 'heavy' ? 74 : 62, arcA - 0.55, arcA + 0.12);
      g.closePath(); g.fill();
      g.strokeStyle = '#e8f2fa'; g.lineWidth = 4.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + Math.cos(arcA) * 14, y - 14 + Math.sin(arcA) * 14);
      g.lineTo(x + Math.cos(arcA) * 52, y - 14 + Math.sin(arcA) * 52); g.stroke();
    } else {
      var hx = x + Math.cos(baseAng) * 16, hy = y - 14 + Math.sin(baseAng) * 16;
      g.strokeStyle = '#d7e4ee'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hx, hy);
      g.lineTo(hx + Math.cos(baseAng + 0.5) * 30, hy + Math.sin(baseAng + 0.5) * 30); g.stroke();
      g.strokeStyle = '#5d4630'; g.lineWidth = 4.6;
      g.beginPath(); g.moveTo(hx - Math.cos(baseAng + 0.5) * 6, hy - Math.sin(baseAng + 0.5) * 6); g.lineTo(hx, hy); g.stroke();
    }
    if (p.blocking) {
      g.strokeStyle = 'rgba(150,200,255,0.9)'; g.lineWidth = 4;
      g.beginPath(); g.arc(x, y - 14, 30, baseAng - 0.85, baseAng + 0.85); g.stroke();
      g.fillStyle = 'rgba(150,200,255,0.16)';
      g.beginPath(); g.moveTo(x, y - 14); g.arc(x, y - 14, 30, baseAng - 0.85, baseAng + 0.85); g.closePath(); g.fill();
    }
    g.restore();
    g.globalAlpha = 1;
    // Nameplate.
    g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center';
    var label = 'Warden · Lv ' + p.level;
    var w = g.measureText(label).width + 16;
    g.fillStyle = 'rgba(20,18,36,0.7)'; rr(g, x - w / 2, y + 24, w, 18, 9); g.fill();
    g.fillStyle = '#ffd94d'; g.fillText(label, x, y + 37);
  }

  function drawCreature(state, g, c, x, y, t) {
    var def = c.def, r = c.r, bob = Math.sin(c.ph) * 2.4;
    shadow(g, x, y + r * 0.75, r * 1.05);
    if (c.elite) {
      g.strokeStyle = 'rgba(255,190,70,0.85)'; g.lineWidth = 2.6;
      g.beginPath(); g.ellipse(x, y + r * 0.72, r * 1.3, r * 0.42, 0, 0, 6.29); g.stroke();
    }
    var body = c.hurtT > 0 ? '#ffffff' : def.color;
    var dark = c.hurtT > 0 ? '#ffb0a0' : def.dark;
    var flying = c.id === 'lanternmoth' || c.id === 'gullfiend' || c.id === 'snowowl' || c.id === 'cindersprite' || c.id === 'fogimp';
    var lift = flying ? 16 + Math.sin(t * 5 + c.ph) * 5 : 0;
    var cy = y - r * 0.35 - lift + bob * 0.4;
    // Legs for ground beasts.
    if (!flying && c.id !== 'tidewraith' && c.id !== 'icewight' && c.id !== 'mistking') {
      g.strokeStyle = dark; g.lineWidth = Math.max(3.4, r * 0.24); g.lineCap = 'round';
      var ls = c.state === 'chase' ? Math.sin(c.ph * 2.2) * r * 0.42 : 0;
      g.beginPath();
      g.moveTo(x - r * 0.45, cy + r * 0.4); g.lineTo(x - r * 0.45 + ls, y + r * 0.72);
      g.moveTo(x + r * 0.45, cy + r * 0.4); g.lineTo(x + r * 0.45 - ls, y + r * 0.72);
      g.stroke();
    }
    // Tail.
    g.strokeStyle = dark; g.lineWidth = Math.max(3, r * 0.2); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - c.face * r * 0.9, cy);
    g.quadraticCurveTo(x - c.face * r * 1.5, cy - r * 0.5 + Math.sin(t * 4 + c.ph) * 4, x - c.face * r * 1.65, cy - r * 0.95);
    g.stroke();
    // Body + belly.
    g.fillStyle = body;
    g.beginPath(); g.ellipse(x, cy, r * 1.08, r * 0.86, 0, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.ellipse(x, cy + r * 0.34, r * 0.66, r * 0.42, 0, 0, 6.29); g.fill();
    // Wings for flyers.
    if (flying) {
      var flap = Math.sin(t * 13 + c.ph) * 0.65;
      g.fillStyle = dark;
      [-1, 1].forEach(function (side) {
        g.save(); g.translate(x + side * r * 0.7, cy - r * 0.3); g.rotate(side * (-0.5 - flap));
        g.beginPath(); g.ellipse(side * r * 0.75, 0, r * 0.85, r * 0.34, 0, 0, 6.29); g.fill(); g.restore();
      });
    }
    // Head, ears/horns/antlers by family.
    var hx = x + c.face * r * 0.82, hy = cy - r * 0.42;
    g.fillStyle = body; g.beginPath(); g.arc(hx, hy, r * 0.58, 0, 6.29); g.fill();
    g.fillStyle = dark;
    if (c.id === 'miststag' || c.id === 'mistking') {
      g.strokeStyle = dark; g.lineWidth = 3.4;
      [-1, 1].forEach(function (side) {
        g.beginPath(); g.moveTo(hx + side * r * 0.3, hy - r * 0.45);
        g.lineTo(hx + side * r * 0.62, hy - r * 1.25);
        g.moveTo(hx + side * r * 0.48, hy - r * 0.85); g.lineTo(hx + side * r * 0.9, hy - r * 1.05);
        g.stroke();
      });
      if (c.id === 'mistking') { // crown
        g.fillStyle = '#ffd94d';
        g.beginPath();
        g.moveTo(hx - r * 0.42, hy - r * 0.62); g.lineTo(hx - r * 0.42, hy - r * 1.0);
        g.lineTo(hx - r * 0.14, hy - r * 0.74); g.lineTo(hx, hy - r * 1.08);
        g.lineTo(hx + r * 0.14, hy - r * 0.74); g.lineTo(hx + r * 0.42, hy - r * 1.0);
        g.lineTo(hx + r * 0.42, hy - r * 0.62); g.closePath(); g.fill();
      }
    } else if (c.id === 'peakdrake' || c.id === 'emberhound' || c.id === 'ashgolem') {
      [-1, 1].forEach(function (side) {
        g.beginPath(); g.moveTo(hx + side * r * 0.34, hy - r * 0.4);
        g.lineTo(hx + side * r * 0.55, hy - r * 0.95); g.lineTo(hx + side * r * 0.05, hy - r * 0.55);
        g.closePath(); g.fill();
      });
    } else {
      [-1, 1].forEach(function (side) {
        g.beginPath(); g.moveTo(hx + side * r * 0.42 - 4, hy - r * 0.38);
        g.lineTo(hx + side * r * 0.5, hy - r * 0.92); g.lineTo(hx + side * r * 0.42 + 6, hy - r * 0.36);
        g.closePath(); g.fill();
      });
    }
    // Snout / beak + glowing eyes (mist beasts burn amber).
    g.fillStyle = dark;
    g.beginPath(); g.ellipse(hx + c.face * r * 0.42, hy + r * 0.16, r * 0.3, r * 0.2, 0, 0, 6.29); g.fill();
    var hostile = def.ai !== 'flee';
    g.fillStyle = hostile ? '#ffb03a' : '#26304a';
    g.beginPath(); g.arc(hx + c.face * r * 0.18 - 3, hy - r * 0.08, Math.max(2, r * 0.11), 0, 6.29);
    g.arc(hx + c.face * r * 0.18 + r * 0.3, hy - r * 0.08, Math.max(2, r * 0.11), 0, 6.29); g.fill();
    if (c.id === 'lanternmoth' || c.id === 'cindersprite') {
      g.fillStyle = 'rgba(255,220,130,0.5)'; g.beginPath(); g.arc(x, cy, r * 1.7, 0, 6.29); g.fill();
    }
    if (c.id === 'brinecrab') {
      g.fillStyle = dark;
      [-1, 1].forEach(function (side) {
        g.beginPath(); g.arc(x + side * r * 1.25, cy - r * 0.2, r * 0.42, 0, 6.29); g.fill();
      });
    }
    // HP bar + name when hurt / elite / boss (boss also gets the big HUD bar).
    if (c.hp < c.maxHp || c.elite) {
      var bw = Math.max(52, r * 2.4), bx = x - bw / 2, by = cy - r * 1.75 - 12;
      g.fillStyle = 'rgba(18,16,32,0.72)'; rr(g, bx - 2, by - 2, bw + 4, 10, 5); g.fill();
      g.fillStyle = c.elite ? '#ffb03a' : '#e05a4d';
      rr(g, bx, by, bw * EW.clamp(c.hp / c.maxHp, 0, 1), 6, 3); g.fill();
      g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillStyle = '#fff';
      g.fillText(c.name + '  ' + Math.max(0, Math.ceil(c.hp)) + '/' + c.maxHp, x, by - 6);
    }
  }

  function drawProjectiles(state, g, ox, oy) {
    state.projectiles.forEach(function (pr) {
      var x = pr.x + ox, y = pr.y + oy;
      if (pr.friendly) {
        var a = Math.atan2(pr.vy, pr.vx);
        g.strokeStyle = '#e8dcc4'; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15); g.lineTo(x, y); g.stroke();
        g.fillStyle = '#ffd94d';
        g.save(); g.translate(x, y); g.rotate(a);
        g.beginPath(); g.moveTo(7, 0); g.lineTo(-3, -4); g.lineTo(-3, 4); g.closePath(); g.fill(); g.restore();
      } else {
        g.fillStyle = pr.color;
        g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y, pr.r * 1.9, 0, 6.29); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(x, y, pr.r, 0, 6.29); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 2, y - 2, pr.r * 0.4, 0, 6.29); g.fill();
      }
    });
  }

  EW.burst = function (state, x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, sp = speed * (0.3 + Math.random() * 0.9);
      state.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
                             life: 0.45 + Math.random() * 0.55, maxLife: 1, color: color,
                             r: 2 + Math.random() * 3.4, grav: 160 });
    }
    if (state.particles.length > 700) state.particles.splice(0, state.particles.length - 700);
  };
  EW.floatText = function (state, x, y, text, color, size) {
    state.floaters.push({ x: x, y: y, text: text, color: color, size: size || 15, life: 1.15 });
    if (state.floaters.length > 60) state.floaters.shift();
  };
  function drawParticles(state, g, ox, oy) {
    state.particles.forEach(function (pt) {
      g.globalAlpha = EW.clamp(pt.life / pt.maxLife, 0, 1);
      g.fillStyle = pt.color;
      g.beginPath(); g.arc(pt.x + ox, pt.y + oy, pt.r, 0, 6.29); g.fill();
    });
    g.globalAlpha = 1;
  }
  function drawFloaters(state, g, ox, oy) {
    g.textAlign = 'center';
    state.floaters.forEach(function (f) {
      g.globalAlpha = EW.clamp(f.life, 0, 1);
      g.font = 'bold ' + f.size + 'px system-ui, sans-serif';
      g.lineWidth = 3.4; g.strokeStyle = 'rgba(18,16,32,0.85)';
      g.strokeText(f.text, f.x + ox, f.y + oy);
      g.fillStyle = f.color; g.fillText(f.text, f.x + ox, f.y + oy);
    });
    g.globalAlpha = 1;
  }

  function drawLighting(state, g, vw, vh, ox, oy, t) {
    var dark = state.darkness;
    var reg = EW.regionById(state.regionId);
    var fogAmt = reg.id === 'mistwood' ? 0.34 : (reg.id === 'frost' ? 0.10 : 0.05);
    if (state.player.talents.lamp1) fogAmt *= 0.55;
    if (dark < 0.04 && fogAmt < 0.06) return;
    // Darkness with a lantern hole punched around the player (+ lit beacons / campfires).
    var p = state.player, d = EW.playerDerived(p);
    var px = p.x + ox, py = p.y + oy - 10;
    var holes = [{ x: px, y: py, r: d.glow }];
    EW.REGIONS.forEach(function (r2) {
      if (state.beacons[r2.id]) holes.push({ x: r2.beacon.x + ox, y: r2.beacon.y + oy - 80, r: 230 });
    });
    EW.CAMPFIRES.forEach(function (f) { holes.push({ x: f.x + ox, y: f.y + oy, r: 130 }); });
    state.npcs.forEach(function (n) { holes.push({ x: n.x + ox, y: n.y + oy - 16, r: 74 }); });
    // Build the shade on an offscreen once per frame size, punch holes with destination-out.
    if (!state._shade || state._shade.width !== vw || state._shade.height !== vh) {
      state._shade = document.createElement('canvas');
      state._shade.width = vw; state._shade.height = vh;
    }
    var sg = state._shade.getContext('2d');
    sg.globalCompositeOperation = 'source-over';
    sg.clearRect(0, 0, vw, vh);
    var alpha = EW.clamp(dark * 0.62 + fogAmt, 0, 0.78);
    sg.fillStyle = reg.id === 'mistwood' ? 'rgba(38,54,52,' + alpha + ')' : 'rgba(16,20,48,' + alpha + ')';
    sg.fillRect(0, 0, vw, vh);
    sg.globalCompositeOperation = 'destination-out';
    holes.forEach(function (h) {
      if (h.x < -h.r || h.x > vw + h.r || h.y < -h.r || h.y > vh + h.r) return;
      var grad = sg.createRadialGradient(h.x, h.y, h.r * 0.25, h.x, h.y, h.r);
      grad.addColorStop(0, 'rgba(0,0,0,0.96)');
      grad.addColorStop(0.65, 'rgba(0,0,0,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = grad;
      sg.beginPath(); sg.arc(h.x, h.y, h.r, 0, 6.29); sg.fill();
    });
    g.drawImage(state._shade, 0, 0);
    // Warm lantern tint inside the glow.
    var warm = g.createRadialGradient(px, py, 10, px, py, d.glow);
    warm.addColorStop(0, 'rgba(255,180,80,0.20)');
    warm.addColorStop(1, 'rgba(255,180,80,0)');
    g.fillStyle = warm;
    g.beginPath(); g.arc(px, py, d.glow, 0, 6.29); g.fill();
    // Drifting fog banks in Mistwood.
    if (reg.id === 'mistwood') {
      g.fillStyle = 'rgba(210,230,220,0.13)';
      for (var i = 0; i < 7; i++) {
        var fx = ((i * 317 + t * (14 + i * 3)) % (vw + 420)) - 210;
        var fy = 70 + (i * 113) % (vh - 120);
        g.beginPath(); g.ellipse(fx, fy, 190, 42, 0, 0, 6.29); g.fill();
      }
    }
  }

  function drawWeather(state, g, vw, vh, t) {
    var reg = state.regionId, i, x, y;
    if (reg === 'frost') {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (i = 0; i < 130; i++) {
        x = (EW.hash2(i, 3) * vw + t * (26 + (i % 5) * 9)) % vw;
        y = (EW.hash2(i, 7) * vh + t * (58 + (i % 7) * 13)) % vh;
        g.beginPath(); g.arc(x, y, 1.6 + (i % 3), 0, 6.29); g.fill();
      }
    } else if (reg === 'peaks') {
      for (i = 0; i < 90; i++) {
        x = (EW.hash2(i, 11) * vw + Math.sin(t * 2 + i) * 22) % vw;
        y = vh - ((EW.hash2(i, 13) * vh + t * (34 + (i % 6) * 11)) % vh);
        g.fillStyle = i % 4 === 0 ? 'rgba(255,150,60,0.95)' : 'rgba(200,185,175,0.7)';
        g.beginPath(); g.arc(x, y, i % 4 === 0 ? 2.4 : 1.7, 0, 6.29); g.fill();
      }
    } else if (reg === 'coast') {
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
      for (i = 0; i < 26; i++) {
        x = (EW.hash2(i, 17) * vw + t * 120) % (vw + 80) - 40;
        y = EW.hash2(i, 19) * vh;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y - 5); g.stroke();
      }
    } else if (reg === 'mistwood') {
      for (i = 0; i < 60; i++) {
        x = (EW.hash2(i, 23) * vw + Math.sin(t * 0.9 + i * 2.4) * 34 + vw) % vw;
        y = (EW.hash2(i, 29) * vh + Math.cos(t * 1.2 + i) * 22 + vh) % vh;
        var glow = 0.4 + Math.sin(t * 3.4 + i * 1.9) * 0.4;
        g.fillStyle = 'rgba(220,255,150,' + glow + ')';
        g.beginPath(); g.arc(x, y, 2.3, 0, 6.29); g.fill();
      }
    } else {
      // Village: drifting petals / dust motes in the dusk light.
      g.fillStyle = 'rgba(255,214,170,0.65)';
      for (i = 0; i < 42; i++) {
        x = (EW.hash2(i, 31) * vw + t * 17) % vw;
        y = (EW.hash2(i, 37) * vh + Math.sin(t + i) * 18 + vh) % vh;
        g.beginPath(); g.arc(x, y, 1.9, 0, 6.29); g.fill();
      }
    }
    // Vignette.
    var vg = g.createRadialGradient(vw / 2, vh / 2, vh * 0.52, vw / 2, vh / 2, vh * 0.98);
    vg.addColorStop(0, 'rgba(10,10,26,0)');
    vg.addColorStop(1, 'rgba(10,10,26,0.34)');
    g.fillStyle = vg; g.fillRect(0, 0, vw, vh);
  }
})();
