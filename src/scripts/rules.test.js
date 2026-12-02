import { elementMultiplier, resolveCard, fatigueDamage, MAX_AURA, MAX_SHIELD } from "./rules";
import Entity from "./Entity";
import AI from "./Ai";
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
    expect(elementMultiplier("Air", "Fire")).toBe(0.75);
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
    e.addShield(40);
    e.takeDamage(10);
    expect(e.HP).toBe(100);
    expect(e.shield).toBe(30);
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

describe("aura and specials", () => {
  test("aura accumulates each round up to the cap", () => {
    const e = fighter();
    for (let i = 0; i < 10; i++) e.gainAura(2);
    expect(e.aura).toBe(MAX_AURA);
  });

  test("special only triggers with enough aura, and spends it", () => {
    const a = fighter("A");
    const d = fighter("D");
    const healCard = card({ type: "Attack", cost: 3, special: { name: "Heal", type: "heal", value: 10 } });
    a.HP = 50;

    a.aura = 2;
    expect(resolveCard(healCard, a, d).specialTriggered).toBe(false);
    expect(a.HP).toBe(50);
    expect(a.aura).toBe(2);

    a.aura = 5;
    expect(resolveCard(healCard, a, d).specialTriggered).toBe(true);
    expect(a.HP).toBe(60);
    expect(a.aura).toBe(2);
  });

  test("buff boosts the caster's next attack; debuff weakens the target's next attack", () => {
    const a = fighter("A");
    const d = fighter("D");
    a.aura = 10;
    resolveCard(card({ type: "Defend", cost: 1, special: { name: "Buff", type: "buff", value: 10 } }), a, d);
    resolveCard(card({ element: "Earth", value: 20, special: undefined }), a, d);
    expect(d.HP).toBe(70);
    expect(a.effects).toHaveLength(0);

    d.aura = 10;
    resolveCard(card({ type: "Defend", value: 0, cost: 1, special: { name: "Debuff", type: "debuff", value: 15 } }), d, a);
    resolveCard(card({ element: "Earth", value: 20 }), a, d);
    expect(d.HP).toBe(65);
  });

  test("damage-over-time splits its value across rounds and every effect ticks", () => {
    const a = fighter("A");
    const d = fighter("D");
    a.aura = 10;
    const dot = { name: "Damage-over-time", type: "damage-over-time", value: 12, duration: 3 };
    resolveCard(card({ type: "Defend", cost: 1, special: dot }), a, d);
    resolveCard(card({ type: "Defend", cost: 1, special: dot }), a, d);
    expect(d.tickEffects()).toBe(8);
    expect(d.tickEffects()).toBe(8);
    expect(d.tickEffects()).toBe(8);
    expect(d.tickEffects()).toBe(0);
    expect(d.HP).toBe(76);
  });
});

describe("deck", () => {
  test("played cards are discarded, the hand refills and discards reshuffle", () => {
    const cards = Array.from({ length: 4 }, (_, i) => card({ name: `C${i}` }));
    const e = new Entity("E", { cards, handSize: 3 });
    e.fillHand();
    expect(e.hand).toHaveLength(3);
    for (let i = 0; i < 10; i++) e.takeCard(0);
    expect(e.hand).toHaveLength(3);
    expect(e.deck.length + e.discard.length + e.hand.length).toBe(4);
    expect(new Set(e.hand.map((c) => c.uid)).size).toBe(3);
  });
});

describe("AI", () => {
  test("takes the lethal attack", () => {
    const ai = new AI({ cards: [] });
    const player = fighter("Player");
    player.HP = 15;
    ai.hand = [
      card({ type: "Heal", value: 30 }),
      card({ type: "Attack", value: 16 }),
      card({ type: "Defend", value: 30 }),
    ];
    expect(ai.chooseCard(player)).toBe(1);
  });

  test("prefers a big hit over stacking more protection than it needs", () => {
    const ai = new AI({ cards: [] });
    const player = fighter("Player");
    ai.aura = 2;
    ai.addEffect({ type: "buff", value: 13 });
    player.addEffect({ type: "buff", value: 13 });
    ai.hand = [
      card({ type: "Defend", value: 28, cost: 1, special: { name: "Debuff", type: "debuff", value: 16 } }),
      card({ type: "Attack", element: "Earth", value: 30, cost: 3 }),
    ];
    expect(ai.chooseCard(player)).toBe(1);
  });

  test("uses the element that counters the player's stance", () => {
    const ai = new AI({ cards: [] });
    const player = fighter("Player");
    player.stance = "Fire";
    ai.hand = [
      card({ element: "Air", value: 20 }),
      card({ element: "Water", value: 20 }),
      card({ element: "Earth", value: 20 }),
    ];
    expect(ai.hand[ai.chooseCard(player)].element).toBe("Water");
  });
});

describe("GameEngine", () => {
  test("fatigue escalates", () => {
    expect(fatigueDamage(1)).toBe(0);
    expect(fatigueDamage(15)).toBeGreaterThan(0);
    expect(fatigueDamage(16)).toBeGreaterThan(fatigueDamage(15));
  });

  test("enforces turn order", () => {
    const game = new GameEngine();
    expect(game.aiPlay()).toBe(false);
    expect(game.playerPlay(0)).toBe(true);
    expect(game.playerPlay(0)).toBe(false);
    expect(game.aiPlay()).toBe(true);
    expect(game.round).toBe(2);
  });

  test("skipping passes the turn, keeps the hand and still decays shield", () => {
    const game = new GameEngine();
    const hand = game.player.hand.map((c) => c.uid);
    game.player.shield = 20;
    expect(game.aiPlay()).toBe(false);
    expect(game.playerSkip()).toBe(true);
    expect(game.turn).toBe("ai");
    expect(game.player.hand.map((c) => c.uid)).toEqual(hand);
    expect(game.player.shield).toBe(10);
    expect(game.lastPlayed.Player).toBeNull();
    expect(game.log[game.log.length - 1].text).toMatch(/skips the turn/);
    expect(game.playerSkip()).toBe(false); // not your turn
    expect(game.aiPlay()).toBe(true);
    expect(game.round).toBe(2);
  });

  test("a player who only skips still reaches the end of the game", () => {
    const game = new GameEngine();
    while (!game.winner) {
      if (game.turn === "player") game.playerSkip();
      else game.aiPlay();
      expect(game.round).toBeLessThan(40);
    }
    expect(game.winner).toBe("AI");
  });

  test("random games always finish with a winner and integer stats", () => {
    for (let g = 0; g < 100; g++) {
      const game = new GameEngine();
      while (!game.winner) {
        if (game.turn === "player") game.playerPlay(Math.floor(Math.random() * game.player.hand.length));
        else game.aiPlay();
        expect(game.round).toBeLessThan(40);
      }
      for (const e of [game.player, game.ai]) {
        expect(Number.isInteger(e.HP)).toBe(true);
        expect(Number.isInteger(e.shield)).toBe(true);
      }
    }
  });
});
