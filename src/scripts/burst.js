// Ascension — the whole rule in one line:
//
//   Playing cards fills your meter. When it's full, press Ascend and pick a
//   card: its numbers double for its next play, plus its element's bonus.
//
// Every card charges the meter by its aura cost. Any attack, shield, heal or
// unit can ascend; it becomes Ascendant (a rarity above Mythic, only ever in a
// duel) with its numbers ×ASCEND_MULT at the same aura cost, and when it's
// played its element adds a bonus (Neutral cards have none). Once played it
// goes to the discard pile as its old self.
//
// (The meter lives on `entity.burst` — the name it had when it powered an
// Element Burst.)

export const BURST_MAX = 100;
export const CHARGE_PER_AURA = 6; // a full meter takes ~17 aura of cards: about 1–2 ascensions a duel
export const ASCEND_MULT = 2;
export const ASCENDANT = "Ascendant"; // the rarity above Mythic (only ever in a duel)

export const emptyBurst = () => ({ charge: 0 });

/** Charge a card of `cost` aura adds (before battlefield and relic multipliers). */
export const chargeFor = (cost) => Math.max(5, (cost ?? 0) * CHARGE_PER_AURA);

/** The meter is full. */
export const isPrimed = (burst) => (burst?.charge ?? 0) >= BURST_MAX;

// Per element: the bonus an Ascendant card of that element adds when played.
export const ASCENSIONS = {
  Fire: { name: "Blaze", icon: "fire", rider: "the foe burns for 4 a turn for 3 turns" },
  Water: { name: "Tide", icon: "water", rider: "you restore 8 HP and wash away burns and curses" },
  Earth: { name: "Stone", icon: "earth", rider: "you gain 10 shield" },
  Air: { name: "Gale", icon: "air", rider: "you draw a card and gain 1 aura" },
};

/** The bonus text for `card`'s element, or null (Neutral). */
export const riderFor = (card) => ASCENSIONS[card?.element]?.rider ?? null;

/** Cards that can ascend: not already Ascendant, with numbers to raise (attacks, shields, heals, units). */
export const isAscendable = (card) => Boolean(card) && !card.ascended && (["Attack", "Defend", "Heal"].includes(card.type) || card.board?.kind === "unit");

export const ascendables = (entity) => (entity?.hand ?? []).filter(isAscendable);

/** A full meter and a card in hand to ascend. */
export const canAscend = (entity) => isPrimed(entity?.burst) && ascendables(entity).length > 0;

/** The Ascendant form of `card` (same uid and cost; remembers the original). */
export function ascendedVersion(card, mult = ASCEND_MULT) {
  const n = (x) => Math.round((x ?? 0) * mult);
  const out = { ...card, rarity: ASCENDANT, value: n(card.value), ascended: { mult, from: card.rarity, original: card } };
  if (card.special?.value) out.special = { ...card.special, value: n(card.special.value) };
  if (card.board?.kind === "unit") out.board = { ...card.board, attack: n(card.board.attack), health: n(card.board.health) };
  return out;
}

/** What goes to the discard pile: an Ascendant card returns to its old self. */
export const revertAscended = (card) => card?.ascended?.original ?? card;

/**
 * `entity` spends its full meter to ascend the hand card `uid`.
 * Returns { card, element, mult, lines } — or null if it can't.
 */
export function ascendCard(entity, uid) {
  if (!canAscend(entity)) return null;
  const index = entity.hand.findIndex((c) => c.uid === uid);
  const card = entity.hand[index];
  if (!isAscendable(card)) return null;
  const ascended = ascendedVersion(card);
  entity.hand[index] = ascended;
  entity.burst = emptyBurst();
  const rider = riderFor(card);
  const lines = [`✨ ${entity.label} ascends ${card.name}: Ascendant, ×${ASCEND_MULT}${rider ? ` — and when it's played, ${rider}` : ""}.`];
  return { card: ascended, element: card.element, mult: ASCEND_MULT, lines };
}

/** An Ascendant card was just played: its element's bonus. Pushes log lines. */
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
