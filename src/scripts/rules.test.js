import {
  AURA_PER_TURN,
  RESONANCE_BONUS,
  canAfford,
  elementMultiplier,
  fatigueDamage,
  pendingSynergies,
  previewAttackDamage,
  resolveCard,
  MAX_AURA,
  MAX_SHIELD,
} from "./rules";
import Entity from "./Entity";
import AI, { enumeratePlans } from "./Ai";
import GameEngine from "./GameEngine";

const card = (overrides = {}) => ({
  name: "Test Card",
  element: "Fire",
  type: "Attack",
  value: 20,
  cost: 3,
  rarity: "Common",
  special: undefined,
  ...overrides,
});

const fighter = (name = "Tester", cards = [card()]) => new Entity(name, { cards });

describe("elemental advantage", () => {
  test("Fire > Air > Earth > Water > Fire", () => {
    expect(elementMultiplier("Fire", "Air")).toBe(1.5);
    expect(elementMultiplier("Air", "Earth")).toBe(1.5);
    expect(elementMultiplier("Earth", "Water")).toBe(1.5);
    expect(elementMultiplier("Water", "Fire")).toBe(1.5);
    expect(elementMultiplier("Air", "Fire")).toBe(0.5);
    expect(elementMultiplier("Fire", "Earth")).toBe(1);
    expect(elementMultiplier("Fire", null)).toBe(1);
  });

  test("attacks are boosted against the defender's stance", () => {
    const a = fighter("A");
    const d = fighter("D");
    d.stance = "Air";
    resolveCard(card({ element: "Fire", value: 20 }), a, d);
    expect(d.HP).toBe(70);
    expect(a.stance).toBe("Fire");
  });
});

describe("damage, shield and block", () => {
  test("block reduces damage first, then shield absorbs, then HP", () => {
    const e = fighter();
    e.addEffect({ type: "block", value: 5 });
    e.addShield(10);
    expect(e.takeDamage(30)).toEqual({ blocked: 5, absorbed: 10, dealt: 15 });
    expect(e.HP).toBe(85);
    expect(e.shield).toBe(0);
    expect(e.effects).toHaveLength(0);
  });

  test("leftover shield never adds damage", () => {
    const e = fighter();
    e.addShield(25);
    e.takeDamage(10);
    expect(e.HP).toBe(100);
    expect(e.shield).toBe(15);
  });

  test("Defend cards raise shield (capped)", () => {
    const a = fighter("A");
    resolveCard(card({ type: "Defend", value: 30 }), a, fighter("D"));
    resolveCard(card({ type: "Defend", value: 30 }), a, fighter("D"));
    expect(a.shield).toBe(MAX_SHIELD);
  });

  test("heal is capped at max HP", () => {
    const a = fighter();
    a.HP = 90;
    resolveCard(card({ type: "Heal", value: 25 }), a, fighter());
    expect(a.HP).toBe(100);
  });
});

describe("aura and turns", () => {
  test("aura recharges at the start of each turn, up to the cap", () => {
    const e = fighter();
    e.startTurn();
    expect(e.aura).toBe(AURA_PER_TURN);
    for (let i = 0; i < 5; i++) e.startTurn();
    expect(e.aura).toBe(MAX_AURA);
  });

  test("playing a card spends its cost; the special always triggers", () => {
    const a = fighter("A");
    const d = fighter("D");
    const healCard = card({ type: "Attack", cost: 2, special: { name: "Heal", type: "heal", value: 10 } });
    a.HP = 50;
    a.aura = 1;
    expect(canAfford(healCard, a)).toBe(false);
    a.aura = 3;
    expect(canAfford(healCard, a)).toBe(true);
    resolveCard(healCard, a, d);
    expect(a.HP).toBe(60);
    expect(a.aura).toBe(1);
  });

  test("shield decays at the start of your turn unless fortified (never before your first turn)", () => {
    const e = fighter();
    e.addShield(20);
    e.startTurn();
    expect(e.shield).toBe(20); // nothing decays before the first turn
    e.startTurn();
    expect(e.shield).toBe(10);
    e.addEffect({ type: "fortify", value: 1 });
    e.startTurn();
    expect(e.shield).toBe(10);
  });

  test("energize adds aura next turn; root removes it", () => {
    const e = fighter();
    e.addEffect({ type: "energize", value: 1 });
    e.startTurn();
    expect(e.aura).toBe(AURA_PER_TURN + 1);
    e.aura = 0;
    e.addEffect({ type: "root", value: 1 });
    e.startTurn();
    expect(e.aura).toBe(AURA_PER_TURN - 1);
  });

  test("buff boosts the caster's next attack; debuff weakens the target's next attack", () => {
    const a = fighter("A");
    const d = fighter("D");
    resolveCard(card({ type: "Defend", value: 0, special: { name: "Buff", type: "buff", value: 10 } }), a, d);
    a.turnPlays = [];
    resolveCard(card({ element: "Earth", value: 20, special: undefined }), a, d);
    expect(d.HP).toBe(70);
    expect(a.effects).toHaveLength(0);

    resolveCard(card({ type: "Defend", value: 0, special: { name: "Debuff", type: "debuff", value: 15 } }), d, a);
    a.turnPlays = []; // a new turn: no resonance
    resolveCard(card({ element: "Earth", value: 20 }), a, d);
    expect(d.HP).toBe(65);
  });

  test("damage-over-time splits its value across turns and every effect ticks", () => {
    const a = fighter("A");
    const d = fighter("D");
    const dot = { name: "Damage-over-time", type: "damage-over-time", value: 12, duration: 3 };
    resolveCard(card({ type: "Defend", value: 0, special: dot }), a, d);
    resolveCard(card({ type: "Defend", value: 0, special: dot }), a, d);
    expect(d.tickEffects()).toBe(8);
    expect(d.tickEffects()).toBe(8);
    expect(d.tickEffects()).toBe(8);
    expect(d.tickEffects()).toBe(0);
    expect(d.HP).toBe(76);
  });
});

describe("combos", () => {
  test("a second card of the same element resonates", () => {
    const a = fighter("A");
    const d = fighter("D");
    resolveCard(card({ value: 10 }), a, d);
    expect(previewAttackDamage(card({ value: 10 }), a, d)).toBe(10 + RESONANCE_BONUS);
    resolveCard(card({ value: 10 }), a, d);
    expect(d.HP).toBe(100 - 20 - RESONANCE_BONUS);
  });

  test("two elements in one turn trigger their synergy once per turn", () => {
    const a = fighter("A");
    const d = fighter("D");
    resolveCard(card({ element: "Fire", value: 0 }), a, d);
    expect(pendingSynergies(card({ element: "Water" }), a).map((s) => s.id)).toEqual(["steam-explosion"]);
    d.addShield(20);
    const { synergies } = resolveCard(card({ element: "Water", value: 0 }), a, d);
    expect(synergies).toEqual(["Steam Explosion"]);
    expect(d.HP).toBe(92); // 8 damage through the shield
    expect(d.shield).toBe(20);
    expect(pendingSynergies(card({ element: "Earth" }), a).map((s) => s.id)).toEqual(["magma-surge", "mudslide"]);
    a.startTurn();
    expect(a.turnPlays).toEqual([]);
  });

  test("the combo depends on each element's intensity this turn, never on luck", () => {
    const a = fighter("A");
    const d = fighter("D");
    const play = (element) => resolveCard(card({ element, value: 0 }), a, d).combos.map((c) => c.id);
    expect(play("Fire")).toEqual([]);
    expect(play("Air")).toEqual(["firestorm"]); // one of each: the base synergy
    expect(play("Air")).toEqual(["ember-gust"]); // more wind than fire
    expect(play("Fire")).toEqual(["inferno-cyclone"]); // two of each: the fusion
    expect(play("Fire")).toEqual([]); // each combo once per turn
    // Leading with two of one element goes straight to the leaning form.
    a.startTurn();
    play("Fire");
    play("Fire");
    expect(pendingSynergies(card({ element: "Air" }), a).map((s) => s.id)).toEqual(["wildfire"]);
  });

  test("every pair has a base synergy and three stronger forms, all different", () => {
    const { COMBOS, SYNERGIES } = require("../cards/elements/synergies");
    expect(SYNERGIES).toHaveLength(6);
    expect(COMBOS).toHaveLength(24);
    expect(new Set(COMBOS.map((c) => c.id)).size).toBe(24);
    for (const c of COMBOS) expect(c.text).toMatch(/\.$/);
  });

  test("combo effects: ward, mend, drain and surge", () => {
    const a = fighter("A");
    const d = fighter("D");
    a.HP = 80;
    // Fire, Earth, Earth → Obsidian Wall (ward 10)
    resolveCard(card({ element: "Fire", value: 0 }), a, d);
    resolveCard(card({ element: "Earth", value: 0 }), a, d); // magma surge
    const before = a.shield;
    expect(resolveCard(card({ element: "Earth", value: 0 }), a, d).combos.map((c) => c.id)).toEqual(["obsidian-wall"]);
    expect(a.shield).toBe(before + 10);
    // Earth, Air, Air → Razor Winds (drain 7)
    a.startTurn();
    a.shield = 0;
    d.shield = 0;
    const hp = d.HP;
    resolveCard(card({ element: "Earth", value: 0 }), a, d);
    resolveCard(card({ element: "Air", value: 0 }), a, d);
    const ownHp = a.HP;
    resolveCard(card({ element: "Air", value: 0 }), a, d);
    expect(d.HP).toBe(hp - 7 - RESONANCE_BONUS); // the second Air card also resonates
    expect(a.HP).toBe(ownHp + 3);
  });

  test("Firestorm burns the foe", () => {
    const a = fighter("A");
    const d = fighter("D");
    resolveCard(card({ element: "Air", type: "Defend", value: 0 }), a, d);
    resolveCard(card({ element: "Fire", type: "Defend", value: 0 }), a, d);
    expect(d.pendingDotDamage()).toBe(12);
  });
});

describe("keywords", () => {
  const kw = (type, value) => ({ keyword: { type, name: type, value } });

  test("pierce ignores shield; drain heals for half the damage dealt", () => {
    const a = fighter("A");
    const d = fighter("D");
    d.addShield(20);
    a.HP = 50;
    resolveCard(card({ value: 20, ...kw("pierce") }), a, d);
    expect(d.HP).toBe(80);
    expect(d.shield).toBe(20);
    a.turnPlays = [];
    resolveCard(card({ value: 30, ...kw("drain") }), a, d);
    expect(d.HP).toBe(70); // 20 absorbed by shield
    expect(a.HP).toBe(55);
  });

  test("chain grows with cards played this turn; finisher hits low foes harder", () => {
    const a = fighter("A");
    const d = fighter("D");
    a.turnPlays = ["Water", "Earth"];
    expect(previewAttackDamage(card({ element: "Air", value: 10, ...kw("chain", 4) }), a, d)).toBe(18);
    a.turnPlays = [];
    expect(previewAttackDamage(card({ value: 10, ...kw("finisher") }), a, d)).toBe(10);
    d.HP = 50;
    expect(previewAttackDamage(card({ value: 10, ...kw("finisher") }), a, d)).toBe(15);
  });

  test("thorns hit the next attacker back, once", () => {
    const a = fighter("A");
    const d = fighter("D");
    resolveCard(card({ type: "Defend", value: 0, ...kw("thorns", 6) }), d, a);
    resolveCard(card({ value: 10 }), a, d);
    expect(a.HP).toBe(94);
    a.turnPlays = [];
    resolveCard(card({ value: 10 }), a, d);
    expect(a.HP).toBe(94);
  });

  test("overflow turns excess healing into shield; cleanse removes burns and weakness", () => {
    const a = fighter("A");
    a.HP = 95;
    a.addEffect({ type: "damage-over-time", value: 3, remaining: 2 });
    a.addEffect({ type: "debuff", value: 5 });
    resolveCard(card({ type: "Heal", value: 10, ...kw("overflow") }), a, fighter());
    expect(a.HP).toBe(100);
    expect(a.shield).toBe(5);
    resolveCard(card({ type: "Heal", element: "Water", value: 0, ...kw("cleanse") }), a, fighter());
    expect(a.effects).toEqual([]);
  });

  test("swift draws a card", () => {
    const a = new Entity("A", { cards: [card(), card(), card()], handSize: 1 });
    a.fillHand();
    const played = a.takeCard(0);
    resolveCard({ ...played, ...kw("swift") }, a, fighter());
    expect(a.hand).toHaveLength(1);
  });
});

describe("deck", () => {
  test("played cards are discarded, the hand refills at the end of the turn and discards reshuffle", () => {
    const cards = Array.from({ length: 4 }, (_, i) => card({ name: `C${i}` }));
    const e = new Entity("E", { cards, handSize: 3 });
    e.fillHand();
    expect(e.hand).toHaveLength(3);
    e.takeCard(0);
    expect(e.hand).toHaveLength(2);
    for (let i = 0; i < 10; i++) {
      e.takeCard(0);
      e.endTurn();
    }
    expect(e.hand).toHaveLength(3);
    expect(e.deck.length + e.discard.length + e.hand.length).toBe(4);
    expect(new Set(e.hand.map((c) => c.uid)).size).toBe(3);
  });
});

describe("AI", () => {
  const firstCard = (ai, player) => {
    const [uid] = ai.planTurn(player);
    return ai.hand.find((c) => c.uid === uid);
  };

  test("takes the lethal attack", () => {
    const ai = new AI({ cards: [] });
    const player = fighter("Player");
    player.HP = 15;
    ai.aura = 3;
    ai.hand = [
      card({ type: "Heal", value: 30, uid: 1 }),
      card({ type: "Attack", value: 16, uid: 2 }),
      card({ type: "Defend", value: 30, uid: 3 }),
    ];
    expect(firstCard(ai, player).uid).toBe(2);
  });

  test("plays several cards when it can pay for them", () => {
    const ai = new AI({ cards: [] });
    const player = fighter("Player");
    ai.aura = 3;
    ai.hand = [card({ cost: 1, value: 8, uid: 1 }), card({ cost: 1, value: 8, uid: 2, element: "Earth" }), card({ cost: 1, value: 8, uid: 3, element: "Air" })];
    expect(ai.planTurn(player)).toHaveLength(3);
  });

  test("never plans more than it can afford", () => {
    const ai = new AI({ cards: [] });
    ai.aura = 3;
    ai.hand = [card({ cost: 2, uid: 1 }), card({ cost: 2, uid: 2 }), card({ cost: 3, uid: 3 })];
    for (const plan of enumeratePlans(ai, fighter("Player"))) {
      const cost = plan.uids.reduce((sum, uid) => sum + ai.hand.find((c) => c.uid === uid).cost, 0);
      expect(cost).toBeLessThanOrEqual(3);
    }
  });

  test("uses the element that counters the player's stance", () => {
    const ai = new AI({ cards: [] });
    const player = fighter("Player");
    player.stance = "Fire";
    ai.aura = 3;
    ai.hand = [
      card({ element: "Air", value: 20, uid: 1 }),
      card({ element: "Water", value: 20, uid: 2 }),
      card({ element: "Earth", value: 20, uid: 3 }),
    ];
    expect(firstCard(ai, player).element).toBe("Water");
  });
});

describe("GameEngine", () => {
  test("fatigue ramps up gently", () => {
    expect(fatigueDamage(1)).toBe(0);
    expect(fatigueDamage(10)).toBeGreaterThan(0);
    expect(fatigueDamage(11)).toBeGreaterThan(fatigueDamage(10));
  });

  test("turns strictly alternate: you, then the AI, then you…", () => {
    const game = new GameEngine();
    const order = [];
    while (game.round <= 3 && !game.winner) {
      order.push(`${game.round}:${game.turn}`);
      if (game.turn === "player") game.playerEndTurn();
      else game.aiPlay();
    }
    expect(order).toEqual(["1:player", "1:ai", "2:player", "2:ai", "3:player", "3:ai"]);
  });

  test("you can play several cards in a turn until you run out of aura", () => {
    const game = new GameEngine();
    expect(game.aiPlay()).toBe(false);
    expect(game.player.aura).toBe(AURA_PER_TURN);
    let played = 0;
    for (;;) {
      const index = game.player.hand.findIndex((c) => canAfford(c, game.player));
      if (index < 0) break;
      expect(game.playerPlay(index)).toBe(true);
      played += 1;
    }
    expect(played).toBeGreaterThanOrEqual(1);
    expect(game.turn).toBe("player");
    const unaffordable = game.player.hand.findIndex((c) => !canAfford(c, game.player));
    if (unaffordable >= 0) expect(game.playerPlay(unaffordable)).toBe(false);
    expect(game.playerEndTurn()).toBe(true);
    expect(game.turn).toBe("ai");
    expect(game.player.hand).toHaveLength(5);
  });

  test("the AI keeps its plan hidden and decides at the start of its own turn", () => {
    for (let g = 0; g < 20; g++) {
      const game = new GameEngine();
      expect(game.getState()).not.toHaveProperty("intent");
      expect(game.aiPlan).toBeNull();
      game.playerEndTurn();
      game.aiPlay();
      expect(game.ai.turnPlays.length > 0 || game.log.some((l) => / passes\./.test(l.text)) || game.winner).toBeTruthy();
      expect(game.aiPlan).toBeNull();
    }
  });
  test("ending the turn without playing keeps the hand", () => {
    const game = new GameEngine();
    const hand = game.player.hand.map((c) => c.uid);
    expect(game.playerEndTurn()).toBe(true);
    expect(game.player.hand.map((c) => c.uid)).toEqual(hand);
    expect(game.log.some((l) => /passes/.test(l.text))).toBe(true);
    expect(game.playerEndTurn()).toBe(false); // not your turn
  });

  test("a player who never plays still reaches the end of the game", () => {
    const game = new GameEngine();
    while (!game.winner) {
      if (game.turn === "player") game.playerEndTurn();
      else game.aiPlay();
      expect(game.round).toBeLessThan(30);
    }
    expect(game.winner).toBe("AI");
  });

  test("random games always finish with a winner and integer stats", () => {
    for (let g = 0; g < 60; g++) {
      const game = new GameEngine();
      while (!game.winner) {
        if (game.turn === "player") {
          const options = game.player.hand.map((c, i) => i).filter((i) => canAfford(game.player.hand[i], game.player));
          if (options.length && Math.random() < 0.8) game.playerPlay(options[Math.floor(Math.random() * options.length)]);
          else game.playerEndTurn();
        } else game.aiPlay();
        expect(game.round).toBeLessThan(30);
      }
      for (const e of [game.player, game.ai]) {
        expect(Number.isInteger(e.HP)).toBe(true);
        expect(Number.isInteger(e.shield)).toBe(true);
        expect(e.aura).toBeLessThanOrEqual(MAX_AURA);
      }
    }
  });
});
