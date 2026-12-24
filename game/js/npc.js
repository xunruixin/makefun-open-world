// Emberfall Wilds — npc.js : villagers, dialogue, shop stock, escort behaviour.
(function () {
  'use strict';

  EW.buildNpcs = function () {
    return EW.NPCS.map(function (n, i) {
      return { id: n.id, name: n.name, role: n.role, x: n.x, y: n.y, homeX: n.x, homeY: n.y,
               color: n.color, line: n.line, ph: i * 1.37, face: 1, escort: false };
    });
  };
  EW.npcById = function (state, id) {
    for (var i = 0; i < state.npcs.length; i++) if (state.npcs[i].id === id) return state.npcs[i];
    return null;
  };

  EW.updateNpcs = function (state, dt) {
    var p = state.player;
    for (var i = 0; i < state.npcs.length; i++) {
      var n = state.npcs[i];
      n.ph += dt;
      if (n.escort) {
        var d = EW.dist(n.x, n.y, p.x, p.y);
        if (d > 64) {
          var ang = Math.atan2(p.y - n.y, p.x - n.x), sp = d > 260 ? 235 : 178;
          n.x += Math.cos(ang) * sp * dt; n.y += Math.sin(ang) * sp * dt;
          n.face = Math.cos(ang) >= 0 ? 1 : -1;
        }
        if (EW.dist(n.x, n.y, 1500, 1300) < 110) {
          n.escort = false; n.homeX = 1500; n.homeY = 1300;
          EW.questEvent(state, 'escort', {});
          EW.popup(state, 'Wren: “Home. You walk like a lantern, warden — steady.”', '#a8e6a1');
        }
      } else {
        // Gentle idle wander around home, pausing to face the player when near.
        var wx = n.homeX + Math.sin(n.ph * 0.23) * 26, wy = n.homeY + Math.cos(n.ph * 0.19) * 16;
        n.x += (wx - n.x) * Math.min(1, dt * 0.8);
        n.y += (wy - n.y) * Math.min(1, dt * 0.8);
        if (EW.dist(n.x, n.y, p.x, p.y) < 120) n.face = p.x >= n.x ? 1 : -1;
      }
    }
  };

  // What pressing E near this NPC does. Returns true if it consumed the interaction.
  EW.talkTo = function (state, npc) {
    EW.sfx('talk');
    // Quest turn-ins / accepts tied to this giver first.
    var acted = EW.npcQuestInteract(state, npc);
    if (acted) return true;
    if (npc.id === 'smith') { state.panel = 'shop'; EW.sfx('ui'); return true; }
    if (npc.id === 'cook') {
      state.dialogue = { name: npc.name, text: npc.line + '  (Cook at a campfire with C; meals heal over time.)', t: 5 };
      return true;
    }
    if (npc.id === 'fisher') {
      state.dialogue = { name: npc.name, text: npc.line + '  (Stand on the pier and press E to cast.)', t: 5 };
      return true;
    }
    var chatter = EW.NPC_CHATTER[npc.id] || [];
    npc._chatIdx = ((npc._chatIdx || 0) + 1) % (chatter.length + 1);
    var text = npc._chatIdx === 0 || !chatter.length ? npc.line : chatter[npc._chatIdx - 1];
    state.dialogue = { name: npc.name, text: text, t: 5.5 };
    return true;
  };

  // Shop catalogue = consumables + next equipment tier in each slot.
  EW.shopStock = function (state) {
    var items = EW.SHOP.map(function (s) {
      return { id: s.id, name: s.name, price: s.price, icon: s.icon, desc: s.desc, kind: 'consumable' };
    });
    ['weapon', 'armor', 'core'].forEach(function (slot) {
      var cur = state.player.equip[slot];
      if (cur < 3) {
        var nxt = EW.equipOf(slot, cur + 1);
        items.push({ id: 'eq_' + slot, name: nxt.name, price: nxt.price, icon: nxt.icon,
                     desc: slot + ' tier ' + nxt.tier + ' · power ' + nxt.stat, kind: 'equip', slot: slot });
      } else {
        var top = EW.equipOf(slot, 3);
        items.push({ id: 'eq_' + slot, name: top.name + ' (owned)', price: 0, icon: top.icon,
                     desc: slot + ' tier 3 · power ' + top.stat, kind: 'owned', slot: slot });
      }
    });
    return items;
  };

  EW.buyItem = function (state, item) {
    var p = state.player;
    if (item.kind === 'owned') { EW.popup(state, 'Already your best gear in that slot.', '#cfd8e6'); return false; }
    if (p.gold < item.price) { EW.popup(state, 'Not enough gold — Bram shakes his head.', '#ff9a8a'); return false; }
    p.gold -= item.price;
    if (item.id === 'potion') p.potions++;
    else if (item.id === 'meal') p.meals++;
    else if (item.id === 'arrow') p.arrows += 20;
    else if (item.kind === 'equip') p.equip[item.slot]++;
    EW.sfx('coin');
    EW.popup(state, 'Bought ' + item.name + '  (-' + item.price + ' gold)', '#ffd94d');
    return true;
  };
})();
