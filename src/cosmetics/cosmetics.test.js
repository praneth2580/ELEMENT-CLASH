import { COSMETICS, backForOpponent, cosmeticProgress, deckBack, deckCover, isCosmeticUnlocked, unlockedCosmetics } from "./cosmetics";
import { createProfile, sanitizeProfile, uniqueOwned } from "../scripts/progression";
import { getOpponent } from "../scripts/opponents";
import { xpForLevel } from "../scripts/journey";

describe("cosmetics", () => {
  test("ids are unique and every design has its art keys", () => {
    expect(new Set(COSMETICS.map((c) => c.id)).size).toBe(COSMETICS.length);
    for (const c of COSMETICS) {
      expect(c.palette.lattice).toHaveLength(2);
      expect(c.palette.gem).toHaveLength(2);
      expect(c.emblem).toBeTruthy();
      expect(c.unlock.text).toBeTruthy();
    }
  });

  test("a new player has only Classic", () => {
    const profile = createProfile();
    expect(unlockedCosmetics(profile)).toEqual(["classic"]);
    // and has some way to go towards the collection design
    expect(uniqueOwned(profile)).toBeLessThan(80);
  });

  test("kingdoms unlock with their story chapter", () => {
    const base = createProfile();
    const profile = { ...base, story: { ...base.story, completed: ["fire", "water"] } };
    expect(isCosmeticUnlocked(profile, "ember")).toBe(true);
    expect(isCosmeticUnlocked(profile, "tide")).toBe(true);
    expect(isCosmeticUnlocked(profile, "root")).toBe(false);
    expect(isCosmeticUnlocked(profile, "sky")).toBe(false);
  });

  test("Nyx and the Sovereign unlock by beating them", () => {
    const base = createProfile();
    const beat = (id) => ({ ...base, stats: { ...base.stats, byOpponent: { ...base.stats.byOpponent, [id]: { played: 3, wins: 1, losses: 2, draws: 0 } } } });
    expect(isCosmeticUnlocked(base, "nyx")).toBe(false);
    expect(isCosmeticUnlocked(beat("nyx"), "nyx")).toBe(true);
    expect(isCosmeticUnlocked(beat("nyx"), "sovereign")).toBe(false);
    expect(isCosmeticUnlocked(beat("sovereign"), "sovereign")).toBe(true);
  });

  test("feats report progress and unlock at their target", () => {
    const base = createProfile();
    expect(cosmeticProgress({ ...base, rift: { ...base.rift, best: 4 } }, "rift")).toEqual({ have: 4, need: 10 });
    expect(isCosmeticUnlocked({ ...base, rift: { ...base.rift, best: 10 } }, "rift")).toBe(true);
    expect(isCosmeticUnlocked({ ...base, stats: { ...base.stats, bestStreak: 5 } }, "streak")).toBe(true);
    expect(isCosmeticUnlocked({ ...base, xp: xpForLevel(5) }, "iron")).toBe(true);
    expect(isCosmeticUnlocked({ ...base, xp: xpForLevel(5) }, "champion")).toBe(false);
  });

  test("opponents deal from their own backs", () => {
    expect(backForOpponent(getOpponent("ignis"))).toBe("ember");
    expect(backForOpponent(getOpponent("mara"))).toBe("tide");
    expect(backForOpponent(getOpponent("brakk"))).toBe("root");
    expect(backForOpponent(getOpponent("zephyra"))).toBe("sky");
    expect(backForOpponent(getOpponent("nyx"))).toBe("nyx");
    expect(backForOpponent(getOpponent("sovereign"), { rift: true })).toBe("sovereign");
    expect(backForOpponent({ id: "rift-3", elements: ["Fire"] }, { rift: true })).toBe("rift");
    expect(backForOpponent({ id: "x", elements: [] })).toBe("classic");
  });

  test("a deck's look survives a reload; unknown designs fall back to Classic", () => {
    const base = createProfile();
    const [a, b] = base.decks;
    const saved = { ...base, decks: [{ ...a, back: "nyx", cover: "ember" }, { ...b, back: "not-a-design", cover: "classic" }] };
    const loaded = sanitizeProfile(JSON.parse(JSON.stringify(saved)));
    expect(loaded.decks[0]).toMatchObject({ back: "nyx", cover: "ember" });
    expect(loaded.decks[1].back).toBeUndefined();
    expect(loaded.decks[1].cover).toBeUndefined();
    expect(deckBack(loaded.decks[1]).id).toBe("classic");
    expect(deckCover(loaded.decks[0]).id).toBe("ember");
  });
});
