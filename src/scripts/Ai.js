import Entity from "./Entity";
import { resolveCard } from "./rules";

const WIN_SCORE = 1_000_000;

// Rough size of a typical attack (card values are 10–30), used to judge how
// much of a shield / block / debuff will actually matter next turn.
const EXPECTED_ATTACK = 22;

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

export default class AI extends Entity {
  /**
   * options.randomChance: chance to play a random card instead of the best one.
   * options.noise: random jitter added to each card's score (sloppier play).
   * options.style: personality weights, see DEFAULT_STYLE.
   */
  constructor({ randomChance = 0, noise = 0.5, style, ...options } = {}) {
    super("AI", options);
    this.randomChance = randomChance;
    this.noise = noise;
    this.style = { ...DEFAULT_STYLE, ...style };
  }

  /** Simulates every card in hand and scores the resulting position. */
  evaluateHand(opponent) {
    return this.hand.map((card, index) => {
      const me = this.cloneForSimulation();
      const them = opponent.cloneForSimulation();
      resolveCard(card, me, them);
      return { index, card, score: evaluatePosition(me, them, this.style) };
    });
  }

  /** Index of the card the AI wants to play. */
  chooseCard(opponent) {
    if (this.hand.length && Math.random() < (this.randomChance ?? 0)) {
      return Math.floor(Math.random() * this.hand.length);
    }
    let best = null;
    for (const option of this.evaluateHand(opponent)) {
      // Jitter: tiny by default so ties vary; larger on easier difficulties.
      const score = option.score + Math.random() * (this.noise ?? 0.5);
      if (!best || score > best.score) best = { ...option, score };
    }
    return best ? best.index : -1;
  }
}
