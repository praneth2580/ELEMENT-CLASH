import React from "react";
import {
  AURA_PER_ROUND,
  BEATS,
  ELEMENT_ICONS,
  ELEMENTS,
  FATIGUE_START,
  MAX_AURA,
  MAX_ROUNDS,
} from "../scripts/rules";

/** "🔥 Fire › 🌪️ Air › 🌿 Earth › 💧 Water › 🔥 Fire" */
export function ElementLegend() {
  const cycle = [...ELEMENTS, ELEMENTS[0]];
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 text-sm text-slate-300">
      {cycle.map((el, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="text-slate-500">beats</span>}
          <span className="rounded bg-slate-800 px-2 py-0.5">
            {ELEMENT_ICONS[el]} {el}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

function effectLabel(effect) {
  switch (effect.type) {
    case "block":
      return `🛡️ Block ${effect.value}`;
    case "buff":
      return `✨ +${effect.value} next attack`;
    case "debuff":
      return `☠️ −${effect.value} next attack`;
    case "damage-over-time":
      return `🔥 ${effect.value}/round × ${effect.remaining}`;
    default:
      return `${effect.type} ${effect.value}`;
  }
}

const goodEffects = ["block", "buff"];

/**
 * HP, shield, aura, stance and effects for one side.
 * avatar: optional node shown left of the title. className: extra classes
 * (e.g. the hit-shake animation).
 */
export function StatusPanel({ stats, title, active, children, avatar, className = "" }) {
  const hpPct = Math.max(0, Math.round((stats.HP / stats.maxHP) * 100));
  const hpColor =
    hpPct > 50 ? "from-emerald-500 to-emerald-400" : hpPct > 25 ? "from-amber-500 to-amber-400" : "from-rose-600 to-rose-500";

  return (
    <section
      className={`rounded-2xl border p-3 transition-colors sm:p-4 ${
        active ? "border-amber-400/70 bg-slate-800/80 shadow-[0_0_24px_-10px_#f59e0b]" : "border-slate-700/80 bg-slate-900/70"
      } ${className}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {avatar}
          <h2 className="truncate text-base font-semibold sm:text-lg">{title}</h2>
        </div>
        <span className="shrink-0 text-sm text-slate-400">
          Stance:{" "}
          {stats.stance ? (
            <span
              className="text-slate-100"
              title={`${Object.keys(BEATS).find((k) => BEATS[k] === stats.stance)} attacks deal ×1.5 against this stance`}
            >
              {ELEMENT_ICONS[stats.stance]} {stats.stance}
            </span>
          ) : (
            "—"
          )}
        </span>
      </div>

      {/* HP bar with a delayed "damage trail" behind it */}
      <div className="relative h-5 overflow-hidden rounded-full bg-slate-800 ring-1 ring-slate-700">
        <div className="absolute inset-y-0 left-0 bg-rose-200/70 transition-all delay-300 duration-700" style={{ width: `${hpPct}%` }} />
        <div className={`absolute inset-y-0 left-0 bg-gradient-to-r ${hpColor} transition-all duration-300`} style={{ width: `${hpPct}%` }} />
        {stats.shield > 0 && (
          <div
            className="absolute inset-y-0 right-0 border-l-2 border-sky-200 bg-sky-400/40"
            style={{ width: `${Math.min(100, (stats.shield / stats.maxHP) * 100)}%` }}
            title={`${stats.shield} shield`}
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
          ❤️ {stats.HP} / {stats.maxHP}
          {stats.shield > 0 && <span className="ml-2 text-sky-100">🛡️ {stats.shield}</span>}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1" title="Aura powers card specials. +2 every round.">
          🌟
          <span className="flex gap-0.5">
            {Array.from({ length: MAX_AURA }, (_, i) => (
              <span
                key={i}
                className={`inline-block h-2.5 w-2.5 rounded-full transition-colors duration-500 ${
                  i < stats.aura ? "bg-amber-400 shadow-[0_0_6px_#fbbf24]" : "bg-slate-700"
                }`}
              />
            ))}
          </span>
          <strong>{stats.aura}</strong>
        </span>
        <span className="text-xs text-slate-400">
          🂠 {stats.deckCount} · 🗑️ {stats.discardCount}
        </span>
      </div>

      <div className="mt-2 flex min-h-[1.5rem] flex-wrap gap-1.5">
        {stats.effects.length === 0 ? (
          <span className="text-xs text-slate-500">No active effects</span>
        ) : (
          stats.effects.map((effect, i) => (
            <span
              key={i}
              className={`rounded-full px-2 py-0.5 text-xs ${
                goodEffects.includes(effect.type) ? "bg-emerald-900/70 text-emerald-200" : "bg-rose-900/70 text-rose-200"
              }`}
            >
              {effectLabel(effect)}
            </span>
          ))
        )}
      </div>

      {children}
    </section>
  );
}

const actorColors = {
  Player: "text-sky-300",
  AI: "text-rose-300",
  system: "text-amber-300",
};

export function BattleLog({ log }) {
  const entries = [...log].reverse();
  return (
    <section className="flex max-h-[32rem] flex-col rounded-xl border border-slate-700 bg-slate-900/60">
      <h2 className="border-b border-slate-700 px-4 py-2 font-semibold">📜 Battle log</h2>
      <ol className="flex-1 space-y-1 overflow-y-auto px-4 py-2 text-sm">
        {entries.map((entry) => (
          <li key={entry.id} className={actorColors[entry.actor] || "text-slate-300"}>
            <span className="mr-2 text-xs text-slate-500">R{entry.round}</span>
            {entry.text}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Short rules list, used in the battle menu. */
export function RulesSummary() {
  return (
    <ul className="list-disc space-y-1 pl-4 text-sm text-slate-300">
      <li>Each round you play one card, then your opponent plays one.</li>
      <li>⚔️ Attack deals damage · 🛡️ Defend raises shield · ❤️ Heal restores HP.</li>
      <li>
        The element of the last card someone played is their <b>stance</b>. Attacking a stance your
        element beats deals ×1.5; attacking one that beats you deals ×0.75.
      </li>
      <li>
        You gain 🌟 {AURA_PER_ROUND} aura per round (max {MAX_AURA}). If you have enough aura, a
        card's special triggers and the aura is spent. Glowing cards will trigger.
      </li>
      <li>Shield loses half its value at the start of your turn. Block, buffs and debuffs last until the next attack.</li>
      <li>
        From round {FATIGUE_START}, fatigue hits both sides harder each round. After round {MAX_ROUNDS}, the
        side with more HP wins.
      </li>
      <li>Keyboard: press 1–3 to play a card, Esc for the menu.</li>
    </ul>
  );
}
