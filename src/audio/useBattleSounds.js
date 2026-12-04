// Battle sounds, worked out from how the duel's state changed: the card each
// side played (by element), ascensions and traps springing, damage, shields,
// healing, whose turn it is, and the result. Also sets the battle music to the opponent's element.

import { useEffect, useRef } from "react";
import { useMusic } from "./AudioDirector";
import { sfx } from "./sfx";

const IMPACT = 0.12; // the hit lands just after the card's whoosh

function sideSounds(before, after, delay) {
  const dHP = after.HP - before.HP;
  const dShield = after.shield - before.shield;
  if (dHP < 0) sfx("hit", { amount: -dHP, delay });
  else if (dShield < 0 && after.shield === 0) sfx("shieldBreak", { delay });
  if (dShield > 0) sfx("shield", { delay });
  if (dHP > 0) sfx("heal", { delay });
}

export default function useBattleSounds(state, opponent) {
  const elements = opponent.elements ?? [];
  useMusic("battle", elements.length === 1 ? elements[0] : null);

  const prev = useRef(state);
  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (p === state || p.matchId !== state.matchId) return;

    let delay = 0;
    for (const side of ["Player", "AI"]) {
      const card = state.lastPlayed[side];
      if (card && card.uid !== p.lastPlayed[side]?.uid) {
        sfx("play", { element: card.element, foe: side === "AI" });
        delay = IMPACT;
      }
    }
    const lastSeen = p.events?.[p.events.length - 1]?.id ?? -1;
    for (const e of state.events ?? []) {
      if (e.id <= lastSeen) continue;
      if (e.type === "ascend") sfx("combo", { tier: 3 });
      else if (e.type === "trap") sfx("combo", { delay: 0.05, tier: 1 });
      else if (e.type === "clash") sfx("combo", { tier: 2 });
    }
    sideSounds(p.player, state.player, delay);
    sideSounds(p.ai, state.ai, delay);

    if (state.winner && !p.winner) {
      const result = state.winner === "Player" ? "victory" : state.winner === "AI" ? "defeat" : "draw";
      sfx(result, { delay: 0.35 });
    } else if (!state.winner && state.turn !== p.turn) {
      sfx(state.turn === "player" ? "turn" : "foeTurn", { delay: 0.2 });
    }
  }, [state]);
}
