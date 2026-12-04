import {
  AURA_PER_TURN,
  canAfford,
  cardCost,
  createContext,
  elementMultiplier,
  fatigueDamage,
  previewAttackDamage,
  resolveCard,
  unitsStrike,
  MAX_AURA,
  MAX_SHIELD,
  MAX_UNITS,
} from "./rules";
import Entity from "./Entity";
import AI, { enumeratePlans } from "./Ai";
import GameEngine from "./GameEngine";
import { ARENAS, combineRules } from "./arenas";
import { BURST_MAX, ASCENDANT, RARITY_LIFT, ascendCard, ascendPower, attune, bleedFor, canAscend, chargeFor, isPrimed, mainElement, resonance, sealMet } from "./burst";
import { getCard } from "./cardPool";
import { moodFor, moodStyle, temperamentOf } from "./temperament";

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
    a.turnPlays = [];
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

// Two sides sharing one duel context (a battlefield, if given).
const duel = (arena) => {
  const ctx = createContext({ arena, arenaRule: arena ? ARENAS[arena].rule : null });
  const a = new Entity("Player", { cards: [card()], ctx });
  const d = new Entity("AI", { cards: [card()], ctx });
  a.foe = d;
  d.foe = a;
  return [a, d, ctx];
};
const board = (id) => ({ ...getCard(id), uid: Math.random() });

describe("battlefields", () => {
  test("rules combine: numbers add up, element bonuses merge, flags stick", () => {
    const r = combineRules({ elementBonus: { Fire: 3 }, turnAura: 1 }, { elementBonus: { Fire: 4, Water: 2 }, turnAura: 1, noBleed: true });
    expect(r).toEqual({ elementBonus: { Fire: 7, Water: 2 }, turnAura: 2, noBleed: true });
  });

  test("Molten Caldera: Fire cards are worth more, Water cards less", () => {
    const [a, d] = duel("caldera");
    expect(previewAttackDamage(card({ element: "Fire", value: 10 }), a, d)).toBe(13);
    expect(previewAttackDamage(card({ element: "Water", value: 10 }), a, d)).toBe(8);
  });

  test("Galespire Heights: the first card each turn costs 1 less", () => {
    const [a] = duel("galespire");
    expect(cardCost(card({ cost: 2 }), a)).toBe(1);
    a.turnPlays = ["Fire"];
    expect(cardCost(card({ cost: 2 }), a)).toBe(2);
  });

  test("Stonehold Pass keeps shields; Ley Nexus gives more aura with a higher cap", () => {
    const [a] = duel("stonehold");
    a.addShield(20);
    a.startTurn();
    a.startTurn();
    expect(a.shield).toBe(20);
    const [b] = duel("nexus");
    for (let i = 0; i < 4; i++) b.startTurn();
    expect(b.aura).toBe(8);
  });

  test("Still Grove: no stance advantage", () => {
    const [a, d] = duel("grove");
    d.stance = "Air";
    expect(previewAttackDamage(card({ element: "Fire", value: 10 }), a, d)).toBe(10);
  });

  test("a Field card adds its rule for a few rounds, then fades", () => {
    const game = new GameEngine({ playerDeck: Array(20).fill("field-scorching-sun") });
    game.player.aura = 6;
    expect(game.playerPlay(0)).toBe(true);
    expect(game.getState().field).toMatchObject({ name: "Scorching Sun", owner: "Player", remaining: 3 });
    expect(game.getState().rules.elementBonus.Fire).toBe(4);
    for (let i = 0; i < 3 && !game.winner; i++) {
      game.playerEndTurn();
      game.ctx.field && (game.ai.hand = []); // keep the AI from replacing it
      game.aiPlay();
    }
    expect(game.ctx.field).toBeNull();
  });
});

describe("Ascension", () => {
  test("only cards of the attuned element charge the meter, more for pricier ones", () => {
    const [a, d] = duel();
    expect(a.burst.element).toBe("Fire"); // the deck's main element
    a.aura = 6;
    resolveCard(card({ element: "Water", cost: 1, value: 0 }), a, d);
    expect(a.burst.charge).toBe(0);
    resolveCard(card({ element: "Fire", cost: 1, value: 0 }), a, d);
    resolveCard(card({ element: "Fire", cost: 3, value: 0 }), a, d);
    expect(a.burst.charge).toBe(chargeFor(1) + chargeFor(3));
    expect(chargeFor(3)).toBe(3 * chargeFor(1));
  });

  test("a meter starts attuned to what the deck holds most of", () => {
    expect(mainElement([{ element: "Air" }, { element: "Water" }, { element: "Water" }, { element: "Neutral" }])).toBe("Water");
  });

  test("re-attuning spills half the charge", () => {
    const [a] = duel();
    a.burst = { charge: 60, element: "Fire" };
    expect(attune(a, "Fire")).toBe(false);
    expect(attune(a, "Earth")).toBe(true);
    expect(a.burst).toEqual({ charge: 30, element: "Earth" });
  });

  test("Wellspring doubles the charge", () => {
    const [a, d] = duel("wellspring");
    a.aura = 3;
    resolveCard(card({ cost: 2, value: 0 }), a, d);
    expect(a.burst.charge).toBe(2 * chargeFor(2));
  });

  test("the meter bleeds at the start of a turn when hurt, faster the lower the HP — but not on a Moonlit Shrine", () => {
    expect(bleedFor(100, 100)).toBe(0);
    expect(bleedFor(75, 100)).toBe(0);
    expect(bleedFor(25, 100)).toBeGreaterThan(bleedFor(50, 100));
    const [a] = duel();
    a.burst = { charge: 80, element: "Fire" };
    a.HP = 40;
    expect(a.startTurn().bleed).toBe(bleedFor(40, 100));
    expect(a.burst.charge).toBe(80 - bleedFor(40, 100));
    const [b] = duel("shrine");
    b.burst = { charge: 80, element: "Fire" };
    b.HP = 40;
    b.startTurn();
    expect(b.burst.charge).toBe(80);
  });

  test("a full meter is only primed: each element has a seal to meet first", () => {
    const full = (element) => ({ charge: BURST_MAX, element });
    // Fire — Breach: the foe has no shield.
    let [a, d] = duel();
    a.burst = full("Fire");
    a.hand = [{ ...card({ element: "Fire" }), uid: 1 }];
    d.addShield(5);
    expect(isPrimed(a.burst)).toBe(true);
    expect(canAscend(a)).toBe(false);
    d.shield = 0;
    expect(canAscend(a)).toBe(true);
    // Water — Flow: a Shield or Heal card this turn.
    [a, d] = duel();
    a.burst = full("Water");
    a.aura = 3;
    expect(sealMet(a)).toBe(false);
    resolveCard(card({ type: "Defend", element: "Earth", cost: 1, value: 4 }), a, d);
    expect(sealMet(a)).toBe(true);
    a.startTurn();
    expect(sealMet(a)).toBe(false); // it's this turn's plays that count
    // Earth — Bedrock: 10 shield.
    [a] = duel();
    a.burst = full("Earth");
    a.addShield(9);
    expect(sealMet(a)).toBe(false);
    a.addShield(1);
    expect(sealMet(a)).toBe(true);
    // Air — Gust: 2 cards this turn.
    [a, d] = duel();
    a.burst = full("Air");
    a.aura = 3;
    resolveCard(card({ cost: 1, value: 1 }), a, d);
    expect(sealMet(a)).toBe(false);
    resolveCard(card({ cost: 1, value: 1 }), a, d);
    expect(sealMet(a)).toBe(true);
  });

  test("ascending needs a card of the attuned element in hand", () => {
    const [a] = duel();
    a.burst = { charge: BURST_MAX, element: "Fire" };
    a.hand = [{ ...card({ element: "Water" }), uid: 1 }];
    expect(canAscend(a)).toBe(false);
    expect(ascendCard(a, 1)).toBeNull();
    a.hand.push({ ...card({ element: "Fire" }), uid: 2 });
    expect(canAscend(a)).toBe(true);
  });

  test("an Ascendant card: rarity above Mythic, bigger numbers, same cost, its rider — for one play", () => {
    const [a, d] = duel();
    a.burst = { charge: BURST_MAX, element: "Fire" };
    const original = { ...card({ element: "Fire", value: 15, cost: 2, special: { type: "block", value: 3 } }), uid: 7 };
    a.hand = [original];
    const done = ascendCard(a, 7);
    expect(done.mult).toBe(2); // a Common climbs furthest
    expect(a.hand[0]).toMatchObject({ uid: 7, rarity: ASCENDANT, value: 30, cost: 2, special: { value: 6 } });
    expect(a.burst).toEqual({ charge: 0, element: "Fire" }); // the meter empties, still attuned
    a.aura = 2;
    resolveCard(a.takeCard(0), a, d);
    expect(d.HP).toBe(70);
    expect(d.pendingDotDamage()).toBe(12); // Blaze: burn 4 × 3
    expect(a.discard[a.discard.length - 1]).toBe(original); // back to its old self
  });

  test("the lower the rarity, the higher the climb; resonance adds +0.15× per attuned card played first (up to three)", () => {
    const [a] = duel();
    a.burst = { charge: BURST_MAX, element: "Fire" };
    const common = card({ rarity: "Common" });
    const legendary = card({ rarity: "Legendary" });
    expect(ascendPower(a, common)).toBe(RARITY_LIFT.Common);
    expect(ascendPower(a, legendary)).toBeLessThan(ascendPower(a, common));
    a.turnPlays = ["Fire", "Water", "Fire"];
    expect(resonance(a)).toBe(2);
    expect(ascendPower(a, common)).toBeCloseTo(RARITY_LIFT.Common + 0.3);
    a.turnPlays = ["Fire", "Fire", "Fire", "Fire", "Fire"];
    expect(ascendPower(a, common)).toBeCloseTo(RARITY_LIFT.Common + 0.45);
  });

  test("Ascendant units arrive with multiplied attack and health", () => {
    const [a, d] = duel();
    a.burst = { charge: BURST_MAX, element: "Earth" };
    a.addShield(10);
    const unit = { ...board("char-stonewarden"), uid: 3 };
    a.hand = [unit];
    expect(ascendCard(a, 3)).not.toBeNull();
    a.aura = 6;
    resolveCard(a.takeCard(0), a, d);
    const lift = RARITY_LIFT[unit.rarity];
    expect(a.units[0]).toMatchObject({ attack: Math.round(unit.board.attack * lift), health: Math.round(unit.board.health * lift) });
    expect(a.shield).toBeGreaterThanOrEqual(10); // Stone: +10 shield
  });

  test("the engine ascends only with a primed and sealed meter, on your turn, and lets you re-attune", () => {
    const game = new GameEngine();
    const fire = { ...card({ element: "Earth" }), uid: 901 };
    game.player.hand = [fire];
    expect(game.playerAscend(901)).toBe(false);
    game.player.burst = { charge: BURST_MAX, element: "Earth" };
    expect(game.playerAscend(901)).toBe(false); // Bedrock: no shield yet
    game.player.addShield(12);
    expect(game.getState().player.burst.ready).toBe(true);
    expect(game.playerAscend(901)).toBe(true);
    expect(game.player.hand[0].rarity).toBe(ASCENDANT);
    expect(game.getState().events.some((e) => e.type === "ascend" && e.side === "Player")).toBe(true);
    expect(game.playerAttune("Air")).toBe(true);
    expect(game.player.burst.element).toBe("Air");
  });

  test("the AI ascends a card when it can, and plays it", () => {
    let ascended = 0;
    for (let k = 0; k < 20; k++) {
      const game = new GameEngine({ opponent: "brakk" }); // a brute: ascends as soon as it can
      game.playerEndTurn();
      game.ai.burst = { charge: BURST_MAX, element: "Earth" };
      game.ai.hand = [{ ...card({ element: "Earth", cost: 1, value: 12 }), uid: 999 }];
      game.ai.aura = 3;
      game.ai.addShield(15);
      game.aiPlay();
      if (game.log.some((l) => / ascends /.test(l.text))) ascended++;
    }
    expect(ascended).toBe(20);
  });
});

describe("board cards", () => {
  test("every board card in the collection has a duel record", () => {
    for (const id of ["char-stonewarden", "equip-iron-signet", "relic-aura-chalice", "field-ashfall", "trap-spike-pit", "spell-frost-bind"]) {
      expect(getCard(id)).toMatchObject({ id, board: expect.any(Object), cost: expect.any(Number) });
    }
    expect(getCard("spell-frost-bind").type).toBe("Attack");
    expect(getCard("char-galeblade").type).toBe("Unit");
  });

  test("units arrive, strike at the end of their owner's next turn (swift ones at once), and fall", () => {
    const [a, d] = duel();
    a.aura = 6;
    resolveCard(board("char-thornback"), a, d);
    resolveCard(board("char-galeblade"), a, d);
    expect(a.units.map((u) => u.ready)).toEqual([false, true]);
    unitsStrike(a, d, []);
    expect(d.HP).toBe(100 - 6); // only the swift one
    unitsStrike(a, d, []);
    expect(d.HP).toBe(100 - 6 - 6 - 3);
    // attacks can be aimed at a unit
    const thornback = a.units[0];
    resolveCard(card({ element: "Fire", value: 30 }), d, a, { target: thornback.uid });
    expect(a.units.map((u) => u.name)).toEqual(["Galeblade Sira"]);
    expect(d.HP).toBe(100 - 15 - 3); // thorns hit back
  });

  test("a Guard must be struck first, by attacks and units", () => {
    const [a, d] = duel();
    a.aura = 6;
    resolveCard(board("char-stonewarden"), a, d);
    resolveCard(board("char-galeblade"), a, d);
    const [guard, blade] = a.units;
    resolveCard(card({ element: "Fire", value: 5 }), d, a, { target: blade.uid });
    expect(guard.health).toBe(13);
    expect(blade.health).toBe(7);
    resolveCard(card({ element: "Fire", value: 5 }), d, a);
    expect(a.HP).toBe(100);
  });

  test("no more than MAX_UNITS units a side", () => {
    const [a, d] = duel();
    for (let i = 0; i < MAX_UNITS + 1; i++) {
      a.aura = 6;
      resolveCard(board("char-stonewarden"), a, d);
    }
    expect(a.units).toHaveLength(MAX_UNITS);
  });

  test("gear: the blade adds damage and breaks; armour shields each turn and wears out", () => {
    const [a, d] = duel();
    a.aura = 6;
    resolveCard(board("equip-cinderforged-blade"), a, d);
    expect(previewAttackDamage(card({ element: "Earth", value: 10 }), a, d)).toBe(14);
    for (let i = 0; i < 3; i++) resolveCard(card({ element: "Earth", value: 10, cost: 0 }), a, d);
    expect(a.equipment).toBeNull();
    a.aura = 6;
    resolveCard(board("equip-iron-signet"), a, d);
    let shields = 0;
    for (let i = 0; i < 6; i++) {
      shields += a.startTurn().gearShield;
      a.endTurn();
    }
    expect(shields).toBe(12);
    expect(a.equipment).toBeNull();
  });

  test("traps lie hidden and spring on their condition", () => {
    const game = new GameEngine({ playerDeck: Array(20).fill("trap-spike-pit") });
    game.player.aura = 3;
    game.playerPlay(0);
    expect(game.getState().player.traps).toHaveLength(1);
    expect(game.getState().ai.traps).toEqual([]);
    // From the AI's side, the player's trap is face down.
    game.player.traps.length && expect(game.getState().player.traps[0].name).toBe("Spike Pit");
    game.ai.hand = [{ ...card({ cost: 0, value: 1 }), uid: 999 }];
    Object.assign(game.ai, { randomChance: 0, noise: 0 }); // Pip fumbles turns on purpose
    game.playerEndTurn();
    game.aiPlay();
    expect(game.ai.HP).toBeLessThanOrEqual(90);
    expect(game.player.traps).toHaveLength(0);
  });

  test("relics act on their own: the Aegis Stone answers low health", () => {
    const [a, d] = duel();
    a.aura = 3;
    resolveCard(board("relic-aegis-stone"), a, d);
    a.HP = 40;
    resolveCard(card({ value: 20, cost: 0 }), d, a);
    expect(a.shield).toBe(20);
    expect(a.relics).toHaveLength(0);
  });
});

describe("turn choices", () => {
  test("mulligan: before your first move, send cards back and draw as many", () => {
    const game = new GameEngine();
    const before = game.player.hand.map((c) => c.uid);
    expect(game.getState().canMulligan).toBe(true);
    expect(game.playerMulligan([0, 1])).toBe(true);
    expect(game.player.hand).toHaveLength(5);
    expect(game.player.hand.map((c) => c.uid).filter((u) => before.includes(u))).toHaveLength(3);
    expect(game.playerMulligan([0])).toBe(false);
  });

  test("swap: once a turn, discard a card and draw another", () => {
    const game = new GameEngine();
    const first = game.player.hand[0].uid;
    expect(game.playerSwap(0)).toBe(true);
    expect(game.player.hand.map((c) => c.uid)).not.toContain(first);
    expect(game.player.hand).toHaveLength(5);
    expect(game.playerSwap(0)).toBe(false);
    game.playerEndTurn();
    game.aiPlay();
    expect(game.playerSwap(0)).toBe(true);
  });

  test("clash doubles the stakes, once per side, only where stakes are on", () => {
    expect(new GameEngine().playerClash()).toBe(false);
    const game = new GameEngine({ stakes: true });
    expect(game.playerClash()).toBe(true);
    expect(game.stakes).toBe(2);
    expect(game.playerClash()).toBe(false);
    game.clash("ai");
    expect(game.stakes).toBe(4);
  });
});

describe("temperaments and moods", () => {
  test("every rival has a temperament of its own", () => {
    const { OPPONENTS } = require("./opponents");
    const ids = OPPONENTS.map((o) => temperamentOf(o).id);
    expect(new Set(ids).size).toBe(OPPONENTS.length);
  });

  test("moods follow the duel; a hot-headed loser gets reckless, a calm one turtles", () => {
    const me = { HP: 20, maxHP: 100 };
    const them = { HP: 80, maxHP: 100 };
    const brute = temperamentOf({ id: "brakk" });
    const calm = temperamentOf({ id: "mara" });
    expect(moodFor({ me, them, temperament: calm })).toBe("desperate");
    expect(moodFor({ me: them, them: me, temperament: calm })).toBe("triumphant");
    expect(moodFor({ me: { HP: 60, maxHP: 100 }, them: { HP: 60, maxHP: 100 }, stung: true, temperament: brute })).toBe("angry");
    expect(moodStyle({ damage: 1, safety: 1 }, "desperate", brute).damage).toBeGreaterThan(1);
    expect(moodStyle({ damage: 1, safety: 1 }, "desperate", calm).safety).toBeGreaterThan(1);
  });

  test("the AI thinks, picks a card up, then plays it — one step at a time", () => {
    const game = new GameEngine({ opponent: "nyx" });
    game.playerEndTurn();
    const steps = [];
    while (game.turn === "ai" && !game.winner) steps.push(game.aiStep());
    expect(steps[steps.length - 1]).toBeNull();
    if (game.ai.turnPlays.length) {
      expect(steps).toContain("consider");
      expect(steps).toContain("act");
    }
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
    const [step] = ai.planTurn(player);
    return ai.hand.find((c) => c.uid === step.uid);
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
      const cost = plan.steps.reduce((sum, { uid }) => sum + ai.hand.find((c) => c.uid === uid).cost, 0);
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
        expect(e.aura).toBeLessThanOrEqual(MAX_AURA + 3); // an Air burst can go past the cap
      }
    }
  });
});
