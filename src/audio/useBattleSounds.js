// Battle sounds, worked out from how the duel's state changed: the card each
// side played (by element), what happened on the board (units arriving,
// striking and falling, gear, relics, fields, traps set and sprung, swaps,
// ascensions, raised stakes), damage, shields, healing, cards dealt, your
// Ascension filling, a heartbeat when you're nearly out, whose turn it is,
// and the result. Also sets the battle music (the opponent's element, or a
// boss's own theme) and pushes it harder as the duel gets close.

import { useEffect, useRef } from "react";
import { useMusic } from "./AudioDirector";
import { setMusicIntensity } from "./music";
import { sfx } from "./sfx";

const IMPACT = 0.12; // the hit lands just after the card's whoosh

// Board events → sounds. `foe` pans the opponent's to their side.
const EVENT_SOUNDS = {
  ascend: (e) => ["ascend", { element: e.element }],
  trap: () => ["trapSpring"],
  clash: () => ["clash"],
  summon: (e) => ["summon", { foe: e.side === "AI" }],
  unitAttack: (e) => ["unitStrike", { foe: e.side === "AI" }],
  unitHit: () => ["unitHit"],
  unitDie: () => ["unitDie"],
  equip: () => ["equip"],
  relic: () => ["relic"],
  relicFire: () => ["relicFire"],
  field: (e) => ["field", { element: e.element }],
  fieldFade: () => ["fieldFade"],
  trapSet: () => ["trapSet"],
  swap: () => ["swap"],
};

function sideSounds(before, after, delay, foe) {
  const dHP = after.HP - before.HP;
  const dShield = after.shield - before.shield;
  if (dHP < 0) sfx("hit", { amount: -dHP, delay, foe });
  else if (dShield < 0 && after.shield === 0) sfx("shieldBreak", { delay, foe });
  if (dShield > 0) sfx("shield", { delay, foe });
  if (dHP > 0) sfx("heal", { delay, foe });
}

/** How tense the duel is, 0–1: how close either side is to falling. */
export function tension(state) {
  if (state.winner) return 0;
  const mine = state.player.HP / state.player.maxHP;
  const theirs = state.ai.HP / state.ai.maxHP;
  const low = Math.min(mine, theirs);
  const t = (1 - low) * 0.85 + (state.round >= 6 ? 0.1 : 0);
  return Math.min(1, low <= 0.3 ? Math.max(0.85, t) : t);
}

export default function useBattleSounds(state, opponent) {
  const elements = opponent.elements ?? [];
  useMusic("battle", elements.length === 1 ? elements[0] : null, opponent.id);

  const heat = tension(state);
  useEffect(() => {
    setMusicIntensity(heat);
  }, [heat]);
  useEffect(() => () => setMusicIntensity(0), []);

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

    // board events, one sound per kind per update, slightly staggered
    const lastSeen = p.events?.[p.events.length - 1]?.id ?? -1;
    const heard = new Set();
    let stagger = 0;
    for (const e of state.events ?? []) {
      if (e.id <= lastSeen || heard.has(e.type) || !EVENT_SOUNDS[e.type]) continue;
      heard.add(e.type);
      const [name, options] = EVENT_SOUNDS[e.type](e);
      sfx(name, { ...options, delay: delay + stagger });
      stagger += 0.07;
    }
    sideSounds(p.player, state.player, delay, false);
    sideSounds(p.ai, state.ai, delay, true);

    // cards dealt into your hand (not a swap: that has its own sound)
    const dealt = state.player.hand.length - p.player.hand.length;
    if (dealt > 0 && !heard.has("swap")) for (let i = 0; i < Math.min(dealt, 5); i++) sfx("deal", { delay: 0.25 + i * 0.08 });

    // your Ascension is ready
    if (state.player.burst?.ready && !p.player.burst?.ready) sfx("ascendReady", { delay: 0.3 });

    if (state.winner && !p.winner) {
      const result = state.winner === "Player" ? "victory" : state.winner === "AI" ? "defeat" : "draw";
      sfx(result, { delay: 0.35 });
    } else if (!state.winner && state.turn !== p.turn) {
      sfx(state.turn === "player" ? "turn" : "foeTurn", { delay: 0.2 });
      // nearly out: your heart is pounding
      if (state.turn === "player" && state.player.HP > 0 && state.player.HP <= state.player.maxHP * 0.25) sfx("heartbeat", { delay: 0.6 });
    }
  }, [state]);
}
