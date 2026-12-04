import React from "react";
import Icon from "./Icon";
import { ElementIcon } from "./ui";
import { ENGINE_EFFECT_STATUS, STATUS_EFFECTS } from "../cards/abilities/statusEffects";
import { MODIFIERS } from "../scripts/traits";
import {
  AURA_PER_TURN,
  BEATS,
  DISADVANTAGE_MULTIPLIER,
  ELEMENTS,
  FATIGUE_START,
  HAND_SIZE,
  MAX_AURA,
  MAX_ROUNDS,
} from "../scripts/rules";

/** Fire › Air › Earth › Water › Fire, with element icons. */
export function ElementLegend() {
  const cycle = [...ELEMENTS, ELEMENTS[0]];
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 text-xs text-slate-300 sm:text-sm">
      {cycle.map((el, i) => (
        <React.Fragment key={i}>
          {i > 0 && <Icon name="forward" className="text-slate-600" />}
          <span className="ec-tag">
            <ElementIcon element={el} /> {el}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

/** Engine effects labelled through the shared status-effect registry. */
function effectLabel(effect) {
  const status = STATUS_EFFECTS[ENGINE_EFFECT_STATUS[effect.type]];
  const name = status?.name ?? effect.type;
  switch (effect.type) {
    case "thorns":
      return `Thorns ${effect.value}`;
    case "fortify":
      return "Fortified";
    case "energize":
      return `Energized +${effect.value}`;
    case "root":
      return `Rooted −${effect.value} aura`;
    case "block":
      return `${name} ${effect.value}`;
    case "buff":
      return `${name} +${effect.value}`;
    case "debuff":
      return `${name} −${effect.value}`;
    case "damage-over-time":
      return `${name} ${effect.value}/turn × ${effect.remaining}`;
    default:
      return `${name} ${effect.value}`;
  }
}

const goodEffects = ["block", "buff", "thorns", "fortify", "energize"];
const EFFECT_ICONS = { energize: "aura" };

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
      className={`ec-panel p-2.5 transition-colors short:px-2.5 short:py-2 sm:px-4 sm:py-3 land:px-2.5 land:py-1.5 ${active ? "ec-panel-gold" : ""} ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 short:mb-1 sm:mb-2 land:mb-1">
        <div className="flex min-w-0 items-center gap-2">
          {avatar}
          <h2 className="ec-title truncate text-xs text-amber-50 sm:text-base">{title}</h2>
        </div>
        <span className="shrink-0 text-xs text-slate-400 sm:text-sm">
          Stance:{" "}
          {stats.stance ? (
            <span
              className="text-slate-100"
              title={`${Object.keys(BEATS).find((k) => BEATS[k] === stats.stance)} attacks deal ×1.5 against this stance`}
            >
              <ElementIcon element={stats.stance} /> {stats.stance}
            </span>
          ) : (
            "—"
          )}
        </span>
      </div>

      {/* HP bar with a delayed "damage trail" behind it */}
      <div className="relative h-4 overflow-hidden rounded-sm border border-black bg-slate-950 shadow-[inset_0_1px_3px_rgba(0,0,0,.9),0_0_0_1px_rgba(212,171,74,.25)] sm:h-5 land:h-4">
        <div className="absolute inset-y-0 left-0 bg-rose-200/70 transition-all delay-300 duration-700" style={{ width: `${hpPct}%` }} />
        <div className={`absolute inset-y-0 left-0 bg-gradient-to-r ${hpColor} transition-all duration-300`} style={{ width: `${hpPct}%` }} />
        {stats.shield > 0 && (
          <div
            className="absolute inset-y-0 right-0 border-l-2 border-sky-200 bg-sky-400/40"
            style={{ width: `${Math.min(100, (stats.shield / stats.maxHP) * 100)}%` }}
            title={`${stats.shield} shield`}
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white drop-shadow sm:text-xs">
          <Icon name="heart" className="mr-1 text-rose-200" /> {stats.HP} / {stats.maxHP}
          {stats.shield > 0 && (
            <span className="ml-2 text-sky-100">
              <Icon name="shield" /> {stats.shield}
            </span>
          )}
        </div>
      </div>

      {/* Aura, piles and effects share one wrapping row to stay short on phones */}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:mt-2 sm:gap-x-4 sm:text-sm land:mt-1 land:text-xs">
        <span className="flex items-center gap-1" title={`Aura pays for cards. +${AURA_PER_TURN} at the start of your turn; unspent aura carries over (max ${MAX_AURA}).`}>
          <Icon name="aura" className="text-amber-300" />
          <span className="flex gap-0.5">
            {Array.from({ length: MAX_AURA }, (_, i) => (
              <span
                key={i}
                className={`inline-block h-2 w-2 rotate-45 transition-colors duration-500 sm:h-2.5 sm:w-2.5 ${
                  i < stats.aura ? "bg-amber-400 shadow-[0_0_6px_#fbbf24]" : "bg-slate-700"
                }`}
              />
            ))}
          </span>
          <strong>{stats.aura}</strong>
        </span>
        <span className="text-[11px] text-slate-400 sm:text-xs">
          <Icon name="deck" /> {stats.deckCount} · <Icon name="refresh" /> {stats.discardCount}
        </span>
        {stats.effects.length === 0 ? (
          <span className="hidden text-xs text-slate-500 sm:inline land:hidden">No active effects</span>
        ) : (
          stats.effects.map((effect, i) => (
            <span
              key={i}
              className={`ec-tag !text-[11px] sm:!text-xs ${
                goodEffects.includes(effect.type) ? "!border-emerald-600/60 !text-emerald-200" : "!border-rose-600/60 !text-rose-200"
              }`}
            >
              <Icon name={EFFECT_ICONS[effect.type] ?? STATUS_EFFECTS[ENGINE_EFFECT_STATUS[effect.type]]?.icon ?? "sparkle"} />
              {effectLabel(effect)}
            </span>
          ))
        )}
      </div>

      {children}
    </section>
  );
}

/** A foe's modifiers (endless journey, Rift) as chips; hover / long-press for details. */
export function ModifierChips({ modifiers, className = "", iconsOnly = false }) {
  if (!modifiers?.length) return null;
  return (
    <div className={`flex flex-wrap gap-1 ${className}`} aria-label="Modifiers">
      {modifiers.map((m) => {
        const def = MODIFIERS[m.id];
        if (!def) return null;
        return (
          <span key={m.id} className="ec-tag !border-rose-700/60 !text-[11px] !text-rose-200" title={def.describe(m.stacks)}>
            <Icon name={def.icon} /> {iconsOnly ? null : def.name}
            {iconsOnly && <span className="sr-only">{def.name}</span>}
            {m.stacks > 1 && <b className="ml-0.5">×{m.stacks}</b>}
          </span>
        );
      })}
    </div>
  );
}

const actorColors = {
  Player: "text-sky-300",
  AI: "text-rose-300",
  system: "text-amber-300",
};

/** The match log, newest first. `bare` drops the frame (used inside a sheet on phones). */
// The engine writes emoji into log lines; the UI shows them without.
export const stripEmoji = (text) => text.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").replace(/\s{2,}/g, " ").trim();

export function BattleLog({ log, bare = false }) {
  const entries = [...log].reverse();
  const list = (
    <ol className={`space-y-1 text-sm ${bare ? "" : "flex-1 overflow-y-auto px-4 py-2"}`}>
      {entries.map((entry) => (
        <li key={entry.id} className={actorColors[entry.actor] || "text-slate-300"}>
          <span className="mr-2 text-xs text-slate-500">R{entry.round}</span>
          {stripEmoji(entry.text)}
        </li>
      ))}
    </ol>
  );
  if (bare) return list;
  return (
    <section className="ec-panel flex max-h-full flex-col">
      <h2 className="ec-title flex items-center gap-2 border-b border-slate-800 px-4 py-2.5 text-xs text-amber-200">
        <Icon name="scroll" className="text-amber-400" /> Battle log
      </h2>
      {list}
    </section>
  );
}

/** Short rules list, used in the battle menu. */
export function RulesSummary() {
  return (
    <ul className="list-disc space-y-1 pl-4 text-sm text-slate-300">
      <li>Turns alternate: you play your turn, then your opponent plays theirs. One of each is a round.</li>
      <li>
        At the start of your turn you gain {AURA_PER_TURN} aura (max {MAX_AURA}, unspent aura carries over). Each
        card costs aura — play as many as you can pay for, then end your turn and draw back up to {HAND_SIZE}.
      </li>
      <li>Attack deals damage · Shield raises shield · Heal restores HP. Every card's special always triggers.</li>
      <li>
        <b>Units</b> stay on your side and strike at the end of your turn (from the turn after they arrive, unless Swift). A
        <b> Guard</b> unit must be struck first. Drag an attack onto an enemy unit to hit it instead of its owner.
      </li>
      <li>
        <b>Gear</b> lasts a few turns, <b>relics</b> act on their own until their charges run out, <b>traps</b> lie hidden until
        they spring, and a <b>Field</b> card changes the battlefield's rules for a few rounds.
      </li>
      <li>
        <b>Ascension:</b> your meter is attuned to one element (tap its icon to change it; half the charge spills). Only that
        element's cards charge it. Full, it's primed — once its seal is met (Fire: the foe has no shield; Water: you played a
        Shield or Heal card this turn; Earth: you have 10+ shield; Air: you played 2+ cards this turn), press Ascend and pick a
        card of that element: it becomes Ascendant (above Mythic) for its next play — numbers ×2 for a Common down to ×1.5 for
        a Mythic, same cost, plus its element's bonus. Each attuned card played first that turn adds +0.15×. Below 75% HP the meter bleeds a little every turn.
      </li>
      <li>
        The element of the last card someone played is their <b>stance</b>. Attacking a stance your
        element beats deals ×1.5; attacking one that beats you deals ×{DISADVANTAGE_MULTIPLIER}.
      </li>
      <li>Every duel is fought on a battlefield that bends one rule — it's shown under the round.</li>
      <li>Once a turn you may <b>swap</b> a card: discard it and draw another. Before your first move you can redraw your opening hand.</li>
      <li>
        <b>Clash</b> (free duels): double the stakes — a win pays ×2 (×4 if both sides clash), a loss earns that much less.
      </li>
      <li>Shield loses half its value at the start of your turn. Block, buffs and debuffs last until the next attack.</li>
      <li>
        From round {FATIGUE_START}, fatigue costs both sides a little more HP each round. After round {MAX_ROUNDS}, the
        side with more HP wins.
      </li>
      <li>Drag a card onto the table to play it. Touch: tap a card to see what it will do, tap it again to play it.</li>
      <li>Keyboard: press 1–5 to play a card, A to ascend a card, E to end your turn, Esc for the menu.</li>
    </ul>
  );
}
