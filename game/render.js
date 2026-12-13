// Tidebound rendering helpers: DOM building, card faces, and the hand-drawn
// SVG creatures. All art is inline SVG shapes in the creature's own colour —
// no images, no fonts, nothing fetched.

import { cardFields } from "./cards.js";

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function hpBar(hp, maxHp, cls) {
  const wrap = el("div", "hpbar " + (cls || ""));
  const fill = el("div", "hpbar-fill");
  fill.style.width = Math.max(0, Math.min(100, (hp / maxHp) * 100)) + "%";
  const label = el("span", "hpbar-label", `${hp} / ${maxHp}`);
  wrap.append(fill, label);
  return wrap;
}

// A playable card face: cost orb, name, art window, type line, rules text.
// `opts`: {disabled, selected, small, onClick, hotkey}
export function cardElement(instance, opts = {}) {
  const f = cardFields(instance);
  const card = el("button", `card rarity-${f.rarity} type-${f.type.toLowerCase()}`);
  card.type = "button";
  if (opts.disabled) card.classList.add("unplayable");
  if (opts.selected) card.classList.add("selected");
  if (opts.small) card.classList.add("small");
  card.title = `${f.name} — ${f.text}`;
  const cost = el("span", "card-cost", String(f.cost));
  const name = el("span", "card-name", f.name);
  const art = el("span", "card-art", f.icon);
  const type = el("span", "card-type", f.type.toUpperCase());
  const text = el("span", "card-text", f.text);
  card.append(cost, name, art, type, text);
  if (opts.hotkey) card.append(el("span", "card-hotkey", opts.hotkey));
  if (opts.onClick) card.addEventListener("click", opts.onClick);
  return card;
}

// The diver you play: brass helmet, glowing lantern, harpoon.
export function diverArt() {
  return `<svg viewBox="0 0 120 150" class="creature-svg" aria-hidden="true">
    <circle cx="60" cy="38" r="26" fill="#c9973f"/>
    <circle cx="60" cy="38" r="19" fill="#123a52"/>
    <circle cx="53" cy="34" r="5" fill="#bfe9ff" opacity="0.85"/>
    <rect x="34" y="60" width="52" height="8" rx="4" fill="#a67c2e"/>
    <path d="M38 68 L82 68 L90 122 L30 122 Z" fill="#1d5f7a"/>
    <path d="M38 68 L82 68 L85 92 L35 92 Z" fill="#2a7fa3"/>
    <rect x="50" y="96" width="20" height="14" rx="3" fill="#c9973f"/>
    <path d="M34 76 L14 104" stroke="#1d5f7a" stroke-width="11" stroke-linecap="round"/>
    <path d="M86 76 L104 98" stroke="#1d5f7a" stroke-width="11" stroke-linecap="round"/>
    <line x1="104" y1="98" x2="116" y2="52" stroke="#d8e6ee" stroke-width="3"/>
    <path d="M116 52 l-7 12 l11 -3 z" fill="#d8e6ee"/>
    <circle cx="12" cy="112" r="10" fill="#ffd23e"/>
    <circle cx="12" cy="112" r="17" fill="#ffd23e" opacity="0.22"/>
    <path d="M44 122 L40 146 M76 122 L80 146" stroke="#14455c" stroke-width="12" stroke-linecap="round"/>
  </svg>`;
}

// One SVG per creature kind, tinted by the enemy's colour. Big silhouettes
// and glowing eyes so they read at thumbnail size.
export function enemyArt(kind, color) {
  const eye = `<circle cx="46" cy="52" r="5" fill="#ffe9a8"/><circle cx="74" cy="52" r="5" fill="#ffe9a8"/>`;
  const teeth = `<path d="M38 74 l6 10 l6 -10 l6 10 l6 -10 l6 10 l6 -10" fill="none" stroke="#eaf6ff" stroke-width="4" stroke-linejoin="round"/>`;
  const shapes = {
    angler: `<ellipse cx="60" cy="66" rx="42" ry="34" fill="${color}"/>
      <path d="M60 34 Q70 8 92 12" fill="none" stroke="${color}" stroke-width="6"/>
      <circle cx="94" cy="13" r="9" fill="#ffd23e"/><circle cx="94" cy="13" r="16" fill="#ffd23e" opacity="0.25"/>
      <path d="M100 66 l18 -14 l0 28 z" fill="${color}"/>${eye}${teeth}`,
    crab: `<ellipse cx="60" cy="70" rx="38" ry="27" fill="${color}"/>
      <circle cx="16" cy="46" r="16" fill="${color}"/><circle cx="104" cy="46" r="16" fill="${color}"/>
      <path d="M16 34 l10 12 M104 34 l-10 12" stroke="#0b2a3d" stroke-width="5"/>
      <path d="M30 92 l-16 16 M46 96 l-8 18 M74 96 l8 18 M90 92 l16 16" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
      <path d="M50 46 v-14 M70 46 v-14" stroke="${color}" stroke-width="5"/>
      <circle cx="50" cy="28" r="6" fill="#ffe9a8"/><circle cx="70" cy="28" r="6" fill="#ffe9a8"/>${teeth}`,
    eel: `<path d="M14 96 Q40 40 66 74 Q88 100 108 44" fill="none" stroke="${color}" stroke-width="22" stroke-linecap="round"/>
      <path d="M14 96 Q40 40 66 74 Q88 100 108 44" fill="none" stroke="#0b2a3d" stroke-width="22" stroke-dasharray="4 26" opacity="0.35" stroke-linecap="round"/>
      <circle cx="106" cy="42" r="6" fill="#ffe9a8"/>
      <path d="M96 56 l8 8 l8 -8" fill="none" stroke="#eaf6ff" stroke-width="4"/>`,
    squid: `<path d="M60 8 Q96 30 92 72 L28 72 Q24 30 60 8Z" fill="${color}"/>
      <path d="M34 72 q-6 30 4 44 M50 72 q-2 32 6 44 M68 72 q2 32 -4 44 M84 72 q8 28 0 42" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="46" cy="50" r="7" fill="#ffe9a8"/><circle cx="74" cy="50" r="7" fill="#ffe9a8"/>
      <circle cx="60" cy="26" r="6" fill="#ffd23e"/><circle cx="60" cy="26" r="12" fill="#ffd23e" opacity="0.25"/>`,
    brute: `<path d="M28 116 L34 44 Q60 24 86 44 L92 116 Z" fill="${color}"/>
      <circle cx="42" cy="66" r="9" fill="#0b2a3d" opacity="0.3"/><circle cx="76" cy="88" r="11" fill="#0b2a3d" opacity="0.3"/>
      <circle cx="68" cy="52" r="7" fill="#0b2a3d" opacity="0.3"/>
      <path d="M30 60 L8 96 M90 60 L112 96" stroke="${color}" stroke-width="16" stroke-linecap="round"/>${eye}${teeth}`,
    diver: `<circle cx="60" cy="34" r="24" fill="${color}"/>
      <circle cx="60" cy="34" r="16" fill="#0a2233"/>
      <circle cx="54" cy="32" r="4" fill="#9be15d"/><circle cx="66" cy="32" r="4" fill="#9be15d"/>
      <path d="M40 58 L80 58 L86 116 L34 116 Z" fill="${color}" opacity="0.75"/>
      <path d="M38 66 L16 96 M82 66 L104 92" stroke="${color}" stroke-width="11" stroke-linecap="round" opacity="0.8"/>
      <path d="M46 116 l-4 22 M74 116 l4 22" stroke="${color}" stroke-width="11" stroke-linecap="round" opacity="0.7"/>`,
    ray: `<path d="M60 34 Q116 44 112 84 Q84 66 60 78 Q36 66 8 84 Q4 44 60 34Z" fill="${color}"/>
      <path d="M60 78 Q64 104 84 122" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="48" cy="56" r="5" fill="#ffe9a8"/><circle cx="72" cy="56" r="5" fill="#ffe9a8"/>
      <path d="M48 68 q12 8 24 0" fill="none" stroke="#eaf6ff" stroke-width="4"/>`,
    golem: `<rect x="30" y="40" width="60" height="62" rx="10" fill="${color}"/>
      <rect x="42" y="14" width="36" height="32" rx="8" fill="${color}"/>
      <path d="M30 54 L8 92 M90 54 L112 92" stroke="${color}" stroke-width="17" stroke-linecap="round"/>
      <path d="M44 102 l-4 24 M76 102 l4 24" stroke="${color}" stroke-width="15" stroke-linecap="round"/>
      <circle cx="52" cy="30" r="5" fill="#ffe9a8"/><circle cx="68" cy="30" r="5" fill="#ffe9a8"/>
      <path d="M38 62 l14 10 M84 58 l-12 14" stroke="#0b2a3d" stroke-width="4" opacity="0.35"/>`,
    fish: `<path d="M14 66 Q52 30 92 60 L108 44 L104 66 L108 88 L92 74 Q52 104 14 66Z" fill="${color}"/>
      <circle cx="36" cy="60" r="6" fill="#0b2a3d"/><circle cx="38" cy="58" r="2" fill="#ffe9a8"/>
      <path d="M16 70 l14 6 M16 62 l14 -4" stroke="#eaf6ff" stroke-width="4"/>`,
    kraken: `<path d="M60 6 Q100 26 96 74 L24 74 Q20 26 60 6Z" fill="${color}"/>
      <path d="M26 74 q-16 26 -4 46 M44 74 q-6 32 6 46 M62 74 q0 34 12 44 M80 74 q10 28 2 46 M94 70 q18 22 10 44" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round"/>
      <circle cx="44" cy="48" r="8" fill="#0b2a3d"/><circle cx="76" cy="48" r="8" fill="#0b2a3d"/>
      <circle cx="46" cy="46" r="3" fill="#ffe9a8"/><circle cx="78" cy="46" r="3" fill="#ffe9a8"/>
      <path d="M40 22 l8 -12 l6 12 M66 20 l8 -12 l6 12" fill="${color}"/>`,
    boss: `<ellipse cx="60" cy="70" rx="48" ry="40" fill="${color}"/>
      <path d="M44 36 Q40 8 18 8 M60 32 Q62 4 84 6 M76 38 Q88 14 106 20" fill="none" stroke="${color}" stroke-width="6"/>
      <circle cx="16" cy="9" r="9" fill="#ffd23e"/><circle cx="86" cy="7" r="11" fill="#ffd23e"/><circle cx="108" cy="21" r="8" fill="#ffd23e"/>
      <circle cx="86" cy="7" r="20" fill="#ffd23e" opacity="0.22"/>
      <circle cx="42" cy="58" r="7" fill="#ffe9a8"/><circle cx="78" cy="58" r="7" fill="#ffe9a8"/>
      <path d="M28 84 l7 14 l7 -14 l7 14 l7 -14 l7 14 l7 -14 l7 14 l7 -14" fill="none" stroke="#eaf6ff" stroke-width="5" stroke-linejoin="round"/>
      <path d="M104 70 l16 -16 l2 32 z" fill="${color}"/>`,
  };
  return `<svg viewBox="0 0 120 130" class="creature-svg" aria-hidden="true">${shapes[kind] || shapes.angler}</svg>`;
}

// Floating damage / heal number over a combatant element.
export function floatNumber(host, text, cls) {
  if (!host) return;
  const n = el("span", "float-num " + (cls || ""), text);
  n.style.left = 34 + Math.random() * 32 + "%";
  host.append(n);
  setTimeout(() => n.remove(), 1150);
}
