import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Portrait from "../components/Portrait";
import { LevelBadge, Screen, XpBar } from "../components/ui";
import { MAX_LEVEL, SHARDS_PER_LEVEL, milestonesAt, xpForLevel } from "../scripts/journey";
import { getOpponent } from "../scripts/opponents";
import { useProfile } from "../state/ProfileContext";

function Milestone({ m, reached, profile }) {
  if (m.kind === "opponent") {
    const o = getOpponent(m.opponentId);
    const record = profile.stats.byOpponent[o.id];
    const content = (
      <div
        className={`flex items-center gap-3 rounded-xl border p-3 ${
          reached ? "border-slate-700 bg-slate-900/80" : "border-slate-800 bg-slate-900/40"
        } ${reached ? "transition hover:-translate-y-0.5 hover:border-amber-400/60" : ""}`}
      >
        <Portrait portrait={o.portrait} size={56} dim={!reached} title={reached ? o.name : "Locked rival"} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-rose-300">{o.boss ? "Final boss" : "New rival"}</div>
          <div className="truncate font-bold">{reached ? o.name : "???"}</div>
          <div className="truncate text-xs text-slate-400">{reached ? `${o.title} · ${o.personality}` : "Reach this level to meet them"}</div>
        </div>
        {reached &&
          (record?.wins ? (
            <span className="rounded-full bg-emerald-900/70 px-2 py-0.5 text-xs text-emerald-200">✓ Defeated</span>
          ) : (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-slate-950">Duel →</span>
          ))}
      </div>
    );
    return reached ? <Link to={`/play?opponent=${o.id}`}>{content}</Link> : content;
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border p-3 ${
        reached ? "border-slate-700 bg-slate-900/80" : "border-slate-800 bg-slate-900/40 opacity-70"
      }`}
    >
      <span className={`flex h-14 w-14 items-center justify-center rounded-full text-2xl ${reached ? "bg-slate-800" : "bg-slate-900 grayscale"}`}>
        {m.icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
          {m.kind === "feature" ? "Feature" : m.kind === "slots" ? "Upgrade" : "Reward"}
        </div>
        <div className="font-bold">{m.title}</div>
        <div className="text-xs text-slate-400">{m.description}</div>
      </div>
      {reached && <span className="text-emerald-300">✓</span>}
    </div>
  );
}

export default function Journey() {
  const { profile, level } = useProfile();
  const currentRef = useRef(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, []);

  const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);

  return (
    <Screen title="Journey">
      <section className="mb-8 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <LevelBadge level={level} className="h-12 min-w-[3rem] text-xl" />
        <div className="min-w-[12rem] flex-1">
          <div className="font-bold">
            {profile.playerName} · Level {level}
            {level >= MAX_LEVEL && " (max)"}
          </div>
          <XpBar xp={profile.xp} className="mt-2" />
        </div>
        <p className="w-full text-sm text-slate-400 sm:w-auto sm:max-w-xs">
          Win duels for XP (first wins give a bonus). Every level grants 💎{SHARDS_PER_LEVEL} plus the rewards below.
        </p>
      </section>

      <ol className="relative space-y-6 border-l-2 border-slate-800 pl-6 sm:pl-10">
        {levels.map((lvl) => {
          const reached = level >= lvl;
          const current = level === lvl;
          const items = milestonesAt(lvl);
          return (
            <li key={lvl} ref={current ? currentRef : undefined} className="relative">
              <span
                className={`absolute -left-[2.35rem] top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-black sm:-left-[3.35rem] ${
                  current
                    ? "border-amber-300 bg-amber-500 text-slate-950 shadow-[0_0_16px_#f59e0b]"
                    : reached
                    ? "border-emerald-400 bg-emerald-600 text-white"
                    : "border-slate-700 bg-slate-900 text-slate-500"
                }`}
              >
                {lvl}
              </span>
              <div className="mb-2 flex items-baseline gap-2">
                <h2 className={`font-bold ${reached ? "" : "text-slate-500"}`}>Level {lvl}</h2>
                <span className="text-xs text-slate-500">
                  {lvl === 1 ? "Start" : `${xpForLevel(lvl)} XP`}
                  {current && <span className="ml-2 font-semibold text-amber-300">◀ You are here</span>}
                </span>
              </div>
              {items.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {items.map((m) => (
                    <Milestone key={m.id} m={m} reached={reached} profile={profile} />
                  ))}
                </div>
              ) : (
                <p className={`text-sm ${reached ? "text-slate-400" : "text-slate-600"}`}>💎 {SHARDS_PER_LEVEL} shards</p>
              )}
            </li>
          );
        })}
      </ol>
    </Screen>
  );
}
