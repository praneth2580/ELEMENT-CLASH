import { ELEMENT_IDS } from "../../cards/elements/elements";
import { RARITY_IDS } from "../../cards/rarities/rarities";
import { FAMILIES, FAMILY_IDS } from "../../cards/types/families";
import { validateCard } from "../../cards/validation/validateCard";
import { ROLE_IDS, generateName, generateQuickCard } from "./quickGenerate";

describe("quick card generator", () => {
  test("every combination of choices gives a valid card within its budget", () => {
    const problems = [];
    for (const family of FAMILY_IDS)
      for (const element of ELEMENT_IDS)
        for (const role of ROLE_IDS)
          for (const rarity of RARITY_IDS)
            for (const seed of [1, 2, 3]) {
              const card = generateQuickCard({ family, element, role, rarity, seed });
              const v = validateCard(card);
              if (v.state !== "valid" || v.budget.ratio > 1) {
                problems.push(`${family}/${element}/${role}/${rarity}/${seed}: ${v.state} ${v.errors.join("; ")} ratio ${v.budget?.ratio.toFixed(2)}`);
              }
            }
    expect(problems.slice(0, 10)).toEqual([]);
  });

  test("uses most of the budget, matches the choices and respects ability limits", () => {
    for (const family of FAMILY_IDS) {
      const card = generateQuickCard({ family, element: "Water", role: "defense", rarity: "Legendary", seed: 7 });
      expect(card).toMatchObject({ family, element: "Water", rarity: "Legendary", origin: "custom" });
      expect(FAMILIES[family].subtypes).toContain(card.subtype);
      expect(card.abilities.length).toBeGreaterThanOrEqual(1);
      expect(card.abilities.length).toBeLessThanOrEqual(FAMILIES[family].maxAbilities);
      expect(validateCard(card).budget.ratio).toBeGreaterThan(0.6);
    }
  });

  test("is repeatable per seed, varies between seeds and keeps a chosen name", () => {
    const opts = { family: "Character", element: "Fire", role: "offense", rarity: "Rare" };
    const strip = ({ id, visual, ...rest }) => rest;
    expect(strip(generateQuickCard({ ...opts, seed: 5 }))).toEqual(strip(generateQuickCard({ ...opts, seed: 5 })));
    const names = new Set([1, 2, 3, 4, 5, 6].map((seed) => generateQuickCard({ ...opts, seed }).name));
    expect(names.size).toBeGreaterThan(1);
    expect(generateQuickCard({ ...opts, name: "  Pyre Knight " }).name).toBe("Pyre Knight");
    expect(generateName("Earth", "Guardian", () => 0)).toBe("Stone Warden");
  });
});
