# 🏮 Tidebound — Lanterns of the Drowned Deep

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Dantee92/tidebound-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Dantee92/tidebound-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Built by [@eagle-e-sports](https://make.fun/r/4bbk343w) — join make.fun free via my referral link: https://make.fun/r/4bbk343w

A complete, original **roguelike deckbuilder** in the browser. You are a lantern
diver charting a branching dive through 13 floors of drowned trench. Every
creature telegraphs its next move as an **INTENT** pill — ⚔ Attack, 🛡 Defend,
↑ Strength, ☠ Poison, ♨ Burn, ↓ Weak, ◎ Vulnerable — so every turn is a planning
puzzle: Block the big hit, kill the buffer, poison the tank. Draft cards after
every fight, collect relics, spend gold in sunken shops, rest in grottos, gamble
on mystery events, and kill the **Mother of Lanterns** at the bottom. Death is
permanent; every run has a new seed, a new chart, and a new deck.

## Features

- **Complete run loop:** title → branching map (⚔ Fight / ★ Elite / ◉ Shop /
  ☾ Rest / ? Mystery / ☠ BOSS) → combat → card draft reward → map … → boss →
  victory or death screen with run stats → restart with a new seed.
- **34 distinct cards** (Attack / Skill / Power; costs 0–3; common / uncommon /
  rare frames; every card has an upgraded `+` version): multi-hit, area damage,
  card draw, energy gain, exhaust, Block scaling (Riposte Current, Mirror
  Scales), Poison and Burn damage-over-time, Vulnerable/Weak, Strength and
  Dexterity powers, draw-per-turn and energy-per-turn powers, lifesteal,
  discard-pile synergy (Wreck Salvage). 10-card starter deck.
- **11 enemy types** — Angler Pup, Glass Crab, Vent Eel, Lantern Squid,
  Barnacle Brute, Hollow Diver, Abyss Ray, Coral Golem, Needlefish, the elite
  Gilded Kraken, and the boss Mother of Lanterns — each with hand-drawn inline
  SVG art, weighted move patterns, and intents that execute exactly as shown.
  Encounters and stats scale with depth.
- **12 relics**, all implemented: +Energy on turn 1, heal after combat,
  starting Strength, extra turn-1 draw, +25% gold, starting Block, enemies
  start Burning, +12 Max HP, draw every 3rd card, shop discount, stronger
  rests/events, potion after elites.
- **Gold economy:** combat spoils, a shop selling cards / a relic / a potion /
  card removal, rest sites (heal 30% or upgrade a card), and 3 mystery events
  with real choices and consequences.
- **Potions:** 2 belt slots (heal, energy+draw, Block, area bomb, Strength),
  used by clicking them in the top bar during combat.
- **Statuses done right:** Block absorbs and expires, Vulnerable +50% attack
  damage taken, Weak −25% attack damage dealt, Poison/Burn tick at the start
  of the victim's turn ignoring Block and decay by 1.
- **Feel:** deep-sea gradient with rising bubbles and plankton, glowing
  lantern, card hover lift, floating damage numbers, hit flash and shake,
  enemy dissolve, turn banners, action log, and a WebAudio synth (card, hit,
  Block, coin, death, victory) with a sound toggle — no audio or image files.
- **Seeded runs:** the seed is shown in the HUD; the same seed charts the same
  map. Run stats track floor, kills, cards played, damage, deck size, relics.
- **Zero network:** plain HTML/CSS/ES modules under `game/`, no external
  fonts, images, or requests. Plays offline at 1280×720 and on touch screens.

## Controls

- **Mouse / touch:** click a glowing map room to enter it; click a card to play
  it (attack cards then ask you to click a target enemy when several are
  alive; with one enemy they auto-target; untargeted cards play immediately);
  click **END TURN** to finish your turn; click a potion in the top bar to
  drink it in combat; click the DRAW / DISCARD piles to view them; top-bar
  buttons open DECK, MAP, HELP, and the sound toggle.
- **Keyboard:** `1`–`9` play the card in that hand slot · `E` or `Space` end
  turn · `M` view map · `D` view deck · `H` help · `R` restart (asks first
  mid-run; instant on title / victory / death screens) · `Esc` close overlay
  or cancel card targeting.

## How to run

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The entry program
that hands the game in (copies `game/` + `screenshots/` to the output
directory and writes `dossier.json`) is:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

| File | Job |
| --- | --- |
| `game/index.html` | Page shell: HUD, stage, overlay, banner |
| `game/styles.css` | Deep-sea scene, cards, intents, map, combat layout |
| `game/cards.js` | 34 card definitions, starter deck, 12 relics, 5 potions |
| `game/enemies.js` | 11 enemy definitions, encounter tables, intent labels |
| `game/map.js` | Branching 13-floor room graph generation |
| `game/combat.js` | Seeded RNG, damage/Block/status maths |
| `game/render.js` | DOM helpers, card faces, SVG diver and creatures |
| `game/audio.js` | WebAudio synth sound bank |
| `game/main.js` | Game state, screens, combat flow, shop/rest/event, input |
| `main.ts` | Entry program: copies the game out, writes `dossier.json` |
| `serve.ts` | Tiny static server for local play |
| `vendor/makefun-game.ts` | Vendored make.fun dossier library (unchanged) |
| `screenshots/` | 4 screenshots, cover first |

## Screenshots

1. `1-combat.jpg` — mid-fight: hand, ENERGY orbs, DRAW/DISCARD piles, enemies
   with INTENT pills, Block/Poison/Vulnerable chips, relics and potions.
2. `2-map.jpg` — the branching chart from the shallows to the BOSS.
3. `3-reward.jpg` — elite reward: gold, relic, potion, choose 1 of 3 cards.
4. `4-boss.jpg` — the Mother of Lanterns, turn 4, intent showing.

## License

MIT — see `LICENSE`.
