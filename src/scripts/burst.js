// Element Burst: each side's meter fills as it spends aura (a 3-aura card
// fills it three times as much as a 1-aura card). When it's full it can be
// unleashed at any moment of that side's turn: a big effect of the element
// that side has spent the most aura on. Hurt sides struggle to hold it: below
// BLEED_FROM of their max HP, the meter drains a little at the start of each
// of their turns — the lower the HP, the faster.

export const BURST_MAX = 100;
export const CHARGE_PER_AURA = 12;
export const BLEED_FROM = 0.75; // HP fraction below which the meter bleeds
export const BLEED_RATE = 24; // charge lost per turn at 0 HP (scaled linearly: 6 at half HP)

export const emptyBurst = () => ({ charge: 0, spent: {} });

/** Charge a card of `cost` aura adds (before battlefield and relic multipliers). */
export const chargeFor = (cost) => Math.max(5, (cost ?? 0) * CHARGE_PER_AURA);

/** Charge lost at the start of a turn at this HP. */
export function bleedFor(hp, maxHP) {
  const pct = hp / maxHP;
  return pct >= BLEED_FROM ? 0 : Math.ceil((BLEED_FROM - pct) * BLEED_RATE);
}

/** The element the burst would take: the one the most aura has gone into (ties: the latest). */
export function burstElement(burst) {
  let best = null;
  for (const [element, n] of Object.entries(burst?.spent ?? {})) if (!best || n >= burst.spent[best]) best = element;
  return best ?? "Neutral";
}

export const isBurstReady = (burst) => (burst?.charge ?? 0) >= BURST_MAX;

export const BURSTS = {
  Fire: {
    name: "Inferno",
    icon: "fire",
    text: "18 damage through shield, then the foe burns for 4 a turn for 3 turns. Enemy units take 6.",
  },
  Water: {
    name: "Tidal Renewal",
    icon: "water",
    text: "Restore 22 HP, wash away burns and curses, and gain 10 shield.",
  },
  Earth: {
    name: "Stoneheart",
    icon: "earth",
    text: "Shatter the foe's shield and deal 10. Gain 22 shield that lasts, and the foe gets 1 less aura next turn.",
  },
  Air: {
    name: "Tempest",
    icon: "air",
    text: "Draw 3 cards, gain 3 aura (even past the cap), and your next attack deals +8.",
  },
  Neutral: {
    name: "Prism Surge",
    icon: "sparkle",
    text: "Deal 12 damage and restore 12 HP.",
  },
};

/**
 * Unleashes `me`'s burst against `foe`, mutating both. Returns log lines.
 * The meter must be full; it empties (and forgets what fed it).
 */
export function unleashBurst(me, foe) {
  const element = burstElement(me.burst);
  const burst = BURSTS[element];
  me.burst = emptyBurst();
  const lines = [];
  const who = me.label;
  switch (element) {
    case "Fire": {
      const hit = foe.takeDamage(18, { pierce: true });
      foe.addEffect({ type: "damage-over-time", value: 4, remaining: 3 });
      const scorched = (foe.units ?? []).map((u) => u.name);
      for (const unit of foe.units ?? []) unit.health -= 6;
      foe.units = (foe.units ?? []).filter((u) => u.health > 0);
      lines.push(`🔥 ${who} unleashes ${burst.name}! ${hit.dealt} damage, and ${foe.label} burns for 4 a turn.${scorched.length ? ` Enemy units are scorched.` : ""}`);
      break;
    }
    case "Water": {
      const healed = me.heal(22);
      me.effects = me.effects.filter((e) => e.type !== "damage-over-time" && e.type !== "debuff" && e.type !== "root");
      const shield = me.addShield(10);
      lines.push(`💧 ${who} unleashes ${burst.name}! Restores ${healed} HP, is cleansed and gains ${shield} shield.`);
      break;
    }
    case "Earth": {
      const broken = foe.shield;
      foe.shield = 0;
      const hit = foe.takeDamage(10);
      me.addEffect({ type: "fortify", value: 1 });
      const shield = me.addShield(22);
      foe.addEffect({ type: "root", value: 1 });
      lines.push(`🪨 ${who} unleashes ${burst.name}! ${broken ? `${broken} shield shattered, ` : ""}${hit.dealt} damage, and ${who} gains ${shield} lasting shield.`);
      break;
    }
    case "Air": {
      let drawn = 0;
      for (let i = 0; i < 3; i++) if (me.drawCard()) drawn += 1;
      me.aura += 3; // past the cap, on purpose
      me.addEffect({ type: "buff", value: 8 });
      lines.push(`🌪️ ${who} unleashes ${burst.name}! Draws ${drawn}, gains 3 aura, and the next attack deals +8.`);
      break;
    }
    default: {
      const hit = foe.takeDamage(12);
      const healed = me.heal(12);
      lines.push(`✨ ${who} unleashes ${burst.name}! ${hit.dealt} damage and ${healed} HP restored.`);
    }
  }
  return { element, name: burst.name, lines };
}
