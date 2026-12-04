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
import { ASCENSIONS, BLEED_FROM, BURST_ELEMENTS, BURST_MAX, burstElement } from "../../scripts/burst";

const glow = (element) => ELEMENT_THEMES[element]?.glow ?? "#fbbf24";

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
 * The Ascension meter: attuned to one element, filled by that element's
 * cards. Full, it's primed — and shows whether its seal is met (and how much
 * resonance this turn has built). `onAttune` (your own meter, on your turn):
 * tapping the element opens the attune picker.
 */
export function BurstMeter({ stats, noBleed = false, compact = false, onAttune = null }) {
  const [picking, setPicking] = useState(false);
  const b = stats.burst ?? {};
  const charge = b.charge ?? 0;
  const element = burstElement(b);
  const primed = charge >= BURST_MAX;
  const sealed = primed && b.sealed;
  const ready = primed && b.ready;
  const bleeding = !noBleed && stats.HP < stats.maxHP * BLEED_FROM && charge > 0;
  const info = ASCENSIONS[element];
  const echoes = b.resonance ?? 0;
  useEffect(() => {
    if (!onAttune) setPicking(false);
  }, [onAttune]);
  const status = ready ? "READY" : sealed ? "No card" : primed ? info.seal.name : charge;
  return (
    <div className="relative">
      <div
        className={`burst-meter ${primed ? "is-full" : ""} ${ready ? "is-sealed" : ""} ${bleeding ? "is-bleeding" : ""} ${compact ? "is-compact" : ""}`}
        style={{ "--burst": glow(element) }}
        title={`Ascension (attuned to ${element}): charged by ${element} cards. When it's full and its seal is met, a ${element} card in hand becomes Ascendant — its numbers ×2 (more with resonance) for its next play, and ${info.rider}.\nSeal — ${info.seal.name}: ${info.seal.text}\n${
          ready ? "Ready: pick a card to ascend!" : sealed ? `Sealed — but there's no ${element} card in hand to ascend.` : primed ? `Primed. ${info.seal.hint}` : `${charge}/${BURST_MAX}`
        }${bleeding ? "\nBleeding: below 75% HP the meter drains each turn." : ""}`}
        role="meter"
        aria-label={`Ascension, attuned to ${element}${primed ? (ready ? ", ready" : sealed ? ", sealed, no card to ascend" : `, primed, seal ${info.seal.name} not met`) : ""}`}
        aria-valuemin={0}
        aria-valuemax={BURST_MAX}
        aria-valuenow={charge}
      >
        {onAttune ? (
          <button type="button" className="burst-attune" onClick={() => setPicking((on) => !on)} aria-expanded={picking} aria-label={`Attuned to ${element}. Change attunement`}>
            <ElementIcon element={element} />
          </button>
        ) : (
          <ElementIcon element={element} />
        )}
        <div className="burst-track">
          <div className="burst-fill" style={{ width: `${(charge / BURST_MAX) * 100}%` }} />
        </div>
        {bleeding && <Icon name="lifesteal" className="burst-bleed" />}
        {!compact && (
          <span className="burst-res" aria-label={`Resonance ${echoes} of 3`}>
            {[0, 1, 2].map((i) => (
              <i key={i} className={i < echoes ? "on" : ""} />
            ))}
          </span>
        )}
        {compact ? (
          primed && <Icon name={sealed ? "sparkle" : "lock"} className={sealed ? "burst-seal-on" : "burst-seal-off"} />
        ) : (
          <span className={`burst-num ${primed && !ready ? "is-locked" : ""}`}>
            {primed && !sealed && <Icon name="lock" />} {status}
          </span>
        )}
      </div>
      {picking && onAttune && (
        <div className="burst-picker" role="dialog" aria-label="Attune your Ascension">
          <p className="burst-picker-note">
            Only cards of the attuned element charge the meter — and only they can ascend.
            {charge > 0 ? ` Switching spills half the charge (${charge} → ${Math.floor(charge / 2)}).` : ""}
          </p>
          <div className="burst-picker-grid">
            {BURST_ELEMENTS.map((el) => {
              const a = ASCENSIONS[el];
              return (
                <button
                  key={el}
                  type="button"
                  className={`burst-pick ${el === element ? "is-current" : ""}`}
                  style={{ "--burst": glow(el) }}
                  disabled={el === element}
                  onClick={() => {
                    setPicking(false);
                    onAttune(el);
                  }}
                  title={`${el}: an Ascendant ${el} card also means ${a.rider}. Seal — ${a.seal.name}: ${a.seal.text}`}
                >
                  <span className="burst-pick-name">
                    <ElementIcon element={el} /> {el}
                  </span>
                  <span className="burst-pick-seal">
                    <Icon name="lock" /> {a.seal.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** A card ascends: the whole table flashes in its element's colour, with the card's name. */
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
    <div className={`burst-fx combo-burst is-fusion pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center`} style={{ "--c1": c, "--c2": "#fff7d6" }} aria-live="polite">
      <div className="combo-ring" />
      <div className="combo-sparks" aria-hidden="true">
        {Array.from({ length: 20 }, (_, i) => (
          <i key={i} style={{ "--a": `${18 * i}deg`, "--d": `${(i % 4) * 50}ms` }} />
        ))}
      </div>
      <div className="combo-name">
        <span className="combo-tier">{shown.side === "Player" ? "You ascend" : "Enemy ascends"} · Ascendant ×{+shown.mult.toFixed(2)}</span>
        <span className="combo-title">
          <ElementIcon element={shown.element} /> {shown.name}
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
