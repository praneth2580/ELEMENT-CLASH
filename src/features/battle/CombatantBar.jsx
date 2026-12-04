// A seat at the card table: a chunky outlined panel with portrait, name, aura, HP (with
// shield) and the Ascension meter, and — only when there is something to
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
  const low = hpPct <= 25;
  const effects = groupEffects(stats.effects);
  const cap = stats.auraCap ?? MAX_AURA;
  const pips = Math.max(cap, stats.aura);
  const kit = (stats.equipment ? 1 : 0) + (stats.relics?.length ?? 0) + (stats.traps?.length ?? 0);
  const extras = (!compact && stats.stance && stats.stance !== "Neutral") || effects.length > 0 || kit > 0 || children;

  return (
    <section className={`seat-plate rounded-[1.1rem] px-2.5 py-2 sm:px-3 land:py-1 ${active ? "is-active" : ""} ${className}`}>
      <div className="flex items-center gap-2.5">
        {avatar}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2 land:mb-0.5">
            <h2 className="ec-title truncate text-sm text-white sm:text-base land:text-sm">{title}</h2>
            {!compact && (
              <span
                className="flex shrink-0 items-center gap-1.5"
                title={`Aura pays for cards: +${AURA_PER_TURN} every turn, unspent aura carries over (max ${cap}).`}
                aria-label={`${stats.aura} aura`}
              >
                <span className="flex gap-[3px]">
                  {Array.from({ length: pips }, (_, i) => (
                    <span
                      key={i}
                      className={`inline-block h-3 w-3 rounded-full border-2 border-outline transition-colors duration-300 sm:h-3.5 sm:w-3.5 land:h-3 land:w-3 ${
                        i < stats.aura
                          ? i >= cap
                            ? "bg-sky-400 shadow-[inset_0_-2px_0_#0b58c2,inset_0_1.5px_0_rgba(255,255,255,.55)]"
                            : "bg-amber-400 shadow-[inset_0_-2px_0_#d48a00,inset_0_1.5px_0_rgba(255,255,255,.6)]"
                          : "bg-slate-950 shadow-[inset_0_2px_0_rgba(0,0,0,.35)]"
                      }`}
                    />
                  ))}
                </span>
                <strong className="ec-hex tabular grid h-6 w-7 shrink-0 land:h-5 land:w-6 place-items-stretch bg-outline p-[2.5px]">
                  <span className="ec-hex grid place-items-center bg-amber-400 font-display text-[13px] leading-none text-white shadow-[inset_0_-3px_0_#d48a00,inset_0_2px_0_rgba(255,255,255,.45)]">
                    {stats.aura}
                  </span>
                </strong>
              </span>
            )}
          </div>
          {/* HP: a big outlined number, then a fat glossy bar with a delayed white "damage trail"; shield as a blue cap and a chip */}
          <div className="flex items-center gap-2" title={`${stats.HP} / ${stats.maxHP} HP${stats.shield > 0 ? `, ${stats.shield} shield` : ""}`}>
            <span className="tabular flex shrink-0 items-baseline font-display leading-none">
              <span className={`${compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-[1.75rem]"} land:text-base ${low ? "text-rose-400" : "text-white"}`}>{stats.HP}</span>
              <span className="text-xs text-slate-300 sm:text-sm land:text-[11px]">/{stats.maxHP}</span>
            </span>
            <div
              className={`relative flex-1 overflow-hidden rounded-full border-[3px] border-outline bg-slate-950 shadow-[inset_0_3px_0_rgba(0,0,0,.35)] ${
                compact ? "h-4 land:h-3.5" : "h-[1.15rem] sm:h-5 land:h-3.5"
              }`}
            >
              <div className="absolute inset-y-0 left-0 rounded-full bg-white/70 transition-[width] delay-300 duration-700" style={{ width: `${hpPct}%` }} />
              <div
                className={`absolute inset-y-0 left-0 rounded-full bg-rose-500 shadow-[inset_0_-3px_0_#b01e2c,inset_0_2px_0_rgba(255,255,255,.45)] transition-[width] duration-300 ${
                  low ? "animate-pulse" : ""
                }`}
                style={{ width: `${hpPct}%` }}
              />
              {stats.shield > 0 && (
                <div
                  className="absolute inset-y-0 right-0 rounded-full border-l-[3px] border-outline bg-sky-400 shadow-[inset_0_-3px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.5)]"
                  style={{ width: `${Math.min(100, (stats.shield / stats.maxHP) * 100)}%` }}
                />
              )}
            </div>
            {stats.shield > 0 && (
              <span className="tabular flex h-6 shrink-0 items-center gap-0.5 rounded-full border-2 border-outline bg-[#1f86ff] px-1.5 font-display text-xs leading-none text-white shadow-[inset_0_-2px_0_#0b58c2]">
                <Icon name="shield" className="drop-shadow-[0_1.5px_0_#0b1b45]" /> {stats.shield}
              </span>
            )}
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
            <span key={g.type} title={chipTitle(g)} className={`ec-tag !text-[11px] ${GOOD.has(g.type) ? "!text-emerald-300" : "!text-rose-300"}`}>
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
