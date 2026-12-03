// What a card in your hand will do right now, in words (tooltips, the touch
// inspector).

import { describeSpecial } from "../../components/Card";
import { describeKeyword } from "../../scripts/keywords";
import { canAfford, cardCost, elementMultiplier, guards, mainValue, previewAttackDamage, rulesFor } from "../../scripts/rules";

/** Plain-language explanation of what a card will do right now. */
export function cardTooltip(card, player, opponent) {
  const lines = [];
  const cost = cardCost(card, player);
  lines.push(`Costs ${cost} aura${cost < card.cost ? " (battlefield discount)" : ""}${canAfford(card, player) ? "" : ` — you have ${player.aura}`}`);
  if (card.type === "Attack") {
    const guard = guards(opponent)[0];
    const multiplier = rulesFor(player).noStance ? 1 : elementMultiplier(card.element, guard ? guard.element : opponent.stance);
    let line = guard ? `Deals ${previewAttackDamage(card, player, opponent)} to ${guard.name} (Guard)` : `Deals ${previewAttackDamage(card, player, opponent)} damage`;
    if (multiplier > 1) line += " — strong";
    if (multiplier < 1) line += " — weak";
    lines.push(line);
    if (!guard && opponent.units?.length) lines.push("Drag onto an enemy unit to hit it instead");
  } else if (card.type === "Defend") {
    lines.push(`Raises ${mainValue(card, player)} shield`);
  } else if (card.type === "Heal") {
    lines.push(`Restores ${mainValue(card, player)} HP`);
  }
  if (card.text && card.type !== "Attack") lines.push(card.text);
  else if (card.board?.root) lines.push(`Foe gets ${card.board.root} less aura next turn`);
  if (card.keyword) lines.push(`${card.keyword.name}: ${describeKeyword(card.keyword)}`);
  if (card.special) lines.push(`Special: ${describeSpecial(card.special)}`);
  if (card.element !== "Neutral") lines.push(`Sets your stance to ${card.element}`);
  return lines.join(" · ");
}
