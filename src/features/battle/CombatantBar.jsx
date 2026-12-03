// A seat at the card table: a nameplate with portrait, name, aura, HP (with
// shield) and the Element Burst meter, and — only when there is something to
// show — stance, effects, gear, relics and traps.
// Effects of the same kind are merged into one chip so a pile of burns reads
// as one number. `compact` (the opponent) keeps just HP and small effect icons:
// you don't need every detail of the other side.

import React from "react";
import Icon from "../../components/Icon";
import { ElementIcon } from "../../components/ui";
import { ENGINE_EFFECT_STATUS, STATUS_EFFECTS } from "../../cards/abilities/statusEffects";
import { AURA_PER_TURN, BEATS, MAX_AURA } from "../../scripts/rules";
import { KitChips } from "./Board";

const GOOD = new Set(["block", "buff", "thorns", "fortify", "energize"]);
const ICONS = { energize: "aura" };

/** Same-kind effects merged: damage over time becomes the total still to come. */
export function groupEffects(effects) {
  const groups = new Map();
  for (const e of effects) {
    const g = groups.get(e.type) ?? { type: e.type, total: 0, perTurn: 0, count: 0 };
    if (e.type === "damage-over-time") {
      g.total += e.value * (e.remaining ?? 1);
      g.perTurn += e.value;
    } else g.total += e.value ?? 0;
    g.count += 1;
    groups.set(e.type, g);
  }
  return [...groups.values()];
}

function chipText(g) {
  const name = STATUS_EFFECTS[ENGINE_EFFECT_STATUS[g.type]]?.name ?? g.type;
  switch (g.type) {
    case "fortify":
      return "Fortified";
    case "energize":
      return `+${g.total} aura next turn`;
    case "root":
      return `−${g.total} aura next turn`;
    case "buff":
      return `${name} +${g.total}`;
    case "debuff":
      return `${name} −${g.total}`;
    default:
      return `${name} ${g.total}`;
  }
}

/** Just the number for an icon-only chip. */
function chipNumber(g) {
  if (g.type === "fortify") return "";
  return g.type === "debuff" || g.type === "root" ? `−${g.total}` : `${g.total}`;
}

function chipTitle(g) {
  const status = STATUS_EFFECTS[ENGINE_EFFECT_STATUS[g.type]];
  if (g.type === "damage-over-time") return `${g.perTurn} damage per turn, ${g.total} in all`;
  return status?.description ?? chipText(g);
}

export default function CombatantBar({ stats, title, active, avatar, aside, burst, children, compact = false, className = "" }) {
  const hpPct = Math.max(0, Math.round((stats.HP / stats.maxHP) * 100));
  const hpColor = hpPct > 50 ? "from-emerald-500 to-emerald-400" : hpPct > 25 ? "from-amber-500 to-amber-400" : "from-rose-600 to-rose-500";
  const effects = groupEffects(stats.effects);
  const cap = stats.auraCap ?? MAX_AURA;
  const pips = Math.max(cap, stats.aura);
  const kit = (stats.equipment ? 1 : 0) + (stats.relics?.length ?? 0) + (stats.traps?.length ?? 0);
  const extras = (!compact && stats.stance && stats.stance !== "Neutral") || effects.length > 0 || kit > 0 || children;

  return (
    <section
      className={`seat-plate rounded-xl px-2.5 py-2 transition-shadow sm:px-3 land:py-1.5 ${active ? "is-active" : ""} ${className}`}
    >
      <div className="flex items-center gap-2.5">
        {avatar}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="ec-title truncate text-xs text-amber-50 sm:text-sm">{title}</h2>
            {!compact && (
            <span
              className="flex shrink-0 items-center gap-1 text-xs"
              title={`Aura pays for cards: +${AURA_PER_TURN} every turn, unspent aura carries over (max ${cap}).`}
              aria-label={`${stats.aura} aura`}
            >
              <span className="flex gap-0.5">
                {Array.from({ length: pips }, (_, i) => (
                  <span
                    key={i}
                    className={`inline-block h-2 w-2 rotate-45 transition-colors duration-500 ${
                      i < stats.aura ? (i >= cap ? "bg-sky-300 shadow-[0_0_6px_#7dd3fc]" : "bg-amber-400 shadow-[0_0_6px_#fbbf24]") : "bg-slate-700"
                    }`}
                  />
                ))}
              </span>
              <strong className="w-3 text-right text-amber-200">{stats.aura}</strong>
            </span>
            )}
          </div>
          {/* HP with a delayed "damage trail"; shield shown as a blue cap */}
          <div className="relative h-4 overflow-hidden rounded-sm border border-black bg-slate-950 shadow-[inset_0_1px_3px_rgba(0,0,0,.9),0_0_0_1px_rgba(212,171,74,.25)]">
            <div className="absolute inset-y-0 left-0 bg-rose-200/70 transition-all delay-300 duration-700" style={{ width: `${hpPct}%` }} />
            <div className={`absolute inset-y-0 left-0 bg-gradient-to-r ${hpColor} transition-all duration-300`} style={{ width: `${hpPct}%` }} />
            {stats.shield > 0 && (
              <div
                className="absolute inset-y-0 right-0 border-l-2 border-sky-200 bg-sky-400/40"
                style={{ width: `${Math.min(100, (stats.shield / stats.maxHP) * 100)}%` }}
              />
            )}
            <div className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white drop-shadow">
              <Icon name="heart" className="mr-1 text-rose-200" /> {stats.HP} / {stats.maxHP}
              {stats.shield > 0 && (
                <span className="ml-2 text-sky-100">
                  <Icon name="shield" /> {stats.shield}
                </span>
              )}
            </div>
          </div>
          {burst}
        </div>
        {aside}
      </div>

      {extras && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1 land:mt-1">
          {!compact && stats.stance && stats.stance !== "Neutral" && (
            <span
              className="ec-tag !text-[11px]"
              title={`Stance: ${stats.stance}. ${Object.keys(BEATS).find((k) => BEATS[k] === stats.stance)} attacks deal ×1.5 against it.`}
            >
              <ElementIcon element={stats.stance} /> {stats.stance}
            </span>
          )}
          {effects.map((g) => (
            <span
              key={g.type}
              title={chipTitle(g)}
              className={`ec-tag !text-[11px] ${GOOD.has(g.type) ? "!border-emerald-600/60 !text-emerald-200" : "!border-rose-600/60 !text-rose-200"}`}
            >
              <Icon name={ICONS[g.type] ?? STATUS_EFFECTS[ENGINE_EFFECT_STATUS[g.type]]?.icon ?? "sparkle"} />
              {compact ? chipNumber(g) : chipText(g)}
            </span>
          ))}
          <KitChips stats={stats} foe={compact} />
          {children}
        </div>
      )}
    </section>
  );
}
