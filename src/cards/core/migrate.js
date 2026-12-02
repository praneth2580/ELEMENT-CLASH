// Schema migration and sanitising. Anything that did not come from our own
// source files (saved designs, imported JSON) goes through sanitizeCard():
// unknown fields are dropped, numbers are clamped, and enums are checked.
// The result is then judged by validation/validateCard().

import { ABILITY_LIBRARY, CONDITIONS, EFFECTS, MODIFIER_KEYS, TARGETS, TRIGGERS } from "../abilities/abilities";
import { coerceAttribute } from "../attributes/registry";
import { FACTION_IDS } from "../data/factions";
import { isElement } from "../elements/elements";
import { isRarity } from "../rarities/rarities";
import { FAMILIES, familyAttributeKeys, isFamily } from "../types/families";
import { fromLegacy, isLegacyRecord } from "./legacy";
import {
  ART_SCENES,
  BACKGROUND_STYLES,
  CARD_SCHEMA_VERSION,
  FINISH_OVERRIDES,
  FRAME_STYLES,
  VISUAL_VARIANTS,
  defaultVisual,
} from "./schema";

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const clampInt = (v, min, max, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);

/**
 * Upgrades any known card format to the current schema.
 * v1 = the original flat record from cards.json. Returns null if unreadable.
 */
export function migrateCard(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (isLegacyRecord(raw)) return fromLegacy(raw);
  if (raw.schemaVersion === CARD_SCHEMA_VERSION) return raw;
  // Future versions add their step here: if (raw.schemaVersion === 2) raw = v2ToV3(raw) …
  return null;
}

function sanitizeAbility(raw, index) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.ref) return ABILITY_LIBRARY[raw.ref] ? { ref: raw.ref } : null;
  const effects = (Array.isArray(raw.effects) ? raw.effects : [])
    .slice(0, 4)
    .filter((e) => e && EFFECTS[e.type])
    .map((e) => {
      const out = { type: e.type, value: clampInt(e.value, 0, 99, EFFECTS[e.type].flat ? 1 : 1) };
      if (e.duration !== undefined) out.duration = clampInt(e.duration, 0, 10, 0);
      return out;
    });
  const conditions = (Array.isArray(raw.conditions) ? raw.conditions : [])
    .slice(0, 3)
    .filter((c) => c && CONDITIONS[c.type])
    .map((c) => {
      const p = CONDITIONS[c.type].param;
      return { type: c.type, value: p.kind === "enum" ? oneOf(c.value, p.options, p.default) : clampInt(c.value, p.min, p.max, p.default) };
    });
  const modifiers = {};
  for (const [key, def] of Object.entries(MODIFIER_KEYS)) {
    const v = raw.modifiers?.[key];
    if (v === undefined || v === null || v === "") continue;
    if (def.kind === "boolean") modifiers[key] = Boolean(v);
    else {
      const n = Number(v);
      if (Number.isFinite(n)) modifiers[key] = Math.min(def.max, Math.max(def.min, def.kind === "decimal" ? Math.round(n * 10) / 10 : Math.round(n)));
    }
  }
  return {
    id: str(raw.id, 80) || `ability-${index}`,
    name: str(raw.name, 40) || `Ability ${index + 1}`,
    ...(raw.description ? { description: str(raw.description, 200) } : {}),
    icon: str(raw.icon, 20) || "sparkle",
    trigger: oneOf(raw.trigger, Object.keys(TRIGGERS), "manual"),
    conditions,
    target: oneOf(raw.target, Object.keys(TARGETS), "enemy"),
    effects,
    modifiers,
    auraCost: clampInt(raw.auraCost, 0, 10, 0),
    cooldown: clampInt(raw.cooldown, 0, 10, 0),
    duration: clampInt(raw.duration, 0, 10, 0),
    ...(raw.passive ? { passive: true } : {}),
  };
}

function sanitizeVisual(raw, card) {
  const d = defaultVisual(card);
  const v = raw && typeof raw === "object" ? raw : {};
  const pos = v.artPosition ?? {};
  return {
    art: {
      scene: oneOf(v.art?.scene, ART_SCENES, d.art.scene),
      emblem: str(v.art?.emblem, 24) || "auto",
      seed: str(v.art?.seed, 80) || d.art.seed,
    },
    artPosition: {
      x: clampInt(pos.x, -40, 40, 0),
      y: clampInt(pos.y, -40, 40, 0),
      scale: Math.min(2, Math.max(0.6, Math.round((Number(pos.scale) || 1) * 100) / 100)),
    },
    frame: oneOf(v.frame, FRAME_STYLES, d.frame),
    background: oneOf(v.background, BACKGROUND_STYLES, d.background),
    variant: oneOf(v.variant, VISUAL_VARIANTS, d.variant),
    finish: oneOf(v.finish, FINISH_OVERRIDES, d.finish),
  };
}

/**
 * Turns untrusted input into a well-formed custom card. Never trusts
 * `battle` (custom cards are not duel-ready) or `origin` from the input.
 * Returns { card, notes } — notes list anything that was dropped or fixed.
 */
export function sanitizeCard(input, { origin = "custom" } = {}) {
  const notes = [];
  const raw = migrateCard(input) ?? (input && typeof input === "object" ? input : {});
  const family = isFamily(raw.family) ? raw.family : "Spell";
  if (raw.family !== family) notes.push(`Unknown card type "${raw.family}" — set to Spell.`);
  const fam = FAMILIES[family];
  const subtype = fam.subtypes.includes(raw.subtype) ? raw.subtype : fam.subtypes[0];
  if (raw.subtype !== subtype) notes.push(`Subtype set to ${subtype}.`);

  const card = {
    schemaVersion: CARD_SCHEMA_VERSION,
    id: str(raw.id, 100).replace(/[^a-zA-Z0-9:_-]/g, "") || `custom-imported-${Date.now().toString(36)}`,
    name: str(raw.name, 40) || "Untitled Card",
    description: str(raw.description, 280),
    family,
    subtype,
    element: isElement(raw.element) ? raw.element : "Neutral",
    rarity: isRarity(raw.rarity) ? raw.rarity : "Common",
    faction: FACTION_IDS.includes(raw.faction) ? raw.faction : "Unaligned",
    tags: (Array.isArray(raw.tags) ? raw.tags : []).map((t) => str(t, 20)).filter(Boolean).slice(0, 8),
    origin,
    stats: {},
    abilities: [],
  };

  const allowed = new Set(familyAttributeKeys(family));
  for (const [key, value] of Object.entries(raw.stats ?? {})) {
    if (!allowed.has(key)) {
      notes.push(`Removed "${key}" (not used by ${family} cards).`);
      continue;
    }
    const v = coerceAttribute(key, value);
    if (v === undefined) notes.push(`Removed invalid value for "${key}".`);
    else {
      if (v !== value) notes.push(`"${key}" was adjusted into range.`);
      card.stats[key] = v;
    }
  }

  card.abilities = (Array.isArray(raw.abilities) ? raw.abilities : [])
    .slice(0, fam.maxAbilities)
    .map(sanitizeAbility)
    .filter(Boolean);
  if (Array.isArray(raw.abilities) && raw.abilities.length > card.abilities.length) {
    notes.push(`Kept ${card.abilities.length} of ${raw.abilities.length} abilities.`);
  }

  card.visual = sanitizeVisual(raw.visual, card);
  if (raw.meta && typeof raw.meta === "object") {
    card.meta = {
      status: raw.meta.status === "draft" ? "draft" : "saved",
      createdAt: str(raw.meta.createdAt, 40) || new Date().toISOString(),
      updatedAt: str(raw.meta.updatedAt, 40) || new Date().toISOString(),
      ...(raw.meta.fusion && Array.isArray(raw.meta.fusion.parents)
        ? { fusion: { parents: raw.meta.fusion.parents.map((p) => str(p, 100)).slice(0, 2), at: str(raw.meta.fusion.at, 40) } }
        : {}),
    };
  }
  if (raw.evolution?.awakenedAbility) {
    const a = sanitizeAbility(raw.evolution.awakenedAbility, 0);
    if (a) card.evolution = { awakenedAbility: a };
  }
  return { card, notes };
}
