import React, { useMemo, useState } from "react";
import { effectiveCard, getProgress } from "../../cards/progression/cardProgression";
import CardView from "../../cards/rendering/CardView";
import { computeBudget } from "../../cards/validation/validateCard";
import { useProfile } from "../../state/ProfileContext";
import { AbilityDetails, AttributeTable } from "./CardFacts";

// Side-by-side comparison of two cards (as the player owns them). Numeric
// attributes they share show the difference.

export default function CompareView({ card }) {
  const { profile, registry } = useProfile();
  const [otherId, setOtherId] = useState("");
  const options = useMemo(
    () =>
      registry
        .all()
        .filter((d) => d.id !== card.id && d.origin !== "custom")
        .sort((a, b) => (a.family === card.family ? -1 : 0) - (b.family === card.family ? -1 : 0) || a.name.localeCompare(b.name)),
    [registry, card]
  );
  const otherDef = registry.get(otherId);
  const other = otherDef && (profile.collection[otherId] ? effectiveCard(otherDef, getProgress(profile, otherId)) : otherDef);
  const budgetA = computeBudget(card);
  const budgetB = other && computeBudget(other);

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="ec-label">Compare with</span>
        <select className="ec-input mt-1 text-sm" value={otherId} onChange={(e) => setOtherId(e.target.value)}>
          <option value="">Choose a card…</option>
          {options.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} — {d.family} · {d.element} · {d.rarity}
            </option>
          ))}
        </select>
      </label>
      {other && (
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          {[
            [card, other, budgetA],
            [other, card, budgetB],
          ].map(([c, against, budget]) => (
            <div key={c.id} className="min-w-0 space-y-4">
              <div className="flex justify-center">
                <CardView card={c} size="sm" />
              </div>
              <p className="flex justify-center">
                <span className="ec-tag tabular">
                  Power <b className="font-display font-normal text-white">{budget?.total ?? "—"}</b> / budget{" "}
                  <b className="font-display font-normal text-white">{budget?.limit ?? "—"}</b>
                </span>
              </p>
              <AttributeTable card={c} compareTo={against.family === c.family ? against : undefined} />
              <AbilityDetails card={c} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
