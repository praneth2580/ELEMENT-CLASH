// Ascension — the meter's energy evolves one of your cards into an
// Ascendant (a rarity above Mythic) for its next play. Something you build
// toward and set up, not something that just happens:
//
//  1. Attune. Each side's meter is attuned to one element (at the start, the
//     element its deck holds most of). Only cards of that element charge it:
//     a 3-aura card three times as much as a 1-aura card. You can re-attune
//     during your turn, but half the charge spills out.
//  2. Seal. A full meter is primed, not ready. It can ascend a card only when
//     its element's seal is met at that moment — break the foe's shield first
//     for Fire, stand behind a wall of shield for Earth, and so on.
//  3. Ascend. Pick a card of the attuned element in your hand: until you play
//     it, it's Ascendant — its numbers multiplied (the further it climbs, the
//     more it gains: a Common ×2 … a Mythic ×1.5; plus resonance: +0.15× for
//     every attuned card played earlier that turn, up to three), same aura
//     cost, plus its element's rider when it's played. Once played it goes to
//     the discard pile as its old self.
//
// Hurt sides struggle to hold a charge: below BLEED_FROM of their max HP, the
// meter drains a little at the start of each of their turns — the lower, the faster.
//
// (The meter lives on `entity.burst` — the name it had when it powered an
// Element Burst.)

export const BURST_MAX = 100;
export const CHARGE_PER_AURA = 18;
export const BLEED_FROM = 0.75; // HP fraction below which the meter bleeds
export const BLEED_RATE = 24; // charge lost per turn at 0 HP (scaled linearly: 6 at half HP)
export const RESONANCE_STEP = 0.15; // extra multiplier per attuned card played this turn
export const RESONANCE_MAX = 3;
// An Ascendant card's multiplier by the rarity it climbs from (before resonance):
// the longer the climb, the bigger the jump — so a starter deck's Commons ascend
// as proudly as a rival's Legendaries.
export const RARITY_LIFT = { Common: 2, Uncommon: 1.9, Rare: 1.8, Epic: 1.7, Legendary: 1.6, Mythic: 1.5 };
export const liftFor = (card) => RARITY_LIFT[card?.rarity] ?? 2;
export const ASCENDANT = "Ascendant"; // the rarity above Mythic (only ever in a duel)
export const BURST_ELEMENTS = ["Fire", "Water", "Earth", "Air"];

export const emptyBurst = (element = null) => ({ charge: 0, element });

/** Charge an attuned card of `cost` aura adds (before battlefield and relic multipliers). */
export const chargeFor = (cost) => Math.max(5, (cost ?? 0) * CHARGE_PER_AURA);

/** Whether `card` charges a meter attuned as `burst` is. */
export const feedsBurst = (burst, card) => Boolean(burst?.element) && card?.element === burst.element;

/** Charge lost at the start of a turn at this HP. */
export function bleedFor(hp, maxHP) {
  const pct = hp / maxHP;
  return pct >= BLEED_FROM ? 0 : Math.ceil((BLEED_FROM - pct) * BLEED_RATE);
}

/** The element a deck (cards or card objects with .element) holds most of: where a meter starts attuned. */
export function mainElement(cards = []) {
  const count = {};
  for (const card of cards) if (BURST_ELEMENTS.includes(card?.element)) count[card.element] = (count[card.element] ?? 0) + 1;
  return BURST_ELEMENTS.reduce((best, el) => ((count[el] ?? 0) > (count[best] ?? 0) ? el : best), BURST_ELEMENTS[0]);
}

/** The meter's attunement. */
export const burstElement = (burst) => burst?.element ?? "Fire";

/** The meter is full. (It still needs its seal to ascend a card.) */
export const isPrimed = (burst) => (burst?.charge ?? 0) >= BURST_MAX;

// Per element: the rider an Ascendant card of that element adds when played,
// and the seal the meter needs. `turnLocked`: the seal comes from what you
// play this turn, so it's lost when the turn ends.
export const ASCENSIONS = {
  Fire: {
    name: "Blaze",
    icon: "fire",
    rider: "the foe burns for 4 a turn for 3 turns",
    seal: { name: "Breach", text: "The foe has no shield.", hint: "Break the foe's shield first." },
  },
  Water: {
    name: "Tide",
    icon: "water",
    rider: "you restore 8 HP and wash away burns and curses",
    seal: { name: "Flow", text: "You've played a Shield or Heal card this turn.", hint: "Play a Shield or Heal card this turn.", turnLocked: true },
  },
  Earth: {
    name: "Stone",
    icon: "earth",
    rider: "you gain 10 shield",
    seal: { name: "Bedrock", text: "You have 10 or more shield.", hint: "Build up 10 shield." },
  },
  Air: {
    name: "Gale",
    icon: "air",
    rider: "you draw a card and gain 1 aura",
    seal: { name: "Gust", text: "You've played 2 or more cards this turn.", hint: "Play 2 cards this turn.", turnLocked: true },
  },
};

/** Whether `entity`'s seal is met right now (against `foe`). */
export function sealMet(entity, foe = entity?.foe) {
  switch (burstElement(entity?.burst)) {
    case "Fire":
      return Boolean(foe) && (foe.shield ?? 0) <= 0;
    case "Water":
      return (entity.turnTypes ?? []).some((t) => t === "Defend" || t === "Heal");
    case "Earth":
      return (entity.shield ?? 0) >= 10;
    case "Air":
      return (entity.turnPlays ?? []).length >= 2;
    default:
      return false;
  }
}

/** Cards of the attuned element played this turn (capped): each one strengthens the next ascension. */
export function resonance(entity) {
  const element = entity?.burst?.element;
  return Math.min(RESONANCE_MAX, (entity?.turnPlays ?? []).filter((e) => e === element).length);
}

/**
 * Re-attunes `entity`'s meter to `element`: half the charge spills out.
 * Returns false if it's already attuned there (or the element isn't one).
 */
export function attune(entity, element) {
  if (!BURST_ELEMENTS.includes(element) || entity.burst.element === element) return false;
  entity.burst = { charge: Math.floor(entity.burst.charge / 2), element };
  return true;
}

/** The resonance part of an ascension now (+0.15× per attuned card played this turn). */
export const resonanceBonus = (entity) => RESONANCE_STEP * resonance(entity);

/** How much ascending `card` now would multiply its numbers. */
export const ascendPower = (entity, card) => liftFor(card) + resonanceBonus(entity);

/** Cards that can ascend: the attuned element, not already Ascendant, with numbers to raise (attacks, shields, heals, units). */
export const isAscendable = (burst, card) =>
  feedsBurst(burst, card) && !card.ascended && (["Attack", "Defend", "Heal"].includes(card.type) || card.board?.kind === "unit");

export const ascendables = (entity) => (entity?.hand ?? []).filter((c) => isAscendable(entity.burst, c));

/** Primed, sealed, and a card in hand to ascend. */
export const canAscend = (entity, foe = entity?.foe) => isPrimed(entity?.burst) && sealMet(entity, foe) && ascendables(entity).length > 0;

/** The Ascendant form of `card` at multiplier `mult` (same uid and cost; remembers the original). */
export function ascendedVersion(card, mult) {
  const n = (x) => Math.round((x ?? 0) * mult);
  const out = { ...card, rarity: ASCENDANT, value: n(card.value), ascended: { mult, from: card.rarity, original: card } };
  if (card.special?.value) out.special = { ...card.special, value: n(card.special.value) };
  if (card.board?.kind === "unit") out.board = { ...card.board, attack: n(card.board.attack), health: n(card.board.health) };
  return out;
}

/** What goes to the discard pile: an Ascendant card returns to its old self. */
export const revertAscended = (card) => card?.ascended?.original ?? card;

/**
 * `entity` spends its primed, sealed meter to ascend the hand card `uid`.
 * Returns { card, element, mult, lines } — or null if it can't.
 */
export function ascendCard(entity, uid, foe = entity?.foe) {
  if (!canAscend(entity, foe)) return null;
  const index = entity.hand.findIndex((c) => c.uid === uid);
  const card = entity.hand[index];
  if (!card || !isAscendable(entity.burst, card)) return null;
  const element = burstElement(entity.burst);
  const mult = ascendPower(entity, card);
  const ascended = ascendedVersion(card, mult);
  entity.hand[index] = ascended;
  entity.burst = emptyBurst(element);
  const lines = [`✨ ${entity.label} ascends ${card.name}: Ascendant, ×${+mult.toFixed(2)} — and when it's played, ${ASCENSIONS[element].rider}.`];
  return { card: ascended, element, mult, lines };
}

/** An Ascendant card was just played: its element's rider. Pushes log lines. */
export function applyRider(card, me, foe, lines) {
  const who = me.label;
  switch (card.element) {
    case "Fire":
      foe.addEffect({ type: "damage-over-time", value: 4, remaining: 3 });
      lines.push(`🔥 Blaze: ${foe.label} burns for 4 a turn.`);
      break;
    case "Water": {
      const healed = me.heal(8);
      me.effects = me.effects.filter((e) => e.type !== "damage-over-time" && e.type !== "debuff" && e.type !== "root");
      lines.push(`💧 Tide: ${who} restores ${healed} HP and is cleansed.`);
      break;
    }
    case "Earth":
      lines.push(`🪨 Stone: ${who} gains ${me.addShield(10)} shield.`);
      break;
    case "Air": {
      const drew = me.drawCard() ? 1 : 0;
      me.gainAura(1);
      lines.push(`🌪️ Gale: ${who} ${drew ? "draws a card and " : ""}gains 1 aura.`);
      break;
    }
    default:
  }
}
