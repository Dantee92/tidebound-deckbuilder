// Tidebound card, relic and potion definitions.
// Every card is data: the combat engine in main.js reads these fields, so a
// new card is one new entry here and nothing else. `up` overrides fields for
// the upgraded (+) version of the card.

export const CARD_DEFS = [
  // ---- Starter basics -------------------------------------------------------
  { id: "jab", name: "Harpoon Jab", cost: 1, type: "Attack", rarity: "starter", icon: "⚔", target: "enemy",
    text: "Deal 6 damage.", dmg: 6, up: { dmg: 9, text: "Deal 9 damage." } },
  { id: "guard", name: "Brine Guard", cost: 1, type: "Skill", rarity: "starter", icon: "🛡", target: "self",
    text: "Gain 6 Block.", block: 6, up: { block: 9, text: "Gain 9 Block." } },
  { id: "net", name: "Net Toss", cost: 1, type: "Attack", rarity: "starter", icon: "✦", target: "enemy",
    text: "Deal 4 damage. Apply 1 Weak.", dmg: 4, weak: 1,
    up: { dmg: 6, weak: 2, text: "Deal 6 damage. Apply 2 Weak." } },
  { id: "breath", name: "Deep Breath", cost: 1, type: "Skill", rarity: "starter", icon: "◐", target: "self",
    text: "Draw 2 cards.", draw: 2, up: { cost: 0, text: "Draw 2 cards." } },

  // ---- Commons --------------------------------------------------------------
  { id: "flick", name: "Lantern Flick", cost: 0, type: "Attack", rarity: "common", icon: "✧", target: "enemy",
    text: "Deal 3 damage.", dmg: 3, up: { dmg: 5, text: "Deal 5 damage." } },
  { id: "harpoon", name: "Harpoon Cast", cost: 1, type: "Attack", rarity: "common", icon: "➶", target: "enemy",
    text: "Deal 8 damage. Apply 1 Vulnerable.", dmg: 8, vuln: 1,
    up: { dmg: 11, vuln: 2, text: "Deal 11 damage. Apply 2 Vulnerable." } },
  { id: "kelp", name: "Kelp Weave", cost: 1, type: "Skill", rarity: "common", icon: "❧", target: "self",
    text: "Gain 7 Block. Draw 1 card.", block: 7, draw: 1,
    up: { block: 10, text: "Gain 10 Block. Draw 1 card." } },
  { id: "venom", name: "Venom Barb", cost: 1, type: "Skill", rarity: "common", icon: "☠", target: "enemy",
    text: "Apply 4 Poison.", poison: 4, up: { poison: 6, text: "Apply 6 Poison." } },
  { id: "vent", name: "Ember Vent", cost: 1, type: "Attack", rarity: "common", icon: "♨", target: "enemy",
    text: "Deal 4 damage. Apply 3 Burn.", dmg: 4, burn: 3,
    up: { dmg: 6, burn: 5, text: "Deal 6 damage. Apply 5 Burn." } },
  { id: "current", name: "Current Step", cost: 0, type: "Skill", rarity: "common", icon: "≈", target: "self",
    text: "Draw 1 card. Gain 1 Energy. Exhaust.", draw: 1, energy: 1, exhaust: true,
    up: { draw: 2, text: "Draw 2 cards. Gain 1 Energy. Exhaust." } },
  { id: "coralwall", name: "Coral Wall", cost: 2, type: "Skill", rarity: "common", icon: "▦", target: "self",
    text: "Gain 14 Block.", block: 14, up: { block: 19, text: "Gain 19 Block." } },
  { id: "riptide", name: "Riptide", cost: 2, type: "Attack", rarity: "common", icon: "≋", target: "enemy",
    text: "Deal 7 damage twice.", dmg: 7, hits: 2,
    up: { dmg: 9, text: "Deal 9 damage twice." } },
  { id: "flare", name: "Lantern Flare", cost: 1, type: "Skill", rarity: "common", icon: "☀", target: "enemy",
    text: "Apply 2 Vulnerable. Draw 1 card.", vuln: 2, draw: 1,
    up: { vuln: 3, draw: 2, text: "Apply 3 Vulnerable. Draw 2 cards." } },
  { id: "ballast", name: "Ballast Drop", cost: 1, type: "Skill", rarity: "common", icon: "⚓", target: "self",
    text: "Gain 11 Block. Exhaust.", block: 11, exhaust: true,
    up: { block: 15, text: "Gain 15 Block. Exhaust." } },
  { id: "quickfin", name: "Quickfin Slash", cost: 0, type: "Attack", rarity: "common", icon: "»", target: "enemy",
    text: "Deal 4 damage. Exhaust.", dmg: 4, exhaust: true,
    up: { dmg: 7, text: "Deal 7 damage. Exhaust." } },

  // ---- Uncommons ------------------------------------------------------------
  { id: "whirlpool", name: "Whirlpool", cost: 2, type: "Attack", rarity: "uncommon", icon: "◎", target: "all",
    text: "Deal 6 damage to ALL enemies. Apply 1 Weak to all.", dmg: 6, weak: 1,
    up: { dmg: 9, text: "Deal 9 damage to ALL enemies. Apply 1 Weak to all." } },
  { id: "eeldance", name: "Glass Eel Dance", cost: 1, type: "Attack", rarity: "uncommon", icon: "∿", target: "enemy",
    text: "Deal 3 damage 3 times.", dmg: 3, hits: 3,
    up: { dmg: 4, text: "Deal 4 damage 3 times." } },
  { id: "crush", name: "Pressure Crush", cost: 2, type: "Attack", rarity: "uncommon", icon: "▼", target: "enemy",
    text: "Deal 15 damage.", dmg: 15, up: { dmg: 20, text: "Deal 20 damage." } },
  { id: "surge", name: "Pressure Surge", cost: 0, type: "Skill", rarity: "uncommon", icon: "⚡", target: "self",
    text: "Gain 2 Energy. Exhaust.", energy: 2, exhaust: true,
    up: { energy: 2, draw: 1, text: "Gain 2 Energy. Draw 1 card. Exhaust." } },
  { id: "hymn", name: "Tidecaller Hymn", cost: 1, type: "Power", rarity: "uncommon", icon: "♪", target: "self",
    text: "Gain 2 Strength for this combat.", strength: 2,
    up: { strength: 3, text: "Gain 3 Strength for this combat." } },
  { id: "plating", name: "Iron Hull Plating", cost: 1, type: "Power", rarity: "uncommon", icon: "⬢", target: "self",
    text: "At the start of each turn, gain 4 Block.", plating: 4,
    up: { plating: 6, text: "At the start of each turn, gain 6 Block." } },
  { id: "secondwind", name: "Second Wind", cost: 1, type: "Skill", rarity: "uncommon", icon: "✚", target: "self",
    text: "Heal 7 HP. Exhaust.", heal: 7, exhaust: true,
    up: { heal: 11, text: "Heal 11 HP. Exhaust." } },
  { id: "salvage", name: "Wreck Salvage", cost: 0, type: "Skill", rarity: "uncommon", icon: "⚙", target: "self",
    text: "Draw 1 card. If your discard pile has 3+ cards, gain 1 Energy.",
    draw: 1, salvage: true,
    up: { draw: 2, text: "Draw 2 cards. If your discard pile has 3+ cards, gain 1 Energy." } },
  { id: "needlerain", name: "Needle Rain", cost: 1, type: "Attack", rarity: "uncommon", icon: "☂", target: "all",
    text: "Deal 4 damage and apply 2 Poison to ALL enemies.", dmg: 4, poison: 2,
    up: { dmg: 6, poison: 3, text: "Deal 6 damage and apply 3 Poison to ALL enemies." } },
  { id: "roar", name: "Abyssal Roar", cost: 2, type: "Skill", rarity: "uncommon", icon: "≪", target: "all",
    text: "Apply 2 Weak and 1 Vulnerable to ALL enemies.", weak: 2, vuln: 1,
    up: { cost: 1, text: "Apply 2 Weak and 1 Vulnerable to ALL enemies." } },
  { id: "riposte", name: "Riposte Current", cost: 1, type: "Attack", rarity: "uncommon", icon: "↩", target: "enemy",
    text: "Gain 8 Block. Deal damage equal to half your Block.", block: 8, riposte: true,
    up: { block: 11, text: "Gain 11 Block. Deal damage equal to half your Block." } },
  { id: "drown", name: "Drown", cost: 2, type: "Skill", rarity: "uncommon", icon: "☠", target: "enemy",
    text: "Apply 9 Poison.", poison: 9, up: { poison: 13, text: "Apply 13 Poison." } },

  // ---- Rares ----------------------------------------------------------------
  { id: "anchor", name: "Anchor Drop", cost: 3, type: "Attack", rarity: "rare", icon: "⚓", target: "enemy",
    text: "Deal 24 damage.", dmg: 24, up: { dmg: 32, text: "Deal 32 damage." } },
  { id: "storm", name: "Storm Lantern", cost: 2, type: "Attack", rarity: "rare", icon: "ϟ", target: "all",
    text: "Deal 11 damage to ALL enemies.", dmg: 11,
    up: { dmg: 15, text: "Deal 15 damage to ALL enemies." } },
  { id: "bell", name: "Sunken Bell", cost: 2, type: "Power", rarity: "rare", icon: "🔔", target: "self",
    text: "Draw 1 extra card at the start of each turn.", bell: 1,
    up: { cost: 1, text: "Draw 1 extra card at the start of each turn." } },
  { id: "bite", name: "Leviathan Bite", cost: 3, type: "Attack", rarity: "rare", icon: "🦷", target: "enemy",
    text: "Deal 19 damage. Heal HP equal to half the damage dealt.", dmg: 19, lifesteal: true,
    up: { dmg: 25, text: "Deal 25 damage. Heal HP equal to half the damage dealt." } },
  { id: "mirrorscales", name: "Mirror Scales", cost: 1, type: "Power", rarity: "rare", icon: "◆", target: "self",
    text: "Gain 2 Dexterity. Your Block cards give +2 more Block each.", dexterity: 2,
    up: { dexterity: 3, text: "Gain 3 Dexterity. Your Block cards give +3 more Block each." } },
  { id: "overcharge", name: "Overcharge Coil", cost: 1, type: "Power", rarity: "rare", icon: "⚡", target: "self",
    text: "Gain 1 extra Energy at the start of each turn.", overcharge: 1,
    up: { cost: 0, text: "Gain 1 extra Energy at the start of each turn." } },
  { id: "maelstrom", name: "Maelstrom", cost: 3, type: "Attack", rarity: "rare", icon: "🌀", target: "all",
    text: "Deal 9 damage to ALL enemies twice. Apply 2 Vulnerable to all.",
    dmg: 9, hits: 2, vuln: 2,
    up: { dmg: 12, text: "Deal 12 damage to ALL enemies twice. Apply 2 Vulnerable to all." } },
];

export const cardById = (id) => CARD_DEFS.find((c) => c.id === id);

// The 10-card deck every run starts with.
export const STARTER_DECK_IDS = [
  "jab", "jab", "jab", "jab",
  "guard", "guard", "guard", "guard",
  "net", "breath",
];

// Cards that can appear as rewards / in the shop (everything but starters).
export const REWARD_POOL = CARD_DEFS.filter((c) => c.rarity !== "starter");

// Effective fields of a card instance ({id, up}) with upgrades applied.
export function cardFields(instance) {
  const def = cardById(instance.id);
  if (!instance.up || !def.up) return def;
  return { ...def, ...def.up, id: def.id, name: def.name + "+", rarity: def.rarity, icon: def.icon, type: def.type, target: def.target };
}

export const RELIC_DEFS = [
  { id: "brass-lantern", name: "Brass Lantern", icon: "🏮", text: "Start each combat with +1 Energy on turn 1." },
  { id: "tide-pearl", name: "Tide Pearl", icon: "🦪", text: "Heal 6 HP after each combat." },
  { id: "coral-charm", name: "Coral Charm", icon: "🪸", text: "Start each combat with 1 Strength." },
  { id: "swift-fin", name: "Swift Fin", icon: "🐠", text: "Draw 2 extra cards on turn 1 of each combat." },
  { id: "golden-conch", name: "Golden Conch", icon: "🐚", text: "Gain 25% more gold from combat." },
  { id: "barnacle-plate", name: "Barnacle Plate", icon: "⬢", text: "Start each combat with 9 Block." },
  { id: "ember-heart", name: "Ember Heart", icon: "♨", text: "All enemies start combat with 3 Burn." },
  { id: "iron-lung", name: "Iron Lung", icon: "🫁", text: "Gain 12 Max HP (and heal 12) when picked up." },
  { id: "pearl-abacus", name: "Pearl Abacus", icon: "◉", text: "Every 3rd card you play each combat, draw 1 card." },
  { id: "lucky-hook", name: "Lucky Hook", icon: "🪝", text: "Shop prices are 20% lower." },
  { id: "deep-compass", name: "Deep Compass", icon: "🧭", text: "Resting heals 15 extra HP. Events pay 20 extra gold." },
  { id: "storm-bottle", name: "Storm Bottle", icon: "🍾", text: "Gain a random potion after each elite or boss fight." },
];

export const relicById = (id) => RELIC_DEFS.find((r) => r.id === id);

export const POTION_DEFS = [
  { id: "heal", name: "Kelp Tonic", icon: "✚", text: "Heal 18 HP.", color: "#37d67a" },
  { id: "energy", name: "Surge Draught", icon: "⚡", text: "Gain 2 Energy and draw 1 card.", color: "#ffd23e" },
  { id: "block", name: "Shell Elixir", icon: "🛡", text: "Gain 14 Block.", color: "#4db2ff" },
  { id: "bomb", name: "Vent Bomb", icon: "💥", text: "Deal 13 damage to ALL enemies.", color: "#ff7a45" },
  { id: "strength", name: "Brute Brine", icon: "💪", text: "Gain 2 Strength this combat.", color: "#ff5d8f" },
];

export const potionById = (id) => POTION_DEFS.find((p) => p.id === id);
