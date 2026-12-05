// What each side has in play: its units (which strike at the end of their
// owner's turn), its gear, relics and hidden traps, and its Ascension
// meter. Plus the ascension's full-screen moment and the battlefield badge.

import React, { useEffect, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { ElementIcon } from "../../components/ui";
import { ELEMENT_THEMES } from "../../cards/themes/themes";
import { getBaseCard } from "../../cards/core/registry";
import CardArtwork from "../../cards/rendering/CardArtwork";
import { ARENAS } from "../../scripts/arenas";
import { ASCEND_MULT, BURST_MAX } from "../../scripts/burst";

const glow = (element) => ELEMENT_THEMES[element]?.glow ?? "#b8b2a7";
const ASCEND_GLOW = "#e879f9"; // the meter isn't tied to an element: Ascendant's own colour

// ---------------------------------------------------------------- units

/**
 * One side's units. `targetable`: an attack is being dragged, so enemy units
 * light up as drop targets (data-drop="unit:<uid>"). `events` animate strikes,
 * hits and falls.
 */
export function UnitRow({ units, side, targetable = false, events = [], className = "" }) {
  const anim = useUnitAnimations(events, side, units);
  if (!units.length && !anim.fallen.length) return null;
  return (
    <div className={`unit-row ${side === "AI" ? "is-foe" : "is-you"} ${className}`} aria-label={side === "AI" ? "Enemy units" : "Your units"}>
      {units.map((u) => (
        <UnitToken key={u.uid} unit={u} targetable={targetable && (u.guard || !units.some((x) => x.guard))} anim={anim.of(u.uid)} foe={side === "AI"} />
      ))}
      {anim.fallen.map((u) => (
        <UnitToken key={u.uid} unit={u} anim="die" foe={side === "AI"} />
      ))}
    </div>
  );
}

function UnitToken({ unit, targetable, anim, foe }) {
  const hurt = unit.health < unit.maxHealth;
  const art = getBaseCard(unit.id);
  return (
    <div
      className={`unit-token ${unit.guard ? "is-guard" : ""} ${unit.ready ? "" : "is-asleep"} ${targetable ? "is-target" : ""} ${anim ? `anim-unit-${anim}` : ""} ${foe ? "is-foe" : ""}`}
      style={{ "--glow": glow(unit.element) }}
      data-drop={targetable ? `unit:${unit.uid}` : undefined}
      title={`${unit.name}: ${unit.attack} attack, ${unit.health}/${unit.maxHealth} health${unit.guard ? ". Guard: must be struck first" : ""}${
        unit.ready ? "" : ". Strikes from next turn"
      }`}
    >
      <div className="unit-art">{art ? <CardArtwork card={art} /> : <ElementIcon element={unit.element} />}</div>
      <div className="unit-name">
        <span>{unit.name.split(/[ ,]/)[0]}</span>
      </div>
      <b className="unit-atk" aria-label={`${unit.attack} attack`}>
        <span>{unit.attack}</span>
      </b>
      <b className={`unit-hp ${hurt ? "is-hurt" : ""}`} aria-label={`${unit.health} health`}>
        <span>{unit.health}</span>
      </b>
      {unit.guard && (
        <span className="unit-badge" aria-label="Guard">
          <Icon name="shield" />
        </span>
      )}
      {!unit.ready && <span className="unit-zzz" aria-label="Not ready">z</span>}
    </div>
  );
}

/** Which units are striking, getting hit, or falling (kept briefly to fade out). */
function useUnitAnimations(events, side, units) {
  const seen = useRef(-1);
  const [state, setState] = useState({ marks: {}, fallen: [] });
  const known = useRef({});
  for (const u of units) known.current[u.uid] = u; // the last look of each unit, so a fallen one can fade out

  useEffect(() => {
    const fresh = events.filter((e) => e.id > seen.current);
    if (!fresh.length) return undefined;
    seen.current = fresh[fresh.length - 1].id;
    const marks = {};
    const fallen = [];
    for (const e of fresh) {
      if (e.type === "unitAttack" && e.side === side) marks[e.uid] = "strike";
      if (e.type === "unitHit" && e.side === side) marks[e.uid] = "hit";
      if (e.type === "summon" && e.side === side) marks[e.uid] = "arrive";
      if (e.type === "unitDie" && e.side === side && known.current[e.uid]) fallen.push(known.current[e.uid]);
    }
    if (!Object.keys(marks).length && !fallen.length) return undefined;
    setState({ marks, fallen });
    const t = setTimeout(() => setState({ marks: {}, fallen: [] }), 700);
    return () => clearTimeout(t);
  }, [events, side]);

  return { ...state, of: (uid) => state.marks[uid] };
}

// ---------------------------------------------------------------- gear, relics, traps

/** "Heart of the Mountain" → "Heart", "Aura Chalice" stays whole: short enough for a chip, clear enough to tell apart. */
const chipName = (name) => <span className="kit-name">{name.split(" of ")[0]}</span>;

export function KitChips({ stats, foe = false }) {
  const g = stats.equipment;
  const items = [];
  if (g) {
    items.push(
      <span key="gear" className="ec-tag kit-chip" title={`${g.name}: ${g.text}`}>
        <Icon name="equipment" /> {foe ? "" : chipName(g.name)} <b>{g.left}</b>
      </span>
    );
  }
  for (const r of stats.relics ?? []) {
    items.push(
      <span key={r.id + r.left} className="ec-tag kit-chip" title={`${r.name}: ${r.text} (${r.left} left)`}>
        <Icon name="relic" /> {foe ? "" : chipName(r.name)} <b>{r.left}</b>
      </span>
    );
  }
  for (const t of stats.traps ?? []) {
    items.push(
      <span key={t.uid} className="ec-tag kit-chip is-trap" title={t.hidden ? "A face-down trap. It springs when its condition is met." : `${t.name} (hidden from your foe): ${t.text}`}>
        <Icon name="trap" /> {t.hidden ? "?" : chipName(t.name)}
      </span>
    );
  }
  return items.length ? <>{items}</> : null;
}

// ---------------------------------------------------------------- ascension

/**
 * The Ascension meter: every card played fills it. Full, it's ready — press
 * Ascend and pick a card to make Ascendant.
 */
export function BurstMeter({ stats, compact = false }) {
  const b = stats.burst ?? {};
  const charge = b.charge ?? 0;
  const primed = charge >= BURST_MAX;
  const ready = primed && b.ready;
  const status = ready ? "Ready" : primed ? "No card" : charge;
  return (
    <div
      className={`burst-meter ${primed ? "is-full" : ""} ${ready ? "is-sealed" : ""} ${compact ? "is-compact" : ""}`}
      style={{ "--burst": ASCEND_GLOW }}
      title={`Ascension: every card you play fills it. When it's full, press Ascend and pick a card — its numbers ×${ASCEND_MULT} for its next play, plus its element's bonus.
${
        ready ? "Ready: pick a card to ascend!" : primed ? "Full — but there's no attack, shield, heal or unit in hand to ascend." : `${charge}/${BURST_MAX}`
      }`}
      role="meter"
      aria-label={`Ascension${primed ? (ready ? ", ready" : ", full, no card to ascend") : ""}`}
      aria-valuemin={0}
      aria-valuemax={BURST_MAX}
      aria-valuenow={charge}
    >
      <Icon name="sparkle" />
      <div className="burst-track">
        <div className="burst-fill" style={{ width: `${(charge / BURST_MAX) * 100}%` }} />
      </div>
      {compact ? primed && <Icon name="sparkle" className="burst-seal-on" /> : <span className="burst-num">{status}</span>}
    </div>
  );
}

/** A card ascends: an outlined starburst in its element's colour pops behind one banner with the card's name. */
export function BurstFx({ events }) {
  const seen = useRef(null);
  const timer = useRef(null);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    const last = [...events].reverse().find((e) => e.type === "ascend");
    if (seen.current === null) {
      seen.current = last?.id ?? -1; // don't replay old ones on mount
      return;
    }
    if (!last || last.id <= seen.current) return;
    seen.current = last.id;
    setShown(last);
    // Kept in a ref: later state changes re-run this effect, and must not cancel the hide.
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(null), 1800);
  }, [events]);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!shown) return null;
  const c = glow(shown.element);
  return (
    <div className={`burst-fx combo-burst is-fusion pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center`} style={{ "--c1": c }} aria-live="polite">
      <div className="combo-ring" aria-hidden="true" />
      <div className="combo-name">
        <span className="combo-tier">
          {shown.side === "Player" ? "You ascend" : "Enemy ascends"} · Ascendant <span className="tabular font-display text-sm normal-case text-amber-400">×{+shown.mult.toFixed(2)}</span>
        </span>
        <span className="combo-title">
          <ElementIcon element={shown.element} className="shrink-0" /> {shown.name}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- battlefield

/** The battlefield and any Field card laid over it. */
export function ArenaBadge({ arena, field, round }) {
  const a = ARENAS[arena];
  if (!a && !field) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-center gap-1">
      {a && (
        <span className="ec-tag arena-chip" style={{ "--glow": glow(a.element) }} title={`${a.name}: ${a.text}`}>
          <Icon name={a.icon} /> {a.name}
        </span>
      )}
      {field && (
        <span className="ec-tag arena-chip is-field" style={{ "--glow": glow(field.element) }} title={`${field.name} (${field.owner === "Player" ? "yours" : "theirs"}): ${field.text} ${field.remaining} round${field.remaining > 1 ? "s" : ""} left.`}>
          <Icon name="field" /> {field.name} <b>{field.remaining}</b>
        </span>
      )}
      {round === 1 && a && <span className="sr-only">{a.text}</span>}
    </div>
  );
}
