import Player from "./Player";
import AI from "./Ai";
import { MAX_ROUNDS, canAfford, fatigueDamage, firstInRound, resolveCard } from "./rules";
import { getOpponent } from "./opponents";
import { modifierTraits } from "./traits";

const MAX_LOG_ENTRIES = 80;

/**
 * Owns the whole match: both combatants, turn order, rounds, winner and log.
 *
 * Round flow: start of round (fatigue) → first side's turn → second side's
 * turn → next round. The first side alternates: you go first in odd rounds,
 * the AI in even rounds (so each side sometimes gets two turns in a row).
 *
 * A turn: start (aura, shield decay, burns) → play any number of affordable
 * cards → end (draw back up to the hand size).
 *
 * The AI plans its next turn while you play yours and shows it as its
 * intent; it then plays exactly that plan, one card per aiStep().
 */
export default class GameEngine {
  /**
   * playerDeck: card ids (or card objects) for the player; random if omitted.
   * createAiDeck: () => card ids for the AI, called for every new match.
   * opponent: opponent id from opponents.js, or an opponent object (Rift
   *   foes); sets name, HP, play style and modifiers.
   * playerName: the player's display name in the battle log.
   * playerTraits: the player's lasting powers (Rift boons, see traits.js).
   * playerHP: the player's starting HP if not full (Rift runs).
   */
  constructor({ playerDeck, createAiDeck, opponent = "pip", playerName = "Player", playerTraits, playerHP } = {}) {
    this.playerDeck = playerDeck;
    this.playerName = playerName;
    this.createAiDeck = createAiDeck;
    this.opponent = typeof opponent === "string" ? getOpponent(opponent) : opponent;
    this.playerTraits = playerTraits;
    this.playerHP = playerHP;
    this.reset();
  }

  reset() {
    this.matchId = (this.matchId ?? 0) + 1;
    this.player = new Player({ cards: this.playerDeck, label: this.playerName, traits: this.playerTraits, hp: this.playerHP });
    this.ai = new AI({
      ...this.opponent.ai,
      label: this.opponent.name,
      maxHP: this.opponent.maxHP,
      traits: modifierTraits(this.opponent.modifiers),
      cards: this.createAiDeck ? this.createAiDeck() : undefined,
    });
    this.player.fillHand();
    this.ai.fillHand();

    this.round = 0;
    this.turn = "player";
    this.turnInRound = 0; // 0 = first turn of the round, 1 = second
    this.winner = null; // "Player" | "AI" | "draw" | null
    this.log = [];
    this.logId = 0;
    this.lastPlayed = { Player: null, AI: null };
    this.aiPlan = null; // uids the AI will play (its intent)

    this.addLog("system", "Let the clash begin!");
    this.startRound();
  }

  addLog(actor, text) {
    this.log.push({ id: this.logId++, round: this.round, actor, text });
    if (this.log.length > MAX_LOG_ENTRIES) this.log.shift();
  }

  entityFor(side) {
    return side === "player" ? this.player : this.ai;
  }

  get firstThisRound() {
    return firstInRound(this.round);
  }

  startRound() {
    this.round += 1;
    this.turnInRound = 0;

    const fatigue = fatigueDamage(this.round);
    if (fatigue > 0) {
      this.player.loseHP(fatigue);
      this.ai.loseHP(fatigue);
      this.addLog("system", `🌋 Fatigue! Both sides lose ${fatigue} HP.`);
    }
    if (this.checkWinner()) return;

    const first = this.firstThisRound;
    this.addLog("system", `Round ${this.round}: ${first === "player" ? this.player.label : this.ai.label} goes first.`);
    this.beginTurn(first);
  }

  beginTurn(side) {
    this.turn = side;
    const entity = this.entityFor(side);
    const { dot, regen } = entity.startTurn();
    if (dot > 0) this.addLog(entity.name, `☠️ ${entity.label} takes ${dot} damage over time.`);
    if (regen > 0) this.addLog(entity.name, `💚 ${entity.label} regenerates ${regen} HP.`);
    const foe = side === "player" ? this.ai : this.player;
    if (foe.traits.burnFoe > 0) {
      const lost = entity.loseHP(foe.traits.burnFoe);
      if (lost) this.addLog(foe.name, `🔥 ${foe.label}'s searing aura burns ${entity.label} for ${lost}.`);
    }
    if (this.checkWinner()) return;

    // You see what the AI will do on its next turn; the AI plans its own turn
    // lazily (in aiStep) unless it already committed to one.
    if (side === "player") this.aiPlan = this.ai.planTurn(this.player, { beforeTurn: true });
    else if (this.aiPlan && !this.planAffordable(this.aiPlan)) this.aiPlan = null;
  }

  /** Whether the AI can still pay for every card of `uids` (root can cut its aura). */
  planAffordable(uids) {
    const cost = uids.reduce((sum, uid) => sum + (this.ai.hand.find((c) => c.uid === uid)?.cost ?? Infinity), 0);
    return cost <= this.ai.aura;
  }

  endTurn() {
    const entity = this.entityFor(this.turn);
    entity.endTurn();
    if (this.turn === "ai") this.aiPlan = null;
    if (this.turnInRound === 0) {
      this.turnInRound = 1;
      this.beginTurn(this.turn === "player" ? "ai" : "player");
    } else {
      this.startRound();
    }
  }

  checkWinner() {
    if (this.winner) return this.winner;
    const playerDown = this.player.isDefeated();
    const aiDown = this.ai.isDefeated();

    if (playerDown && aiDown) this.winner = "draw";
    else if (playerDown) this.winner = "AI";
    else if (aiDown) this.winner = "Player";
    else if (this.round > MAX_ROUNDS) {
      // Time limit: the healthier side wins.
      if (this.player.HP === this.ai.HP) this.winner = "draw";
      else this.winner = this.player.HP > this.ai.HP ? "Player" : "AI";
      this.addLog("system", `⏱️ Round limit reached (${MAX_ROUNDS}).`);
    }

    if (this.winner) {
      this.addLog(
        "system",
        this.winner === "draw"
          ? "🤝 It's a draw!"
          : `🏆 ${this.winner === "AI" ? this.ai.label : this.player.label} wins the clash!`
      );
    }
    return this.winner;
  }

  play(attacker, defender, index) {
    const card = attacker.hand[index];
    if (!canAfford(card, attacker)) return false;
    attacker.takeCard(index);
    const { lines, synergies, resonance } = resolveCard(card, attacker, defender);
    this.lastPlayed[attacker.name] = { ...card, specialTriggered: synergies.length > 0 || resonance > 0, synergies };
    lines.forEach((line) => this.addLog(attacker.name, line));
    this.checkWinner();
    return true;
  }

  /** Player plays the card at `index` (if they can pay for it). The turn goes on until playerEndTurn(). */
  playerPlay(index) {
    if (this.winner || this.turn !== "player") return false;
    return this.play(this.player, this.ai, index);
  }

  /** Player ends their turn (with or without playing cards). Unspent aura carries over. */
  playerEndTurn() {
    if (this.winner || this.turn !== "player") return false;
    if (this.player.turnPlays.length === 0) this.addLog(this.player.name, `${this.player.label} passes.`);
    this.endTurn();
    return true;
  }

  /**
   * The AI takes one step of its turn: plays the next card of its plan, or
   * ends its turn when the plan is done. Returns false if it isn't its turn.
   */
  aiStep() {
    if (this.winner || this.turn !== "ai") return false;
    if (!this.aiPlan) this.aiPlan = this.ai.planTurn(this.player);

    while (this.aiPlan.length) {
      const uid = this.aiPlan.shift();
      const index = this.ai.hand.findIndex((c) => c.uid === uid);
      if (index >= 0 && this.play(this.ai, this.player, index)) return true;
    }
    if (this.ai.turnPlays.length === 0) this.addLog(this.ai.name, `${this.ai.label} passes.`);
    this.endTurn();
    return true;
  }

  /** Runs the AI's whole turn at once (tests, simulations). */
  aiPlay() {
    if (this.winner || this.turn !== "ai") return false;
    const round = this.round;
    const turnInRound = this.turnInRound;
    while (!this.winner && this.turn === "ai" && this.round === round && this.turnInRound === turnInRound) this.aiStep();
    return true;
  }

  /** The current player gives up; the AI wins. */
  forfeit() {
    if (this.winner) return false;
    this.player.HP = 0;
    this.addLog("system", `🏳️ ${this.player.label} forfeits.`);
    this.checkWinner();
    return true;
  }

  /**
   * The AI's intent: the cards it will play on its next (or current) turn,
   * and roughly how much damage that does to you as things stand now.
   */
  getIntent() {
    if (this.winner || !this.aiPlan) return null;
    const cards = this.aiPlan.map((uid) => this.ai.hand.find((c) => c.uid === uid)).filter(Boolean);
    const me = this.ai.cloneForSimulation();
    const you = this.player.cloneForSimulation();
    if (this.turn === "player") me.startTurn();
    const before = you.HP;
    for (const card of cards) {
      const index = me.hand.findIndex((c) => c.uid === card.uid);
      if (index < 0 || !canAfford(card, me)) continue;
      resolveCard(me.takeCard(index), me, you);
    }
    return { cards, damage: before - you.HP };
  }

  getState() {
    return {
      matchId: this.matchId,
      opponentId: this.opponent.id,
      round: this.round,
      turn: this.turn,
      turnInRound: this.turnInRound,
      firstThisRound: this.firstThisRound,
      winner: this.winner,
      player: this.player.getStats(),
      ai: this.ai.getStats(),
      intent: this.getIntent(),
      log: [...this.log],
      lastPlayed: { ...this.lastPlayed },
    };
  }
}
