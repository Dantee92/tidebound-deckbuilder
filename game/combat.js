// Tidebound combat maths and the seeded random generator.
// Kept pure (no DOM) so the rules read in one place: Block absorbs first,
// Vulnerable means +50% attack damage taken, Weak means -25% attack damage
// dealt, Poison and Burn tick at the start of the victim's turn and decay.

export class SeededRng {
  constructor(seed) {
    this.state = (seed >>> 0) || 1;
  }
  next() {
    // mulberry32: small, fast, and the same sequence for the same seed.
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

// Final attack damage after Strength, Weak (attacker) and Vulnerable (target).
export function attackDamage(base, attacker, target) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// Apply damage through Block. Mutates the target; returns what happened so
// the UI can float the right number ("12", "Blocked", "5 through Block").
export function applyDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  return { blocked, through, died: target.hp <= 0 };
}

// Poison/Burn tick: full stacks as damage ignoring Block, then decay by 1.
// Returns the damage dealt (0 when the status is absent).
export function tickDot(target, status) {
  const stacks = target[status] || 0;
  if (stacks <= 0) return 0;
  target[status] = stacks - 1;
  target.hp = Math.max(0, target.hp - stacks);
  return stacks;
}

// Status chips shown under a combatant, in a stable order.
export function statusChips(c) {
  const chips = [];
  if (c.block > 0) chips.push({ icon: "🛡", label: `Block ${c.block}`, cls: "block" });
  if (c.strength) chips.push({ icon: "💪", label: `Str ${c.strength}`, cls: "buff" });
  if (c.dexterity) chips.push({ icon: "◆", label: `Dex ${c.dexterity}`, cls: "buff" });
  if (c.poison > 0) chips.push({ icon: "☠", label: `Poison ${c.poison}`, cls: "poison" });
  if (c.burn > 0) chips.push({ icon: "♨", label: `Burn ${c.burn}`, cls: "burn" });
  if (c.vuln > 0) chips.push({ icon: "◎", label: `Vuln ${c.vuln}`, cls: "debuff" });
  if (c.weak > 0) chips.push({ icon: "↓", label: `Weak ${c.weak}`, cls: "debuff" });
  return chips;
}
