// Tidebound enemy definitions and encounter tables.
// Each enemy has a move list; the combat engine picks the next move (shown to
// the player as its INTENT before it acts) and later executes exactly that.

export const ENEMY_DEFS = [
  { id: "angler-pup", name: "Angler Pup", kind: "angler", hp: [24, 30], color: "#ffb84d",
    moves: [
      { kind: "attack", dmg: 7, weight: 3 },
      { kind: "attack", dmg: 10, weight: 2 },
      { kind: "defend", block: 6, weight: 1 },
    ] },
  { id: "glass-crab", name: "Glass Crab", kind: "crab", hp: [30, 38], color: "#7ee8fa",
    moves: [
      { kind: "attack", dmg: 6, hits: 2, weight: 2 },
      { kind: "defend", block: 10, weight: 2 },
      { kind: "attack", dmg: 11, weight: 2 },
    ] },
  { id: "vent-eel", name: "Vent Eel", kind: "eel", hp: [26, 33], color: "#ff7a45",
    moves: [
      { kind: "attack", dmg: 8, weight: 3 },
      { kind: "debuff", status: "burn", amount: 2, weight: 1 },
      { kind: "buff", status: "strength", amount: 2, weight: 1 },
    ] },
  { id: "lantern-squid", name: "Lantern Squid", kind: "squid", hp: [28, 36], color: "#c792ff",
    moves: [
      { kind: "attack", dmg: 5, hits: 3, weight: 2 },
      { kind: "debuff", status: "weak", amount: 1, weight: 1 },
      { kind: "attack", dmg: 12, weight: 2 },
    ] },
  { id: "barnacle-brute", name: "Barnacle Brute", kind: "brute", hp: [44, 54], color: "#9be15d",
    moves: [
      { kind: "attack", dmg: 13, weight: 3 },
      { kind: "defend", block: 12, weight: 1 },
      { kind: "buff", status: "strength", amount: 3, weight: 1 },
    ] },
  { id: "hollow-diver", name: "Hollow Diver", kind: "diver", hp: [34, 42], color: "#a8c5e0",
    moves: [
      { kind: "attack", dmg: 9, weight: 2 },
      { kind: "debuff", status: "vuln", amount: 1, weight: 1 },
      { kind: "attack", dmg: 7, hits: 2, weight: 2 },
    ] },
  { id: "abyss-ray", name: "Abyss Ray", kind: "ray", hp: [36, 45], color: "#5d8bff",
    moves: [
      { kind: "attack", dmg: 10, weight: 3 },
      { kind: "debuff", status: "weak", amount: 2, weight: 1 },
      { kind: "defend", block: 9, weight: 1 },
    ] },
  { id: "coral-golem", name: "Coral Golem", kind: "golem", hp: [50, 62], color: "#ff8fab",
    moves: [
      { kind: "attack", dmg: 12, weight: 2 },
      { kind: "defend", block: 14, weight: 2 },
      { kind: "attack", dmg: 8, hits: 2, weight: 2 },
    ] },
  { id: "needlefish", name: "Needlefish", kind: "fish", hp: [18, 24], color: "#ffe066",
    moves: [
      { kind: "attack", dmg: 5, hits: 2, weight: 3 },
      { kind: "attack", dmg: 9, weight: 2 },
      { kind: "debuff", status: "poison", amount: 2, weight: 1 },
    ] },
  { id: "gilded-kraken", name: "Gilded Kraken", kind: "kraken", hp: [96, 110], color: "#ffd23e", elite: true,
    moves: [
      { kind: "attack", dmg: 9, hits: 3, weight: 2 },
      { kind: "attack", dmg: 18, weight: 2 },
      { kind: "buff", status: "strength", amount: 2, weight: 1 },
      { kind: "defend", block: 16, weight: 1 },
    ] },
  { id: "mother-of-lanterns", name: "Mother of Lanterns", kind: "boss", hp: [168, 168], color: "#ff5d8f", boss: true,
    moves: [
      { kind: "attack", dmg: 14, hits: 2, weight: 2 },
      { kind: "attack", dmg: 24, weight: 2 },
      { kind: "debuff", status: "vuln", amount: 2, weight: 1 },
      { kind: "buff", status: "strength", amount: 3, weight: 1 },
      { kind: "defend", block: 20, weight: 1 },
    ] },
];

export const enemyById = (id) => ENEMY_DEFS.find((e) => e.id === id);

const NORMAL_IDS = ENEMY_DEFS.filter((e) => !e.elite && !e.boss).map((e) => e.id);

// Pick an encounter for a map node. Later floors field tougher packs; the
// first fight is always a single gentle enemy so the opening teaches the loop.
export function pickEncounter(rng, nodeType, floor) {
  if (nodeType === "boss") return ["mother-of-lanterns"];
  if (nodeType === "elite") return ["gilded-kraken"];
  if (floor <= 1) return [rng.pick(["angler-pup", "needlefish", "glass-crab"])];
  const count = floor < 4 ? rng.int(1, 2) : floor < 8 ? rng.int(2, 2) : rng.int(2, 3);
  const ids = [];
  for (let i = 0; i < count; i++) {
    // Big single bodies (brute/golem) only appear from mid-run, and never in
    // a pack of three.
    let pool = NORMAL_IDS;
    if (floor < 5) pool = pool.filter((id) => id !== "barnacle-brute" && id !== "coral-golem");
    if (count === 3) pool = pool.filter((id) => id !== "barnacle-brute" && id !== "coral-golem" && id !== "abyss-ray");
    ids.push(rng.pick(pool));
  }
  return ids;
}

// Human label for an intent, e.g. "⚔ Attack 12" or "☠ Poison 3".
export function intentLabel(move, enemy) {
  if (!move) return "…";
  const str = enemy && enemy.strength ? enemy.strength : 0;
  switch (move.kind) {
    case "attack": {
      const per = move.dmg + str;
      return move.hits && move.hits > 1
        ? `⚔ Attack ${per}×${move.hits}`
        : `⚔ Attack ${per}`;
    }
    case "defend": return `🛡 Defend ${move.block}`;
    case "buff": return `↑ Strength +${move.amount}`;
    case "debuff": {
      const names = { poison: "☠ Poison", burn: "♨ Burn", weak: "↓ Weak", vuln: "◎ Vulnerable" };
      return `${names[move.status] || move.status} ${move.amount}`;
    }
    default: return move.kind;
  }
}
