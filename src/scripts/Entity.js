import { shuffle } from "../functions";
import { bleedFor, canAscend, emptyBurst, mainElement, resonance, resonanceBonus, revertAscended, sealMet } from "./burst";
import { getCard } from "./cardPool";
import { buildThemedDeck } from "./deckRules";
import { AURA_PER_TURN, HAND_SIZE, MAX_AURA, MAX_HP, MAX_SHIELD, SHIELD_RETAIN, createContext, fireRelics, rulesFor, sumEffects } from "./rules";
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
   * options.ctx: the duel's shared context (battlefield, Field card, events).
   */
  constructor(name, { maxHP = MAX_HP, handSize = HAND_SIZE, cards, label, traits, hp, ctx } = {}) {
    this.name = name;
    this.label = label ?? name;
    this.ctx = ctx ?? createContext();
    this.traits = mergeTraits(traits);
    this.maxHP = Math.round(maxHP * (1 + this.traits.maxHpPct / 100)) + this.traits.maxHp;
    this.HP = Math.max(1, Math.min(this.maxHP, hp ?? this.maxHP));
    this.shield = 0;
    this.aura = 0;
    this.effects = [];
    this.stance = null; // element of the last card played
    this.turnsTaken = 0;
    this.turnPlays = []; // elements played this turn
    this.turnTypes = []; // and their types (Attack, Defend, …)
    this.swapped = false; // the once-a-turn card swap is used
    // On the board
    this.units = [];
    this.equipment = null;
    this.relics = [];
    this.traps = [];
    this.rally = 0;
    this.handSize = handSize;
    // `cards`: the deck as card ids or card objects. Defaults to a random deck.
    this.deck = shuffle((cards ?? buildThemedDeck()).map(instantiate));
    this.burst = emptyBurst(mainElement(this.deck)); // attuned to what the deck holds most of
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
    this.discard.push(revertAscended(card)); // an Ascendant card is Ascendant for one play
    return card;
  }

  /** Once a turn: discard the card at `index` and draw a new one. Returns the new card, or null. */
  swapCard(index) {
    if (this.swapped || !this.hand[index]) return null;
    const [old] = this.hand.splice(index, 1);
    const drawn = this.drawCard();
    this.discard.push(revertAscended(old)); // after the draw, so the same card can't come straight back
    this.swapped = true;
    return drawn ?? old;
  }

  /** Before the first turn: put these hand cards back, shuffle, and draw as many. */
  mulligan(indices) {
    const back = [...new Set(indices)].sort((a, b) => b - a).map((i) => revertAscended(this.hand.splice(i, 1)[0])).filter(Boolean);
    for (let i = 0; i < back.length; i++) this.drawCard();
    this.deck = shuffle([...this.deck, ...back]);
    return back.length;
  }

  // ---- turns -----------------------------------------------------------------

  get auraCap() {
    return Math.max(MAX_AURA, rulesFor(this).maxAura ?? 0);
  }

  /**
   * Start of this entity's turn: shield wears off (unless fortified or kept by
   * the battlefield or gear), thorns expire, aura recharges (+energize,
   * −root), burns tick, gear and relics act, the burst bleeds if hurt.
   * Returns { aura, dot, fortified, regen, bleed, gear } for the battle log.
   */
  startTurn() {
    const rules = rulesFor(this);
    const gear = this.equipment;
    // Shield wears off between turns — but not before the first one (starting shield from traits).
    const fortified = this.consumeEffects("fortify") > 0;
    if (!fortified && !rules.shieldKeep && !gear?.shieldKeep && this.turnsTaken > 0) this.decayShield();
    this.turnsTaken = (this.turnsTaken ?? 0) + 1;
    this.consumeEffects("thorns");
    const before = this.aura;
    const t = this.traits;
    const energy = AURA_PER_TURN + t.turnAura + (rules.turnAura ?? 0) + this.consumeEffects("energize") - this.consumeEffects("root");
    this.gainAura(Math.max(0, energy));
    const dot = this.tickEffects();
    // lasting traits renew every turn
    const regen = t.turnRegen && !this.isDefeated() ? this.heal(t.turnRegen) : 0;
    if (t.turnShield) this.addShield(t.turnShield);
    if (t.turnThorns) this.addEffect({ type: "thorns", value: t.turnThorns });
    if (t.turnBlock && this.sumEffects("block") < t.turnBlock) this.addEffect({ type: "block", value: t.turnBlock - this.sumEffects("block") });
    if (t.turnBuff && this.sumEffects("buff") < t.turnBuff) this.addEffect({ type: "buff", value: t.turnBuff - this.sumEffects("buff") });
    // gear that lasts a number of turns
    let gearShield = 0;
    if (gear?.turnShield) gearShield = this.addShield(gear.turnShield);
    if (gear?.turns && !gear.uses) gear.left -= 1; // it comes off at the end of its last turn
    const relicLines = [];
    fireRelics(this, "turnStart", relicLines);
    // A hurt side can't hold its burst for long.
    const bleed = rules.noBleed ? 0 : Math.min(this.burst.charge, bleedFor(this.HP, this.maxHP));
    if (bleed) this.burst = { ...this.burst, charge: this.burst.charge - bleed };
    this.turnPlays = [];
    this.turnTypes = [];
    this.swapped = false;
    this.rally = 0;
    return { aura: this.aura - before, dot, fortified, regen, bleed, gearShield, relicLines };
  }

  /** End of this entity's turn: relics act, then draw back up to the hand size (and any extra draws). */
  endTurn() {
    const lines = [];
    fireRelics(this, "turnEnd", lines);
    this.fillHand();
    const extra = (rulesFor(this).extraDraw ?? 0) + (this.equipment?.extraDraw ?? 0);
    for (let i = 0; i < extra; i++) this.drawCard();
    if (this.equipment?.turns && !this.equipment.uses && this.equipment.left <= 0) {
      lines.push(`${this.label}'s ${this.equipment.name} wears out.`);
      this.unequip();
    }
    return lines;
  }

  unequip() {
    if (this.equipment?.maxHp) {
      this.maxHP -= this.equipment.maxHp;
      this.HP = Math.min(this.HP, this.maxHP);
    }
    this.equipment = null;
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

    const dealt = Math.min(this.HP, remaining);
    this.HP = Math.max(0, this.HP - remaining);
    return { blocked, absorbed, dealt };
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

  /** Aura builds up to the cap (aura already past it — an Air burst — isn't lost). */
  gainAura(amount = AURA_PER_TURN) {
    this.aura = Math.max(this.aura, Math.min(this.auraCap, this.aura + amount));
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
    return this.effects.filter((e) => e.type === "damage-over-time").reduce((sum, e) => sum + e.value * e.remaining, 0);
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

  /**
   * Copy of the combat state (no deck, so draws do nothing), used by the AI to
   * simulate moves. `ctx`: the copied duel context both copies should share.
   * `hideTraps`: the AI can't see its opponent's traps.
   */
  cloneForSimulation({ ctx, hideTraps = false } = {}) {
    const copy = Object.create(Object.getPrototypeOf(this));
    Object.assign(copy, this, {
      ctx: ctx ?? cloneContext(this.ctx),
      effects: this.effects.map((e) => ({ ...e })),
      hand: [...this.hand],
      turnPlays: [...this.turnPlays],
      turnTypes: [...this.turnTypes],
      burst: { ...this.burst },
      units: this.units.map((u) => ({ ...u })),
      equipment: this.equipment && { ...this.equipment },
      relics: this.relics.map((r) => ({ ...r })),
      traps: hideTraps ? [] : this.traps.map((t) => ({ ...t })),
      deck: [],
      discard: [],
      foe: null, // set by whoever pairs the copies up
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
      auraCap: this.auraCap,
      stance: this.stance,
      turnPlays: [...this.turnPlays],
      swapped: this.swapped,
      effects: this.effects.map((e) => ({ ...e })),
      turnTypes: [...this.turnTypes],
      burst: { ...this.burst, sealed: sealMet(this), ready: canAscend(this), resonance: resonance(this), bonus: resonanceBonus(this) },
      units: this.units.map((u) => ({ ...u })),
      equipment: this.equipment && { ...this.equipment },
      relics: this.relics.map((r) => ({ ...r })),
      traps: this.traps.map((t) => ({ ...t })),
      hand: [...this.hand],
      deckCount: this.deck.length,
      discardCount: this.discard.length,
    };
  }
}

/** A copy of a duel context for simulations (events go nowhere). */
export function cloneContext(ctx) {
  return { ...ctx, field: ctx?.field && { ...ctx.field }, events: [] };
}
