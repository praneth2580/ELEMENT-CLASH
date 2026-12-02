import Entity from "./Entity";
import GameEngine from "./GameEngine";
import { generateEncounter, modifierStacks, SCALING_START_LEVEL } from "./encounters";
import { createProfile, recordMatch, sanitizeProfile } from "./progression";
import { abandonRun, boonOffer, chooseBoon, recordRiftDuel, riftEndBonus, riftFoe, riftMaxHp, startRun } from "./rift";
import { chestContents, chestCost, chestTier, chestsEarned, claimChest, essenceForChests, setTitle, titleFor, trackStatus, addEssence } from "./rewards";
import { resolveCard, previewAttackDamage, MAX_HP } from "./rules";
import { MODIFIERS, boonTraits, modifierTraits } from "./traits";
import { addStar, starCost, starStatus, effectiveBattleCard } from "../cards/progression/cardProgression";
import { getBaseCard } from "../cards/core/registry";
import { canAfford } from "./rules";

const card = (o = {}) => ({ name: "C", element: "Fire", type: "Attack", value: 10, cost: 1, rarity: "Common", ...o });

describe("traits in duels", () => {
  test("foe modifiers change HP, cards and turns", () => {
    const traits = modifierTraits([{ id: "vigorous", stacks: 2 }, { id: "ferocious", stacks: 1 }, { id: "armored", stacks: 1 }]);
    const foe = new Entity("AI", { traits, cards: [card()] });
    expect(foe.maxHP).toBe(124); // +24%
    expect(foe.HP).toBe(124);
    expect(previewAttackDamage(card({ value: 10 }), foe, new Entity("P", { cards: [card()] }))).toBe(12);
    foe.startTurn();
    expect(foe.shield).toBe(3);
  });

  test("searing burns the other side at the start of its turns; boons carry HP and bonuses", () => {
    const opponent = { ...generateEncounter(20), modifiers: [{ id: "searing", stacks: 2 }] };
    const game = new GameEngine({ opponent, playerTraits: boonTraits({ bulwark: 1, vitality: 1 }), playerHP: 60 });
    expect(game.player.maxHP).toBe(MAX_HP + 12);
    expect(game.player.shield).toBe(10);
    // the player's first turn already started: searing took 4
    expect(game.player.HP).toBe(56);
    expect(game.log.some((l) => /searing aura/.test(l.text))).toBe(true);
  });

  test("heal and defend bonuses apply to the main value", () => {
    const me = new Entity("P", { cards: [card()], traits: boonTraits({ stoneskin: 1, mending: 2 }) });
    me.HP = 50;
    resolveCard(card({ type: "Defend", value: 5 }), me, new Entity("D", { cards: [card()] }));
    expect(me.shield).toBe(8);
    resolveCard(card({ type: "Heal", value: 5, element: "Water" }), me, new Entity("D", { cards: [card()] }));
    expect(me.HP).toBe(61);
  });
});

describe("endless difficulty", () => {
  test("no modifiers up to the scaling level, then more and more without limit", () => {
    expect(modifierStacks(SCALING_START_LEVEL)).toBe(0);
    expect(generateEncounter(SCALING_START_LEVEL).modifiers).toEqual([]);
    const counts = [44, 60, 100, 300, 1000].map((l) => generateEncounter(l).modifiers.reduce((s, m) => s + m.stacks, 0));
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThan(counts[i - 1]);
    for (const m of generateEncounter(300).modifiers) expect(MODIFIERS[m.id]).toBeDefined();
  });

  test("rewards keep growing with the level", () => {
    const r = [50, 150, 500].map((l) => generateEncounter(l).reward.win);
    expect(r[1]).toBeGreaterThan(r[0]);
    expect(r[2]).toBeGreaterThan(r[1]);
    expect(r[2]).toBeGreaterThan(250); // the old cap
  });
});

describe("the Rift", () => {
  const deckId = (p) => p.decks[0].id;

  test("foes are seeded, get harder with depth and have elites and bosses", () => {
    expect(riftFoe(42, 3)).toEqual(riftFoe(42, 3));
    expect(riftFoe(42, 3).name === riftFoe(43, 3).name && riftFoe(42, 4).name === riftFoe(43, 4).name).toBe(false);
    const weight = (d) => riftFoe(7, d).modifiers.reduce((s, m) => s + m.stacks, 0);
    expect(weight(30)).toBeGreaterThan(weight(9));
    expect(riftFoe(7, 10).rank).toBe("boss");
    expect(riftFoe(7, 5).rank).toBe("elite");
  });

  test("a run: win, rest, choose a boon, go deeper, then lose and get the depth bonus", () => {
    let p = startRun(createProfile(), deckId(createProfile()), 1234);
    p = { ...p, rift: { ...p.rift, current: { ...p.rift.current, deckId: p.decks[0].id } } };
    expect(p.rift.current.depth).toBe(1);
    const shards = p.shards;

    let res = recordRiftDuel(p, { result: "win", hpLeft: 40 });
    p = res.profile;
    expect(res.reward.runOver).toBe(false);
    expect(p.rift.current.depth).toBe(2);
    expect(p.rift.current.hp).toBe(85); // 40 + rest (15 + half of the missing 60)
    expect(p.shards).toBeGreaterThan(shards);
    expect(p.track.essence).toBeGreaterThan(0);
    expect(p.rift.current.offer).toEqual(boonOffer(1234, 1));

    // can't fight on before choosing
    expect(recordRiftDuel(p, { result: "win", hpLeft: 50 }).reward).toBeNull();
    const pick = p.rift.current.offer[0];
    p = chooseBoon(p, pick);
    expect(p.rift.current.boons[pick]).toBe(1);
    expect(p.rift.current.offer).toBeNull();

    p = recordRiftDuel(p, { result: "win", hpLeft: 30 }).profile;
    p = chooseBoon(p, p.rift.current.offer[0]);
    const essenceBefore = p.track.essence;
    res = recordRiftDuel(p, { result: "loss" });
    expect(res.reward.runOver).toBe(true);
    expect(res.reward.summary.cleared).toBe(2);
    expect(res.profile.rift.current).toBeNull();
    expect(res.profile.rift.best).toBe(2);
    expect(res.profile.track.essence - essenceBefore).toBeGreaterThanOrEqual(riftEndBonus(2));
  });

  test("Vitality raises max HP; abandoning still pays the bonus; saves survive a reload", () => {
    let p = startRun(createProfile(), createProfile().decks[0].id, 5);
    p = { ...p, rift: { ...p.rift, current: { ...p.rift.current, deckId: p.decks[0].id, offer: ["vitality", "fury", "respite"] } } };
    p = chooseBoon(p, "vitality");
    expect(riftMaxHp(p.rift.current)).toBe(MAX_HP + 12);
    const reloaded = sanitizeProfile(JSON.parse(JSON.stringify(p)));
    expect(reloaded.rift.current.boons).toEqual({ vitality: 1 });
    const { profile, summary } = abandonRun(reloaded);
    expect(profile.rift.current).toBeNull();
    expect(summary.cleared).toBe(0);
  });
});

describe("reward track", () => {
  test("chests cost more each time and never run out", () => {
    expect(chestCost(1)).toBe(100);
    expect(chestCost(2)).toBeGreaterThan(chestCost(1));
    for (const n of [1, 5, 37, 500]) {
      expect(chestsEarned(essenceForChests(n))).toBe(n);
      expect(chestsEarned(essenceForChests(n) - 1)).toBe(n - 1);
    }
    expect(chestTier(1).name).toBe("Bronze");
    expect(chestTier(150).name).toBe("Diamond");
    expect(chestTier(205).name).toBe("Mythic I");
    expect(chestTier(1450).name).toBe("Mythic XIII");
    expect(chestContents(900).shards).toBeGreaterThan(chestContents(10).shards);
  });

  test("titles are endless and unique", () => {
    const titles = Array.from({ length: 400 }, (_, i) => titleFor(i + 1));
    expect(new Set(titles).size).toBe(400);
    expect(titleFor(121)).toMatch(/ II$/);
  });

  test("claiming chests grants their contents and titles", () => {
    let p = addEssence(createProfile(), essenceForChests(5));
    expect(trackStatus(p).ready).toBe(5);
    let opened = 0;
    for (;;) {
      const r = claimChest(p);
      if (!r.chest) break;
      p = r.profile;
      opened += 1;
    }
    expect(opened).toBe(5);
    expect(p.track.titles).toEqual([titleFor(1)]);
    expect(p.freePacks).toBe(1); // chest 3
    p = setTitle(p, titleFor(1));
    expect(p.track.activeTitle).toBe(titleFor(1));
    expect(setTitle(p, "Not Earned").track.activeTitle).toBe(titleFor(1));
  });

  test("journey duels earn Essence (none for forfeits)", () => {
    const p = createProfile();
    expect(recordMatch(p, { result: "win", opponentId: "pip", rounds: 5 }).reward.essence).toBeGreaterThan(0);
    expect(recordMatch(p, { result: "loss", opponentId: "pip", rounds: 5, forfeit: true }).reward.essence).toBe(0);
  });
});

describe("card stars", () => {
  test("unlocked after Awaken at max level; each star adds +1 and costs more", () => {
    const def = getBaseCard("lingering-flame-strike");
    let p = { ...createProfile(), shards: 100000 };
    expect(starStatus(p, def).unlocked).toBe(false);
    p = { ...p, cardProgress: { [def.id]: { level: 10, xp: 0, upgrades: {}, stage: 2, stars: 0, mastery: { uses: 0, wins: 0 }, history: [] } } };
    const before = effectiveBattleCard(def, p.cardProgress[def.id]).value;
    p = addStar(addStar(addStar(p, def), def), def);
    expect(p.cardProgress[def.id].stars).toBe(3);
    expect(effectiveBattleCard(def, p.cardProgress[def.id]).value).toBeGreaterThan(before + 2);
    expect(p.shards).toBe(100000 - starCost(0) - starCost(1) - starCost(2));
    expect(starCost(20)).toBeGreaterThan(starCost(19));
  });
});

test("a Rift duel can be played to the end with boons and modifiers", () => {
  const foe = riftFoe(99, 20);
  const game = new GameEngine({ opponent: foe, playerTraits: boonTraits({ fury: 2, secondWind: 1 }), playerHP: 70 });
  let guard = 0;
  while (!game.winner && guard++ < 400) {
    if (game.turn === "player") {
      const i = game.player.hand.findIndex((c) => canAfford(c, game.player));
      if (i >= 0) game.playerPlay(i);
      else game.playerEndTurn();
    } else game.aiPlay();
  }
  expect(game.winner).not.toBeNull();
});
