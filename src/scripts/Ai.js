import Entity from "./Entity";
import { canAfford, resolveCard } from "./rules";

const WIN_SCORE = 1_000_000;

// Rough damage of a typical turn (card values are 8–24, about two cards a
// turn), used to judge how much a shield / block / debuff will matter.
const EXPECTED_ATTACK = 20;

/** Damage `entity` is protected from on the next hit, capped at what `attacker` will likely deal. */
function preventedDamage(entity, attacker) {
  const protection =
    entity.shield + entity.sumEffects("block") + attacker.sumEffects("debuff");
  const threat = EXPECTED_ATTACK + attacker.sumEffects("buff");
  return Math.min(protection, threat);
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
};

/**
 * Scores a position from `me`'s point of view. Higher is better.
 * Only uses information the AI can see (it never looks at the opponent's hand).
 */
export function evaluatePosition(me, them, style = DEFAULT_STYLE) {
  if (them.isDefeated() && !me.isDefeated()) return WIN_SCORE;
  if (me.isDefeated()) return -WIN_SCORE;

  const s = { ...DEFAULT_STYLE, ...style };
  // Each HP matters more when you are close to dying.
  const myHpWeight = (me.HP < me.maxHP * 0.35 ? 1.5 : 1) * s.safety;
  const theirHpWeight = (them.HP < them.maxHP * 0.35 ? 1.3 : 1) * s.damage;

  return (
    myHpWeight * me.HP -
    theirHpWeight * them.HP +
    // Protection is only worth what it will actually stop.
    s.protection * (preventedDamage(me, them) - preventedDamage(them, me)) +
    // Stored buffs are future damage, but not guaranteed to land.
    s.buff * (me.sumEffects("buff") - them.sumEffects("buff")) +
    s.dot * (Math.min(them.HP, them.pendingDotDamage()) - Math.min(me.HP, me.pendingDotDamage())) +
    s.aura * me.aura // unspent aura can power a bigger special later
  );
}

/**
 * Every order of cards `me` can afford this turn, each simulated to the end
 * and scored. Includes the empty plan (end the turn without playing).
 * Returns [{ uids, score }].
 */
export function enumeratePlans(me, them, style) {
  const plans = [];
  const visit = (self, foe, uids) => {
    plans.push({ uids, score: evaluatePosition(self, foe, style) });
    if (self.isDefeated() || foe.isDefeated()) return;
    self.hand.forEach((card, index) => {
      if (!canAfford(card, self)) return;
      const nextSelf = self.cloneForSimulation();
      const nextFoe = foe.cloneForSimulation();
      resolveCard(nextSelf.takeCard(index), nextSelf, nextFoe);
      visit(nextSelf, nextFoe, [...uids, card.uid]);
    });
  };
  visit(me.cloneForSimulation(), them.cloneForSimulation(), []);
  return plans;
}

export default class AI extends Entity {
  /**
   * options.randomChance: chance to play a random turn instead of the best one.
   * options.noise: random jitter added to each plan's score (sloppier play).
   * options.style: personality weights, see DEFAULT_STYLE.
   */
  constructor({ randomChance = 0, noise = 0.5, style, ...options } = {}) {
    super("AI", options);
    this.randomChance = randomChance;
    this.noise = noise;
    this.style = { ...DEFAULT_STYLE, ...style };
  }

  /**
   * Chooses the cards (by uid, in order) to play this turn against `opponent`.
   * beforeTurn: plan the *next* turn — simulates its start (aura, shield
   * decay, burns) first. Used to show the AI's intent during your turn.
   */
  planTurn(opponent, { beforeTurn = false } = {}) {
    const me = this.cloneForSimulation();
    if (beforeTurn) me.startTurn();

    if (Math.random() < (this.randomChance ?? 0)) return randomPlan(me);

    let best = null;
    for (const plan of enumeratePlans(me, opponent, this.style)) {
      // Jitter: tiny by default so ties vary; larger on easier difficulties.
      const score = plan.score + Math.random() * (this.noise ?? 0.5);
      if (!best || score > best.score) best = { ...plan, score };
    }
    return best ? best.uids : [];
  }
}

/** A sloppy turn: random affordable cards, sometimes stopping early. */
function randomPlan(me) {
  const self = me.cloneForSimulation();
  const uids = [];
  for (;;) {
    const options = self.hand.map((card, index) => ({ card, index })).filter(({ card }) => canAfford(card, self));
    if (!options.length || (uids.length && Math.random() < 0.3)) return uids;
    const { card, index } = options[Math.floor(Math.random() * options.length)];
    self.takeCard(index);
    self.spendAura(card.cost ?? 0);
    uids.push(card.uid);
  }
}
