import cardsJson from "../cards.json";
import { CARDS, COPY_LIMITS, getCard } from "./cardPool";
import { generateCardPool, seededRandom } from "./cardFactory";
import {
  buildThemedDeck,
  autoFillDeck,
  canAddCard,
  counterElement,
  validateDeck,
  DECK_SIZE,
} from "./deckRules";
import { buildOpponentDeck, getOpponent, OPPONENTS } from "./opponents";
import {
  FIRST_WIN_XP,
  MILESTONES,
  SHARDS_PER_LEVEL,
  deckSlots,
  levelForXp,
  levelProgress,
  levelUpRewards,
  xpForLevel,
} from "./journey";
import {
  CRAFT_COST,
  DUPLICATE_REFUND,
  PACK_COST,
  PACK_SIZE,
  PROFILE_VERSION,
  STARTING_SHARDS,
  addCards,
  craftCard,
  canCreateDeck,
  createDeck,
  createProfile,
  deleteDeck,
  nextChallenge,
  unlockedOpponents,
  openPack,
  recordMatch,
  sanitizeProfile,
} from "./progression";

const allCards = Object.fromEntries(CARDS.map((c) => [c.id, COPY_LIMITS[c.rarity]]));

describe("card pool", () => {
  test("is generated deterministically from the seed and matches cards.json", () => {
    expect(generateCardPool(2580)).toEqual(cardsJson);
    expect(generateCardPool(1)).not.toEqual(cardsJson);
  });

  test("has 100 unique spells, balanced across elements, stronger at higher rarity", () => {
    const spells = CARDS.filter((c) => !c.board);
    expect(new Set(spells.map((c) => c.id)).size).toBe(100);
    for (const el of ["Fire", "Water", "Earth", "Air"]) {
      expect(spells.filter((c) => c.element === el)).toHaveLength(25);
    }
    const avg = (rarity) => {
      const list = spells.filter((c) => c.rarity === rarity && c.type === "Attack");
      return list.reduce((s, c) => s + c.value, 0) / list.length;
    };
    expect(avg("Legendary")).toBeGreaterThan(avg("Rare"));
    expect(avg("Rare")).toBeGreaterThan(avg("Common"));
  });
});

describe("deck rules", () => {
  test("validates size, attacks, copy limits and ownership", () => {
    const legendary = CARDS.find((c) => c.rarity === "Legendary");
    const attacks = CARDS.filter((c) => c.type === "Attack" && c.rarity === "Common").slice(0, 6);
    const deck = [...attacks.flatMap((c) => [c.id, c.id, c.id]), legendary.id, legendary.id];
    const { valid, errors } = validateDeck(deck);
    expect(deck).toHaveLength(20);
    expect(valid).toBe(false);
    expect(errors.join(" ")).toMatch(/max 1 copy/);

    expect(validateDeck(deck.slice(0, 18)).errors.join(" ")).toMatch(/Add 2 more cards/);
    expect(validateDeck(deck, {}).errors.join(" ")).toMatch(/you only own 0/);
  });

  test("themed decks are always valid and lean towards their elements", () => {
    const random = seededRandom(7);
    for (let i = 0; i < 50; i++) {
      const deck = buildThemedDeck({ elements: ["Water"], random });
      expect(validateDeck(deck).valid).toBe(true);
    }
    const deck = buildThemedDeck({ elements: ["Water"], random });
    expect(deck.filter((id) => getCard(id).element === "Water").length).toBeGreaterThan(8);
  });

  test("canAddCard respects deck size, copy limits and ownership", () => {
    const card = CARDS.find((c) => c.rarity === "Rare");
    expect(canAddCard([card.id, card.id], card).ok).toBe(false);
    expect(canAddCard([], card, {}).reason).toBe("Not owned");
    expect(canAddCard([], card, { [card.id]: 1 }).ok).toBe(true);
  });

  test("auto-fill completes a deck using only owned cards", () => {
    const profile = createProfile();
    const filled = autoFillDeck([], profile.collection);
    expect(filled).toHaveLength(DECK_SIZE);
    expect(validateDeck(filled, profile.collection).valid).toBe(true);
  });

  test("Nyx counters your main element", () => {
    const fireDeck = buildThemedDeck({ elements: ["Fire"], random: seededRandom(3) });
    expect(counterElement("Fire")).toBe("Water");
    const ai = buildOpponentDeck("nyx", fireDeck, seededRandom(4));
    const water = ai.filter((id) => getCard(id).element === "Water").length;
    expect(water).toBeGreaterThan(5);
  });

  test("every opponent builds a valid deck in their style", () => {
    const fireDeck = buildThemedDeck({ elements: ["Fire"], random: seededRandom(3) });
    for (const o of OPPONENTS) {
      const deck = buildOpponentDeck(o, fireDeck);
      expect(validateDeck(deck).valid).toBe(true);
      expect(deck.every((id) => o.deck.rarities.includes(getCard(id).rarity))).toBe(true);
    }
    // Brakk is all attack: his deck keeps every attack it can and brings board cards on top.
    const brakk = buildOpponentDeck("brakk");
    expect(brakk.filter((id) => getCard(id).type === "Attack" && !getCard(id).board).length).toBeGreaterThanOrEqual(10);
    expect(brakk.filter((id) => getCard(id).board).length).toBeGreaterThanOrEqual(3);
  });

  test("Pip only uses Common cards", () => {
    const deck = buildOpponentDeck("pip");
    expect(deck.every((id) => getCard(id).rarity === "Common")).toBe(true);
  });
});

describe("starting out", () => {
  test("the starter decks are playable, mix 1, 2 and 3-aura cards, and bring board cards", () => {
    const profile = createProfile();
    for (const deck of profile.decks) {
      expect(validateDeck(deck.cards, profile.collection).valid).toBe(true);
      const costs = new Set(deck.cards.map((id) => getCard(id).cost));
      expect([...costs].sort()).toEqual([1, 2, 3]);
      expect(deck.cards.filter((id) => getCard(id).board).length).toBeGreaterThanOrEqual(5);
    }
  });

  test("saves from before board cards (version 5) get the starter board cards, and keep everything else", () => {
    const old = { ...createProfile(), version: 5, collection: { "lingering-flame-strike": 1 } };
    const profile = sanitizeProfile(old);
    expect(profile.collection["lingering-flame-strike"]).toBe(1);
    expect(profile.collection["char-stonewarden"]).toBe(1);
    expect(profile.collection["trap-spike-pit"]).toBe(2);
    // A current save is left alone.
    const now = sanitizeProfile({ ...createProfile(), collection: { "lingering-flame-strike": 1 } });
    expect(now.collection).toEqual({ "lingering-flame-strike": 1 });
  });

  test("Clash stakes multiply a win's rewards and divide a loss's", () => {
    const base = recordMatch(createProfile(), { result: "win", opponentId: "mara", rounds: 5, deckName: "D" }).reward;
    const doubled = recordMatch(createProfile(), { result: "win", opponentId: "mara", rounds: 5, deckName: "D", stakes: 2 }).reward;
    expect(doubled.shards).toBe(base.shards * 2);
    const lost = recordMatch(createProfile(), { result: "loss", opponentId: "mara", rounds: 5, deckName: "D" }).reward;
    const lostBig = recordMatch(createProfile(), { result: "loss", opponentId: "mara", rounds: 5, deckName: "D", stakes: 4 }).reward;
    expect(lostBig.shards).toBe(Math.round(lost.shards / 4));
  });
});

describe("journey", () => {
  test("XP curve: each level costs 50 XP more than the last", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(250);
    expect(xpForLevel(4)).toBe(450);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(249)).toBe(2);
    expect(levelForXp(250)).toBe(3);
    expect(levelForXp(xpForLevel(15))).toBe(15);
    expect(levelForXp(10 ** 9)).toBeGreaterThan(100); // the journey never ends
    expect(levelProgress(175)).toMatchObject({ level: 2, xpIntoLevel: 75, xpForNext: 150 });
  });

  test("story rivals are met in the story, not on the level timeline; they grow in difficulty", () => {
    expect(MILESTONES.filter((m) => m.kind === "opponent")).toEqual([]);
    const tiers = OPPONENTS.map((o) => o.tier);
    expect([...tiers].sort((a, b) => a - b)).toEqual(tiers);
  });

  test("level-up rewards add up shards, packs and milestones", () => {
    const r = levelUpRewards(2, 3);
    expect(r.shards).toBe(SHARDS_PER_LEVEL);
    expect(r.packs).toBe(1);
    expect(r.milestones.map((m) => m.id)).toEqual(expect.arrayContaining(["feature-packs", "reward-3"]));
    expect(deckSlots(1)).toBe(2);
    expect(deckSlots(7)).toBe(8);
  });
});

describe("progression", () => {
  test("a new profile has shards and two playable starter decks", () => {
    const profile = createProfile();
    expect(profile.shards).toBe(STARTING_SHARDS);
    expect(profile.decks).toHaveLength(2);
    for (const deck of profile.decks) expect(validateDeck(deck.cards, profile.collection).valid).toBe(true);
  });

  test("packs are locked until level 3", () => {
    expect(() => openPack(createProfile())).toThrow(/locked/);
  });

  test("opening a pack costs shards and adds cards", () => {
    const profile = { ...createProfile(), xp: xpForLevel(3) };
    const { profile: next, results } = openPack(profile, seededRandom(1));
    expect(results).toHaveLength(PACK_SIZE);
    const refunds = results.reduce((s, r) => s + r.refund, 0);
    expect(next.shards).toBe(profile.shards - PACK_COST + refunds);
    expect(getCard(results[PACK_SIZE - 1].id).rarity).not.toBe("Common");
    expect(() => openPack({ ...profile, shards: 0 })).toThrow();
  });

  test("copies above the limit become shards", () => {
    const card = CARDS.find((c) => c.rarity === "Legendary");
    const profile = { ...createProfile(), shards: 0, collection: { [card.id]: 1 } };
    const { profile: next, results } = addCards(profile, [card.id]);
    expect(results[0].refund).toBe(DUPLICATE_REFUND.Legendary);
    expect(next.shards).toBe(DUPLICATE_REFUND.Legendary);
    expect(next.collection[card.id]).toBe(1);
  });

  test("crafting spends shards and respects the copy limit", () => {
    const card = CARDS.find((c) => c.rarity === "Epic");
    let profile = { ...createProfile(), shards: CRAFT_COST.Epic * 3 };
    expect(() => craftCard(profile, card.id)).toThrow(); // crafting is locked at level 1
    profile = { ...profile, xp: xpForLevel(5) };
    profile = craftCard(profile, card.id);
    profile = craftCard(profile, card.id);
    expect(profile.collection[card.id]).toBe(2);
    expect(profile.shards).toBe(CRAFT_COST.Epic);
    expect(() => craftCard(profile, card.id)).toThrow();
  });

  test("free packs are used before shards", () => {
    const profile = { ...createProfile(), xp: xpForLevel(3), freePacks: 1, shards: 0 };
    const { profile: next } = openPack(profile, seededRandom(2));
    expect(next.freePacks).toBe(0);
    expect(() => openPack(next)).toThrow(/shards/);
  });

  test("recording matches updates rewards, XP, streaks and history", () => {
    let profile = createProfile();
    const pip = getOpponent("pip");
    let result = recordMatch(profile, { result: "win", opponentId: "pip", rounds: 9, deckName: "A" });
    expect(result.reward).toMatchObject({ shards: pip.reward.win, xp: pip.reward.xpWin + FIRST_WIN_XP, firstWin: true });
    profile = result.profile;
    result = recordMatch(profile, { result: "win", opponentId: "pip", rounds: 9, deckName: "A" });
    expect(result.reward.firstWin).toBe(false);
    profile = result.profile;
    expect(profile.stats.streak).toBe(2);
    profile = recordMatch(profile, { result: "loss", opponentId: "pip", rounds: 9, deckName: "A", forfeit: true }).profile;
    expect(profile.stats).toMatchObject({ played: 3, wins: 2, losses: 1, streak: 0, bestStreak: 2 });
    expect(profile.stats.byOpponent.pip).toMatchObject({ played: 3, wins: 2, losses: 1 });
    expect(profile.history[0]).toMatchObject({ forfeit: true, xp: 0, shards: 0, opponentId: "pip" });
  });

  test("levelling up grants shards, packs and unlocks rivals", () => {
    const profile = { ...createProfile(), xp: xpForLevel(3) - 10 };
    const before = profile.shards;
    const { profile: next, reward } = recordMatch(profile, { result: "loss", opponentId: "pip", rounds: 5, deckName: "A" });
    expect(reward.levelBefore).toBe(2);
    expect(reward.levelAfter).toBe(3);
    expect(reward.levelUp.packs).toBe(1);
    expect(next.freePacks).toBe(1);
    expect(next.shards).toBe(before + reward.shards + reward.levelUp.shards);
  });

  test("rivals met in the story and road foes by level are open; the next challenge is the first unbeaten one", () => {
    const profile = createProfile();
    expect(unlockedOpponents(profile)).toEqual([]);
    expect(nextChallenge(profile)).toBeNull();
    const lvl4 = { ...profile, xp: xpForLevel(4), story: { ...profile.story, met: ["pip", "mara", "brakk"] } };
    lvl4.stats = { ...profile.stats, byOpponent: { ...profile.stats.byOpponent, pip: { played: 1, wins: 1, losses: 0, draws: 0 } } };
    // Met rivals plus the road foe at level 3, in journey order.
    expect(unlockedOpponents(lvl4).map((o) => o.id)).toEqual(["pip", "mara", "wild-3", "brakk"]);
    expect(nextChallenge(lvl4).id).toBe("mara");
  });

  test("deck building needs level 2 and a free slot", () => {
    const profile = createProfile();
    expect(canCreateDeck(profile)).toBe(false);
    const lvl2 = { ...profile, xp: xpForLevel(2) };
    expect(canCreateDeck(lvl2)).toBe(true);
    const { profile: three } = createDeck(lvl2);
    const { profile: four } = createDeck(three);
    expect(canCreateDeck(four)).toBe(false); // 4 slots at level 2
  });

  test("deleting the active deck picks another", () => {
    const profile = createProfile();
    const next = deleteDeck(profile, profile.activeDeckId);
    expect(next.decks).toHaveLength(1);
    expect(next.activeDeckId).toBe(next.decks[0].id);
  });

  test("sanitizeProfile repairs bad saves and migrates version 1", () => {
    expect(sanitizeProfile(null).decks).toHaveLength(2);
    expect(sanitizeProfile({ version: 0 }).shards).toBe(STARTING_SHARDS);
    const good = createProfile();
    const messy = {
      ...good,
      shards: "lots",
      collection: { ...good.collection, "not-a-card": 3 },
      decks: [{ id: "d1", name: "Old", cards: ["not-a-card", CARDS[0].id] }, { bad: true }],
      activeDeckId: "missing",
    };
    const fixed = sanitizeProfile(messy);
    expect(fixed.shards).toBe(STARTING_SHARDS);
    expect(fixed.collection["not-a-card"]).toBeUndefined();
    expect(fixed.decks).toEqual([{ id: "d1", name: "Old", cards: [CARDS[0].id] }]);
    expect(fixed.activeDeckId).toBe("d1");
    expect(sanitizeProfile(JSON.parse(JSON.stringify(good)))).toEqual(good);

    const v1 = { version: 1, shards: 500, collection: good.collection, decks: good.decks, stats: { played: 5, wins: 3, losses: 2, draws: 0 } };
    const migrated = sanitizeProfile(v1);
    expect(migrated.version).toBe(PROFILE_VERSION);
    expect(migrated.shards).toBe(500);
    expect(migrated.xp).toBe(3 * 60 + 2 * 20);
    expect(migrated.stats.wins).toBe(3);
  });

  test("full collection can build a deck for every element", () => {
    for (const el of ["Fire", "Water", "Earth", "Air"]) {
      expect(validateDeck(buildThemedDeck({ elements: [el], collection: allCards }), allCards).valid).toBe(true);
    }
  });
});

describe("settings", () => {
  test("new players get sound on and the tutorial still to come", () => {
    expect(createProfile().settings).toMatchObject({ muted: false, tutorialDone: false, tipsSeen: [] });
  });

  test("volumes are clamped, junk is dropped, and older saves that have played skip the tutorial", () => {
    const veteran = sanitizeProfile({
      ...createProfile(),
      stats: { ...createProfile().stats, played: 12 },
      settings: { aiSpeed: "fast", sfxVolume: 3, musicVolume: "loud", muted: "yes", tipsSeen: ["rift", "rift", 4] },
    });
    expect(veteran.settings).toMatchObject({ aiSpeed: "fast", sfxVolume: 1, musicVolume: 0.35, muted: false, tutorialDone: true, tipsSeen: ["rift"] });
    expect(sanitizeProfile({ ...createProfile(), settings: null }).settings.tutorialDone).toBe(false);
    expect(sanitizeProfile({ ...createProfile(), settings: { tutorialDone: false } }).settings.tutorialDone).toBe(false);
  });
});
