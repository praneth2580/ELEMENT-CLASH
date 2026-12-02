// What a card in your hand will do right now, in words (tooltips, the touch
// inspector) and the combo it would trigger.

import { describeSpecial } from "../../components/Card";
import { describeKeyword } from "../../scripts/keywords";
import { canAfford, elementMultiplier, mainValue, pendingSynergies, previewAttackDamage, resonanceBonus } from "../../scripts/rules";

/** Plain-language explanation of what a card will do right now. */
export function cardTooltip(card, player, opponent) {
  const lines = [];
  const cost = `Costs ${card.cost} aura${canAfford(card, player) ? "" : ` (you have ${player.aura})`}`;
  lines.push(cost);
  if (card.type === "Attack") {
    const multiplier = elementMultiplier(card.element, opponent.stance);
    let line = `Deals ${previewAttackDamage(card, player, opponent)} damage`;
    if (multiplier > 1) line += ` (strong vs ${opponent.stance})`;
    if (multiplier < 1) line += ` (weak vs ${opponent.stance})`;
    lines.push(line);
  } else if (card.type === "Defend") {
    lines.push(`Raises ${mainValue(card, player)} shield`);
  } else if (card.type === "Heal") {
    lines.push(`Restores ${mainValue(card, player)} HP`);
  }
  if (card.keyword) lines.push(`${card.keyword.name}: ${describeKeyword(card.keyword)}`);
  if (card.special) lines.push(`Special: ${describeSpecial(card.special)}`);
  const combo = comboLabel(card, player);
  if (combo) lines.push(`Combo: ${combo}`);
  lines.push(`Sets your stance to ${card.element}`);
  return lines.join(" · ");
}

/** The combo `card` would trigger if played now ("Firestorm", "Resonance +3"), or "". */
export function comboLabel(card, player) {
  const names = pendingSynergies(card, player).map((s) => s.name);
  const resonance = resonanceBonus(card, player);
  if (resonance) names.push(`Resonance +${resonance}`);
  return names.join(" + ");
}

