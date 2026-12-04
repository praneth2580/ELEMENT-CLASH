import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BarChart, CHART_COLORS, ChartFrame, ShareBars } from "../components/charts";
import Icon from "../components/Icon";
import { ElementIcon, Screen, StatTile } from "../components/ui";
import { effectiveBattleCard, getProgress } from "../cards/progression/cardProgression";
import { CARDS, RARITY_ORDER, getCard } from "../scripts/cardPool";
import { useProfile } from "../state/ProfileContext";

// Card analysis: the shape of a deck, your collection or the whole duel pool —
// aura cost curve, type and element mix, rarity spread and power per aura.
// Owned cards are measured at their upgraded values.

const TYPES = ["Attack", "Defend", "Heal"];
const ELEMENTS = ["Fire", "Water", "Earth", "Air"];
const TYPE_ICON = { Attack: "sword", Defend: "shield", Heal: "heart" };
const COSTS = [0, 1, 2, 3, 4, 5, 6];

function analyse(cards) {
  const n = cards.length || 1;
  const count = (pred) => cards.filter(pred).length;
  const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  const attacks = cards.filter((c) => c.type === "Attack");
  return {
    size: cards.length,
    avgCost: avg(cards.map((c) => c.cost)),
    avgDamage: avg(attacks.map((c) => c.value)),
    specials: count((c) => c.special),
    costCurve: COSTS.map((cost) => ({ label: String(cost), hint: `${cost} aura`, value: count((c) => c.cost === cost) })),
    types: TYPES.map((t) => ({ label: t, value: count((c) => c.type === t), color: CHART_COLORS.types[t], icon: <Icon name={TYPE_ICON[t]} /> })),
    elements: ELEMENTS.map((e) => ({ label: e, value: count((c) => c.element === e), color: CHART_COLORS.elements[e], icon: <ElementIcon element={e} /> })),
    rarities: RARITY_ORDER.map((r) => ({ label: r, value: count((c) => c.rarity === r), color: CHART_COLORS.single })).filter((r) => r.value > 0),
    powerByCost: COSTS.map((cost) => {
      const at = cards.filter((c) => c.cost === cost);
      return { label: String(cost), hint: `Average value at ${cost} aura (${at.length} card${at.length === 1 ? "" : "s"})`, value: Math.round(avg(at.map((c) => c.value)) * 10) / 10 };
    }),
    share: (v) => `${Math.round((v / n) * 100)}%`,
  };
}

export default function CardAnalysis() {
  const { profile, registry } = useProfile();
  const [params] = useSearchParams();
  const decks = profile.decks;
  const wanted = params.get("deck");
  const initial =
    wanted && decks.some((d) => d.id === wanted)
      ? `deck:${wanted}`
      : ["collection", "pool"].includes(params.get("scope"))
      ? params.get("scope")
      : decks[0]
      ? `deck:${decks[0].id}`
      : "collection";
  const [scope, setScope] = useState(initial);

  const { cards, title } = useMemo(() => {
    const upgraded = (id) => {
      const base = getCard(id);
      if (!base || !profile.collection[id]) return base;
      return effectiveBattleCard(registry.get(id), getProgress(profile, id)) ?? base;
    };
    if (scope === "pool") return { cards: CARDS, title: "All duel cards" };
    if (scope === "collection") {
      const owned = Object.entries(profile.collection).flatMap(([id, n]) => (getCard(id) ? Array.from({ length: n }, () => upgraded(id)) : []));
      return { cards: owned, title: "Your collection (every copy)" };
    }
    const deck = decks.find((d) => `deck:${d.id}` === scope);
    return { cards: (deck?.cards ?? []).map(upgraded).filter(Boolean), title: deck?.name ?? "Deck" };
  }, [scope, profile, decks, registry]);

  const a = useMemo(() => analyse(cards), [cards]);

  return (
    <Screen title="Card analysis" back="/decks" backLabel="Decks" wide>
      <div className="ec-panel mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:p-4">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-[11px] font-black uppercase tracking-wide text-amber-400">Analyse</span>
          <select className="ec-input w-auto" value={scope} onChange={(e) => setScope(e.target.value)} aria-label="What to analyse">
            {decks.map((d) => (
              <option key={d.id} value={`deck:${d.id}`}>
                Deck: {d.name}
              </option>
            ))}
            <option value="collection">My collection</option>
            <option value="pool">All duel cards</option>
          </select>
        </label>
        <span className="text-xs font-extrabold text-slate-300">{title} · owned cards use their upgraded values</span>
      </div>

      {a.size === 0 ? (
        <p className="ec-title py-10 text-center text-xl">No cards to analyse here yet.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile label="Cards" icon="deck" value={a.size} />
            <StatTile label="Avg aura cost" icon="aura" value={a.avgCost.toFixed(1)} />
            <StatTile label="Avg attack damage" icon="sword" value={a.avgDamage.toFixed(1)} />
            <StatTile label="With a special" icon="sparkle" value={`${a.specials}`} hint={a.share(a.specials)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartFrame
              title="Aura cost curve"
              subtitle="Cards at each aura cost — you get 3 aura a turn, so a lower curve plays more cards"
              table={{ columns: ["Aura cost", "Cards", "Share"], rows: a.costCurve.map((d) => [d.label, d.value, a.share(d.value)]) }}
            >
              <BarChart data={a.costCurve} valueLabels />
            </ChartFrame>

            <ChartFrame
              title="Power per aura cost"
              subtitle="Average card value (damage, shield or healing) at each cost"
              table={{ columns: ["Aura cost", "Average value"], rows: a.powerByCost.map((d) => [d.label, d.value || "—"]) }}
            >
              <BarChart data={a.powerByCost} format={(v) => (Number.isInteger(v) ? v : v.toFixed(1))} />
            </ChartFrame>

            <ChartFrame title="Card types" subtitle="Attack · Defend · Heal">
              <ShareBars data={a.types} />
            </ChartFrame>

            <ChartFrame title="Elements" subtitle="Stance and elemental advantage">
              <ShareBars data={a.elements} />
            </ChartFrame>

            <ChartFrame title="Rarity" subtitle="How many copies of each rarity" className="lg:col-span-2">
              <ShareBars data={a.rarities} />
            </ChartFrame>
          </div>
        </div>
      )}
    </Screen>
  );
}
