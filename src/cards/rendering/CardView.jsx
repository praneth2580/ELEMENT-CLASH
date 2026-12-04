import React, { memo, useLayoutEffect, useRef } from "react";
import Icon from "../../components/Icon";
import { abilityCostLine, describeAbility, resolveAbilities } from "../abilities/abilities";
import { ATTRIBUTES, enumLabel } from "../attributes/registry";
import { collectionCode } from "../core/registry";
import { RARITIES } from "../rarities/rarities";
import { ELEMENT_THEMES, cardTheme } from "../themes/themes";
import CardArtwork from "./CardArtwork";
import "./cardView.css";

// Universal card renderer. One shared frame (element metal + rarity finish)
// and shared parts (name plate, cost orb, art window, type line, abilities,
// stats, footer); each family composes them into its own layout.
//
// Sizing: everything is in em; the root's font-size comes from the
// `size-*` class (see Card.css), so a card scales as one piece.

const TARGET_PHRASE = {
  self: "yourself",
  enemy: "an enemy",
  allEnemies: "all enemies",
  ally: "an ally",
  allAllies: "all allies",
  battlefield: "the battlefield",
  random: "a random target",
};

/** Main rules sentence from a card's stats (what the card itself does). */
export function mainEffectText(card, override) {
  const s = card.stats ?? {};
  const tgt = TARGET_PHRASE[s.target];
  const many = s.targetCount > 1 ? ` (up to ${s.targetCount})` : "";
  const dur = s.duration ? ` for ${s.duration} turn${s.duration > 1 ? "s" : ""}` : "";
  switch (card.family) {
    case "Spell": {
      if (s.damage) return `Deal ${override ?? s.damage} damage${tgt && s.target !== "enemy" ? ` to ${tgt}` : ""}${many}.`;
      if (s.healingPower) return `Restore ${override ?? s.healingPower} HP${tgt && s.target !== "self" ? ` to ${tgt}` : ""}.`;
      if (s.shield) return `Gain ${override ?? s.shield} shield${dur}.`;
      if (s.effectType === "summon") return `Summon allies onto the battlefield${many}.`;
      return "";
    }
    case "Trap":
      return s.damage ? `Deal ${s.damage} damage to ${tgt ?? "the attacker"}.` : "";
    case "Field": {
      const who = s.affectedTargets === "element" ? `${s.affectedElement ?? card.element} cards` : enumLabel(s.affectedTargets ?? "everyone");
      const mod = s.elementalModifier ? `${s.elementalModifier > 0 ? "+" : ""}${s.elementalModifier}% elemental power` : "";
      return [mod && `${who}: ${mod}`, s.globalEffect ? "Affects the whole battlefield" : ""].filter(Boolean).join(". ") + (mod || s.globalEffect ? "." : "");
    }
    case "Relic":
      return s.triggerCondition ? `${enumLabel(s.triggerCondition)}:` : "";
    default:
      return "";
  }
}

// ---------------------------------------------------------------- shared parts

const CostOrb = ({ value, title }) => (
  <div className="cv-cost" title={title}>
    <span>{value}</span>
  </div>
);

// Names stay on one line; fitCard() shrinks long ones to fit the banner.
// The banner crosses the bottom of the art, with the rarity gem at its centre.
const NamePlate = ({ name, rarity }) => (
  <div className="cv-name">
    <span className="cv-name-text" title={name}>
      {name}
    </span>
    {rarity && <i className="cv-rgem" role="img" aria-label={rarity} title={rarity} />}
  </div>
);

/** The element, as a gem in the top-right corner (the cost is top-left). */
const ElementGem = ({ element }) => (
  <div className="cv-elgem" title={element}>
    <Icon name={ELEMENT_THEMES[element]?.icon ?? "neutral"} />
  </div>
);

const ArtWindow = ({ card, shape = "rect", children }) => (
  <div className={`cv-art cv-art-${shape}`}>
    <CardArtwork card={card} />
    {children}
  </div>
);

// The original duel cards are all "Spells" underneath; on the card they read as what they do.
const LEGACY_TYPE = { Attack: ["sword", "Attack"], Utility: ["shield", "Shield"], Healing: ["heart", "Heal"] };

const TypeLine = ({ card }) => {
  const legacy = card.origin === "legacy" && LEGACY_TYPE[card.subtype];
  const family = card.duel && card.family === "Character" ? "Unit" : card.family;
  return (
    <div className="cv-type">
      {legacy ? (
        <span>
          <Icon name={legacy[0]} /> {legacy[1]}
        </span>
      ) : (
        <span>
          <Icon name={FAMILY_ICON[card.family]} /> {family}
          <i>·</i>
          {card.subtype}
        </span>
      )}
    </div>
  );
};

/** A board card's duel rules, in place of its collection abilities. */
const DuelText = ({ card }) => (
  <>
    <p className="cv-main">{card.duel.text}</p>
    <Flavor card={card} />
  </>
);

const FAMILY_ICON = { Character: "character", Spell: "spell", Equipment: "equipment", Relic: "relic", Field: "field", Trap: "trap" };

function AbilityLines({ card, limit = 2 }) {
  const abilities = resolveAbilities(card.abilities).slice(0, limit);
  if (!abilities.length) return null;
  return (
    <div className="cv-abilities">
      {abilities.map((a, i) => {
        const cost = abilityCostLine(a);
        return (
          <p key={a.id ?? i} className={`cv-ability ${a.engine ? "is-special" : ""} ${a.awakened ? "is-awakened" : ""}`}>
            <span className="cv-ability-icon">
              <Icon name={a.icon ?? "sparkle"} />
            </span>
            <b className="cv-ability-name">{a.name}</b>
            <span className="cv-ability-text"> {describeAbility(a)}</span>
            {cost && !a.engine && <span className="cv-ability-cost"> ({cost})</span>}
          </p>
        );
      })}
    </div>
  );
}

const Flavor = ({ card }) =>
  card.description && card.origin !== "legacy" ? <p className="cv-flavor">{card.description}</p> : null;

const StatGem = ({ value, base, icon, label, tone = "main" }) => (
  <div className={`cv-stat cv-stat-${tone}`} title={label}>
    <Icon name={icon} className="cv-stat-icon" />
    <span className="cv-stat-num">{value}</span>
    {base !== undefined && base !== value && <span className="cv-stat-base">{base}</span>}
  </div>
);

const Pips = ({ count, max = count, icon = "bolt", label }) => (
  <div className="cv-pips" title={label}>
    {Array.from({ length: Math.min(max, 9) }, (_, i) => (
      <i key={i} className={i < count ? "on" : ""} />
    ))}
    <span>{label}</span>
  </div>
);

function Footer({ card, progress }) {
  return (
    <div className="cv-footer">
      <span>{collectionCode(card)}</span>
      {progress && progress.level > 1 && <span className="cv-footer-level">Lv {progress.level}</span>}
      <span className="cv-footer-rarity">{RARITIES[card.rarity]?.code}</span>
    </div>
  );
}

// ---------------------------------------------------------------- layouts

// The main number's badge: a red burst for damage, a steel shield, a green heart.
const VALUE_TONE = { damage: "dmg", shield: "def", healingPower: "heal" };

function SpellLayout({ card, displayValue }) {
  const s = card.duel ? { auraCost: card.duel.cost, damage: card.duel.damage, shield: card.duel.shield } : card.stats ?? {};
  const key = s.damage ? "damage" : s.healingPower ? "healingPower" : s.shield ? "shield" : null;
  const base = key ? s[key] : undefined;
  const shown = displayValue ?? base;
  return (
    <>
      <CostOrb value={s.auraCost ?? 0} title={`Costs ${s.auraCost ?? 0} aura`} />
      <ArtWindow card={card} />
      <NamePlate name={card.name} rarity={card.rarity} />
      <TypeLine card={card} />
      <div className="cv-text">
        {card.duel ? (
          <DuelText card={card} />
        ) : (
          <>
            <p className="cv-main">{mainEffectText(card, shown)}</p>
            <AbilityLines card={card} />
            <Flavor card={card} />
          </>
        )}
      </div>
      <div className="cv-bottom">
        <div className="cv-chips">
          {!card.duel && s.target && <span className="cv-chip"><Icon name="target" /> {enumLabel(s.target)}</span>}
          {!card.duel && s.duration > 0 && <span className="cv-chip"><Icon name="hourglass" /> {s.duration}</span>}
        </div>
        {key && <StatGem value={shown} base={base} icon={ATTRIBUTES[key].icon} label={ATTRIBUTES[key].label} tone={VALUE_TONE[key]} />}
      </div>
    </>
  );
}

function CharacterLayout({ card }) {
  const s = card.stats ?? {};
  if (card.duel) return <UnitLayout card={card} />;
  return (
    <>
      <ArtWindow card={card} shape="tall">
        <span className="cv-art-badge">{card.subtype}</span>
      </ArtWindow>
      <NamePlate name={card.name} rarity={card.rarity} />
      <div className="cv-text cv-text-tight">
        <AbilityLines card={card} limit={3} />
        <Flavor card={card} />
      </div>
      <div className="cv-statrow">
        <StatGem value={s.health} icon="heart" label="Health" tone="hp" />
        <StatGem value={s.attack} icon="sword" label="Attack" tone="atk" />
        <StatGem value={s.defense} icon="shield" label="Defense" tone="def" />
        <StatGem value={s.speed} icon="speed" label="Speed" tone="spd" />
      </div>
    </>
  );
}

/** A Character as a duel unit: cost, attack and health, and what it does. */
function UnitLayout({ card }) {
  const d = card.duel;
  return (
    <>
      <CostOrb value={d.cost} title={`Costs ${d.cost} aura`} />
      <ArtWindow card={card} shape="tall" />
      <NamePlate name={card.name} rarity={card.rarity} />
      <TypeLine card={card} />
      <div className="cv-text cv-text-tight">
        <DuelText card={card} />
      </div>
      <div className="cv-statrow cv-statrow-unit">
        <StatGem value={d.attack} icon="sword" label="Attack: damage it deals each turn" tone="atk" />
        <StatGem value={d.health} icon="heart" label="Health" tone="hp" />
      </div>
    </>
  );
}

const MODIFIER_KEYS = ["attackModifier", "defenseModifier", "healthModifier", "speedModifier"];

function EquipmentLayout({ card }) {
  const s = card.stats ?? {};
  const mods = MODIFIER_KEYS.filter((k) => s[k]);
  if (card.duel) {
    const d = card.duel;
    const lasts = d.uses ? `${d.uses} attacks` : `${d.turns} turns`;
    return (
      <>
        <CostOrb value={d.cost} title={`Costs ${d.cost} aura`} />
        <ArtWindow card={card} shape="arch" />
        <NamePlate name={card.name} rarity={card.rarity} />
        <TypeLine card={card} />
        <div className="cv-text">
          <DuelText card={card} />
        </div>
        <div className="cv-bottom">
          <span className="cv-chip"><Icon name="hourglass" /> {lasts}</span>
        </div>
      </>
    );
  }
  return (
    <>
      <ArtWindow card={card} shape="arch">
        <span className="cv-art-badge cv-art-badge-slot">
          <Icon name="equipment" /> {enumLabel(s.equipmentSlot)}
        </span>
      </ArtWindow>
      <NamePlate name={card.name} rarity={card.rarity} />
      <TypeLine card={card} />
      <div className="cv-mods">
        {mods.map((k) => (
          <span key={k} className={s[k] < 0 ? "neg" : ""}>
            <b>{s[k] > 0 ? `+${s[k]}` : s[k]}</b> {ATTRIBUTES[k].short}
          </span>
        ))}
      </div>
      <div className="cv-text cv-text-tight">
        <AbilityLines card={card} limit={1} />
        {s.characterRestrictions?.length > 0 && <p className="cv-note"><Icon name="lock" /> {s.characterRestrictions.join(", ")} only</p>}
        <Flavor card={card} />
      </div>
      <div className="cv-durability" title={`Durability ${s.durability}`}>
        <span>Durability</span>
        <i style={{ width: `${Math.min(100, (s.durability / 60) * 100)}%` }} />
        <b>{s.durability}</b>
      </div>
    </>
  );
}

function RelicLayout({ card }) {
  const s = card.stats ?? {};
  if (card.duel) {
    const d = card.duel;
    return (
      <>
        <CostOrb value={d.cost} title={`Costs ${d.cost} aura`} />
        <div className="cv-medallion-band">
          <ArtWindow card={card} shape="round" />
        </div>
        <NamePlate name={card.name} rarity={card.rarity} />
        <TypeLine card={card} />
        <div className="cv-text">
          <DuelText card={card} />
        </div>
        <div className="cv-bottom">
          <Pips count={d.charges} label={`${d.charges} charge${d.charges > 1 ? "s" : ""}`} />
        </div>
      </>
    );
  }
  return (
    <>
      <div className="cv-medallion-band">
        <ArtWindow card={card} shape="round" />
      </div>
      <NamePlate name={card.name} rarity={card.rarity} />
      <TypeLine card={card} />
      <div className="cv-text">
        <p className="cv-main cv-trigger"><Icon name="bolt" /> {enumLabel(s.triggerCondition)}</p>
        <AbilityLines card={card} />
        <Flavor card={card} />
      </div>
      <div className="cv-bottom">
        <Pips count={s.charges ?? 0} label={`${s.charges ?? 0} charges`} />
        {s.auraModifier ? <span className="cv-chip"><Icon name="aura" /> {s.auraModifier > 0 ? "+" : ""}{s.auraModifier}</span> : null}
      </div>
    </>
  );
}

function FieldLayout({ card }) {
  const s = card.stats ?? {};
  if (card.duel) {
    const d = card.duel;
    return (
      <>
        <CostOrb value={d.cost} title={`Costs ${d.cost} aura`} />
        <ArtWindow card={card} shape="wide">
          <NamePlate name={card.name} rarity={card.rarity} />
        </ArtWindow>
        <TypeLine card={card} />
        <div className="cv-text">
          <DuelText card={card} />
        </div>
        <div className="cv-bottom">
          <div className="cv-chips" />
          <StatGem value={d.rounds} icon="hourglass" label="Lasts this many rounds" tone="dur" />
        </div>
      </>
    );
  }
  return (
    <>
      <ArtWindow card={card} shape="wide">
        <NamePlate name={card.name} rarity={card.rarity} />
      </ArtWindow>
      <TypeLine card={card} />
      <div className="cv-text">
        <p className="cv-main">{mainEffectText(card)}</p>
        <AbilityLines card={card} />
        <Flavor card={card} />
      </div>
      <div className="cv-bottom">
        <div className="cv-chips">
          {s.elementalModifier ? (
            <span className="cv-chip">
              <Icon name={ELEMENT_THEMES[s.affectedElement ?? card.element]?.icon ?? "sparkle"} /> {s.elementalModifier > 0 ? "+" : ""}
              {s.elementalModifier}%
            </span>
          ) : null}
        </div>
        <StatGem value={s.duration} icon="hourglass" label="Duration (turns)" tone="dur" />
      </div>
    </>
  );
}

function TrapLayout({ card }) {
  const s = card.stats ?? {};
  if (card.duel) {
    const d = card.duel;
    return (
      <>
        <CostOrb value={d.cost} title={`Costs ${d.cost} aura`} />
        <ArtWindow card={card} shape="hazard" />
        <NamePlate name={card.name} rarity={card.rarity} />
        <TypeLine card={card} />
        <div className="cv-text cv-text-tight">
          <DuelText card={card} />
        </div>
        <div className="cv-bottom">
          <Pips count={d.charges ?? 1} label={`Hidden · ${d.charges ?? 1} charge${(d.charges ?? 1) > 1 ? "s" : ""}`} />
          {d.damage ? <StatGem value={d.damage} icon="damage" label="Damage" tone="dmg" /> : null}
        </div>
      </>
    );
  }
  return (
    <>
      <CostOrb value={s.activationCost ?? 0} title={`Activation costs ${s.activationCost ?? 0} aura`} />
      <ArtWindow card={card} shape="hazard" />
      <NamePlate name={card.name} rarity={card.rarity} />
      <TypeLine card={card} />
      <div className="cv-trap-trigger">
        <span>Trigger</span> {enumLabel(s.triggerCondition)}
      </div>
      <div className="cv-text cv-text-tight">
        {mainEffectText(card) && <p className="cv-main">{mainEffectText(card)}</p>}
        <AbilityLines card={card} limit={1} />
        <Flavor card={card} />
      </div>
      <div className="cv-bottom">
        <Pips count={s.charges ?? 1} label={`${s.charges ?? 1} charge${(s.charges ?? 1) > 1 ? "s" : ""}`} />
        {s.damage ? <StatGem value={s.damage} icon="damage" label="Damage" tone="dmg" /> : null}
      </div>
    </>
  );
}

const LAYOUTS = {
  Spell: SpellLayout,
  Character: CharacterLayout,
  Equipment: EquipmentLayout,
  Relic: RelicLayout,
  Field: FieldLayout,
  Trap: TrapLayout,
};

const MATCHUP_TEXT = { strong: "▲ ×1.5", weak: "▼ ×0.5" };

// ---------------------------------------------------------------- fitting
// Cards are sized in em, so whether the text fits doesn't depend on the
// card's size — only on its content. Each card is measured once it's laid
// out: a long name shrinks to one line, and if the rules text overflows its
// box the text steps down and the art window gives up some height.

const FIT_STEPS = [
  { text: 1, art: 1 },
  { text: 0.94, art: 1 },
  { text: 0.9, art: 0.9 },
  { text: 0.85, art: 0.82 },
  { text: 0.8, art: 0.74 },
  { text: 0.75, art: 0.68 },
  { text: 0.7, art: 0.62 },
];

// Fitting measures the card, and every measurement makes the browser lay it
// out again. Two things keep that cheap:
//  - each step changes only what it must: the text's size (a variable on the
//    text element) and the art window's height (a plain height, so the SVG
//    illustration inside is resized, not restyled);
//  - a fit is measured once per card text and reused (cards are sized in em,
//    so it holds at every size): dealing, playing and re-rendering cards
//    costs no measuring at all.
const fitCache = new Map();

// When a web font finishes loading, text metrics change: forget every fit and
// refit the cards on screen — once per font load, on the next frame.
const mountedCards = new Set();
let refitQueued = false;
if (typeof document !== "undefined" && document.fonts?.addEventListener) {
  document.fonts.addEventListener("loadingdone", () => {
    if (refitQueued) return;
    refitQueued = true;
    requestAnimationFrame(() => {
      refitQueued = false;
      fitCache.clear();
      mountedCards.forEach((root) => fitCard(root));
    });
  });
}

/** The art window's height at a fit step (and width, for round windows), in em. */
function sizeArt(art, base, scale) {
  if (!art || !base) return;
  art.style.height = scale === 1 ? "" : `${(base.h * scale).toFixed(3)}em`;
  if (base.w) art.style.width = scale === 1 ? "" : `${(base.w * scale).toFixed(3)}em`;
}

function applyFit({ name, text, art }, fit) {
  if (name) name.style.fontSize = fit.name;
  if (text) text.style.setProperty("--text-fit", fit.text);
  sizeArt(art, fit.artBase, fit.art);
}

/** Fits a rendered card's name and text. Returns false if it isn't laid out yet. */
export function fitCard(root) {
  if (!root) return false;
  // Tiny cards don't show their text: nothing to fit.
  if (root.classList.contains("size-xs") || root.classList.contains("size-back")) return true;
  const parts = { name: root.querySelector(".cv-name-text"), text: root.querySelector(".cv-text"), art: root.querySelector(".cv-art") };
  const { name, text, art } = parts;
  // What shapes the layout: family, rarity (frame), art window and the words — not
  // the size (it all scales together) and not which digits (10 or 13 lay out alike).
  const family = [...root.classList].find((c) => c.startsWith("fam-")) ?? "";
  const words = (el) => (el?.textContent ?? "").replace(/\d/g, "0");
  const key = `${family}|${root.dataset.rarity ?? ""}|${art?.className ?? ""}|${words(name)}|${words(text)}`;
  const cached = fitCache.get(key);
  if (cached) {
    applyFit(parts, cached);
    return true;
  }
  if (!root.clientHeight) return false;
  const fit = { name: "", text: 1, art: 1, artBase: null };
  if (name && name.clientWidth) {
    name.style.fontSize = "";
    // Exact (fractional) widths: scrollWidth rounds, and a 0.4px overflow still gets an ellipsis.
    const range = document.createRange();
    range.selectNodeContents(name);
    const textWidth = range.getBoundingClientRect().width;
    const box = name.getBoundingClientRect().width;
    if (textWidth > box - 0.5) {
      const base = parseFloat(getComputedStyle(name).fontSize) / parseFloat(getComputedStyle(name.parentElement).fontSize);
      fit.name = `${(base * Math.max(0.62, (box - 2) / textWidth)).toFixed(3)}em`;
      name.style.fontSize = fit.name;
    }
  }
  if (text) {
    text.style.removeProperty("--text-fit");
    if (art) {
      art.style.height = "";
      art.style.width = "";
      const cs = getComputedStyle(art);
      const em = parseFloat(cs.fontSize) || 1;
      fit.artBase = { h: parseFloat(cs.height) / em, w: art.classList.contains("cv-art-round") ? parseFloat(cs.width) / em : 0 };
    }
    for (const step of FIT_STEPS) {
      fit.text = step.text;
      fit.art = step.art;
      text.style.setProperty("--text-fit", step.text);
      sizeArt(art, fit.artBase, step.art);
      if (text.scrollHeight <= text.clientHeight + 1) break;
    }
  }
  fitCache.set(key, fit);
  return true;
}

/** Fits the card now if it's laid out, otherwise as soon as it scrolls into view. */
function useFitCard(ref, deps) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    mountedCards.add(root);
    let observer;
    if (!fitCard(root) && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting) && fitCard(root)) observer.disconnect();
      });
      observer.observe(root);
    }
    return () => {
      mountedCards.delete(root);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
// The light on the card: one pointer listener for every card on the page. It
// marks the card under the pointer (.is-pointer) and tells it where the pointer
// is (--mx/--my for the glare, --tilt-x/--tilt-y for the tilt), once a frame.
if (typeof document !== "undefined" && typeof requestAnimationFrame === "function" && !document.__cvLight) {
  document.__cvLight = true;
  let current = null;
  let frame = 0;
  let last = null;
  const leave = () => {
    current?.classList.remove("is-pointer");
    current = null;
  };
  const update = () => {
    frame = 0;
    const el = last?.target?.closest?.(".cv");
    if (el !== current) leave();
    if (!el || el.classList.contains("size-xs")) return;
    const r = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (last.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (last.clientY - r.top) / r.height));
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.style.setProperty("--tilt-x", `${((0.5 - y) * 10).toFixed(2)}deg`);
    el.style.setProperty("--tilt-y", `${((x - 0.5) * 12).toFixed(2)}deg`);
    el.classList.add("is-pointer");
    current = el;
  };
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
}

const STAGE_MARK = ["", "Ascended", "Awakened"];

/**
 * card: a schema v2 definition (base, custom, or already progress-applied).
 * progress: optional player progress (level, stage, mastery) for badges.
 * States: specialReady, matchup, displayValue, count, locked, badge.
 */
function CardView({
  card,
  progress,
  size = "md",
  specialReady,
  matchup,
  displayValue,
  count,
  locked,
  badge,
  mastery,
  className = "",
  style,
}) {
  const rootRef = useRef(null);
  useFitCard(rootRef, [card, displayValue, size]);
  if (!card) return null;
  const theme = cardTheme(card);
  const Layout = LAYOUTS[card.family] ?? SpellLayout;
  const stage = progress?.stage ?? 0;
  const classes = [
    "card",
    "cv",
    `size-${size}`,
    `fam-${card.family.toLowerCase()}`,
    theme.classes,
    stage ? `stage-${stage}` : "",
    specialReady ? "special-ready" : "",
    locked ? "locked" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={rootRef} className={classes} style={{ ...theme.style, ...style }} data-rarity={card.rarity}>
      <div className="cv-frame">
        <div className="cv-inner">
          <Layout card={card} displayValue={displayValue} />
          <Footer card={card} progress={progress} />
        </div>
      </div>
      {theme.rarity.ornaments > 0 && (
        <div className="cv-ornaments" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      )}
      <ElementGem element={card.element} />
      <div className="card-shine" />
      <div className="cv-glare" aria-hidden="true" />
      {stage > 0 && (
        <div className="cv-stage" title={`${STAGE_MARK[stage]}${progress?.stars ? ` · ${progress.stars} stars` : ""}`}>
          {"✦".repeat(stage)}
          {progress?.stars > 0 && <span className="cv-stars"> ★{progress.stars}</span>}
        </div>
      )}
      {mastery > 0 && <div className={`cv-crest crest-${mastery}`} title={`Mastery ${mastery}`} />}
      {MATCHUP_TEXT[matchup] && <div className={`card-matchup ${matchup}`}>{MATCHUP_TEXT[matchup]}</div>}
      {count !== undefined && <div className="card-count">{count}</div>}
      {badge && <div className="card-badge">{badge}</div>}
      {locked && (
        <div className="card-lock">
          <Icon name="lock" />
        </div>
      )}
    </div>
  );
}

export default memo(CardView);
