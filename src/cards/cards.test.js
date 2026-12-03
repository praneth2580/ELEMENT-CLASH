import { render } from "@testing-library/react";
import legacyCards from "../cards.json";
import { ABILITY_LIBRARY, describeAbility, newAbility, resolveAbilities, scoreAbility, validateAbility } from "./abilities/abilities";
import { applyStatus } from "./abilities/statusEffects";
import { ATTRIBUTES, coerceAttribute, formatAttribute, validateAttribute } from "./attributes/registry";
import { fromLegacy, isDuelReady, toBattleCard } from "./core/legacy";
import { migrateCard, sanitizeCard } from "./core/migrate";
import { BASE_CARDS, collectionCode, getBaseCard, withCustom } from "./core/registry";
import { cloneCard, createCard } from "./core/schema";
import { ELEMENT_IDS, ELEMENTS, resistanceModifiers } from "./elements/elements";
import { findSynergy } from "./elements/synergies";
import {
  CARD_XP_PER_PLAY,
  applyUpgrade,
  buildFusion,
  effectiveBattleCard,
  effectiveCard,
  evolutionStatus,
  evolve,
  fuseCards,
  fusionStatus,
  getProgress,
  levelUp,
  levelUpStatus,
  recordCardUsage,
  salvageCopy,
  salvageStatus,
  upgradeOptions,
  upgradePoints,
  xpToNextLevel,
} from "./progression/cardProgression";
import { RARITY_IDS } from "./rarities/rarities";
import CardView from "./rendering/CardView";
import { FAMILIES, FAMILY_IDS, defaultStats } from "./types/families";
import { cardTheme } from "./themes/themes";
import { computeBudget, validateCard } from "./validation/validateCard";
import { createProfile, sanitizeProfile } from "../scripts/progression";
import { completionStats, queryCollection, EMPTY_COLLECTION_FILTERS } from "../features/card-collection/collectionQuery";
import { changeType, copyForEditing, exportCard, importCards } from "../features/card-workshop/workshopIO";

const byId = (id) => getBaseCard(id);
const withCopies = (profile, id, n) => ({ ...profile, collection: { ...profile.collection, [id]: n } });
const at = (profile, id, progress) => ({ ...profile, cardProgress: { ...profile.cardProgress, [id]: { ...getProgress(profile, id), ...progress } } });

describe("registry and migration", () => {
  test("every original card migrates and converts back to exactly the record the duel engine uses", () => {
    for (const card of legacyCards) {
      const def = getBaseCard(card.id);
      expect(def.family).toBe("Spell");
      expect(isDuelReady(def)).toBe(true);
      expect(toBattleCard(def)).toEqual(card);
      expect(migrateCard(card).id).toBe(card.id);
    }
  });

  test("covers all six families, five elements and six rarities", () => {
    for (const f of FAMILY_IDS) expect(BASE_CARDS.some((c) => c.family === f)).toBe(true);
    for (const e of ELEMENT_IDS) expect(BASE_CARDS.some((c) => c.element === e)).toBe(true);
    for (const r of RARITY_IDS) expect(BASE_CARDS.some((c) => c.rarity === r)).toBe(true);
    expect(new Set(BASE_CARDS.map((c) => c.id)).size).toBe(BASE_CARDS.length);
  });

  test("no base card is invalid, and only the Mythic boss is over budget", () => {
    const results = BASE_CARDS.map((c) => [c.id, validateCard(c)]);
    expect(results.filter(([, v]) => v.state === "invalid").map(([id, v]) => `${id}: ${v.errors}`)).toEqual([]);
    expect(results.filter(([, v]) => v.budget.ratio > 1).map(([id]) => id)).toEqual(["char-ashen-wyrm"]);
  });

  test("base definitions are frozen; board cards are duel-ready through their duel spec", () => {
    const knight = byId("char-ember-knight");
    expect(Object.isFrozen(knight)).toBe(true);
    expect(Object.isFrozen(knight.stats)).toBe(true);
    expect(isDuelReady(knight)).toBe(true);
    expect(knight.duel).toMatchObject({ kind: "unit", cost: 3, attack: 5, health: 14 });
    expect(toBattleCard(knight)).toBeNull(); // not a legacy spell
    expect(BASE_CARDS.every(isDuelReady)).toBe(true);
  });

  test("collection codes and custom lookups", () => {
    expect(collectionCode(BASE_CARDS[0])).toBe(`EC 001/${BASE_CARDS.length}`);
    const custom = createCard({ name: "Test" });
    const reg = withCustom([custom]);
    expect(reg.get(custom.id)).toBe(custom);
    expect(reg.get(BASE_CARDS[0].id)).toBe(BASE_CARDS[0]);
    expect(collectionCode(custom)).toMatch(/^CU-/);
  });
});

describe("elements", () => {
  test("strengths follow the duel cycle and resistances agree with them", () => {
    expect(ELEMENTS.Fire.strongAgainst).toEqual(["Air"]);
    expect(ELEMENTS.Fire.weakAgainst).toEqual(["Water"]);
    expect(ELEMENTS.Neutral.strongAgainst).toEqual([]);
    expect(resistanceModifiers("Fire")).toMatchObject({ Fire: 0.2, Water: -0.25, Air: 0.1 });
    expect(Object.values(resistanceModifiers("Neutral")).every((v) => v === 0)).toBe(true);
  });

  test("synergies are order-independent and configurable", () => {
    expect(findSynergy("Fire", "Air").name).toBe("Firestorm");
    expect(findSynergy("Air", "Fire").name).toBe("Firestorm");
    expect(findSynergy("Water", "Earth").name).toBe("Mudslide");
    expect(findSynergy("Fire", "Fire")).toBeNull();
    expect(findSynergy("Neutral", "Fire")).toBeNull();
  });
});

describe("attributes", () => {
  test("validate kinds and limits", () => {
    expect(validateAttribute("health", 50)).toBeNull();
    expect(validateAttribute("health", 0)).toMatch(/between/);
    expect(validateAttribute("critChance", 12.5)).toMatch(/whole/);
    expect(validateAttribute("cleanse", "yes")).toMatch(/on or off/);
    expect(validateAttribute("equipmentSlot", "boots")).toMatch(/invalid/);
    expect(validateAttribute("characterRestrictions", ["Warrior", "Pirate"])).toMatch(/invalid/);
    expect(validateAttribute("nope", 1)).toMatch(/Unknown/);
  });

  test("coerce clamps untrusted values and formatting is readable", () => {
    expect(coerceAttribute("attack", 500)).toBe(ATTRIBUTES.attack.max);
    expect(coerceAttribute("attack", "12")).toBe(12);
    expect(coerceAttribute("target", "everyone!")).toBeUndefined();
    expect(formatAttribute("critChance", 15)).toBe("15%");
    expect(formatAttribute("attackModifier", 4)).toBe("+4");
    expect(formatAttribute("duration", 3)).toBe("3 turns");
    expect(formatAttribute("characterRestrictions", [])).toBe("Any");
  });
});

describe("validation and balance", () => {
  test("every family's default card is valid apart from needing abilities where required", () => {
    for (const family of FAMILY_IDS) {
      const card = createCard({ family });
      const v = validateCard(card);
      if (family === "Relic" || family === "Field") {
        expect(v.state).toBe("invalid");
        expect(v.errors.join(" ")).toMatch(/ability/);
        card.abilities = [newAbility()];
        expect(validateCard(card).state).not.toBe("invalid");
      } else {
        expect(v.errors).toEqual([]);
      }
    }
  });

  test("missing required, out-of-range and foreign attributes are invalid", () => {
    const card = createCard({ family: "Character" });
    delete card.stats.health;
    expect(validateCard(card).errors.join(" ")).toMatch(/Health is required/);
    card.stats.health = 999;
    expect(validateCard(card).errors.join(" ")).toMatch(/between/);
    card.stats.health = 50;
    card.stats.equipmentSlot = "weapon";
    expect(validateCard(card).errors.join(" ")).toMatch(/doesn't apply/);
  });

  test("optional attributes may be omitted", () => {
    const card = createCard({ family: "Character" });
    expect(Object.keys(card.stats).sort()).toEqual(Object.keys(FAMILIES.Character.attributes.required).sort());
    expect(validateCard(card).state).toBe("valid");
  });

  test("custom cards over budget become experimental, then restricted; rarity never changes the budget", () => {
    const card = createCard({ family: "Spell", subtype: "Attack" });
    // Attribute and ability points share one pool (36 for a 0-aura spell), so
    // unused ability budget can pay for stronger attributes — a real trade-off.
    card.stats = { ...card.stats, auraCost: 0, damage: 30 };
    expect(validateCard(card).state).toBe("valid");
    card.stats.damage = 40;
    expect(validateCard(card).state).toBe("experimental");
    card.stats.damage = 60;
    expect(validateCard(card).state).toBe("restricted");
    card.stats.auraCost = 6; // paying aura buys budget back
    expect(validateCard(card).state).toBe("valid");
    const common = computeBudget({ ...card, rarity: "Common" });
    const mythic = computeBudget({ ...card, rarity: "Mythic" });
    expect(mythic).toEqual(common);
  });

  test("visual changes never change the budget", () => {
    const card = cloneCard(byId("char-galeblade"));
    const before = computeBudget(card);
    card.visual = { ...card.visual, frame: "gilded", background: "abyss", variant: "full-art", finish: "prismatic" };
    expect(computeBudget(card)).toEqual(before);
  });
});

describe("abilities", () => {
  test("library references resolve and describe themselves", () => {
    const [a] = resolveAbilities([{ ref: "tidal-mend" }]);
    expect(a.name).toBe("Tidal Mend");
    expect(describeAbility(a)).toMatch(/At the start of your turn, if health is below 50%: restore 8 health to yourself/);
    expect(resolveAbilities([{ ref: "missing" }])).toEqual([]);
  });

  test("validation catches broken abilities", () => {
    expect(validateAbility(newAbility())).toEqual([]);
    expect(validateAbility({ ...newAbility(), trigger: "whenever" }).join()).toMatch(/trigger/);
    expect(validateAbility({ ...newAbility(), effects: [] }).join()).toMatch(/effect/);
    expect(validateAbility({ ...newAbility(), effects: [{ type: "damage", value: 0 }] }).join()).toMatch(/1 to 99/);
    expect(validateAbility({ ...newAbility(), conditions: [{ type: "healthBelow", value: 150 }] }).join()).toMatch(/invalid/);
  });

  test("strength scales with value, targets and frequency, and drops with cost, cooldown and conditions", () => {
    const base = { ...newAbility(), effects: [{ type: "damage", value: 10 }], auraCost: 0, cooldown: 0 };
    const s = scoreAbility(base);
    expect(scoreAbility({ ...base, effects: [{ type: "damage", value: 20 }] })).toBeGreaterThan(s);
    expect(scoreAbility({ ...base, target: "allEnemies" })).toBeGreaterThan(s);
    expect(scoreAbility({ ...base, trigger: "onTurnStart" })).toBeGreaterThan(s);
    expect(scoreAbility({ ...base, auraCost: 3 })).toBeLessThan(s);
    expect(scoreAbility({ ...base, cooldown: 2 })).toBeLessThan(s);
    expect(scoreAbility({ ...base, conditions: [{ type: "chance", value: 25 }] })).toBeLessThan(s);
    expect(Object.keys(ABILITY_LIBRARY).length).toBeGreaterThan(3);
  });

  test("status effects follow their stacking rules", () => {
    let active = applyStatus([], { id: "burn", value: 3, duration: 2 });
    active = applyStatus(active, { id: "burn", value: 3, duration: 1 });
    expect(active).toEqual([{ id: "burn", value: 6, duration: 2, stacks: 2 }]);
    let stun = applyStatus([], { id: "stun", duration: 1 });
    stun = applyStatus(stun, { id: "stun", duration: 3 });
    expect(stun[0].duration).toBe(1);
    let frozen = applyStatus([], { id: "freeze", duration: 1 });
    frozen = applyStatus(frozen, { id: "freeze", duration: 2 });
    expect(frozen[0]).toMatchObject({ duration: 2, stacks: 1 });
  });
});

describe("sanitising untrusted cards", () => {
  test("drops unknown fields, clamps values and never trusts battle data or origin", () => {
    const { card, notes } = sanitizeCard({
      schemaVersion: 2,
      id: "custom-x<script>",
      name: "  Evil  ",
      family: "Character",
      subtype: "Wizard",
      element: "Shadow",
      rarity: "Ultra",
      stats: { health: 9999, attack: "7", equipmentSlot: "weapon", hacked: 1 },
      abilities: [{ name: "A", trigger: "manual", target: "enemy", effects: [{ type: "damage", value: 500 }, { type: "nuke", value: 1 }] }],
      battle: { type: "Attack", value: 999, cost: 0 },
      origin: "base",
      extra: "ignored",
    });
    expect(card.id).toBe("custom-xscript");
    expect(card.name).toBe("Evil");
    expect(card).toMatchObject({ subtype: "Warrior", element: "Neutral", rarity: "Common", origin: "custom" });
    expect(card.stats).toEqual({ health: ATTRIBUTES.health.max, attack: 7 });
    expect(card.abilities[0].effects).toEqual([{ type: "damage", value: 99 }]);
    expect(card.battle).toBeUndefined();
    expect(card.extra).toBeUndefined();
    expect(notes.length).toBeGreaterThan(0);
  });

  test("import/export round-trips and imports can't overwrite base cards", () => {
    const original = copyForEditing(byId("relic-ember-idol"));
    const text = exportCard(original);
    const { cards, error } = importCards(text);
    expect(error).toBeNull();
    expect(cards[0].card.name).toBe(original.name);
    expect(cards[0].card.stats).toEqual(original.stats);

    const hostile = importCards(JSON.stringify({ ...BASE_CARDS[0], name: "Takeover" }));
    expect(hostile.cards[0].card.id).not.toBe(BASE_CARDS[0].id);
    expect(hostile.cards[0].card.id).toMatch(/^custom-/);
    expect(isDuelReady(hostile.cards[0].card)).toBe(false);
    expect(importCards("not json").error).toMatch(/JSON/);
  });

  test("changing a design's type keeps applicable attributes and fills required ones", () => {
    const spell = createCard({ family: "Spell" });
    const trap = changeType(spell, "Trap", "Damage");
    expect(trap.family).toBe("Trap");
    expect(trap.stats).toMatchObject(defaultStats("Trap", "Damage"));
    expect(trap.stats.auraCost).toBeUndefined();
    const weapon = changeType(createCard({ family: "Equipment" }), "Equipment", "Helmet");
    expect(weapon.stats.equipmentSlot).toBe("helmet");
    expect(validateCard(weapon).errors).toEqual([]);
  });
});

describe("card progression", () => {
  const strike = byId(legacyCards[0].id);

  test("levelling needs ownership, card XP and shards", () => {
    let profile = createProfile();
    expect(levelUpStatus(profile, byId("char-ember-knight")).ok).toBe(false);
    profile = withCopies(profile, strike.id, 2);
    expect(levelUpStatus(profile, strike).reason).toMatch(/card XP/);
    profile = recordCardUsage(profile, [strike.id, strike.id, strike.id], "win");
    expect(getProgress(profile, strike.id).xp).toBeGreaterThanOrEqual(3 * CARD_XP_PER_PLAY);
    expect(getProgress(profile, strike.id).mastery.uses).toBe(3);
    const shards = profile.shards;
    profile = levelUp(profile, strike);
    expect(getProgress(profile, strike.id).level).toBe(2);
    expect(profile.shards).toBeLessThan(shards);
  });

  test("card usage only counts owned cards", () => {
    const profile = recordCardUsage(createProfile(), ["char-ember-knight"], "win");
    expect(profile.cardProgress["char-ember-knight"]).toBeUndefined();
  });

  test("upgrades spend points and change the duel card the engine receives, never the base", () => {
    let profile = at(withCopies(createProfile(), strike.id, 2), strike.id, { level: 3 });
    expect(upgradePoints(getProgress(profile, strike.id)).free).toBe(2);
    expect(upgradeOptions(strike).map((u) => u.key)).toEqual(expect.arrayContaining(["damage", "special", "auraCost"]));
    profile = applyUpgrade(profile, strike, "damage");
    profile = applyUpgrade(profile, strike, "special");
    expect(() => applyUpgrade(profile, strike, "damage")).toThrow(/points/);

    const battle = effectiveBattleCard(strike, getProgress(profile, strike.id));
    expect(battle.value).toBe(legacyCards[0].value + 1 + 1); // +1 growth at level 3, +1 upgrade
    expect(battle.special.value).toBe(legacyCards[0].special.value + 1);
    expect(toBattleCard(strike)).toEqual(legacyCards[0]);

    const shown = effectiveCard(strike, getProgress(profile, strike.id));
    expect(shown.stats.damage).toBe(battle.value);
    expect(shown.battle).toEqual(battle);
  });

  test("non-duel cards grow through their family stats and awaken their extra ability", () => {
    const wyrm = byId("char-ashen-wyrm");
    const awakened = effectiveCard(wyrm, { level: 10, stage: 2, upgrades: { attack: 2 }, mastery: { uses: 0 }, history: [] });
    expect(awakened.stats.health).toBeGreaterThan(wyrm.stats.health);
    expect(awakened.stats.attack).toBeGreaterThan(wyrm.stats.attack + 4);
    expect(awakened.abilities.map((a) => a.name)).toContain("Ashen Rebirth");
    expect(wyrm.stats.health).toBe(140);
  });

  test("evolution checks level, copies, mastery and shards", () => {
    let profile = { ...withCopies(createProfile(), strike.id, 1), shards: 1000 };
    profile = at(profile, strike.id, { level: 5 });
    let status = evolutionStatus(profile, strike);
    expect(status.ok).toBe(false);
    expect(status.requirements.find((r) => r.label.startsWith("Own")).met).toBe(false);
    profile = withCopies(profile, strike.id, 2);
    expect(evolutionStatus(profile, strike).ok).toBe(true);
    profile = evolve(profile, strike);
    expect(getProgress(profile, strike.id).stage).toBe(1);
    status = evolutionStatus(at(profile, strike.id, { level: 8 }), strike);
    expect(status.requirements.find((r) => r.label.startsWith("Mastery")).met).toBe(false);
  });

  test("salvaging keeps one copy and never breaks a deck", () => {
    let profile = createProfile();
    const id = profile.decks[0].cards[0];
    const def = byId(id);
    expect(salvageStatus(profile, def).ok).toBe(false); // starter decks use both copies
    profile = withCopies(profile, id, 3);
    const shards = profile.shards;
    profile = salvageCopy(profile, def);
    expect(profile.collection[id]).toBe(2);
    expect(profile.shards).toBeGreaterThan(shards);
  });

  test("fusion needs matching type, levels and elements, and creates a new custom card", () => {
    const a = byId("char-ember-knight");
    const b = byId("char-galeblade");
    let profile = { ...withCopies(withCopies(createProfile(), a.id, 1), b.id, 1), shards: 1000 };
    expect(fusionStatus(profile, a, b).reasons.join(" ")).toMatch(/level 3/);
    profile = at(at(profile, a.id, { level: 3 }), b.id, { level: 3 });
    const status = fusionStatus(profile, a, b);
    expect(status.ok).toBe(true);
    expect(status.synergy.name).toBe("Firestorm");
    expect(fusionStatus(profile, a, byId("char-tidecaller")).ok).toBe(false);

    const { profile: next, card } = fuseCards(profile, a, b);
    expect(card.origin).toBe("fusion");
    expect(card.rarity).toBe("Epic");
    expect(card.meta.fusion.parents).toEqual([a.id, b.id]);
    expect(card.abilities[0].name).toBe("Firestorm");
    expect(next.collection[a.id]).toBeUndefined();
    expect(next.collection[card.id]).toBe(1);
    expect(next.customCards).toHaveLength(1);
    expect(validateCard(card).state).not.toBe("invalid");
    expect(buildFusion(a, b).name).toMatch(/^Firestorm/);
  });
});

describe("persistence", () => {
  test("card progress, designs, favourites and fusions survive a save/load and bad data is dropped", () => {
    const design = createCard({ family: "Trap", name: "Snare" });
    const profile = {
      ...createProfile(),
      cardProgress: { [legacyCards[0].id]: { level: 3, xp: 5, upgrades: { damage: 1 }, stage: 0, mastery: { uses: 4, wins: 2 }, history: [] }, "not-a-card": { level: 9 } },
      customCards: [design, { id: "evil", name: "x" }],
      favourites: [legacyCards[0].id, "nope"],
      fusionHistory: [{ id: "custom-a", parents: ["x", "y"], at: "t" }, "junk"],
    };
    const loaded = sanitizeProfile(JSON.parse(JSON.stringify(profile)));
    expect(loaded.cardProgress[legacyCards[0].id]).toMatchObject({ level: 3, upgrades: { damage: 1 } });
    expect(loaded.cardProgress["not-a-card"]).toBeUndefined();
    expect(loaded.customCards.map((c) => c.id)).toEqual([design.id]);
    expect(loaded.favourites).toEqual([legacyCards[0].id]);
    expect(loaded.fusionHistory).toHaveLength(1);
    expect(sanitizeProfile(JSON.parse(JSON.stringify(loaded)))).toEqual(loaded);
  });

  test("impossible upgrade spending is reset on load", () => {
    const raw = { ...createProfile(), cardProgress: { [legacyCards[0].id]: { level: 1, stage: 0, upgrades: { damage: 4 } } } };
    expect(sanitizeProfile(raw).cardProgress[legacyCards[0].id].upgrades).toEqual({});
  });
});

describe("collection queries", () => {
  const profile = { ...createProfile(), favourites: ["char-ember-knight"] };
  const all = BASE_CARDS;

  test("filters by family, subtype, element, rarity, ownership and favourites", () => {
    const q = (f) => queryCollection(all, profile, { ...EMPTY_COLLECTION_FILTERS, ...f });
    expect(q({ family: "Relic" }).every((r) => r.def.family === "Relic")).toBe(true);
    expect(q({ family: "Character", subtype: "Dragon" }).map((r) => r.def.id)).toEqual(["char-ashen-wyrm"]);
    expect(q({ element: "Neutral" }).every((r) => r.def.element === "Neutral")).toBe(true);
    expect(q({ rarity: "Mythic" })).toHaveLength(2);
    expect(q({ ownership: "owned" }).every((r) => r.owned > 0)).toBe(true);
    expect(q({ ownership: "favourites" }).map((r) => r.def.id)).toEqual(["char-ember-knight"]);
    expect(q({ ownership: "duel" })).toHaveLength(BASE_CARDS.length);
    expect(q({ search: "tidecaller" })).toHaveLength(1);
    expect(q({ minLevel: 2 })).toHaveLength(0);
  });

  test("sorts by name, rarity and power", () => {
    const names = queryCollection(all, profile, { ...EMPTY_COLLECTION_FILTERS, sort: "name" }).map((r) => r.def.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(queryCollection(all, profile, { ...EMPTY_COLLECTION_FILTERS, sort: "rarity" })[0].def.rarity).toBe("Mythic");
    expect(queryCollection(all, profile, { ...EMPTY_COLLECTION_FILTERS, sort: "power" })[0].def.id).toBe("char-ashen-wyrm");
  });

  test("completion statistics", () => {
    const stats = completionStats(all, profile);
    expect(stats.overall.total).toBe(BASE_CARDS.length);
    expect(stats.overall.have).toBe(Object.keys(profile.collection).length);
    expect(stats.byFamily.find((f) => f.id === "Spell").total).toBeGreaterThan(100);
  });
});

describe("rendering", () => {
  test("every base card renders its family layout, element theme and rarity finish", () => {
    for (const card of BASE_CARDS) {
      const { container, unmount } = render(<CardView card={card} />);
      const root = container.firstChild;
      expect(root).toHaveClass("cv", `fam-${card.family.toLowerCase()}`, `el-${card.element.toLowerCase()}`);
      expect(root.className).toContain(cardTheme(card).classes.split(" ")[3]); // rarity frame
      expect(container).toHaveTextContent(card.name);
      unmount();
    }
  });

  test("cards with only required attributes render without empty stats", () => {
    for (const family of FAMILY_IDS) {
      const card = createCard({ family, name: `Bare ${family}` });
      const { container, unmount } = render(<CardView card={card} />);
      expect(container).toHaveTextContent(`Bare ${family}`);
      expect(container.textContent).not.toMatch(/undefined|NaN/);
      unmount();
    }
  });

  test("abilities render their rules text; board cards show their duel rules and cost", () => {
    const { container, unmount } = render(<CardView card={{ ...byId("char-tidecaller"), duel: undefined }} size="lg" />);
    expect(container).toHaveTextContent("Undertow");
    expect(container).toHaveTextContent(/if the enemy is Freeze/);
    unmount();
    const unit = render(<CardView card={byId("char-tidecaller")} size="lg" />).container;
    expect(unit).toHaveTextContent("At the end of your turn, restore 4 HP.");
    expect(unit).toHaveTextContent(/Unit/);
    expect(unit.querySelector(".cv-cost")).toHaveTextContent("3");
  });

  test("legacy card fields still render through the adapter", () => {
    const def = fromLegacy(legacyCards[0]);
    const { container } = render(<CardView card={def} displayValue={99} />);
    expect(container).toHaveTextContent("Deal 99 damage");
  });
});

describe("card art subjects", () => {
  test("every subject the workshop offers has a pre-rendered image", () => {
    // eslint-disable-next-line global-require
    const { EMBLEM_IDS } = require("./rendering/CardArtwork");
    // eslint-disable-next-line global-require
    const SUBJECT_IMAGES = require("./rendering/subjects.js").default;
    expect(EMBLEM_IDS.filter((id) => !SUBJECT_IMAGES[id])).toEqual([]);
  });
});
