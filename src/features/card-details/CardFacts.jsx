import React from "react";
import Icon from "../../components/Icon";
import { ElementIcon } from "../../components/ui";
import { CONDITIONS, TARGETS, TRIGGERS, abilityCostLine, describeAbility, resolveAbilities } from "../../cards/abilities/abilities";
import { STATUS_EFFECTS } from "../../cards/abilities/statusEffects";
import { ATTRIBUTES, ATTRIBUTE_GROUPS, formatAttribute } from "../../cards/attributes/registry";
import { isDuelReady } from "../../cards/core/legacy";
import { collectionCode } from "../../cards/core/registry";
import { ELEMENTS, resistanceModifiers } from "../../cards/elements/elements";
import { synergiesFor } from "../../cards/elements/synergies";
import { RARITY_FINISHES } from "../../cards/themes/themes";
import { VALIDATION_STATES } from "../../cards/validation/validateCard";

// Read-only views of a card's layers, shared by the collection details,
// the comparison view and the workshop's balance step.

// Status badges are bright, outlined pills with outlined Lilita text.
const TONE = {
  good: "bg-emerald-500 text-white",
  warn: "bg-amber-500 text-white",
  bad: "bg-rose-500 text-white",
};

export function ValidationBadge({ state }) {
  const s = VALIDATION_STATES[state] ?? VALIDATION_STATES.invalid;
  return (
    <span className={`ec-tag font-display text-[0.8rem] ${TONE[s.tone]}`} title={s.description}>
      <Icon name={s.tone === "good" ? "check" : "warning"} /> {s.label}
    </span>
  );
}

export function DuelReadyBadge({ card }) {
  return isDuelReady(card) ? (
    <span className="ec-tag font-display bg-[#1f86ff] text-[0.8rem] text-white" title="This card can be put in decks and played in duels.">
      <Icon name="swords" /> Duel-ready
    </span>
  ) : (
    <span className="ec-tag text-slate-300" title="The duel engine can't play this card type yet. It's part of your collection and the workshop.">
      <Icon name="book" /> Collection only
    </span>
  );
}

export function IdentityList({ card }) {
  const rows = [
    ["Type", `${card.family} · ${card.subtype}`],
    ["Element", <span key="el" className="inline-flex items-center gap-1.5"><ElementIcon element={card.element} /> {card.element}</span>],
    ["Rarity", `${card.rarity} — ${RARITY_FINISHES[card.rarity]?.label ?? ""}`],
    ["Faction", card.faction],
    ["Collection", collectionCode(card)],
  ];
  if (card.tags?.length) rows.push(["Tags", card.tags.join(", ")]);
  return (
    <dl className="divide-y-2 divide-slate-900 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-x-4 py-2 first:pt-0 last:pb-0 sm:grid-cols-[8rem_1fr]">
          <dt className="font-extrabold text-slate-400">{k}</dt>
          <dd className="min-w-0 font-extrabold text-white">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Attributes grouped by registry group. Only attributes the card has are shown. */
export function AttributeTable({ card, compareTo }) {
  const stats = card.stats ?? {};
  const groups = Object.keys(ATTRIBUTE_GROUPS)
    .map((g) => ({ g, keys: Object.keys(stats).filter((k) => ATTRIBUTES[k]?.group === g) }))
    .filter((x) => x.keys.length);
  if (!groups.length) return <p className="text-sm text-slate-400">No attributes.</p>;
  return (
    <div className="space-y-4">
      {groups.map(({ g, keys }) => (
        <div key={g}>
          <div className="ec-label mb-1.5">{ATTRIBUTE_GROUPS[g]}</div>
          <ul className="space-y-1.5 text-sm">
            {keys.map((k) => {
              const other = compareTo?.stats?.[k];
              const diff = typeof stats[k] === "number" && typeof other === "number" ? stats[k] - other : null;
              return (
                <li
                  key={k}
                  className="flex min-h-[40px] items-center justify-between gap-3 rounded-[0.8rem] border-2 border-outline bg-slate-800 px-3 py-1.5 shadow-[inset_0_-3px_0_rgba(0,0,0,.2)]"
                >
                  <span className="flex min-w-0 items-center gap-2 font-extrabold text-slate-200">
                    <Icon name={ATTRIBUTES[k].icon} className="shrink-0 text-amber-400" /> {ATTRIBUTES[k].label}
                  </span>
                  <span
                    className={`tabular shrink-0 text-white ${typeof stats[k] === "number" ? "font-display text-base" : "text-right font-extrabold"}`}
                  >
                    {formatAttribute(k, stats[k])}
                    {diff !== null && diff !== 0 && (
                      <span
                        className={`ml-2 rounded-full border-2 border-outline px-1.5 font-display text-xs text-white ${diff > 0 ? "bg-emerald-500" : "bg-rose-500"}`}
                      >
                        {diff > 0 ? "+" : ""}
                        {diff}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Full ability breakdown: rules text, trigger, conditions, target, effects, costs. */
export function AbilityDetails({ card }) {
  const abilities = resolveAbilities(card.abilities);
  if (!abilities.length) return <p className="text-sm text-slate-400">No abilities.</p>;
  return (
    <ul className="space-y-2">
      {abilities.map((a, i) => (
        <li
          key={a.id ?? i}
          className="rounded-[0.9rem] border-2 border-outline bg-slate-800 p-3 text-sm shadow-[inset_0_-3px_0_rgba(0,0,0,.2)]"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex flex-wrap items-center gap-2 font-display text-base text-white">
              <Icon name={a.icon ?? "sparkle"} className="text-amber-400" /> {a.name}
              {a.engine && <span className="ec-tag">Duel special</span>}
              {a.awakened && <span className="ec-tag text-fuchsia-300">Awakened</span>}
              {a.passive && <span className="ec-tag">Passive</span>}
            </span>
            {abilityCostLine(a) && <span className="ec-tag tabular shrink-0 text-cyan-300">{abilityCostLine(a)}</span>}
          </div>
          <p className="mt-1 leading-relaxed text-slate-100">{describeAbility(a)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="ec-tag"><Icon name="bolt" /> {TRIGGERS[a.trigger]?.label}</span>
            <span className="ec-tag"><Icon name="target" /> {TARGETS[a.target]?.label}</span>
            {(a.conditions ?? []).map((c, j) => (
              <span key={j} className="ec-tag"><Icon name="filter" /> {CONDITIONS[c.type]?.describe(c.value)}</span>
            ))}
            {(a.effects ?? [])
              .filter((e) => STATUS_EFFECTS[e.type]) // effects that apply a status of the same name
              .map((e, j) => {
                const st = STATUS_EFFECTS[e.type];
                return (
                  <span key={`s${j}`} className="ec-tag bg-rose-500 text-white" title={st.description}>
                    <Icon name={st.icon} /> {st.name}
                  </span>
                );
              })}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Strengths, weaknesses, resistances and synergies of the card's element. */
export function ElementInfo({ element }) {
  const el = ELEMENTS[element];
  if (!el) return null;
  const res = resistanceModifiers(element);
  const syn = synergiesFor(element);
  return (
    <div className="space-y-2 text-sm">
      <p className="text-slate-200">
        <ElementIcon element={element} /> <b className="font-display font-normal text-white">{element}:</b> {el.identity}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {el.strongAgainst.map((e) => (
          <span key={e} className="ec-tag bg-emerald-600 text-white">Strong vs <ElementIcon element={e} /> {e}</span>
        ))}
        {el.weakAgainst.map((e) => (
          <span key={e} className="ec-tag bg-rose-600 text-white">Weak vs <ElementIcon element={e} /> {e}</span>
        ))}
        {element === "Neutral" && <span className="ec-tag">No elemental advantage either way</span>}
      </div>
      {element !== "Neutral" && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(res)
            .filter(([, v]) => v)
            .map(([e, v]) => (
              <span key={e} className="ec-tag" title="Elemental resistance">
                <ElementIcon element={e} /> {v > 0 ? "resists" : "takes"} {Math.abs(v * 100)}%{v < 0 ? " extra" : ""}
              </span>
            ))}
        </div>
      )}
      {syn.length > 0 && (
        <ul className="space-y-1">
          {syn.map((s) => (
            <li key={s.id} className="text-slate-300">
              <Icon name="fusion" className="text-fuchsia-300" /> <b className="font-extrabold text-white">{s.name}</b> ({s.elements.join(" + ")}): {s.description}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
