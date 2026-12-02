import { generateEncounter, encounterRank, regionForLevel, KIND_LABELS, MAX_FOE_HP, STORY_END_LEVEL } from "./encounters";
import { getOpponent, isOpponentId, opponentsUpTo, buildOpponentDeck, encounterLevel } from "./opponents";
import { levelForXp, levelProgress, levelUpRewards, milestonesAt, nextMilestone, xpForLevel } from "./journey";
import { validateDeck } from "./deckRules";
import { getCard } from "./cardPool";
import { createProfile, recordMatch, sanitizeProfile } from "./progression";

describe("endless journey", () => {
  test("XP keeps the story curve, then climbs gently forever", () => {
    for (let l = 2; l <= 300; l++) expect(xpForLevel(l)).toBeGreaterThan(xpForLevel(l - 1));
    expect(xpForLevel(16) - xpForLevel(15)).toBe(800);
    expect(xpForLevel(17) - xpForLevel(16)).toBe(825);
    for (const l of [1, 2, 15, 16, 40, 250]) {
      expect(levelForXp(xpForLevel(l))).toBe(l);
      expect(levelForXp(xpForLevel(l) - 1)).toBe(Math.max(1, l - 1));
    }
    expect(levelProgress(xpForLevel(60)).maxed).toBe(false);
  });

  test("every level after the story has a foe, an elite every 5 and a boss every 10", () => {
    for (let l = STORY_END_LEVEL + 1; l <= 80; l++) {
      expect(opponentsUpTo(l).some((o) => o.unlockLevel === l)).toBe(true);
      expect(nextMilestone(l)).not.toBeNull();
    }
    expect(encounterRank(25)).toBe("boss");
    expect(encounterRank(20)).toBe("elite");
    expect(encounterRank(21)).toBe("foe");
    expect(milestonesAt(16).some((m) => m.kind === "region")).toBe(true);
    expect(levelUpRewards(24, 25).packs).toBe(2);
  });

  test("regions advance by act and repeat deeper", () => {
    expect(regionForLevel(10).region.id).toBe("borderlands");
    expect(regionForLevel(16).region.id).toBe("ashen-wastes");
    expect(regionForLevel(26).region.id).toBe("drowned-coast");
    const again = regionForLevel(16 + 50);
    expect(again.region.id).toBe("ashen-wastes");
    expect(again.depth).toBe(2);
  });
});

describe("generated encounters", () => {
  test("are deterministic and have stable ids", () => {
    expect(generateEncounter(37)).toEqual(generateEncounter(37));
    expect(getOpponent("wild-37").id).toBe("wild-37");
    expect(isOpponentId("wild-37")).toBe(true);
    expect(isOpponentId("wild-2")).toBe(false); // no encounter at level 2
    expect(isOpponentId("wild-4")).toBe(false); // Brakk's level
    expect(encounterLevel("wild-abc")).toBeNull();
    expect(getOpponent("nonsense").id).toBe("pip");
  });

  test("include rogue humans, monsters and beasts, and beasts narrate instead of talking", () => {
    const foes = opponentsUpTo(150).filter((o) => o.generated);
    for (const kind of Object.keys(KIND_LABELS)) expect(foes.some((o) => o.kind === kind)).toBe(true);
    const beast = foes.find((o) => o.kind === "beast");
    expect(beast.lines.intro.every((l) => l.startsWith("*") && l.endsWith("*"))).toBe(true);
    expect(beast.speaks).toBe(false);
  });

  test("get harder with level but stay within limits", () => {
    const early = generateEncounter(3);
    const late = generateEncounter(60);
    expect(late.ai.randomChance).toBeLessThanOrEqual(early.ai.randomChance);
    expect(late.reward.xpWin).toBeGreaterThan(early.reward.xpWin);
    expect(late.deck.rarities).toContain("Legendary");
    expect(early.deck.rarities).toEqual(["Common"]);
    for (let l = 3; l < 400; l += 7) {
      const o = generateEncounter(l);
      expect(o.maxHP).toBeLessThanOrEqual(MAX_FOE_HP);
      expect(Number.isInteger(o.reward.win) && Number.isInteger(o.reward.draw)).toBe(true);
    }
  });

  test("always build a legal deck from their allowed rarities", () => {
    for (const l of [3, 9, 16, 25, 47, 90]) {
      const o = getOpponent(`wild-${l}`);
      const deck = buildOpponentDeck(o);
      expect(validateDeck(deck).valid).toBe(true);
      expect(deck.every((id) => o.deck.rarities.includes(getCard(id).rarity))).toBe(true);
    }
  });

  test("names don't repeat within an act's worth of levels", () => {
    const foes = opponentsUpTo(400).filter((o) => o.generated);
    const repeats = [];
    foes.forEach((o, i) => {
      const near = foes.slice(Math.max(0, i - 12), i).find((p) => p.name === o.name);
      if (near) repeats.push(`${o.name} (${near.unlockLevel} & ${o.unlockLevel})`);
    });
    expect(repeats).toEqual([]);
  });

  test("story rivals are rethemed but keep their ids", () => {
    expect(getOpponent("brakk")).toMatchObject({ name: "Brakk Stonefist", kind: "monster", species: "troll" });
    expect(getOpponent("ignis")).toMatchObject({ kind: "beast", species: "drake" });
    expect(getOpponent("zephyra").kind).toBe("human");
  });

  test("records against generated foes are saved and survive loading", () => {
    const { profile } = recordMatch(createProfile(), { result: "win", opponentId: "wild-3", rounds: 9, deckName: "A" });
    expect(profile.stats.byOpponent["wild-3"]).toMatchObject({ played: 1, wins: 1 });
    const loaded = sanitizeProfile(JSON.parse(JSON.stringify({ ...profile, settings: { ...profile.settings, lastOpponentId: "wild-3" } })));
    expect(loaded.stats.byOpponent["wild-3"].wins).toBe(1);
    expect(loaded.settings.lastOpponentId).toBe("wild-3");
    const junk = sanitizeProfile({ ...profile, stats: { ...profile.stats, byOpponent: { "wild-2": { played: 1, wins: 1, losses: 0, draws: 0 } } } });
    expect(junk.stats.byOpponent["wild-2"]).toBeUndefined();
  });
});
