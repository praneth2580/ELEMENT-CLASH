import { ASCENSIONS, ascendPower, ascendables, ascendedVersion, burstElement, canAscend, feedsBurst, isPrimed, resonance, sealMet } from "./burst";
import Entity, { cloneContext } from "./Entity";
import { AURA_PER_TURN, canAfford, cardCost, guards, previewAttackDamage, resolveCard } from "./rules";
import { moodNoise, moodStyle, temperamentOf } from "./temperament";

const WIN_SCORE = 1_000_000;

// Rough damage of a typical turn (card values are 8–26, about two cards a
// turn), used to judge how much a shield / block / debuff will matter.
const EXPECTED_ATTACK = 20;

// Planning tries every order of the hand; with a big hand (an Air burst, extra
// draws) that explodes, so it stops after this many positions.
const MAX_PLAN_NODES = 3000;

/** Damage `entity` is protected from on the next hit, capped at what `attacker` will likely deal. */
function preventedDamage(entity, attacker) {
  const protection = entity.shield + entity.sumEffects("block") + attacker.sumEffects("debuff");
  const threat = EXPECTED_ATTACK + attacker.sumEffects("buff");
  return Math.min(protection, threat);
}

/** What a side's board is worth: units, gear, relics and its own (known) traps. */
function boardValue(side, { countTraps = true } = {}) {
  let v = 0;
  for (const u of side.units ?? []) v += u.attack * 1.6 + u.health * 0.45 + u.endHeal * 1.5 + u.burn * 1.5 + (u.guard ? 4 : 0);
  const g = side.equipment;
  if (g) v += ((g.attackBonus ?? 0) * 0.8 + (g.turnShield ?? 0) * 0.6 + (g.extraDraw ?? 0) * 3 + (g.shieldKeep ? 3 : 0)) * Math.max(1, g.left ?? 1);
  v += (side.relics ?? []).reduce((sum, r) => sum + 3 * (r.left ?? 1), 0);
  if (countTraps) v += (side.traps ?? []).length * 7;
  return v;
}

/**
 * How much the AI cares about each part of a position. Personalities tweak
 * these (see opponents.js): an aggressive AI raises `damage`, a cautious one
 * raises `safety` and `protection`, a trickster raises `dot` and lowers `aura`.
 */
export const DEFAULT_STYLE = {
  damage: 1, // weight on the opponent's HP
  safety: 1, // weight on its own HP
  protection: 0.6, // shield / block / debuffs that will stop the next hit
  buff: 0.5, // stored buffs (future damage)
  dot: 0.9, // pending damage over time
  aura: 0.5, // unspent aura
  board: 1, // units, gear, relics, traps
  burst: 0.12, // each point of burst charge
};

/**
 * Scores a position from `me`'s point of view. Higher is better.
 * Only uses information the AI can see (it never looks at the opponent's hand or traps).
 */
export function evaluatePosition(me, them, style = DEFAULT_STYLE) {
  if (them.isDefeated() && !me.isDefeated()) return WIN_SCORE;
  if (me.isDefeated()) return -WIN_SCORE;

  const s = { ...DEFAULT_STYLE, ...style };
  // Each HP matters more when you are close to dying.
  const myHpWeight = (me.HP < me.maxHP * 0.35 ? 1.5 : 1) * s.safety;
  const theirHpWeight = (them.HP < them.maxHP * 0.35 ? 1.3 : 1) * s.damage;
  const charge = me.burst?.charge ?? 0;
  // A primed burst is worth more once its seal is met (and more again with resonance),
  // so the AI plans turns that open the seal: breaking shields, building one, …
  const primed = isPrimed(me.burst) ? (sealMet(me, them) ? 10 + 3 * resonance(me) : 4) : 0;

  return (
    myHpWeight * me.HP -
    theirHpWeight * them.HP +
    // Protection is only worth what it will actually stop.
    s.protection * (preventedDamage(me, them) - preventedDamage(them, me)) +
    // Stored buffs are future damage, but not guaranteed to land.
    s.buff * (me.sumEffects("buff") - them.sumEffects("buff")) +
    s.dot * (Math.min(them.HP, them.pendingDotDamage()) - Math.min(me.HP, me.pendingDotDamage())) +
    s.aura * Math.min(me.aura, 6) + // unspent aura can power a bigger turn later
    s.board * (boardValue(me) - boardValue(them, { countTraps: false })) +
    s.burst * (charge + primed * 8.33)
  );
}

/**
 * Where `me` aims an attack card: a unit it can finish off that's worth
 * killing, otherwise the hero. (A Guard gets in the way regardless.)
 */
export function chooseTarget(card, me, them) {
  if (card.type !== "Attack" || !(them.units ?? []).length) return null;
  if (guards(them).length) return guards(them)[0].uid;
  let best = null;
  for (const unit of them.units) {
    const dmg = previewAttackDamage(card, me, them, unit.uid);
    const worth = unit.attack * 2 + unit.endHeal * 2 + unit.burn * 2;
    if (dmg >= unit.health && worth >= 6 && (!best || worth > best.worth)) best = { uid: unit.uid, worth };
  }
  return best?.uid ?? null;
}

/** Copies of both sides sharing one copied duel context (the opponent's traps hidden). */
export function simulate(me, them) {
  const ctx = cloneContext(me.ctx);
  const self = me.cloneForSimulation({ ctx });
  const foe = them.cloneForSimulation({ ctx, hideTraps: true });
  self.foe = foe;
  foe.foe = self;
  return [self, foe];
}

/**
 * Every order of cards `me` can afford this turn, each simulated to the end
 * and scored. Includes the empty plan (end the turn without playing).
 * Returns [{ steps: [{ uid, target }], score }].
 */
export function enumeratePlans(me, them, style) {
  const plans = [];
  let nodes = 0;
  const visit = (self, foe, steps) => {
    nodes += 1;
    plans.push({ steps, score: evaluatePosition(self, foe, style) });
    if (self.isDefeated() || foe.isDefeated() || nodes > MAX_PLAN_NODES) return;
    const tried = new Set();
    self.hand.forEach((card, index) => {
      // Two copies of a card lead to the same positions (upgraded copies differ in value or cost).
      const key = card.id ? `${card.id}:${card.value}:${card.cost}` : card.uid;
      if (!canAfford(card, self) || tried.has(key)) return;
      tried.add(key);
      const [nextSelf, nextFoe] = simulate(self, foe);
      const target = chooseTarget(card, nextSelf, nextFoe);
      resolveCard(nextSelf.takeCard(index), nextSelf, nextFoe, { target });
      visit(nextSelf, nextFoe, [...steps, { uid: card.uid, target }]);
    });
  };
  const [self, foe] = simulate(me, them);
  visit(self, foe, []);
  return plans;
}

/**
 * Which hand card `me` should ascend: the one whose Ascendant form, played
 * now, leaves the best position (one it can't afford yet only if none can be
 * played now). Returns its uid, or null.
 */
export function chooseAscension(me, them, style = DEFAULT_STYLE) {
  let best = null;
  for (const card of ascendables(me)) {
    let score;
    if (canAfford(card, me)) {
      const [self, foe] = simulate(me, them);
      const index = self.hand.findIndex((c) => c.uid === card.uid);
      const ascended = ascendedVersion(card, ascendPower(me, card));
      self.hand[index] = ascended;
      resolveCard(self.takeCard(index), self, foe, { target: chooseTarget(ascended, self, foe) });
      score = evaluatePosition(self, foe, style);
    } else score = -WIN_SCORE + (card.value ?? 0);
    if (!best || score > best.score) best = { uid: card.uid, score };
  }
  return best?.uid ?? null;
}

export default class AI extends Entity {
  /**
   * options.randomChance: chance to play a random turn instead of the best one.
   * options.noise: random jitter added to each plan's score (sloppier play).
   * options.style: personality weights, see DEFAULT_STYLE.
   * options.temperament: how it behaves at the table (temperament.js).
   */
  constructor({ randomChance = 0, noise = 0.5, style, temperament, ...options } = {}) {
    super("AI", options);
    this.randomChance = randomChance;
    this.noise = noise;
    this.style = { ...DEFAULT_STYLE, ...style };
    this.temperament = temperament ?? temperamentOf(null);
    this.mood = "focused";
  }

  /** Style and sloppiness in the current mood. */
  currentStyle() {
    return moodStyle(this.style, this.mood, this.temperament);
  }

  /**
   * Chooses what to do this turn against `opponent`: a list of steps, each
   * { kind: "card", uid, target } or { kind: "ascend", uid } or { kind: "swap", uid }.
   * An ascension or a swap changes the hand, so the plan ends there and is
   * made again afterwards.
   */
  planTurn(opponent) {
    if (this.shouldAscend(opponent)) return [{ kind: "ascend", uid: this.pickAscension(opponent) }];
    const swap = this.swapChoice();
    if (swap) return [{ kind: "swap", uid: swap.uid }];

    const me = this.cloneForSimulation();
    if (Math.random() < (this.randomChance ?? 0)) return randomPlan(me, opponent);

    const style = this.currentStyle();
    const noise = (this.noise ?? 0.5) + moodNoise(this.mood, this.temperament);
    let best = null;
    for (const plan of enumeratePlans(this, opponent, style)) {
      // Jitter: tiny by default so ties vary; larger on easier difficulties and in a bad mood.
      const score = plan.score + Math.random() * noise;
      if (!best || score > best.score) best = { ...plan, score };
    }
    return (best?.steps ?? []).map((s) => ({ kind: "card", ...s }));
  }

  /** Which card to ascend (see chooseAscension). */
  pickAscension(opponent) {
    return chooseAscension(this, opponent, this.currentStyle());
  }

  /**
   * Whether to ascend a card now (primed, sealed, a card of its element in
   * hand), by temperament. Patient ones first play the attuned cards they can,
   * for resonance; proud and cold ones wait until it decides the duel.
   */
  shouldAscend(opponent) {
    if (!canAscend(this, opponent)) return false;
    const hurt = this.HP < this.maxHP * 0.75; // the meter is bleeding
    const foeLow = opponent.HP < opponent.maxHP * 0.35;
    const stuck = !this.hand.some((c) => canAfford(c, this));
    const moreResonance =
      resonance(this) < 3 && this.hand.filter((c) => feedsBurst(this.burst, c) && canAfford(c, this)).length > 1; // keep one to ascend
    switch (this.temperament.burst) {
      case "asap":
        return true;
      case "patient":
        return hurt || foeLow || stuck || !moreResonance;
      case "finisher": {
        if (this.HP < this.maxHP * 0.5 || stuck) return true;
        const uid = this.pickAscension(opponent);
        const card = this.hand.find((c) => c.uid === uid);
        if (!card || !canAfford(card, this)) return false;
        const [self, foe] = simulate(this, opponent);
        const index = self.hand.findIndex((c) => c.uid === uid);
        const ascended = ascendedVersion(card, ascendPower(this, card));
        self.hand[index] = ascended;
        resolveCard(self.takeCard(index), self, foe, { target: chooseTarget(ascended, self, foe) });
        return foe.isDefeated() || foe.HP < foe.maxHP * 0.25;
      }
      case "surprise":
        return hurt || Math.random() < 0.5;
      default:
        return true;
    }
  }

  /**
   * Its turn is about to end with a sealed meter. A seal that comes from this
   * turn's plays (Flow, Gust) is lost by waiting, so it ascends now (the card
   * stays Ascendant in hand); a lasting one a finisher may keep — unless the
   * meter is bleeding.
   */
  ascendBeforeEnd(opponent) {
    if (!canAscend(this, opponent)) return false;
    if (this.temperament.burst !== "finisher") return true;
    return Boolean(ASCENSIONS[burstElement(this.burst)].seal.turnLocked) || this.HP < this.maxHP * 0.75;
  }

  /** A card to swap away when nothing in hand is playable: the priciest one. */
  swapChoice() {
    if (this.swapped || !this.hand.length || this.hand.some((c) => canAfford(c, this))) return null;
    return [...this.hand].sort((a, b) => cardCost(b, this) - cardCost(a, this))[0];
  }

  /** Opening hand: send back expensive cards if there are too many of them. */
  mulliganChoice() {
    const heavy = this.hand.map((c, i) => ({ c, i })).filter(({ c }) => (c.cost ?? 0) > AURA_PER_TURN - 1);
    return heavy.length > 1 ? heavy.slice(1).map(({ i }) => i) : [];
  }
}

/** A sloppy turn: random affordable cards, sometimes stopping early. */
function randomPlan(me, opponent) {
  const self = me.cloneForSimulation();
  const steps = [];
  for (;;) {
    const options = self.hand.map((card, index) => ({ card, index })).filter(({ card }) => canAfford(card, self));
    if (!options.length || (steps.length && Math.random() < 0.3)) return steps;
    const { card, index } = options[Math.floor(Math.random() * options.length)];
    self.takeCard(index);
    self.spendAura(cardCost(card, self));
    self.turnPlays = [...self.turnPlays, card.element];
    self.turnTypes = [...(self.turnTypes ?? []), card.type];
    steps.push({ kind: "card", uid: card.uid, target: chooseTarget(card, self, opponent) });
  }
}
