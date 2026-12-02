import React from "react";
import Icon from "../../components/Icon";
import { ELEMENT_ICONS, resistingStance } from "../../scripts/rules";

const TYPE_ICON = { Attack: "sword", Defend: "shield", Heal: "heart" };

/** What the opponent will do on its next turn (its intent), as small chips. */
export default function IntentStrip({ intent, opponent, aiTurn, player }) {
  if (!intent) return null;
  const attack = intent.cards.find((c) => c.type === "Attack");
  const resist = attack ? resistingStance(attack.element) : null;
  return (
    <div
      data-coach="intent"
      className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded border border-rose-900/60 bg-rose-950/30 px-2 py-1 text-xs text-slate-300 land:py-0.5"
      aria-label={`${opponent.shortName}'s intent`}
    >
      <span className="font-semibold uppercase tracking-wider text-rose-300">
        <Icon name="eye" /> {aiTurn ? "Playing" : "Next turn"}
      </span>
      {intent.cards.length === 0 ? (
        <span className="italic text-slate-400">saving aura</span>
      ) : (
        intent.cards.map((c) => (
          <span key={c.uid} className="ec-tag !text-[11px]" title={c.name}>
            <Icon name={TYPE_ICON[c.type]} /> {ELEMENT_ICONS[c.element]} {c.value}
          </span>
        ))
      )}
      {intent.damage > 0 && (
        <span className="font-bold text-rose-200">≈{intent.damage} damage to you</span>
      )}
      {!aiTurn && resist && player.stance !== resist && (
        <span className="text-slate-400">· end on {ELEMENT_ICONS[resist]} {resist} to resist</span>
      )}
    </div>
  );
}

