// Tidebound — Lanterns of the Drowned Deep.
// A roguelike deckbuilder: chart a branching dive on the map, fight creatures
// whose next move is always shown as an INTENT, draft cards and relics after
// every fight, and kill the Mother of Lanterns at the bottom of the trench
// before the deep kills you. One run, one seed, permadeath.
//
// This file owns game state and screen flow. Card/relic/potion data lives in
// cards.js, enemies in enemies.js, the map graph in map.js, combat maths in
// combat.js, DOM/SVG building in render.js, and sound in audio.js.

import {
  CARD_DEFS, REWARD_POOL, STARTER_DECK_IDS, RELIC_DEFS, POTION_DEFS,
  cardById, cardFields, relicById, potionById,
} from "./cards.js";
import { ENEMY_DEFS, enemyById, pickEncounter, intentLabel } from "./enemies.js";
import { NODE_TYPES, MAP_FLOORS, generateMap, nodeById } from "./map.js";
import { SeededRng, attackDamage, applyDamage, tickDot, statusChips } from "./combat.js";
import { el, hpBar, cardElement, diverArt, enemyArt, floatNumber } from "./render.js";
import { SoundBank } from "./audio.js";

const stage = document.getElementById("stage");
const hud = document.getElementById("hud");
const overlay = document.getElementById("overlay");
const bannerEl = document.getElementById("banner");
const statusEl = document.getElementById("status");
const sound = new SoundBank();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let G = null;          // the current run (null on the title screen before a run)
let C = null;          // the current combat, when fighting
let screen = "title";  // title | map | combat | reward | shop | rest | event | victory | death
let overlayKind = null; // help | deck | pile | map | restart | null
let selectedIdx = -1;  // hand index waiting for an enemy target
let busy = false;      // true while enemies are taking their turn
let fxQueue = [];      // floating numbers / shakes to apply after next render
let rewardState = null;
let shopState = null;
let eventState = null;

const hasRelic = (id) => !!G && G.relics.includes(id);
const announce = (msg) => { statusEl.textContent = msg; };

function showBanner(text) {
  bannerEl.textContent = text;
  bannerEl.hidden = false;
  bannerEl.style.animation = "none";
  void bannerEl.offsetWidth;
  bannerEl.style.animation = "";
  setTimeout(() => { bannerEl.hidden = true; }, 1180);
}

function queueFx(sel, text, cls, shake) {
  fxQueue.push({ sel, text, cls, shake });
}
function applyFx() {
  for (const fx of fxQueue) {
    const host = stage.querySelector(fx.sel);
    if (!host) continue;
    if (fx.text) floatNumber(host, fx.text, fx.cls);
    if (fx.shake) {
      host.classList.add("shake", "hit-flash");
      setTimeout(() => host.classList.remove("shake", "hit-flash"), 360);
    }
  }
  fxQueue = [];
}

// ---------------------------------------------------------------------------
// Run setup
// ---------------------------------------------------------------------------
function newRun(seed) {
  const rng = new SeededRng(seed);
  G = {
    seed,
    rng,
    hp: 72,
    maxHp: 72,
    gold: 60,
    deck: STARTER_DECK_IDS.map((id) => ({ id, up: false })),
    relics: [],
    potions: [null, null],
    map: generateMap(rng),
    currentId: null,
    doneIds: new Set(),
    floor: 0,
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, turns: 0, goldEarned: 0, rooms: 0 },
    player: freshStatuses(),
    log: [],
  };
  C = null;
  selectedIdx = -1;
  busy = false;
  closeOverlay();
  showMap();
  announce(`New run started. Seed ${seed}. Choose a room on the map.`);
}

function freshStatuses() {
  return { block: 0, strength: 0, dexterity: 0, poison: 0, burn: 0, vuln: 0, weak: 0 };
}

function availableNodeIds() {
  if (!G.currentId) return G.map.byFloor[0].map((n) => n.id);
  return nodeById(G.map, G.currentId).next;
}

function gainGold(amount, why) {
  G.gold += amount;
  G.stats.goldEarned += amount;
  if (why) log(`+${amount} gold (${why})`);
}

function gainRelic(relicId) {
  if (G.relics.includes(relicId)) { gainGold(50, "duplicate relic"); return null; }
  G.relics.push(relicId);
  if (relicId === "iron-lung") {
    G.maxHp += 12;
    G.hp = Math.min(G.maxHp, G.hp + 12);
  }
  log(`Relic gained: ${relicById(relicId).name}`);
  return relicById(relicId);
}

function randomUnownedRelic() {
  const pool = RELIC_DEFS.filter((r) => !G.relics.includes(r.id));
  return pool.length ? G.rng.pick(pool) : null;
}

function gainPotion(potionId) {
  const slot = G.potions.indexOf(null);
  if (slot === -1) { gainGold(15, "potion belt full"); return false; }
  G.potions[slot] = potionId;
  log(`Potion gained: ${potionById(potionId).name}`);
  return true;
}

function log(msg) {
  G.log.push(msg);
  if (G.log.length > 30) G.log.shift();
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
function renderHud() {
  hud.replaceChildren();
  hud.append(el("span", "hud-brand", "🏮 TIDEBOUND"));
  if (!G) {
    hud.append(el("span", "hud-spacer"));
    hud.append(soundButton());
    return;
  }
  const hp = el("span", "hud-stat hud-hp", `♥ HP ${G.hp}/${G.maxHp}`);
  const gold = el("span", "hud-stat hud-gold", `◉ ${G.gold} gold`);
  const floor = el("span", "hud-stat hud-floor", `Floor ${Math.max(1, G.floor)}/${MAP_FLOORS}`);
  hud.append(hp, gold, floor);

  const relics = el("span", "relic-row");
  for (const id of G.relics) {
    const r = relicById(id);
    const chip = el("span", "relic-chip", r.icon);
    chip.title = `${r.name}: ${r.text}`;
    relics.append(chip);
  }
  if (G.relics.length) hud.append(relics);

  G.potions.forEach((pid, i) => {
    const btn = el("button", "potion-chip" + (pid ? "" : " empty"), pid ? potionById(pid).icon : "·");
    btn.type = "button";
    btn.title = pid ? `${potionById(pid).name}: ${potionById(pid).text} (click to use in combat)` : "Empty potion slot";
    btn.addEventListener("click", () => usePotion(i));
    hud.append(btn);
  });

  hud.append(el("span", "hud-spacer"));
  const deckBtn = el("button", "hud-btn", `🂠 DECK ${G.deck.length}`);
  deckBtn.type = "button";
  deckBtn.title = "View your deck (D)";
  deckBtn.addEventListener("click", () => openDeck());
  const mapBtn = el("button", "hud-btn", "🗺 MAP");
  mapBtn.type = "button";
  mapBtn.title = "View the map (M)";
  mapBtn.addEventListener("click", () => openMapOverlay());
  const helpBtn = el("button", "hud-btn", "? HELP");
  helpBtn.type = "button";
  helpBtn.title = "How to play (H)";
  helpBtn.addEventListener("click", () => openHelp());
  const seed = el("span", "hud-stat", `Seed ${G.seed}`);
  hud.append(deckBtn, mapBtn, helpBtn, seed, soundButton());
}

function soundButton() {
  const btn = el("button", "hud-btn", sound.muted ? "🔇 SOUND OFF" : "🔊 SOUND ON");
  btn.type = "button";
  btn.title = "Toggle sound";
  btn.addEventListener("click", () => {
    sound.wake();
    sound.toggleMute();
    renderHud();
  });
  return btn;
}

// ---------------------------------------------------------------------------
// Title screen
// ---------------------------------------------------------------------------
function showTitle() {
  screen = "title";
  C = null;
  renderHud();
  const wrap = el("section", "screen title-screen");
  const diver = el("div", "title-diver");
  diver.innerHTML = diverArt();
  const title = el("h1", "game-title", "TIDEBOUND");
  const sub = el("div", "game-subtitle", "— LANTERNS OF THE DROWNED DEEP —");
  const blurb = el("p", "title-blurb",
    "A roguelike deckbuilder. Chart a branching dive through 13 floors, read every " +
    "creature's INTENT before it strikes, draft a deck of harpoons, venom and storm-light, " +
    "and kill the Mother of Lanterns. Death is permanent. The lantern is not.");
  const start = el("button", "big-btn", "▶  START RUN");
  start.type = "button";
  start.addEventListener("click", () => { sound.wake(); sound.click(); newRun(randomSeed()); });
  const how = el("button", "big-btn secondary", "?  HOW TO PLAY");
  how.type = "button";
  how.addEventListener("click", () => { sound.wake(); openHelp(); });
  wrap.append(diver, title, sub, blurb, start, how);
  stage.replaceChildren(wrap);
}

function randomSeed() {
  return Math.floor(Math.random() * 900000) + 100000;
}

// ---------------------------------------------------------------------------
// Map screen
// ---------------------------------------------------------------------------
function buildMapElement(interactive) {
  const wrap = el("div", "map-wrap");
  const available = new Set(availableNodeIds());
  const pos = (node) => ({
    x: 4.5 + (node.floor - 1) * (91 / (MAP_FLOORS - 1)),
    y: 13 + node.lane * 24.5,
  });
  const svgParts = [];
  for (const node of G.map.nodes) {
    for (const nextId of node.next) {
      const a = pos(node);
      const b = pos(nodeById(G.map, nextId));
      const traveled = G.doneIds.has(node.id) && G.doneIds.has(nextId);
      const open = G.currentId === node.id && available.has(nextId);
      const stroke = traveled ? "#37d67a" : open ? "#ffd23e" : "rgba(140,205,240,0.4)";
      const width = traveled || open ? 4.5 : 2.5;
      svgParts.push(`<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${traveled || open ? "" : "7 6"}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
    }
  }
  const svg = el("div");
  svg.innerHTML = `<svg class="map-lines" preserveAspectRatio="none" viewBox="0 0 100 100">${svgParts.join("")}</svg>`;
  wrap.append(svg.firstChild);
  for (const node of G.map.nodes) {
    const t = NODE_TYPES[node.type];
    const btn = el("button", "map-node");
    btn.type = "button";
    const p = pos(node);
    btn.style.left = p.x + "%";
    btn.style.top = p.y + "%";
    btn.style.color = t.color;
    if (node.type === "boss") btn.classList.add("boss-node");
    if (G.doneIds.has(node.id)) btn.classList.add("done");
    else if (available.has(node.id)) btn.classList.add("available");
    else btn.classList.add("locked");
    btn.append(el("span", "", G.doneIds.has(node.id) ? "✓" : t.icon));
    btn.append(el("span", "node-label", t.label));
    btn.title = `Floor ${node.floor}: ${t.label}`;
    btn.disabled = !(interactive && available.has(node.id));
    if (interactive) btn.addEventListener("click", () => enterNode(node));
    wrap.append(btn);
  }
  return wrap;
}

function mapLegend() {
  const legend = el("div", "map-legend");
  for (const [type, t] of Object.entries(NODE_TYPES)) {
    const s = el("span", "", `${t.icon} ${t.label}`);
    s.style.color = t.color;
    legend.append(s);
  }
  return legend;
}

function showMap() {
  screen = "map";
  C = null;
  renderHud();
  const wrap = el("section", "screen");
  const head = el("div", "map-head");
  head.append(el("h2", "", "🗺 CHART YOUR DIVE"));
  head.append(el("p", "",
    G.currentId
      ? `Floor ${G.floor} cleared. The glowing rooms are your next dive — every path ends at the BOSS.`
      : "Pick a glowing room to begin the dive. Every path ends at the BOSS, 13 floors down."));
  wrap.append(head, buildMapElement(true), mapLegend());
  stage.replaceChildren(wrap);
}

function enterNode(node) {
  sound.wake();
  sound.click();
  G.floor = node.floor;
  G.currentId = node.id;
  G.doneIds.add(node.id);
  G.stats.rooms += 1;
  if (node.type === "fight" || node.type === "elite" || node.type === "boss") startCombat(node);
  else if (node.type === "shop") openShop();
  else if (node.type === "rest") openRest();
  else openEvent();
}

// ---------------------------------------------------------------------------
// Combat setup
// ---------------------------------------------------------------------------
function makeEnemy(id, floor) {
  const def = enemyById(id);
  // Normal creatures toughen with depth; elite/boss stats are already tuned.
  const hpScale = def.elite || def.boss ? 1 : 1 + (floor - 1) * 0.035;
  const hp = Math.round(G.rng.int(def.hp[0], def.hp[1]) * hpScale);
  return {
    defId: id, name: def.name, kind: def.kind, color: def.color,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, ...freshStatuses(),
    intent: null, lastMoveKind: null, sameKindCount: 0,
    dmgBonus: def.elite || def.boss ? 0 : Math.floor((floor - 1) / 4),
  };
}

function chooseIntent(enemy) {
  const def = enemyById(enemy.defId);
  let pool = def.moves.filter((m) => !(m.kind === "defend" && enemy.lastMoveKind === "defend"));
  if (enemy.sameKindCount >= 2) pool = pool.filter((m) => m.kind !== enemy.lastMoveKind);
  if (!pool.length) pool = def.moves;
  const total = pool.reduce((s, m) => s + m.weight, 0);
  let roll = G.rng.next() * total;
  let move = pool[pool.length - 1];
  for (const m of pool) { roll -= m.weight; if (roll <= 0) { move = m; break; } }
  enemy.sameKindCount = move.kind === enemy.lastMoveKind ? enemy.sameKindCount + 1 : 1;
  enemy.lastMoveKind = move.kind;
  enemy.intent = move;
}

function startCombat(node) {
  screen = "combat";
  G.player = freshStatuses();
  if (hasRelic("coral-charm")) G.player.strength += 1;
  if (hasRelic("barnacle-plate")) G.player.block += 9;
  const ids = pickEncounter(G.rng, node.type, node.floor);
  C = {
    nodeType: node.type,
    floor: node.floor,
    enemies: ids.map((id) => makeEnemy(id, node.floor)),
    drawPile: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: 3,
    turn: 0,
    plating: 0,
    bell: 0,
    overcharge: 0,
    cardsThisCombat: 0,
  };
  if (hasRelic("ember-heart")) for (const e of C.enemies) e.burn += 3;
  for (const e of C.enemies) chooseIntent(e);
  log(node.type === "boss" ? "The Mother of Lanterns rises!" :
      node.type === "elite" ? `Elite: ${C.enemies[0].name}!` :
      `Fight: ${C.enemies.map((e) => e.name).join(", ")}`);
  beginPlayerTurn(true);
  showBanner(node.type === "boss" ? "☠ THE MOTHER OF LANTERNS" : node.type === "elite" ? "★ ELITE FIGHT" : "⚔ FIGHT!");
}

function beginPlayerTurn(firstTurn) {
  C.turn += 1;
  G.stats.turns += 1;
  // Damage over time on the player ticks as their turn begins.
  for (const status of ["poison", "burn"]) {
    const dmg = tickDot(G, status);
    if (dmg > 0) {
      queueFx("[data-player]", `-${dmg} ${status}`, "poison", true);
      log(`You take ${dmg} ${status} damage.`);
    }
  }
  if (G.hp <= 0) { renderCombat(); return die(); }
  if (!firstTurn) G.player.block = 0;
  if (C.plating) G.player.block += C.plating;
  C.maxEnergy = 3 + C.overcharge;
  C.energy = C.maxEnergy + (firstTurn && hasRelic("brass-lantern") ? 1 : 0);
  let drawCount = 5 + C.bell + (firstTurn && hasRelic("swift-fin") ? 2 : 0);
  drawCards(drawCount);
  selectedIdx = -1;
  renderCombat();
  announce(`Turn ${C.turn}. Energy ${C.energy}. Enemies intend: ${C.enemies.filter((e) => e.hp > 0).map((e) => `${e.name} ${intentLabel(e.intent, e)}`).join("; ")}`);
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discardPile.length) return;
      C.drawPile = G.rng.shuffle(C.discardPile);
      C.discardPile = [];
      log("Discard pile shuffled into the draw pile.");
    }
    C.hand.push(C.drawPile.pop());
  }
}

// ---------------------------------------------------------------------------
// Combat rendering
// ---------------------------------------------------------------------------
function chipsRow(c) {
  const row = el("div", "chips");
  for (const chip of statusChips(c)) row.append(el("span", "chip " + chip.cls, `${chip.icon} ${chip.label}`));
  return row;
}

function renderCombat() {
  screen = "combat";
  renderHud();
  const wrap = el("section", "screen combat-screen");

  const arena = el("div", "arena");
  // Player
  const player = el("div", "combatant player-side");
  player.dataset.player = "1";
  const diver = el("div");
  diver.innerHTML = diverArt();
  player.append(diver, el("div", "combatant-name", "YOU — Lantern Diver"));
  const pBar = hpBar(G.hp, G.maxHp);
  pBar.style.width = "196px";
  player.append(pBar, chipsRow({ ...G.player, block: G.player.block }));
  arena.append(player);

  // Enemies with big INTENT pills
  const row = el("div", "enemy-row");
  C.enemies.forEach((enemy, i) => {
    const btn = el("button", "combatant enemy" + (enemy.boss ? " boss" : enemy.elite ? " elite" : ""));
    btn.type = "button";
    btn.dataset.enemy = String(i);
    if (enemy.hp <= 0) btn.classList.add("dead");
    if (selectedIdx >= 0 && enemy.hp > 0) btn.classList.add("targetable");
    const intent = el("span", "intent " + (enemy.intent ? enemy.intent.kind : ""));
    intent.append(el("span", "intent-word", "INTENT"));
    intent.append(document.createTextNode(intentLabel(enemy.intent, enemy)));
    const art = el("div");
    art.innerHTML = enemyArt(enemy.kind, enemy.color);
    btn.append(intent, art, el("div", "combatant-name", (enemy.elite ? "★ " : "") + enemy.name));
    btn.append(hpBar(enemy.hp, enemy.maxHp), chipsRow(enemy));
    btn.title = `${enemy.name}: HP ${enemy.hp}/${enemy.maxHp}, intends ${intentLabel(enemy.intent, enemy)}`;
    btn.addEventListener("click", () => {
      if (selectedIdx >= 0 && enemy.hp > 0 && !busy) playCard(selectedIdx, i);
    });
    row.append(btn);
  });
  arena.append(row);

  if (selectedIdx >= 0) {
    const f = cardFields(C.hand[selectedIdx]);
    arena.append(el("div", "select-hint", `🎯 Choose a target for ${f.name} — or press Esc to cancel`));
  }
  const logBox = el("div", "combat-log");
  for (const line of G.log.slice(-4)) logBox.append(el("div", "", line));
  arena.append(logBox);
  wrap.append(arena);

  // Bottom bar: draw pile, energy, hand, discard, end turn
  const bottom = el("div", "combat-bottom");
  const drawPile = el("button", "pile");
  drawPile.type = "button";
  drawPile.append(el("span", "pile-icon", "🂠"), el("span", "pile-count", String(C.drawPile.length)), el("span", "pile-word", "DRAW"));
  drawPile.title = "Draw pile (click to view, shuffled order hidden)";
  drawPile.addEventListener("click", () => openPile("Draw pile", C.drawPile));
  bottom.append(drawPile);

  const energyBox = el("div", "energy-box");
  const orbs = el("div", "energy-orbs");
  const orbTotal = Math.max(C.maxEnergy, C.energy);
  for (let i = 0; i < orbTotal; i++) orbs.append(el("span", "energy-orb" + (i < C.energy ? "" : " spent")));
  energyBox.append(orbs, el("div", "energy-word", "ENERGY"), el("div", "energy-num", `${C.energy} / ${C.maxEnergy}`));
  bottom.append(energyBox);

  const hand = el("div", "hand");
  C.hand.forEach((instance, i) => {
    const f = cardFields(instance);
    hand.append(cardElement(instance, {
      disabled: f.cost > C.energy || busy,
      selected: i === selectedIdx,
      hotkey: String(i + 1),
      onClick: () => clickCard(i),
    }));
  });
  if (!C.hand.length) hand.append(el("div", "sub", "Hand empty — end your turn."));
  bottom.append(hand);

  const discard = el("button", "pile discard");
  discard.type = "button";
  discard.append(el("span", "pile-icon", "♻"), el("span", "pile-count", String(C.discardPile.length)), el("span", "pile-word", "DISCARD"));
  discard.title = "Discard pile (click to view)";
  discard.addEventListener("click", () => openPile("Discard pile", C.discardPile));
  bottom.append(discard);

  const endBox = el("div", "end-turn-box");
  const endBtn = el("button", "end-turn", "END TURN ⏭");
  endBtn.type = "button";
  endBtn.disabled = busy;
  endBtn.title = "End turn (E or Space)";
  endBtn.addEventListener("click", () => endTurn());
  endBox.append(endBtn, el("div", "turn-word", `TURN ${C.turn} · Floor ${C.floor}`));
  bottom.append(endBox);

  wrap.append(bottom);
  stage.replaceChildren(wrap);
  applyFx();
}

// ---------------------------------------------------------------------------
// Playing cards
// ---------------------------------------------------------------------------
function clickCard(i) {
  if (busy || screen !== "combat") return;
  sound.wake();
  const f = cardFields(C.hand[i]);
  if (f.cost > C.energy) {
    announce(`Not enough energy for ${f.name} (costs ${f.cost}, you have ${C.energy}).`);
    sound.hurt();
    return;
  }
  const alive = C.enemies.map((e, idx) => ({ e, idx })).filter(({ e }) => e.hp > 0);
  if (!alive.length) return; // combat already won; reward screen is on its way
  if (f.target === "enemy" && alive.length > 1) {
    selectedIdx = selectedIdx === i ? -1 : i;
    sound.click();
    renderCombat();
    return;
  }
  playCard(i, f.target === "enemy" ? alive[0].idx : -1);
}

function playCard(i, targetIdx) {
  if (busy || i < 0 || i >= C.hand.length) return;
  const instance = C.hand[i];
  const f = cardFields(instance);
  if (f.cost > C.energy) return;
  C.energy -= f.cost;
  C.hand.splice(i, 1);
  selectedIdx = -1;
  G.stats.cardsPlayed += 1;
  C.cardsThisCombat += 1;
  sound.card();
  log(`Played ${f.name}.`);

  const targets = f.target === "all"
    ? C.enemies.map((e, idx) => idx).filter((idx) => C.enemies[idx].hp > 0)
    : f.target === "enemy" && targetIdx >= 0 ? [targetIdx] : [];

  if (f.block) {
    const gained = f.block + G.player.dexterity;
    G.player.block += gained;
    queueFx("[data-player]", `+${gained} 🛡`, "blocked", false);
    sound.block();
  }
  let totalDealt = 0;
  for (const idx of targets) {
    const enemy = C.enemies[idx];
    if (f.dmg) {
      const hits = f.hits || 1;
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        totalDealt += hitEnemy(idx, attackDamage(f.dmg, G.player, enemy));
      }
    }
    if (f.riposte && enemy.hp > 0) {
      totalDealt += hitEnemy(idx, attackDamage(Math.floor(G.player.block / 2), G.player, enemy));
    }
    if (enemy.hp > 0) {
      if (f.poison) { enemy.poison += f.poison; queueFx(`[data-enemy="${idx}"]`, `☠ ${enemy.poison}`, "poison", false); }
      if (f.burn) { enemy.burn += f.burn; queueFx(`[data-enemy="${idx}"]`, `♨ ${enemy.burn}`, "poison", false); }
      if (f.vuln) enemy.vuln += f.vuln;
      if (f.weak) enemy.weak += f.weak;
    }
  }
  if (f.lifesteal && totalDealt > 0) healPlayer(Math.floor(totalDealt / 2));
  if (f.strength) G.player.strength += f.strength;
  if (f.dexterity) G.player.dexterity += f.dexterity;
  if (f.plating) C.plating += f.plating;
  if (f.bell) C.bell += f.bell;
  if (f.overcharge) { C.overcharge += f.overcharge; C.maxEnergy += f.overcharge; }
  if (f.energy) C.energy += f.energy;
  if (f.salvage && C.discardPile.length >= 3) C.energy += 1;
  if (f.heal) healPlayer(f.heal);
  if (f.draw) drawCards(f.draw);
  if (hasRelic("pearl-abacus") && C.cardsThisCombat % 3 === 0) {
    drawCards(1);
    log("Pearl Abacus: draw 1.");
  }

  if (f.exhaust || f.type === "Power") C.exhaustPile.push(instance);
  else C.discardPile.push(instance);

  if (checkCombatWon()) return;
  renderCombat();
}

// Damage one enemy through its Block; returns HP actually removed.
function hitEnemy(idx, amount) {
  const enemy = C.enemies[idx];
  const before = enemy.hp;
  const res = applyDamage(enemy, amount);
  const dealt = before - enemy.hp;
  G.stats.damageDealt += dealt;
  if (res.through > 0) queueFx(`[data-enemy="${idx}"]`, `-${res.through}`, "", true);
  else queueFx(`[data-enemy="${idx}"]`, "BLOCKED", "blocked", true);
  if (amount >= 14) sound.bigHit(); else sound.hit();
  if (res.died) {
    G.stats.kills += 1;
    log(`${enemy.name} sinks into the dark!`);
    sound.death();
  }
  return dealt;
}

function healPlayer(amount) {
  const healed = Math.min(G.maxHp - G.hp, amount);
  if (healed > 0) {
    G.hp += healed;
    queueFx("[data-player]", `+${healed} ♥`, "heal", false);
    sound.heal();
  }
}

function usePotion(i) {
  sound.wake();
  const pid = G && G.potions[i];
  if (!pid) return;
  if (screen !== "combat" || !C || busy) {
    announce("Potions can only be used in combat.");
    return;
  }
  G.potions[i] = null;
  const p = potionById(pid);
  log(`Drank ${p.name}.`);
  if (pid === "heal") healPlayer(18);
  else if (pid === "energy") { C.energy += 2; drawCards(1); }
  else if (pid === "block") { G.player.block += 14; queueFx("[data-player]", "+14 🛡", "blocked", false); sound.block(); }
  else if (pid === "strength") G.player.strength += 2;
  else if (pid === "bomb") {
    C.enemies.forEach((e, idx) => { if (e.hp > 0) hitEnemy(idx, 13); });
    sound.bigHit();
  }
  if (checkCombatWon()) return;
  renderCombat();
}

// ---------------------------------------------------------------------------
// Enemy turn
// ---------------------------------------------------------------------------
async function endTurn() {
  if (busy || screen !== "combat" || !C) return;
  sound.wake();
  busy = true;
  selectedIdx = -1;
  C.discardPile.push(...C.hand);
  C.hand = [];
  if (G.player.weak > 0) G.player.weak -= 1;
  if (G.player.vuln > 0) G.player.vuln -= 1;
  renderCombat();
  showBanner("🌊 ENEMY TURN");
  sound.turn();
  await sleep(720);

  for (let i = 0; i < C.enemies.length; i++) {
    const enemy = C.enemies[i];
    if (enemy.hp <= 0) continue;
    // Poison / Burn tick before the enemy acts.
    let dotDied = false;
    for (const status of ["poison", "burn"]) {
      const dmg = tickDot(enemy, status);
      if (dmg > 0) {
        queueFx(`[data-enemy="${i}"]`, `-${dmg} ${status}`, "poison", true);
        log(`${enemy.name} takes ${dmg} ${status} damage.`);
        sound.poison();
        renderCombat();
        await sleep(520);
      }
    }
    if (enemy.hp <= 0) {
      G.stats.kills += 1;
      log(`${enemy.name} succumbs and sinks!`);
      sound.death();
      dotDied = true;
      renderCombat();
      await sleep(420);
    }
    if (dotDied) continue;
    if (checkCombatWon()) { busy = false; return; }

    enemy.block = 0;
    const move = enemy.intent;
    log(`${enemy.name}: ${intentLabel(move, enemy)}.`);
    if (move.kind === "attack") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        const dmg = attackDamage(move.dmg + enemy.dmgBonus, enemy, G.player);
        const res = applyDamage({ get hp() { return G.hp; }, set hp(v) { G.hp = v; },
          get block() { return G.player.block; }, set block(v) { G.player.block = v; } }, dmg);
        if (res.through > 0) { queueFx("[data-player]", `-${res.through}`, "", true); sound.hurt(); }
        else { queueFx("[data-player]", "BLOCKED", "blocked", true); sound.block(); }
        renderCombat();
        await sleep(480);
        if (G.hp <= 0) { busy = false; return die(); }
      }
    } else if (move.kind === "defend") {
      enemy.block += move.block;
      queueFx(`[data-enemy="${i}"]`, `+${move.block} 🛡`, "blocked", false);
      sound.block();
      renderCombat();
      await sleep(480);
    } else if (move.kind === "buff") {
      enemy.strength += move.amount;
      queueFx(`[data-enemy="${i}"]`, `↑ STR ${enemy.strength}`, "blocked", false);
      renderCombat();
      await sleep(480);
    } else if (move.kind === "debuff") {
      G.player[move.status] += move.amount;
      queueFx("[data-player]", intentLabel(move, enemy), "poison", true);
      sound.poison();
      renderCombat();
      await sleep(480);
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    chooseIntent(enemy);
    renderCombat();
    await sleep(240);
  }

  busy = false;
  if (checkCombatWon()) return;
  showBanner("🏮 YOUR TURN");
  sound.turn();
  beginPlayerTurn(false);
}

function checkCombatWon() {
  if (!C || C.enemies.some((e) => e.hp > 0)) return false;
  const nodeType = C.nodeType;
  renderCombat();
  if (nodeType === "boss") {
    setTimeout(() => victory(), 900);
    return true;
  }
  setTimeout(() => openReward(nodeType), 900);
  return true;
}

// ---------------------------------------------------------------------------
// Reward screen
// ---------------------------------------------------------------------------
function draftChoices(count, elite) {
  const choices = [];
  const seen = new Set();
  let guard = 0;
  while (choices.length < count && guard++ < 80) {
    const roll = G.rng.next();
    const rarity = elite
      ? (roll < 0.35 ? "common" : roll < 0.75 ? "uncommon" : "rare")
      : (roll < 0.6 ? "common" : roll < 0.9 ? "uncommon" : "rare");
    const pool = REWARD_POOL.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const pick = G.rng.pick(pool);
    seen.add(pick.id);
    choices.push({ id: pick.id, up: false });
  }
  return choices;
}

function openReward(nodeType) {
  screen = "reward";
  let gold = nodeType === "elite" ? G.rng.int(35, 52) : G.rng.int(13, 26);
  if (hasRelic("golden-conch")) gold = Math.round(gold * 1.25);
  gainGold(gold, "combat spoils");
  const loot = [`◉ +${gold} gold`];
  if (hasRelic("tide-pearl")) {
    const healed = Math.min(G.maxHp - G.hp, 6);
    G.hp += healed;
    if (healed) loot.push(`🦪 Tide Pearl heals ${healed} HP`);
  }
  if (nodeType === "elite") {
    const relic = randomUnownedRelic();
    if (relic && gainRelic(relic.id)) loot.push(`${relic.icon} Relic: ${relic.name}`);
    if (hasRelic("storm-bottle")) {
      const p = G.rng.pick(POTION_DEFS);
      if (gainPotion(p.id)) loot.push(`${p.icon} Potion: ${p.name}`);
    }
  } else if (G.rng.chance(0.12)) {
    const relic = randomUnownedRelic();
    if (relic && gainRelic(relic.id)) loot.push(`${relic.icon} Relic: ${relic.name}`);
  }
  if (G.rng.chance(0.35)) {
    const p = G.rng.pick(POTION_DEFS);
    if (gainPotion(p.id)) loot.push(`${p.icon} Potion: ${p.name}`);
  }
  rewardState = { choices: draftChoices(3, nodeType === "elite"), loot, nodeType };
  sound.coin();
  renderReward();
}

function renderReward() {
  renderHud();
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", rewardState.nodeType === "elite" ? "★ ELITE SLAIN!" : "⚔ VICTORY!"));
  for (const line of rewardState.loot) wrap.append(el("div", "loot-line", line));
  wrap.append(el("p", "sub", "Choose 1 card to add to your deck — or skip to keep the deck lean."));
  const choices = el("div", "card-choices");
  for (const instance of rewardState.choices) {
    choices.append(cardElement(instance, {
      onClick: () => {
        G.deck.push(instance);
        log(`Drafted ${cardFields(instance).name}. Deck: ${G.deck.length} cards.`);
        sound.card();
        showMap();
      },
    }));
  }
  wrap.append(choices);
  const skip = el("button", "small-btn", "Skip card → back to map");
  skip.type = "button";
  skip.addEventListener("click", () => { sound.click(); showMap(); });
  wrap.append(skip);
  stage.replaceChildren(wrap);
}

// ---------------------------------------------------------------------------
// Shop / rest / event
// ---------------------------------------------------------------------------
function shopPrice(base) {
  return hasRelic("lucky-hook") ? Math.round(base * 0.8) : base;
}

function openShop() {
  screen = "shop";
  const cards = draftChoices(3, false).map((instance) => {
    const rarity = cardById(instance.id).rarity;
    const base = rarity === "rare" ? G.rng.int(130, 160) : rarity === "uncommon" ? G.rng.int(70, 92) : G.rng.int(42, 60);
    return { instance, price: shopPrice(base), sold: false };
  });
  const relic = randomUnownedRelic();
  shopState = {
    cards,
    relic: relic ? { def: relic, price: shopPrice(150), sold: false } : null,
    potion: { def: G.rng.pick(POTION_DEFS), price: shopPrice(50), sold: false },
    removePrice: shopPrice(75),
    removed: false,
    removing: false,
  };
  renderShop();
}

function renderShop() {
  renderHud();
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", "◉ THE SUNKEN STALL"));
  wrap.append(el("p", "sub", `A hermit crab merchant clicks its claws. You have ◉ ${G.gold} gold.`));
  if (shopState.removing) {
    wrap.append(el("p", "sub", `Choose a card to remove from your deck for ◉ ${shopState.removePrice}:`));
    const grid = el("div", "deck-grid");
    G.deck.forEach((instance, i) => {
      grid.append(cardElement(instance, {
        small: true,
        onClick: () => {
          G.gold -= shopState.removePrice;
          const [gone] = G.deck.splice(i, 1);
          log(`Removed ${cardFields(gone).name} from the deck.`);
          shopState.removed = true;
          shopState.removing = false;
          sound.coin();
          renderShop();
        },
      }));
    });
    wrap.append(grid);
    const cancel = el("button", "small-btn", "Cancel removal");
    cancel.type = "button";
    cancel.addEventListener("click", () => { shopState.removing = false; renderShop(); });
    wrap.append(cancel);
    stage.replaceChildren(wrap);
    return;
  }
  const grid = el("div", "shop-grid");
  for (const item of shopState.cards) {
    const box = el("div", "shop-item");
    box.append(cardElement(item.instance, { disabled: item.sold }));
    if (item.sold) box.append(el("div", "sold-tag", "✓ SOLD"));
    else {
      const tag = el("div", "price-tag");
      const buy = el("button", "", `Buy ◉ ${item.price}`);
      buy.type = "button";
      buy.disabled = G.gold < item.price;
      buy.addEventListener("click", () => {
        G.gold -= item.price;
        item.sold = true;
        G.deck.push(item.instance);
        log(`Bought ${cardFields(item.instance).name}.`);
        sound.coin();
        renderShop();
      });
      tag.append(buy);
      box.append(tag);
    }
    grid.append(box);
  }
  if (shopState.relic) {
    const box = el("div", "shop-item");
    const offer = el("div", "relic-offer");
    offer.append(el("span", "relic-icon", shopState.relic.def.icon),
      el("span", "relic-name", shopState.relic.def.name),
      el("span", "relic-text", shopState.relic.def.text));
    box.append(offer);
    if (shopState.relic.sold) box.append(el("div", "sold-tag", "✓ SOLD"));
    else {
      const tag = el("div", "price-tag");
      const buy = el("button", "", `Buy ◉ ${shopState.relic.price}`);
      buy.type = "button";
      buy.disabled = G.gold < shopState.relic.price;
      buy.addEventListener("click", () => {
        G.gold -= shopState.relic.price;
        shopState.relic.sold = true;
        gainRelic(shopState.relic.def.id);
        sound.coin();
        renderShop();
      });
      tag.append(buy);
      box.append(tag);
    }
    grid.append(box);
  }
  {
    const box = el("div", "shop-item");
    const offer = el("div", "relic-offer");
    offer.append(el("span", "relic-icon", shopState.potion.def.icon),
      el("span", "relic-name", shopState.potion.def.name),
      el("span", "relic-text", shopState.potion.def.text));
    box.append(offer);
    if (shopState.potion.sold) box.append(el("div", "sold-tag", "✓ SOLD"));
    else {
      const tag = el("div", "price-tag");
      const buy = el("button", "", `Buy ◉ ${shopState.potion.price}`);
      buy.type = "button";
      buy.disabled = G.gold < shopState.potion.price;
      buy.addEventListener("click", () => {
        G.gold -= shopState.potion.price;
        shopState.potion.sold = true;
        gainPotion(shopState.potion.def.id);
        sound.coin();
        renderShop();
      });
      tag.append(buy);
      box.append(tag);
    }
    grid.append(box);
  }
  wrap.append(grid);
  const row = el("div", "choice-row");
  const remove = el("button", "small-btn", shopState.removed ? "✓ Card removed" : `✂ Remove a card — ◉ ${shopState.removePrice}`);
  remove.type = "button";
  remove.disabled = shopState.removed || G.gold < shopState.removePrice;
  remove.addEventListener("click", () => { shopState.removing = true; renderShop(); });
  const leave = el("button", "small-btn", "Leave shop → map");
  leave.type = "button";
  leave.addEventListener("click", () => { sound.click(); showMap(); });
  row.append(remove, leave);
  wrap.append(row);
  stage.replaceChildren(wrap);
}

function openRest() {
  screen = "rest";
  renderHud();
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", "☾ A QUIET GROTTO"));
  wrap.append(el("p", "sub", "Warm vent-water, soft kelp, no teeth. Rest, or sharpen your deck by lantern-light."));
  const healAmount = Math.round(G.maxHp * 0.3) + (hasRelic("deep-compass") ? 15 : 0);
  const row = el("div", "choice-row");
  const heal = el("button", "choice-card");
  heal.type = "button";
  heal.append(el("div", "choice-icon", "☾"), el("h3", "", "Rest"),
    el("p", "", `Heal ${healAmount} HP (30% of max${hasRelic("deep-compass") ? " + Deep Compass" : ""}). Now ${G.hp}/${G.maxHp}.`));
  heal.addEventListener("click", () => {
    G.hp = Math.min(G.maxHp, G.hp + healAmount);
    log(`Rested and healed to ${G.hp} HP.`);
    sound.heal();
    showMap();
  });
  const upgrade = el("button", "choice-card");
  upgrade.type = "button";
  const upgradable = G.deck.filter((c) => !c.up).length;
  upgrade.disabled = upgradable === 0;
  upgrade.append(el("div", "choice-icon", "⚒"), el("h3", "", "Upgrade a Card"),
    el("p", "", upgradable ? "Choose one card to upgrade (+) for the rest of the run." : "Every card is already upgraded."));
  upgrade.addEventListener("click", () => renderUpgradePicker());
  row.append(heal, upgrade);
  wrap.append(row);
  stage.replaceChildren(wrap);
}

function renderUpgradePicker() {
  renderHud();
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", "⚒ UPGRADE A CARD"));
  wrap.append(el("p", "sub", "The upgraded version is shown. Pick one:"));
  const grid = el("div", "deck-grid");
  G.deck.forEach((instance) => {
    if (instance.up) return;
    grid.append(cardElement({ id: instance.id, up: true }, {
      small: true,
      onClick: () => {
        instance.up = true;
        log(`Upgraded ${cardById(instance.id).name}+.`);
        sound.coin();
        showMap();
      },
    }));
  });
  wrap.append(grid);
  stage.replaceChildren(wrap);
}

const EVENTS = [
  {
    title: "? THE DROWNED SHRINE",
    body: "A shrine of black coral. Someone left a bowl of gold coins — and the bowl is watching you back.",
    choices: [
      { icon: "◉", label: "Take the gold", text: "Gain 70 gold. The shrine remembers: lose 6 HP.",
        apply: () => { gainGold(70, "shrine"); G.hp -= 6; return "Cold fingers brush your neck as the coins settle in your pouch."; } },
      { icon: "✚", label: "Leave an offering", text: "Pay 30 gold. Heal 20 HP.",
        needs: () => G.gold >= 30,
        apply: () => { G.gold -= 30; G.hp = Math.min(G.maxHp, G.hp + 20); return "The water warms. Old wounds close like slow eyes."; } },
      { icon: "≈", label: "Swim on", text: "Nothing happens. Probably.",
        apply: () => "You leave the bowl to its watching." },
    ],
  },
  {
    title: "? WRECK OF THE LANTERN BRIG",
    body: "A brigantine rests on its side, lanterns still lit after a hundred years. Something glints in the hold.",
    choices: [
      { icon: "🏮", label: "Search the hold", text: "Gain a random relic. A falling beam: lose 8 HP.",
        apply: () => { const r = randomUnownedRelic(); G.hp -= 8;
          if (r) { gainRelic(r.id); return `You surface clutching the ${r.name}. The beam was worth it. Mostly.`; }
          gainGold(60, "wreck"); return "No relic — but 60 gold in a tarred chest."; } },
      { icon: "🂠", label: "Take the captain's cards", text: "Add a random rare card to your deck.",
        apply: () => { const rare = G.rng.pick(REWARD_POOL.filter((c) => c.rarity === "rare"));
          G.deck.push({ id: rare.id, up: false }); return `${rare.name} joins your deck, smelling of rum and ozone.`; } },
      { icon: "≈", label: "Swim on", text: "The lanterns dim as you pass.",
        apply: () => "Some wrecks are doors. You keep yours closed." },
    ],
  },
  {
    title: "? THE SINGING CURRENT",
    body: "A current hums a tune you almost know. Riding it could mend you — or change you.",
    choices: [
      { icon: "♪", label: "Ride the current", text: "Heal 14 HP and gain a random potion.",
        apply: () => { G.hp = Math.min(G.maxHp, G.hp + 14); const p = G.rng.pick(POTION_DEFS); gainPotion(p.id);
          return `You surface humming, holding a ${p.name}.`; } },
      { icon: "⚒", label: "Let it sharpen you", text: "Upgrade a random card in your deck.",
        apply: () => { const pool = G.deck.filter((c) => !c.up);
          if (!pool.length) { gainGold(40, "current"); return "Nothing left to sharpen; the current pays 40 gold instead."; }
          const c = G.rng.pick(pool); c.up = true;
          return `${cardById(c.id).name}+ — the edge sings now.`; } },
      { icon: "◉", label: "Dive for pearls", text: "Gain 55 gold. The current bites: lose 5 HP.",
        apply: () => { gainGold(55, "pearls"); G.hp -= 5; return "Pearls, and a story your scars will tell."; } },
    ],
  },
];

function openEvent() {
  screen = "event";
  eventState = { def: G.rng.pick(EVENTS), outcome: null };
  renderEvent();
}

function renderEvent() {
  renderHud();
  const { def, outcome } = eventState;
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", def.title));
  wrap.append(el("p", "sub", outcome || def.body));
  if (outcome) {
    const cont = el("button", "big-btn", "CONTINUE → MAP");
    cont.type = "button";
    cont.addEventListener("click", () => {
      if (hasRelic("deep-compass") && !eventState.compassPaid) {
        eventState.compassPaid = true;
        gainGold(20, "Deep Compass");
      }
      if (G.hp <= 0) return die();
      showMap();
    });
    wrap.append(cont);
  } else {
    const row = el("div", "choice-row");
    for (const choice of def.choices) {
      const btn = el("button", "choice-card");
      btn.type = "button";
      btn.disabled = choice.needs ? !choice.needs() : false;
      btn.append(el("div", "choice-icon", choice.icon), el("h3", "", choice.label), el("p", "", choice.text));
      btn.addEventListener("click", () => {
        sound.wake();
        eventState.outcome = choice.apply();
        sound.coin();
        renderEvent();
      });
      row.append(btn);
    }
    wrap.append(row);
  }
  stage.replaceChildren(wrap);
}

// ---------------------------------------------------------------------------
// Victory / death
// ---------------------------------------------------------------------------
function statsGrid() {
  const grid = el("div", "stats-grid");
  const items = [
    [G.floor, "FLOOR REACHED"], [G.stats.kills, "KILLS"], [G.stats.cardsPlayed, "CARDS PLAYED"],
    [G.stats.damageDealt, "DAMAGE DEALT"], [G.deck.length, "DECK SIZE"], [G.relics.length, "RELICS"],
    [G.gold, "GOLD"], [G.seed, "SEED"],
  ];
  for (const [num, word] of items) {
    const box = el("div", "stat-box");
    box.append(el("div", "stat-num", String(num)), el("div", "stat-word", word));
    grid.append(box);
  }
  return grid;
}

function victory() {
  screen = "victory";
  sound.victory();
  renderHud();
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", "🏮 THE DEEP GOES QUIET"));
  wrap.append(el("p", "sub",
    "The Mother of Lanterns folds her lights one by one and sinks. You rise through " +
    "brightening water with a deck full of storms and a lantern that will never go out. YOU WIN!"));
  wrap.append(statsGrid());
  const again = el("button", "big-btn", "▶  NEW RUN (R)");
  again.type = "button";
  again.addEventListener("click", () => { sound.wake(); newRun(randomSeed()); });
  wrap.append(again);
  stage.replaceChildren(wrap);
  announce("Victory! You killed the Mother of Lanterns.");
}

function die() {
  screen = "death";
  busy = false;
  sound.defeat();
  G.hp = 0;
  renderHud();
  const wrap = el("section", "screen center-screen");
  wrap.append(el("h2", "", "☠ THE LANTERN GOES OUT"));
  wrap.append(el("p", "sub",
    `The deep keeps what it catches. Your dive ends on floor ${G.floor} — ` +
    "but another lantern is already being lit on the surface."));
  wrap.append(statsGrid());
  const again = el("button", "big-btn", "▶  DIVE AGAIN (R)");
  again.type = "button";
  again.addEventListener("click", () => { sound.wake(); newRun(randomSeed()); });
  wrap.append(again);
  stage.replaceChildren(wrap);
  announce("You died. Press R to dive again.");
}

// ---------------------------------------------------------------------------
// Overlays: help, deck, piles, map view, restart confirm
// ---------------------------------------------------------------------------
function closeOverlay() {
  overlay.hidden = true;
  overlay.replaceChildren();
  overlayKind = null;
}

function openOverlay(kind, build) {
  overlayKind = kind;
  const panel = el("div", "panel overlay-panel");
  build(panel);
  const close = el("button", "small-btn", "Close (Esc)");
  close.type = "button";
  close.addEventListener("click", closeOverlay);
  panel.append(close);
  overlay.replaceChildren(panel);
  overlay.hidden = false;
}

function openHelp() {
  openOverlay("help", (panel) => {
    panel.append(el("h2", "", "? HOW TO PLAY TIDEBOUND"));
    const body = el("div", "help-text");
    body.innerHTML =
      "<p><b>Goal:</b> cross 13 floors on the map and kill the <b>Mother of Lanterns</b> (☠ BOSS). " +
      "Death ends the run; every run has a new seed and a new chart.</p><ul>" +
      "<li><b>Map:</b> click a glowing room — ⚔ Fight, ★ Elite (relic!), ◉ Shop, ☾ Rest (heal or upgrade), ? Mystery event.</li>" +
      "<li><b>Combat:</b> you have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Click a card to play it; " +
      "attack cards then ask for a target when several enemies live. Untargeted cards play at once.</li>" +
      "<li><b>INTENT:</b> the pill above each enemy is exactly what it will do next — ⚔ Attack, 🛡 Defend, " +
      "↑ Strength, ☠ Poison, ♨ Burn, ↓ Weak, ◎ Vulnerable. Plan around it: Block the big hits, kill the buffers.</li>" +
      "<li><b>Statuses:</b> Block absorbs damage and expires each turn. Vulnerable = +50% attack damage taken. " +
      "Weak = −25% attack damage dealt. Poison/Burn tick at the start of the victim's turn, ignoring Block.</li>" +
      "<li><b>Draft:</b> after each fight pick 1 of 3 cards (or skip). Elites always drop a relic. " +
      "Spend gold in shops, remove weak cards, upgrade at rests, drink potions from the top bar in combat.</li>" +
      "<li><b>Keys:</b> <b>1–9</b> play the card in that hand slot · <b>E</b> or <b>Space</b> end turn · " +
      "<b>M</b> map · <b>D</b> deck · <b>H</b> help · <b>R</b> restart · <b>Esc</b> close / cancel targeting.</li></ul>";
    panel.append(body);
  });
}

function openDeck() {
  if (!G) return;
  openOverlay("deck", (panel) => {
    panel.append(el("h2", "", `🂠 YOUR DECK — ${G.deck.length} cards`));
    panel.append(el("p", "sub", "Every card you own. Drafted cards join here; shop removal and rest upgrades change this list."));
    const grid = el("div", "deck-grid");
    const sorted = [...G.deck].sort((a, b) => cardFields(a).name.localeCompare(cardFields(b).name));
    for (const instance of sorted) grid.append(cardElement(instance, { small: true }));
    panel.append(grid);
  });
}

function openPile(title, pile) {
  openOverlay("pile", (panel) => {
    panel.append(el("h2", "", `${title} — ${pile.length} cards`));
    const grid = el("div", "deck-grid");
    const sorted = [...pile].sort((a, b) => cardFields(a).name.localeCompare(cardFields(b).name));
    for (const instance of sorted) grid.append(cardElement(instance, { small: true }));
    if (!pile.length) grid.append(el("p", "sub", "Empty."));
    panel.append(grid);
  });
}

function openMapOverlay() {
  if (!G) return;
  if (screen === "map") return;
  openOverlay("map", (panel) => {
    panel.append(el("h2", "", "🗺 THE CHART"));
    const holder = el("div");
    holder.style.position = "relative";
    holder.style.height = "46vh";
    const mapEl = buildMapElement(false);
    mapEl.style.height = "100%";
    holder.append(mapEl);
    panel.append(holder, mapLegend());
  });
}

function openRestartConfirm() {
  openOverlay("restart", (panel) => {
    panel.append(el("h2", "", "↻ ABANDON THIS DIVE?"));
    panel.append(el("p", "sub", "Restarting ends the current run and starts a fresh dive with a new seed."));
    const row = el("div", "choice-row");
    const yes = el("button", "big-btn", "▶  NEW RUN");
    yes.type = "button";
    yes.addEventListener("click", () => { closeOverlay(); newRun(randomSeed()); });
    const no = el("button", "big-btn secondary", "KEEP DIVING");
    no.type = "button";
    no.addEventListener("click", closeOverlay);
    row.append(yes, no);
    panel.append(row);
  });
}

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === " " || key === "spacebar") event.preventDefault();
  sound.wake();
  if (key === "escape") {
    if (overlayKind) closeOverlay();
    else if (selectedIdx >= 0) { selectedIdx = -1; renderCombat(); }
    return;
  }
  if (overlayKind) return;
  if (key === "h") return openHelp();
  if (key === "d" && G) return openDeck();
  if (key === "m" && G) return openMapOverlay();
  if (key === "r") {
    if (!G || screen === "title" || screen === "victory" || screen === "death") newRun(randomSeed());
    else openRestartConfirm();
    return;
  }
  if (screen !== "combat" || busy) return;
  if (key === "e" || key === " ") return endTurn();
  const slot = parseInt(key, 10);
  if (slot >= 1 && slot <= 9 && slot <= C.hand.length) clickCard(slot - 1);
});
document.addEventListener("pointerdown", () => sound.wake(), { once: true });

// ---------------------------------------------------------------------------
// Backdrop bubbles and plankton
// ---------------------------------------------------------------------------
function seedBackdrop() {
  const holder = document.getElementById("bubbles");
  for (let i = 0; i < 26; i++) {
    const b = el("span", "bubble");
    const size = 4 + Math.random() * 16;
    b.style.width = b.style.height = size + "px";
    b.style.left = Math.random() * 100 + "%";
    b.style.animationDuration = 9 + Math.random() * 14 + "s";
    b.style.animationDelay = -Math.random() * 18 + "s";
    holder.append(b);
  }
  for (let i = 0; i < 34; i++) {
    const p = el("span", "plankton");
    const size = 2 + Math.random() * 3.5;
    p.style.width = p.style.height = size + "px";
    p.style.left = Math.random() * 100 + "%";
    p.style.top = Math.random() * 100 + "%";
    p.style.animationDuration = 3 + Math.random() * 5 + "s";
    holder.append(p);
  }
}

// ---------------------------------------------------------------------------
// Screenshot staging + debug hooks (not part of normal play; the ?shot=
// parameter poses real game states so screenshots show the true UI)
// ---------------------------------------------------------------------------
function stageRun(seed) {
  newRun(seed);
  G.relics = ["brass-lantern", "tide-pearl", "coral-charm", "golden-conch"];
  G.potions = ["heal", "bomb"];
  G.gold = 143;
  G.deck.push(
    { id: "harpoon", up: true }, { id: "whirlpool", up: false }, { id: "venom", up: false },
    { id: "kelp", up: true }, { id: "hymn", up: false }, { id: "storm", up: false },
    { id: "riptide", up: false }, { id: "flare", up: false },
  );
}

function stageCombat() {
  stageRun(20261212);
  G.floor = 6;
  G.hp = 54;
  startCombat({ type: "fight", floor: 6 });
  C.enemies = [makeEnemy("lantern-squid", 6), makeEnemy("glass-crab", 6)];
  C.enemies[0].hp = 19; C.enemies[0].poison = 4; C.enemies[0].vuln = 2;
  C.enemies[1].hp = 27; C.enemies[1].block = 8;
  C.enemies[0].intent = { kind: "attack", dmg: 5, hits: 3 };
  C.enemies[1].intent = { kind: "attack", dmg: 11 };
  G.player.block = 11;
  G.player.strength = 2;
  C.energy = 3; C.maxEnergy = 3; C.turn = 3;
  C.hand = [
    { id: "harpoon", up: true }, { id: "whirlpool", up: false }, { id: "kelp", up: true },
    { id: "venom", up: false }, { id: "storm", up: false },
  ];
  C.drawPile = G.deck.slice(0, 9).map((c) => ({ ...c }));
  C.discardPile = G.deck.slice(9, 13).map((c) => ({ ...c }));
  G.log = ["Harpoon Cast+ spears the Lantern Squid for 14.", "Glass Crab raises its shell: +8 Block.", "Venom Barb: Lantern Squid is poisoned (4)."];
  queueFx('[data-enemy="0"]', "-14", "", false);
  renderCombat();
}

function stageMap() {
  stageRun(20261212);
  // Walk a plausible path so done/available/locked states all show.
  let node = G.map.byFloor[0][1];
  for (let step = 0; step < 5 && node; step++) {
    G.doneIds.add(node.id);
    G.currentId = node.id;
    G.floor = node.floor;
    node = nodeById(G.map, node.next[0]);
  }
  G.hp = 58;
  showMap();
}

function stageReward() {
  stageRun(20261212);
  G.floor = 6;
  G.hp = 54;
  rewardState = {
    nodeType: "elite",
    loot: ["◉ +47 gold", "🪸 Relic: Coral Charm", "💥 Potion: Vent Bomb"],
    choices: [{ id: "maelstrom", up: false }, { id: "bell", up: false }, { id: "crush", up: false }],
  };
  screen = "reward";
  renderReward();
}

function stageBoss() {
  stageRun(20261212);
  G.floor = 13;
  G.hp = 47;
  G.relics.push("barnacle-plate", "pearl-abacus");
  startCombat({ type: "boss", floor: 13 });
  C.enemies[0].hp = 121;
  C.enemies[0].poison = 6;
  C.enemies[0].vuln = 1;
  C.enemies[0].strength = 3;
  C.enemies[0].intent = { kind: "attack", dmg: 14, hits: 2 };
  G.player.block = 14;
  G.player.strength = 3;
  C.energy = 3; C.maxEnergy = 3; C.turn = 4;
  C.hand = [
    { id: "anchor", up: false }, { id: "coralwall", up: false }, { id: "drown", up: false },
    { id: "flick", up: true }, { id: "breath", up: true },
  ];
  C.drawPile = G.deck.slice(0, 11).map((c) => ({ ...c }));
  C.discardPile = G.deck.slice(11, 15).map((c) => ({ ...c }));
  G.log = ["The Mother of Lanterns brightens every lure.", "Drown: 9 Poison seeps into the Mother.", "You brace behind 14 Block."];
  renderCombat();
}

window.__tidebound = {
  get screen() { return screen; },
  get run() { return G; },
  get combat() { return C; },
  startRun: (seed) => newRun(seed || 12345),
  stageCombat, stageMap, stageReward, stageBoss,
  clickCard, endTurn,
  counts: { cards: CARD_DEFS.length, enemies: ENEMY_DEFS.length, relics: RELIC_DEFS.length },
};

seedBackdrop();
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam === "combat") stageCombat();
else if (shotParam === "map") stageMap();
else if (shotParam === "reward") stageReward();
else if (shotParam === "boss") stageBoss();
else showTitle();
