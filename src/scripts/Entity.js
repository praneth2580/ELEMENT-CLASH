import { shuffle } from "../functions";
import { getCard } from "./cardPool";
import { buildThemedDeck } from "./deckRules";
import {
  AURA_PER_TURN,
  HAND_SIZE,
  MAX_AURA,
  MAX_HP,
  MAX_SHIELD,
  SHIELD_RETAIN,
  sumEffects,
} from "./rules";
import { mergeTraits } from "./traits";

let nextUid = 1;

/**
 * Copies a card (given as an object or a card id) and gives the copy a unique
 * uid, so duplicates in a deck stay distinct.
 */
function instantiate(cardOrId) {
  const card = typeof cardOrId === "string" ? getCard(cardOrId) : cardOrId;
  return { ...card, special: card.special && { ...card.special }, uid: nextUid++ };
}

export default class Entity {
  /**
   * name: "Player" or "AI" — used as a key by the engine.
   * options.label: display name used in the battle log (defaults to name).
   * options.traits: lasting powers (see traits.js) — boons or foe modifiers.
   * options.hp: starting HP if not full (Rift runs carry HP between duels).
   */
  constructor(name, { maxHP = MAX_HP, handSize = HAND_SIZE, cards, label, traits, hp } = {}) {
    this.name = name;
    this.label = label ?? name;
    this.traits = mergeTraits(traits);
    this.maxHP = Math.round(maxHP * (1 + this.traits.maxHpPct / 100)) + this.traits.maxHp;
    this.HP = Math.max(1, Math.min(this.maxHP, hp ?? this.maxHP));
    this.shield = 0;
    this.aura = 0;
    this.effects = [];
    this.stance = null; // element of the last card played
    this.turnsTaken = 0;
    this.turnPlays = []; // elements played this turn (for resonance and synergies)
    this.turnSynergies = []; // synergy ids already triggered this turn
    this.handSize = handSize;
    // `cards`: the deck as card ids or card objects. Defaults to a random deck.
    this.deck = shuffle((cards ?? buildThemedDeck()).map(instantiate));
    this.hand = [];
    this.discard = [];
    if (this.traits.startShield) this.addShield(this.traits.startShield);
    if (this.traits.startAura) this.gainAura(this.traits.startAura);
  }

  // ---- cards -------------------------------------------------------------

  drawCard() {
    // Simulated copies (AI planning) can't know what they'd draw, so they don't.
    if (this.simulated) return null;
    if (this.deck.length === 0) {
      if (this.discard.length === 0) return null;
      this.deck = shuffle(this.discard);
      this.discard = [];
    }
    const card = this.deck.pop();
    this.hand.push(card);
    return card;
  }

  fillHand() {
    while (this.hand.length < this.handSize && this.drawCard()) {
      // keep drawing
    }
  }

  /** Removes the card at `index` from the hand and discards it. The hand refills at the end of the turn. */
  takeCard(index) {
    const [card] = this.hand.splice(index, 1);
    if (!card) return null;
    this.discard.push(card);
    return card;
  }

  // ---- turns -----------------------------------------------------------------

  /**
   * Start of this entity's turn: shield wears off (unless fortified), thorns
   * expire, aura recharges (+energize, −root), burns tick.
   * Returns { aura, dot, fortified } for the battle log.
   */
  startTurn() {
    // Shield wears off between turns — but not before the first one (starting shield from traits).
    const fortified = this.consumeEffects("fortify") > 0;
    if (!fortified && this.turnsTaken > 0) this.decayShield();
    this.turnsTaken = (this.turnsTaken ?? 0) + 1;
    this.consumeEffects("thorns");
    const before = this.aura;
    const t = this.traits;
    const energy = AURA_PER_TURN + t.turnAura + this.consumeEffects("energize") - this.consumeEffects("root");
    this.gainAura(Math.max(0, energy));
    const dot = this.tickEffects();
    // lasting traits renew every turn
    const regen = t.turnRegen && !this.isDefeated() ? this.heal(t.turnRegen) : 0;
    if (t.turnShield) this.addShield(t.turnShield);
    if (t.turnThorns) this.addEffect({ type: "thorns", value: t.turnThorns });
    if (t.turnBlock && this.sumEffects("block") < t.turnBlock) this.addEffect({ type: "block", value: t.turnBlock - this.sumEffects("block") });
    this.turnPlays = [];
    this.turnSynergies = [];
    return { aura: this.aura - before, dot, fortified, regen };
  }

  /** End of this entity's turn: draw back up to the hand size. */
  endTurn() {
    this.fillHand();
  }

  // ---- stats ---------------------------------------------------------------

  /**
   * Applies `amount` damage: block effects reduce it first, then shield absorbs
   * what is left (unless `pierce`), then HP takes the rest.
   */
  takeDamage(amount, { pierce = false } = {}) {
    let remaining = Math.max(0, Math.round(amount));

    const blockAvailable = this.consumeEffects("block");
    const blocked = Math.min(blockAvailable, remaining);
    remaining -= blocked;

    const absorbed = pierce ? 0 : Math.min(this.shield, remaining);
    this.shield -= absorbed;
    remaining -= absorbed;

    this.HP = Math.max(0, this.HP - remaining);
    return { blocked, absorbed, dealt: remaining };
  }

  /** Damage that bypasses block and shield (used by damage-over-time). */
  loseHP(amount) {
    const lost = Math.min(this.HP, Math.max(0, Math.round(amount)));
    this.HP -= lost;
    return lost;
  }

  heal(amount) {
    const healed = Math.min(this.maxHP - this.HP, Math.max(0, Math.round(amount)));
    this.HP += healed;
    return healed;
  }

  addShield(amount) {
    const gained = Math.min(MAX_SHIELD - this.shield, Math.max(0, Math.round(amount)));
    this.shield += gained;
    return gained;
  }

  /** Shield wears off (called at the start of this entity's turn). */
  decayShield() {
    this.shield = Math.floor(this.shield * SHIELD_RETAIN);
  }

  gainAura(amount = AURA_PER_TURN) {
    this.aura = Math.min(MAX_AURA, this.aura + amount);
  }

  spendAura(amount) {
    this.aura = Math.max(0, this.aura - amount);
  }

  isDefeated() {
    return this.HP <= 0;
  }

  // ---- effects ---------------------------------------------------------------

  addEffect(effect) {
    this.effects.push({ ...effect });
  }

  sumEffects(type) {
    return sumEffects(this.effects, type);
  }

  /** Returns the total value of all effects of `type` and removes them. */
  consumeEffects(type) {
    const total = this.sumEffects(type);
    this.effects = this.effects.filter((e) => e.type !== type);
    return total;
  }

  /** Total damage still queued up from damage-over-time effects. */
  pendingDotDamage() {
    return this.effects
      .filter((e) => e.type === "damage-over-time")
      .reduce((sum, e) => sum + e.value * e.remaining, 0);
  }

  /** Called at the start of this entity's turn: ticks damage-over-time effects. */
  tickEffects() {
    let damage = 0;
    this.effects = this.effects.filter((effect) => {
      if (effect.type !== "damage-over-time") return true;
      damage += this.loseHP(effect.value);
      effect.remaining -= 1;
      return effect.remaining > 0;
    });
    return damage;
  }

  // ---- snapshots -------------------------------------------------------------

  /** Copy of the combat state (no deck, so draws do nothing), used by the AI to simulate moves. */
  cloneForSimulation() {
    const copy = Object.create(Object.getPrototypeOf(this));
    Object.assign(copy, this, {
      effects: this.effects.map((e) => ({ ...e })),
      hand: [...this.hand],
      turnPlays: [...this.turnPlays],
      turnSynergies: [...this.turnSynergies],
      deck: [],
      discard: [],
      simulated: true,
    });
    return copy;
  }

  getStats() {
    return {
      name: this.name,
      label: this.label,
      HP: this.HP,
      maxHP: this.maxHP,
      shield: this.shield,
      aura: this.aura,
      stance: this.stance,
      turnPlays: [...this.turnPlays],
      turnSynergies: [...this.turnSynergies],
      effects: this.effects.map((e) => ({ ...e })),
      hand: [...this.hand],
      deckCount: this.deck.length,
      discardCount: this.discard.length,
    };
  }
}
