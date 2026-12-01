import { shuffle } from "../functions";
import { getCard } from "./cardPool";
import { buildThemedDeck } from "./deckRules";
import {
  AURA_PER_ROUND,
  HAND_SIZE,
  MAX_AURA,
  MAX_HP,
  MAX_SHIELD,
  SHIELD_RETAIN,
  sumEffects,
} from "./rules";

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
   */
  constructor(name, { maxHP = MAX_HP, handSize = HAND_SIZE, cards, label } = {}) {
    this.name = name;
    this.label = label ?? name;
    this.maxHP = maxHP;
    this.HP = maxHP;
    this.shield = 0;
    this.aura = 0;
    this.effects = [];
    this.stance = null; // element of the last card played
    this.handSize = handSize;
    // `cards`: the deck as card ids or card objects. Defaults to a random deck.
    this.deck = shuffle((cards ?? buildThemedDeck()).map(instantiate));
    this.hand = [];
    this.discard = [];
  }

  // ---- cards -------------------------------------------------------------

  drawCard() {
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

  /** Removes the card at `index` from the hand, discards it and refills the hand. */
  takeCard(index) {
    const [card] = this.hand.splice(index, 1);
    if (!card) return null;
    this.discard.push(card);
    this.fillHand();
    return card;
  }

  // ---- stats ---------------------------------------------------------------

  /**
   * Applies `amount` damage: block effects reduce it first, then shield absorbs
   * what is left, then HP takes the rest.
   */
  takeDamage(amount) {
    let remaining = Math.max(0, Math.round(amount));

    const blockAvailable = this.consumeEffects("block");
    const blocked = Math.min(blockAvailable, remaining);
    remaining -= blocked;

    const absorbed = Math.min(this.shield, remaining);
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

  /** Called at the start of this entity's turn: shield wears off. */
  decayShield() {
    this.shield = Math.floor(this.shield * SHIELD_RETAIN);
  }

  gainAura(amount = AURA_PER_ROUND) {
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

  /** Called at the start of each round: ticks damage-over-time effects. */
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

  /** Copy of the combat state (no deck), used by the AI to simulate moves. */
  cloneForSimulation() {
    const copy = Object.create(Object.getPrototypeOf(this));
    Object.assign(copy, this, {
      effects: this.effects.map((e) => ({ ...e })),
      hand: [...this.hand],
      deck: [],
      discard: [],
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
      effects: this.effects.map((e) => ({ ...e })),
      hand: [...this.hand],
      deckCount: this.deck.length,
      discardCount: this.discard.length,
    };
  }
}
