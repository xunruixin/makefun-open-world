# Emberfall Wilds — 5 regions, 24 quests, 18 creatures, 12 skills, 3 endings

[![Competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/xunruixin/makefun-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/xunruixin/makefun-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Built for the make.fun bounty [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

An original open-world action RPG in plain HTML/CSS/JavaScript — no build step, no
libraries, no external assets, no network requests, fully offline. You are the
lantern-bearing night warden of a dusk continent: relight the five region beacons,
dispel the mist beasts, and face the Mist King who ate the dawn.

Serve the `game/` folder with any static file server (for example
`python3 -m http.server` inside `game/`) and open the printed address, or open
`game/index.html` directly in a desktop browser.

![Lantern Village at dusk, quest tracker and route line](screenshots/1-cover.jpg)
![Elite Mist Stag fight in the fog of Mistwood](screenshots/2-battle.jpg)
![Full world map: five regions, beacons, shards and lore](screenshots/3-explore.jpg)
![Talent tree: 12 skills across Sword, Bow and Lantern](screenshots/4-growth.jpg)

## What's in the game

- **5 regions** on one big continuous map (3400×2600), joined by roads, each with its
  own weather, terrain and hazards:
  - **Lantern Village** — 8 named NPCs, Bram's shop, quest board, campfire save/cook.
  - **Mistwood** — thick fog, drifting fireflies, night wolf ambushes.
  - **Sunken Coast** — moving tide line, shipwreck, fishing pier, silverfin contest.
  - **Ember Peaks** — animated lava cracks, falling cinders, mineable ember ore.
  - **Frostmere** — sliding ice, aurora ribbons, snowfall, a hidden cave.
  - Day/night cycle with lantern-glow lighting, per-region weather particles,
    minimap + full map (`M`) with quest/landmark/shard/lore markers, explored-region
    veiling, a dashed route line to the tracked quest, and beacon fast-travel once lit.
- **24 quests** — 6 main (relight 5 beacons, each with a 3-step mechanism and a named
  guardian fight, then the Mist King boss with 3 phases), 12 side (deliver, escort,
  clear, lost kite, fishing contest, herbs, ore, cooking…), 6 collection (30 star
  shards, 12 lore pages with readable texts, firefly census, hidden cave…).
  Quest journal (`J`), click-to-track, map markers, completion popups and rewards.
- **3 endings** — Dawn Restored (all beacons + boss), The Swift Warden (boss in under
  25 minutes), The Whole Song (all 30 shards + 12 lore pages), each with an ending
  screen and run statistics.
- **18 creature types** with distinct AI (patrol / chase / ranged / pack-flanking /
  flee / boss), elites with nameplates, a boss HP bar, and a creature codex (`B`).
- **Combat** — 3-hit sword combo with finisher, heavy attack, dodge roll with
  i-frames, block, mouse-aimed bow, and 3 active skills (Fire Ring / Heal /
  Dash Slash) with cooldowns on a dense HUD skill bar. Damage numbers, crits,
  particles, screen shake, synthesized WebAudio SFX and a dusk pad (mutable, `N`).
- **12 talent skills** in 3 branches (Sword / Bow / Lantern, `T`), XP and levels,
  equipment in 3 slots × 3 tiers (shop + drops), gold, potions, campfire cooking
  with 3 recipes, selling gathered goods, 8 achievements, 3 difficulties, and
  save/load in the browser (campfire rest or pause menu).

## Controls

| Action | Keys | Mouse |
| --- | --- | --- |
| Move | `WASD` / arrow keys | — |
| Aim | — | Mouse position |
| Sword combo | — | Left click |
| Heavy attack | `K` | — |
| Bow | `F` | Right click |
| Dodge roll | `Space` | — |
| Block / sprint | `Shift` (standing = block, moving = sprint) | — |
| Skills: Fire Ring / Heal / Dash Slash | `1` / `2` / `3` | Click skill bar |
| Interact (talk, quests, beacons, fish, gather) | `E` | — |
| Cook at campfire | `C` | — |
| Potion / meal | `4` / `5` | — |
| Map (click lit beacon = fast travel) | `M` | Click beacons |
| Quest journal / talents / codex / pack | `J` / `T` / `B` / `I` | Click to track / learn |
| Help / pause / mute | `H` / `P` or `Esc` / `N` | Click menus and buttons |

Menus, the quest tracker, talent tree, shop and skill bar are all clickable.

## How it is built

`game/js/` is split by responsibility, plain scripts sharing one `EW` namespace
(no ES modules, so the whole game also inlines into a single file):
`data.js` (regions, quests, creatures, skills, endings, lore), `world.js`
(terrain, roads, props, collectibles), `player.js` (warden stats, movement,
terrain feel), `npc.js` (villagers, dialogue, shop), `creatures.js` (18 AIs,
elites, boss), `render.js` (layered canvas: terrain, props, actors, lighting,
weather), `hud.js` (HUD, minimap, map/journal/talents/codex/shop panels),
`audio.js` (synthesised SFX + pad, no audio files), `game.js` (state, quests,
beacons, save/load, input, loop).

Deterministic screenshot scenes live at `?shot=cover|battle|explore|growth&seed=7`
(see `shots.json`), and `?autotest=1` runs the built-in checks — content counts
(5/24/18/12/3), a full quest completion loop, combat damage, beacon mechanism →
guardian → lighting, shop/talents, save/load roundtrip, all three ending
selections and the Mist King spawn — printing PASS/FAIL lines on the page and
in the console.

All names, art, sounds, quests and map layouts are original to this game.
