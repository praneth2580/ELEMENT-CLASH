// Battle-screen effects: floating damage numbers, the opponent's chatter,
// touch detection, the tilting hand cards and the victory confetti.

import React, { useCallback, useEffect, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { lineFor } from "../../scripts/temperament";
import { say as speak, stopVoice } from "../../audio/voice";

let floaterId = 0;
const LAND_MS = 270;

/** Floating "-12" / "+8" numbers and a hit counter (for the shake) from stat changes. */
export function useFloaters(stats, matchId) {
  const prev = useRef({ stats, matchId });
  const [items, setItems] = useState([]);
  const [hits, setHits] = useState(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const p = prev.current;
    prev.current = { stats, matchId };
    if (p.matchId !== matchId || p.stats === stats) return;
    const dHP = stats.HP - p.stats.HP;
    const dShield = stats.shield - p.stats.shield;
    const out = [];
    if (dHP < 0) out.push({ text: `${dHP}`, kind: "damage" });
    if (dHP > 0) out.push({ text: `+${dHP}`, kind: "heal" });
    if (dShield > 0) out.push({ text: `+${dShield}`, kind: "shield" });
    if (dShield < 0) out.push({ text: `${dShield}`, kind: "shield-loss" });
    if (!out.length) return;
    const stamped = out.map((o) => ({ ...o, id: floaterId++ }));
    const ids = stamped.map((s) => s.id);
    // Damage shows as the bolt lands (see CombatFx), not as it leaves.
    const delay = dHP < 0 ? LAND_MS : 0;
    timers.current.push(
      setTimeout(() => {
        setItems((current) => [...current, ...stamped]);
        if (dHP < 0) setHits((h) => h + 1);
      }, delay)
    );
    timers.current.push(setTimeout(() => setItems((current) => current.filter((i) => !ids.includes(i.id))), delay + 1400));
  }, [stats, matchId]);

  return { items, hits };
}

// What the opponent reacts to, most important first.
const EVENT_LINES = [
  ["ascend", (e) => (e.side === "AI" ? "burst" : "yourBurst")],
  ["clash", (e) => (e.side === "AI" ? "clash" : "yourClash")],
  ["trap", (e) => (e.side === "AI" ? "trap" : "yourTrap")],
  ["mood", (e) => (e.mood === "focused" ? null : e.mood)],
  ["summon", (e) => (e.side === "AI" && Math.random() < 0.4 ? "summon" : null)],
];

/** What the opponent says, reacting to the match: big hits, bursts, traps, its moods. */
export function useChatter(state, opponent) {
  const [line, setLine] = useState(null);
  const prev = useRef(null);
  const saidLow = useRef(false);
  const timer = useRef(null);

  // The mood the line is said in (a nervous Pip squeaks; Nyx never changes).
  const mood = useRef(state.aiMood);
  mood.current = state.aiMood;

  const say = useCallback(
    (event, hold = 4000) => {
      const text = lineFor(opponent, event);
      if (!text) return false;
      setLine(text);
      speak(opponent, text, { mood: mood.current });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setLine(null), hold);
      return true;
    },
    [opponent]
  );
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      stopVoice();
    },
    []
  );

  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!p || p.matchId !== state.matchId) {
      saidLow.current = false;
      say("intro", 5000);
      return;
    }
    if (state.winner && !p.winner) {
      if (state.winner === "AI") say("win", 60000);
      else if (state.winner === "Player") say("lose", 60000);
      return;
    }
    if (state.winner) return;
    // Something happened at the table worth reacting to.
    const lastSeen = p.events[p.events.length - 1]?.id ?? -1;
    const fresh = state.events.filter((e) => e.id > lastSeen);
    for (const [type, toLine] of EVENT_LINES) {
      const e = [...fresh].reverse().find((x) => x.type === type);
      const event = e && toLine(e);
      if (event && say(event)) return;
    }
    const foeLost = p.ai.HP - state.ai.HP;
    const youLost = p.player.HP - state.player.HP;
    if (foeLost >= 15) say("tookBig");
    else if (youLost >= 15) say("dealtBig");
    else if (!saidLow.current && state.ai.HP > 0 && state.ai.HP < state.ai.maxHP * 0.3) {
      saidLow.current = true;
      say("low");
    } else if (state.turn === "ai" && p.turn !== "ai" && Math.random() < 0.3) say("think", 2500);
  }, [state, say]);

  return line;
}

/** True on touch-first devices (no hover): cards are tapped to inspect, tapped again to play. */
export function useTouchFirst() {
  const [touch] = useState(
    () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(hover: none)").matches
  );
  return touch;
}

// ---- small components ------------------------------------------------------------

export function TiltCard({ children, active }) {
  const ref = useRef(null);
  const set = (rx, ry, lift) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
    el.style.setProperty("--lift", `${lift}px`);
  };
  return (
    <div
      ref={ref}
      // Only a card that can tilt gets the 3D transform: on touch screens, or
      // off-turn, it stays a plain box instead of a layer of its own per card.
      className={active ? "tilt" : undefined}
      onMouseMove={(e) => {
        if (!active) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        set(-y * 14, x * 18, -14);
      }}
      onMouseLeave={() => set(0, 0, 0)}
    >
      {children}
    </div>
  );
}

export function Floaters({ items }) {
  return (
    <div className="floaters" aria-hidden="true">
      {items.map((f) => (
        <span key={f.id} className={`floater ${f.kind}`}>
          {f.text}
          {f.kind.startsWith("shield") && <Icon name="shield" className="ml-1" />}
          {(f.kind === "heal" || f.kind === "shield") && (
            <span className="floater-motes">
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <i key={k} style={{ "--k": k }} />
              ))}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

// Victory: chunky outlined confetti bursts out of the middle and tumbles down.
// Positions come from the piece's index, so every win throws the same shower.
const CONFETTI_COLORS = ["#fac602", "#53ce17", "#1f86ff", "#ef3b4a", "#8f45f5", "#3dd8f5", "#ff6a1a", "#ffffff"];
const CONFETTI_SHAPES = [
  { w: 14, h: 10, br: "3px" }, // a chip
  { w: 12, h: 12, br: "999px" }, // a dot
  { w: 8, h: 20, br: "4px" }, // a strip
  { w: 13, h: 13, br: "3px" }, // a square
];
const CONFETTI = Array.from({ length: 42 }, (_, i) => {
  // A scrambled spread (a fixed hash of the index), so the shower doesn't read as a pattern.
  const angle = (((i * 137.5 + ((i * i * 23) % 47)) % 360) * Math.PI) / 180;
  const reach = 12 + ((i * i * 17 + i * 31) % 36); // vmin
  const shape = CONFETTI_SHAPES[i % CONFETTI_SHAPES.length];
  return {
    "--c": CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    "--x": `${(Math.cos(angle) * reach).toFixed(1)}vmin`,
    "--y": `${(Math.sin(angle) * reach * 0.8 - 10).toFixed(1)}vmin`,
    "--r": `${((i * 97) % 720) - 360}deg`,
    "--w": `${shape.w}px`,
    "--h": `${shape.h}px`,
    "--br": shape.br,
    animationDelay: `${((i * 7) % 5) * 0.05}s`,
  };
});
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {CONFETTI.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
