// Workshop import / export and draft helpers. Imported data is untrusted:
// it is always re-sanitised and re-validated, and never becomes duel-ready.

import { sanitizeCard } from "../../cards/core/migrate";
import { getBaseCard } from "../../cards/core/registry";
import { CARD_SCHEMA_VERSION, cloneCard, createCard, newCardId } from "../../cards/core/schema";
import { resolveAbilities } from "../../cards/abilities/abilities";
import { FAMILIES, SLOT_FOR_SUBTYPE, defaultStats, familyAttributeKeys } from "../../cards/types/families";

export const EXPORT_FORMAT = "element-clash-card";

/** JSON text for one design. */
export function exportCard(card) {
  const { meta, origin, collectionNumber, battle, ...rest } = card;
  return JSON.stringify({ format: EXPORT_FORMAT, schemaVersion: CARD_SCHEMA_VERSION, exportedAt: new Date().toISOString(), card: rest }, null, 2);
}

/**
 * Parses pasted / uploaded text into sanitised custom cards.
 * Accepts the export wrapper, a bare card, or an array of either.
 * Returns { cards: [{ card, notes }], error }.
 */
export function importCards(text, takenIds = new Set()) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { cards: [], error: "That isn't valid JSON." };
  }
  const list = (Array.isArray(data) ? data : [data]).slice(0, 20);
  const cards = [];
  for (const item of list) {
    const raw = item && item.format === EXPORT_FORMAT ? item.card : item;
    if (!raw || typeof raw !== "object") continue;
    const { card, notes } = sanitizeCard(raw, { origin: "custom" });
    // Imports always get a fresh custom id so they can't overwrite base cards or other designs.
    if (!card.id.startsWith("custom-") || takenIds.has(card.id) || getBaseCard(card.id)) {
      card.id = newCardId(card.name);
      card.visual.art.seed = card.visual.art.seed || card.id;
    }
    takenIds.add(card.id);
    cards.push({ card, notes });
  }
  return cards.length ? { cards, error: null } : { cards: [], error: "No cards found in that file." };
}

/** An editable custom copy of any card (base, fusion or another design). */
export function copyForEditing(source) {
  const copy = cloneCard(source);
  delete copy.battle;
  delete copy.collectionNumber;
  delete copy.meta;
  copy.id = newCardId(source.name);
  copy.origin = "custom";
  copy.name = `${source.name}`.slice(0, 33) + " (Copy)";
  copy.abilities = resolveAbilities(copy.abilities).map(({ engine, ...a }) => a);
  return sanitizeCard(copy, { origin: "custom" }).card;
}

export function newDraft(options) {
  return createCard(options);
}

/**
 * Changes a draft's family / subtype, keeping every attribute that still
 * applies and filling in the new family's required attributes.
 */
export function changeType(card, family, subtype) {
  const fam = FAMILIES[family];
  const sub = fam.subtypes.includes(subtype) ? subtype : fam.subtypes[0];
  const allowed = new Set(familyAttributeKeys(family));
  const kept = Object.fromEntries(Object.entries(card.stats ?? {}).filter(([k]) => allowed.has(k)));
  const stats = family === card.family ? { ...defaultStats(family, sub), ...kept } : { ...kept, ...defaultStats(family, sub) };
  if (family === "Equipment" && SLOT_FOR_SUBTYPE[sub]) stats.equipmentSlot = SLOT_FOR_SUBTYPE[sub];
  return { ...card, family, subtype: sub, stats, abilities: (card.abilities ?? []).slice(0, fam.maxAbilities) };
}

/** File name for an exported design. */
export function exportFileName(card) {
  const slug = card.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "card";
  return `${slug}.element-clash-card.json`;
}
