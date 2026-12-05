import Player from "./Player";
import { reserveUids } from "./Entity";
import AI from "./Ai";
import { ARENAS } from "./arenas";
import { ascendCard, canAscend, isAscendable } from "./burst";
import { FATIGUE_START, MAX_ROUNDS, canAfford, checkLowHealth, createContext, fatigueDamage, resolveCard, rulesFor, unitsStrike } from "./rules";
import { getOpponent } from "./opponents";
import { moodFor, temperamentOf } from "./temperament";
import { modifierTraits } from "./traits";

const MAX_LOG_ENTRIES = 80;
// Bump when the snapshot's shape changes: older saved duels are then ignored.
export const SNAPSHOT_VERSION = 1;
// Engine fields a snapshot leaves out: rebuilt from the config (functions,
// opponent data) or saved separately (the two sides and their shared context).
const NOT_SNAPSHOTTED = new Set(["player", "ai", "ctx", "opponent", "playerDeck", "createAiDeck"]);
const MAX_EVENTS = 40;
export const MAX_STAKES = 4;

/**
 * Owns the whole match: both combatants, the battlefield, turn order, rounds,
 * winner, log and event feed.
 *
 * Round flow: start of round (fatigue, the Field card ages) → your turn → the
 * AI's turn → next round. Turns strictly alternate.
 *
 * A turn: start (aura, shield decay, burns, gear, relics) → play any number
 * of affordable cards, swap one card, ascend a card with a full meter → end
 * (units strike, relics, draw back up to the hand size).
 *
 * The AI plays like a person at a table: it thinks, picks a card up (now and
 * then a different one first), plays it, and so on — one aiStep() at a time.
 * Each step says how long to pause before the next (see useGame).
 */
export default class GameEngine {
  /**
   * playerDeck: card ids (or card objects) for the player; random if omitted.
   * createAiDeck: () => card ids for the AI, called for every new match.
   * opponent: opponent id from opponents.js, or an opponent object (Rift
   *   foes); sets name, HP, play style, temperament and modifiers.
   * playerName: the player's display name in the battle log.
   * playerTraits: the player's lasting powers (Rift boons, see traits.js).
   * playerHP: the player's starting HP if not full (Rift runs).
   * arena: the battlefield id (arenas.js), or null for plain ground.
   * stakes: whether either side may Clash (double the stakes).
   */
  constructor({ playerDeck, createAiDeck, opponent = "pip", playerName = "Player", playerTraits, playerHP, arena = null, stakes = false } = {}) {
    this.playerDeck = playerDeck;
    this.playerName = playerName;
    this.createAiDeck = createAiDeck;
    this.opponent = typeof opponent === "string" ? getOpponent(opponent) : opponent;
    this.playerTraits = playerTraits;
    this.playerHP = playerHP;
    this.arena = arena && ARENAS[arena] ? arena : null;
    this.stakesEnabled = stakes;
    this.reset();
  }

  reset() {
    this.matchId = (this.matchId ?? 0) + 1;
    this.ctx = createContext({ arena: this.arena, arenaRule: this.arena ? ARENAS[this.arena].rule : null });
    this.player = new Player({ cards: this.playerDeck, label: this.playerName, traits: this.playerTraits, hp: this.playerHP, ctx: this.ctx });
    this.ai = new AI({
      ...this.opponent.ai,
      temperament: temperamentOf(this.opponent),
      label: this.opponent.name,
      maxHP: this.opponent.maxHP,
      traits: modifierTraits(this.opponent.modifiers),
      cards: this.createAiDeck ? this.createAiDeck() : undefined,
      ctx: this.ctx,
    });
    this.player.foe = this.ai;
    this.ai.foe = this.player;
    this.player.fillHand();
    this.ai.fillHand();
    this.ai.mulligan(this.ai.mulliganChoice());

    this.round = 0;
    this.turn = "player";
    this.winner = null; // "Player" | "AI" | "draw" | null
    this.log = [];
    this.logId = 0;
    this.events = [];
    this.eventId = 0;
    this.lastPlayed = { Player: null, AI: null };
    this.table = { side: "player", cards: [] }; // cards played this turn; cleared when the turn ends
    this.canMulligan = true; // until the player's first action
    this.stakes = 1;
    this.clashed = { Player: false, AI: false };
    this.aiPlan = null; // the steps the AI means to take this turn (hidden)
    this.aiIntent = null; // what the AI is holding up right now
    this.aiStung = false; // took a big hit since its last turn
    this.ai.mood = "focused";

    this.addLog("system", this.arena ? `The clash begins at ${ARENAS[this.arena].name}. ${ARENAS[this.arena].text}` : "Let the clash begin!");
    this.startRound();
  }

  addLog(actor, text) {
    this.log.push({ id: this.logId++, round: this.round, actor, text });
    if (this.log.length > MAX_LOG_ENTRIES) this.log.shift();
  }

  /** Engine events for the battle screen's animations and the opponent's reactions. */
  emit(event) {
    this.ctx.events.push(event);
  }

  /** Moves new events from the shared context into the feed (with ids). */
  flushEvents() {
    for (const event of this.ctx.events.splice(0)) {
      this.events.push({ ...event, id: this.eventId++, round: this.round });
      if (event.type === "hit" && event.side === "AI" && event.amount >= 12) this.aiStung = true;
    }
    if (this.events.length > MAX_EVENTS) this.events.splice(0, this.events.length - MAX_EVENTS);
  }

  logLines(actor, lines) {
    for (const line of lines ?? []) if (line) this.addLog(actor, line);
  }

  entityFor(side) {
    return side === "player" ? this.player : this.ai;
  }

  get rules() {
    return rulesFor(this.player);
  }

  startRound() {
    this.round += 1;

    // The Field card ages; when it runs out the battlefield is itself again.
    const field = this.ctx.field;
    if (field && this.round > 1) {
      field.remaining -= 1;
      if (field.remaining <= 0) {
        this.ctx.field = null;
        this.addLog("system", `🌄 ${field.name} fades.`);
        this.emit({ type: "fieldFade", name: field.name });
      }
    }

    const fatigue = fatigueDamage(this.round, this.rules.fatigueStart ?? FATIGUE_START);
    if (fatigue > 0) {
      this.player.loseHP(fatigue);
      this.ai.loseHP(fatigue);
      this.addLog("system", `🌋 Fatigue! Both sides lose ${fatigue} HP.`);
    }
    if (this.checkWinner()) return;

    this.addLog("system", `Round ${this.round} begins.`);
    this.beginTurn("player");
  }

  beginTurn(side) {
    this.turn = side;
    this.table = { side, cards: [] };
    const entity = this.entityFor(side);
    const foe = side === "player" ? this.ai : this.player;
    const { dot, regen, gearShield, relicLines } = entity.startTurn();
    if (dot > 0) this.addLog(entity.name, `☠️ ${entity.label} takes ${dot} damage over time.`);
    if (regen > 0) this.addLog(entity.name, `💚 ${entity.label} regenerates ${regen} HP.`);
    if (gearShield > 0) this.addLog(entity.name, `🛡️ ${entity.equipment?.name ?? "Gear"}: +${gearShield} shield.`);
    this.logLines(entity.name, relicLines);
    if (foe.traits.burnFoe > 0) {
      const lost = entity.loseHP(foe.traits.burnFoe);
      if (lost) this.addLog(foe.name, `🔥 ${foe.label}'s searing aura burns ${entity.label} for ${lost}.`);
    }
    const field = this.ctx.field;
    if (field?.burnOpponent && field.owner !== entity.name) {
      const lost = entity.loseHP(field.burnOpponent);
      if (lost) this.addLog(field.owner, `🌋 ${field.name} chokes ${entity.label} for ${lost}.`);
    }
    const lines = [];
    checkLowHealth(entity, lines);
    this.logLines(entity.name, lines);

    if (side === "ai" && !this.checkWinner()) {
      this.updateMood();
      this.aiStung = false;
      this.aiMaybeClash();
    }
    this.flushEvents();
    this.checkWinner();
  }

  /** The AI's mood from where the duel stands; a change is an event (its face and lines follow). */
  updateMood() {
    const mood = moodFor({ me: this.ai, them: this.player, stung: this.aiStung, temperament: this.ai.temperament });
    if (mood !== this.ai.mood) {
      this.ai.mood = mood;
      this.emit({ type: "mood", side: "AI", mood });
    }
  }

  endTurn() {
    const side = this.turn;
    const entity = this.entityFor(side);
    const foe = side === "player" ? this.ai : this.player;
    const lines = [];
    unitsStrike(entity, foe, lines);
    this.logLines(entity.name, lines);
    this.logLines(entity.name, entity.endTurn());
    this.flushEvents();
    if (this.checkWinner()) return;
    this.canMulligan = false;
    if (side === "ai") {
      this.aiPlan = null;
      this.aiIntent = null;
      this.aiEndChecked = false;
    }
    if (side === "player") this.beginTurn("ai");
    else this.startRound();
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
      this.aiIntent = null;
      this.addLog(
        "system",
        this.winner === "draw" ? "🤝 It's a draw!" : `🏆 ${this.winner === "AI" ? this.ai.label : this.player.label} wins the clash!`
      );
    }
    return this.winner;
  }

  play(attacker, defender, index, target = null) {
    const card = attacker.hand[index];
    if (!canAfford(card, attacker)) return false;
    attacker.takeCard(index);
    const { lines, target: landed } = resolveCard(card, attacker, defender, { target });
    const played = { ...card, target: landed };
    this.lastPlayed[attacker.name] = played;
    this.table = { ...this.table, cards: [...this.table.cards, played] };
    this.logLines(attacker.name, lines);
    this.emit({ type: "play", side: attacker.name, uid: card.uid, id: card.id });
    this.flushEvents();
    this.checkWinner();
    return true;
  }

  /** `entity` ascends its hand card `uid` — only with a full meter. */
  ascend(entity, foe, uid) {
    const done = ascendCard(entity, uid);
    if (!done) return false;
    this.logLines(entity.name, done.lines);
    this.emit({ type: "ascend", side: entity.name, element: done.element, name: done.card.name, uid, mult: done.mult });
    this.flushEvents();
    return true;
  }

  swap(entity, index) {
    const old = entity.hand[index];
    if (!old || !entity.swapCard(index)) return false;
    this.addLog(entity.name, `🔄 ${entity.label} swaps a card.`);
    this.emit({ type: "swap", side: entity.name, uid: old.uid });
    this.flushEvents();
    return true;
  }

  /** Doubles the stakes (each side once, up to MAX_STAKES). */
  clash(side) {
    const entity = this.entityFor(side);
    if (!this.stakesEnabled || this.winner || this.clashed[entity.name] || this.stakes >= MAX_STAKES) return false;
    this.clashed[entity.name] = true;
    this.stakes *= 2;
    this.addLog(entity.name, `⚔️ ${entity.label} calls Clash! The stakes are now ×${this.stakes}.`);
    this.emit({ type: "clash", side: entity.name, stakes: this.stakes });
    this.flushEvents();
    return true;
  }

  // ---- the player ----------------------------------------------------------------

  playerCanAct() {
    return !this.winner && this.turn === "player";
  }

  /** Player plays the card at `index` (if they can pay for it), aimed at `target` (an enemy unit's uid, or null). */
  playerPlay(index, { target = null } = {}) {
    if (!this.playerCanAct()) return false;
    const ok = this.play(this.player, this.ai, index, target);
    if (ok) this.canMulligan = false;
    return ok;
  }

  /** Ascend the hand card `uid` (full meter). */
  playerAscend(uid) {
    if (!this.playerCanAct()) return false;
    const ok = this.ascend(this.player, this.ai, uid);
    if (ok) {
      this.canMulligan = false;
      this.aiStung = true; // an Ascendant card in the foe's hand rattles anyone
    }
    return ok;
  }

  /** Once a turn: discard the card at `index` and draw another. */
  playerSwap(index) {
    if (!this.playerCanAct()) return false;
    const ok = this.swap(this.player, index);
    if (ok) this.canMulligan = false;
    return ok;
  }

  /** Before the first move: redraw the cards at `indices`. */
  playerMulligan(indices) {
    if (!this.playerCanAct() || !this.canMulligan) return false;
    this.canMulligan = false;
    const n = this.player.mulligan(indices);
    if (n) this.addLog(this.player.name, `🔄 ${this.player.label} redraws ${n} card${n > 1 ? "s" : ""}.`);
    return true;
  }

  playerClash() {
    if (!this.playerCanAct()) return false;
    return this.clash("player");
  }

  /** Player ends their turn (with or without playing cards). Unspent aura carries over. */
  playerEndTurn() {
    if (!this.playerCanAct()) return false;
    if (this.player.turnPlays.length === 0) this.addLog(this.player.name, `${this.player.label} passes.`);
    this.endTurn();
    return true;
  }

  // ---- the AI ---------------------------------------------------------------------

  /** The AI raises the stakes when it likes its chances (how much it needs to like them: its boldness). */
  aiMaybeClash() {
    if (!this.stakesEnabled || this.clashed.AI || this.stakes >= MAX_STAKES || this.round < 2) return;
    const lead = this.ai.HP / this.ai.maxHP - this.player.HP / this.player.maxHP;
    const nerve = this.ai.temperament.boldness;
    const answer = this.clashed.Player && this.ai.mood !== "nervous" && this.ai.mood !== "desperate" ? 0.15 : 0;
    if (lead > 0.45 - nerve * 0.4 - answer && Math.random() < 0.4 + nerve * 0.5) this.clash("ai");
  }

  /**
   * The AI takes one small step of its turn. Returns what to wait for before
   * the next step — "think" (deciding), "consider" (holding a card up), "act"
   * (just played) — or null when its turn is over (or it isn't its turn).
   */
  aiStep() {
    if (this.winner || this.turn !== "ai") return null;

    // Holding something up: maybe change its mind, otherwise do it.
    if (this.aiIntent) {
      const intent = this.aiIntent;
      if (intent.decoy) {
        this.aiIntent = { step: intent.step, uid: intent.step.uid };
        return "consider";
      }
      this.aiIntent = null;
      return this.aiAct(intent.step);
    }

    if (!this.aiPlan) this.aiPlan = this.ai.planTurn(this.player);
    // Skip steps that can't happen any more (a card was lost, aura was drained).
    while (this.aiPlan.length && !this.aiStepPossible(this.aiPlan[0])) this.aiPlan.shift();
    if (!this.aiPlan.length) {
      // Last look before ending the turn: ascend now rather than sit on a full meter?
      if (!this.aiEndChecked && canAscend(this.ai)) {
        this.aiEndChecked = true;
        if (this.ai.ascendBeforeEnd(this.player)) {
          const uid = this.ai.pickAscension(this.player);
          this.aiIntent = { step: { kind: "ascend", uid }, uid };
          return "consider";
        }
      }
      if (this.ai.turnPlays.length === 0) this.addLog(this.ai.name, `${this.ai.label} passes.`);
      this.endTurn();
      return null;
    }
    const step = this.aiPlan.shift();
    // Now and then, a person picks up one card, looks at it, and plays another.
    const others = this.ai.hand.filter((c) => c.uid !== step.uid);
    if (step.kind === "card" && others.length && Math.random() < this.ai.temperament.hesitate) {
      this.aiIntent = { step, uid: others[Math.floor(Math.random() * others.length)].uid, decoy: true };
    } else {
      this.aiIntent = { step, uid: step.uid ?? null };
    }
    return "consider";
  }

  aiStepPossible(step) {
    if (step.kind === "ascend") {
      const card = this.ai.hand.find((c) => c.uid === step.uid);
      return canAscend(this.ai) && isAscendable(card);
    }
    const card = this.ai.hand.find((c) => c.uid === step.uid);
    if (step.kind === "swap") return Boolean(card) && !this.ai.swapped;
    return Boolean(card) && canAfford(card, this.ai);
  }

  aiAct(step) {
    if (step.kind === "ascend") {
      this.ascend(this.ai, this.player, step.uid);
      this.aiPlan = null; // the hand changed: think again (now with an Ascendant card)
      return this.winner ? null : "think";
    }
    if (step.kind === "swap") {
      this.swap(this.ai, this.ai.hand.findIndex((c) => c.uid === step.uid));
      this.aiPlan = null;
      return "think";
    }
    const index = this.ai.hand.findIndex((c) => c.uid === step.uid);
    if (index >= 0) this.play(this.ai, this.player, index, step.target ?? null);
    // The meter just filled: think again — ascend now, or hold it?
    if (canAscend(this.ai)) this.aiPlan = null;
    return this.winner ? null : "act";
  }

  /** Runs the AI's whole turn at once (tests, simulations). */
  aiPlay() {
    if (this.winner || this.turn !== "ai") return false;
    for (let guard = 0; !this.winner && this.turn === "ai" && guard < 200; guard++) this.aiStep();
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

  // ---- saving and resuming (a duel survives a page refresh: see savedMatch.js) ----

  /** The whole match as plain JSON data. */
  toSnapshot() {
    const engine = {};
    for (const [k, v] of Object.entries(this)) if (!NOT_SNAPSHOTTED.has(k)) engine[k] = v;
    const side = ({ foe, ctx, ...rest }) => rest; // the pairing and the shared context are rebuilt on restore
    return JSON.parse(JSON.stringify({ version: SNAPSHOT_VERSION, engine, ctx: { ...this.ctx, events: [] }, player: side(this.player), ai: side(this.ai) }));
  }

  /**
   * Rebuilds a match from toSnapshot() data. `config` is the one the match
   * was started with (decks, opponent) — needed for rematches. Returns null if
   * the snapshot is missing or from another version.
   */
  static fromSnapshot(snapshot, config = {}) {
    if (!snapshot || snapshot.version !== SNAPSHOT_VERSION || !snapshot.engine || !snapshot.player || !snapshot.ai) return null;
    const engine = Object.create(GameEngine.prototype);
    engine.playerDeck = config.playerDeck;
    engine.createAiDeck = config.createAiDeck;
    engine.opponent = typeof config.opponent === "string" ? getOpponent(config.opponent) : config.opponent ?? getOpponent("pip");
    Object.assign(engine, snapshot.engine);
    engine.ctx = { ...snapshot.ctx, events: [] };
    engine.player = Object.assign(Object.create(Player.prototype), snapshot.player, { ctx: engine.ctx });
    engine.ai = Object.assign(Object.create(AI.prototype), snapshot.ai, { ctx: engine.ctx });
    engine.player.foe = engine.ai;
    engine.ai.foe = engine.player;
    // Cards copied from now on (draws don't copy, but a rematch does) must not reuse a uid in play.
    const uids = [...JSON.stringify(snapshot).matchAll(/"uid":(d+)/g)].map((m) => Number(m[1]));
    reserveUids(Math.max(0, ...uids));
    return engine;
  }

  getState() {
    const ai = this.ai.getStats();
    // The AI's traps are face down: you know how many, not which.
    ai.traps = ai.traps.map((t) => ({ uid: t.uid, hidden: true }));
    return {
      matchId: this.matchId,
      opponentId: this.opponent.id,
      round: this.round,
      turn: this.turn,
      winner: this.winner,
      player: this.player.getStats(),
      ai,
      aiMood: this.ai.mood,
      aiIntent: this.aiIntent ? { uid: this.aiIntent.uid ?? null, kind: this.aiIntent.step.kind } : null,
      arena: this.arena,
      field: this.ctx.field && { ...this.ctx.field },
      rules: this.rules,
      stakes: this.stakes,
      stakesEnabled: this.stakesEnabled,
      clashed: { ...this.clashed },
      canMulligan: this.canMulligan && this.turn === "player" && this.round === 1 && !this.winner,
      events: [...this.events],
      log: [...this.log],
      lastPlayed: { ...this.lastPlayed },
      table: { side: this.table.side, cards: [...this.table.cards] },
    };
  }
}
