import Player from "./Player";
import AI from "./Ai";
import { AURA_PER_ROUND, MAX_ROUNDS, fatigueDamage, resolveCard } from "./rules";
import { getOpponent } from "./opponents";

const MAX_LOG_ENTRIES = 60;

/**
 * Owns the whole match: both combatants, turn order, rounds, winner and log.
 * Round flow: start of round (aura recharge + damage-over-time ticks)
 * → Player turn → AI turn → next round.
 */
export default class GameEngine {
  /**
   * playerDeck: card ids (or card objects) for the player; random if omitted.
   * createAiDeck: () => card ids for the AI, called for every new match.
   * opponent: opponent id from opponents.js (sets name, HP and play style).
   * playerName: the player's display name in the battle log.
   */
  constructor({ playerDeck, createAiDeck, opponent = "pip", playerName = "Player" } = {}) {
    this.playerDeck = playerDeck;
    this.playerName = playerName;
    this.createAiDeck = createAiDeck;
    this.opponent = getOpponent(opponent);
    this.reset();
  }

  reset() {
    this.matchId = (this.matchId ?? 0) + 1;
    this.player = new Player({ cards: this.playerDeck, label: this.playerName });
    this.ai = new AI({
      ...this.opponent.ai,
      label: this.opponent.name,
      maxHP: this.opponent.maxHP,
      cards: this.createAiDeck ? this.createAiDeck() : undefined,
    });
    this.player.fillHand();
    this.ai.fillHand();

    this.round = 0;
    this.turn = "player";
    this.winner = null; // "Player" | "AI" | "draw" | null
    this.log = [];
    this.logId = 0;
    this.lastPlayed = { Player: null, AI: null };

    this.addLog("system", "Let the clash begin!");
    this.startRound();
  }

  addLog(actor, text) {
    this.log.push({ id: this.logId++, round: this.round, actor, text });
    if (this.log.length > MAX_LOG_ENTRIES) this.log.shift();
  }

  startRound() {
    this.round += 1;
    this.turn = "player";

    for (const entity of [this.player, this.ai]) {
      entity.gainAura(AURA_PER_ROUND);
      const dot = entity.tickEffects();
      if (dot > 0) this.addLog(entity.name, `☠️ ${entity.label} takes ${dot} damage over time.`);
    }

    const fatigue = fatigueDamage(this.round);
    if (fatigue > 0) {
      this.player.loseHP(fatigue);
      this.ai.loseHP(fatigue);
      this.addLog("system", `🌋 Fatigue! Both sides lose ${fatigue} HP.`);
    }

    this.checkWinner();
  }

  checkWinner() {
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
    attacker.decayShield();
    const card = attacker.takeCard(index);
    if (!card) return false;
    const { lines, specialTriggered } = resolveCard(card, attacker, defender);
    this.lastPlayed[attacker.name] = { ...card, specialTriggered };
    lines.forEach((line) => this.addLog(attacker.name, line));
    this.checkWinner();
    return true;
  }

  /** Player plays the card at `index` in their hand. Returns false if not allowed. */
  playerPlay(index) {
    if (this.winner || this.turn !== "player") return false;
    if (!this.play(this.player, this.ai, index)) return false;
    if (!this.winner) this.turn = "ai";
    return true;
  }

  /**
   * Player passes the turn without playing a card (keeps their hand). The
   * turn still starts, so shield decays as usual — skipping can't be used to
   * hoard shield. Useful to hold a card back instead of spending aura on its
   * special. Returns false if not allowed.
   */
  playerSkip() {
    if (this.winner || this.turn !== "player") return false;
    this.player.decayShield();
    this.addLog(this.player.name, `${this.player.label} skips the turn.`);
    this.turn = "ai";
    return true;
  }

  /** AI chooses and plays a card, then the next round starts. */
  aiPlay() {
    if (this.winner || this.turn !== "ai") return false;
    const index = this.ai.chooseCard(this.player);
    this.play(this.ai, this.player, index);
    if (!this.winner) this.startRound();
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

  getState() {
    return {
      matchId: this.matchId,
      opponentId: this.opponent.id,
      round: this.round,
      turn: this.turn,
      winner: this.winner,
      player: this.player.getStats(),
      ai: this.ai.getStats(),
      log: [...this.log],
      lastPlayed: { ...this.lastPlayed },
    };
  }
}
