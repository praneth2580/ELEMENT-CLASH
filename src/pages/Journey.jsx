import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { Button, LevelBadge, Screen, XpBar } from "../components/ui";
import { KIND_LABELS } from "../scripts/encounters";
import { STORY_LEVEL, SHARDS_PER_LEVEL, milestonesAt, xpForLevel } from "../scripts/journey";
import { getOpponent } from "../scripts/opponents";
import { useProfile } from "../state/ProfileContext";

/** "New rival" / "Elite beast" / "Boss" label for an opponent milestone. */
function foeLabel(o) {
  if (!o.generated) return o.boss ? "Final boss" : "New rival";
  if (o.rank === "boss") return "Boss";
  return `${o.rank === "elite" ? "Elite " : ""}${KIND_LABELS[o.kind].toLowerCase()}`;
}

function Milestone({ m, reached, profile }) {
  if (m.kind === "region") {
    return (
      <div className="relative overflow-hidden rounded-lg border border-amber-500/40 bg-gradient-to-r from-amber-500/10 to-transparent p-3 sm:col-span-2">
        <div className="ec-label !text-amber-300">
          <Icon name="map" /> New region
        </div>
        <div className="ec-title text-amber-50">{m.title}</div>
        <div className="text-xs text-slate-400">{m.description}</div>
      </div>
    );
  }
  if (m.kind === "opponent" || m.kind === "encounter") {
    const o = getOpponent(m.opponentId);
    const record = profile.stats.byOpponent[o.id];
    const content = (
      <div
        className={`flex items-center gap-3 rounded-lg border p-3 ${
          reached ? "border-slate-700 bg-slate-900/80" : "border-slate-800/70 bg-slate-950/50"
        } ${reached ? "transition hover:-translate-y-0.5 hover:border-amber-400/60 active:scale-[0.98]" : ""}`}
      >
        <Portrait portrait={o.portrait} size={56} dim={!reached} title={reached ? o.name : "Locked rival"} className="h-12 w-12 sm:h-14 sm:w-14" />
        <div className="min-w-0 flex-1">
          <div className={`text-xs font-semibold uppercase tracking-wider ${o.boss ? "text-rose-300" : o.generated ? "text-amber-300/80" : "text-rose-300"}`}>{foeLabel(o)}</div>
          <div className="truncate font-bold">{reached ? o.name : "???"}</div>
          <div className="truncate text-xs text-slate-400">
            {reached ? (o.generated ? o.title : `${o.title} · ${o.personality}`) : o.generated ? "Something waits on the road ahead" : "Reach this level to meet them"}
          </div>
        </div>
        {reached &&
          (record?.wins ? (
            <span className="ec-tag !border-emerald-600/60 !text-emerald-200">
              <Icon name="check" /> Defeated
            </span>
          ) : (
            <span className="ec-tag !border-amber-400 !bg-amber-500 !text-slate-950">
              Duel <Icon name="forward" />
            </span>
          ))}
      </div>
    );
    return reached ? (
      <Link to={`/play?opponent=${o.id}`} className="block min-w-0">
        {content}
      </Link>
    ) : (
      content
    );
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border p-3 ${
        reached ? "border-slate-700 bg-slate-900/80" : "border-slate-800/70 bg-slate-950/50 opacity-70"
      }`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl sm:h-14 sm:w-14 ${reached ? "bg-slate-800" : "bg-slate-900 grayscale"}`}>
        <Icon name={m.icon} className="text-amber-300" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
          {m.kind === "feature" ? "Feature" : m.kind === "slots" ? "Upgrade" : "Reward"}
        </div>
        <div className="font-bold">{m.title}</div>
        <div className="text-xs text-slate-400">{m.description}</div>
      </div>
      {reached && <Icon name="check" className="text-emerald-300" />}
    </div>
  );
}

export default function Journey() {
  const { profile, level } = useProfile();
  const currentRef = useRef(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, []);

  // The road is endless: show a little past where you are, and more on request.
  const [shown, setShown] = useState(() => Math.max(STORY_LEVEL + 1, level + 8));
  const levels = Array.from({ length: shown }, (_, i) => i + 1);

  return (
    <Screen title="Journey">
      <section className="ec-panel ec-panel-gold mb-6 flex flex-wrap items-center gap-3 p-4 sm:mb-8 sm:gap-4 sm:p-5">
        <LevelBadge level={level} className="h-12 min-w-[3rem] text-xl" />
        <div className="min-w-0 flex-1 sm:min-w-[12rem]">
          <div className="font-bold">
            {profile.playerName} · Level {level}
            {level > STORY_LEVEL && <span className="ml-2 text-xs font-normal text-amber-300">Beyond the Sovereign</span>}
          </div>
          <XpBar xp={profile.xp} className="mt-2" />
        </div>
        <p className="w-full text-sm text-slate-400 sm:w-auto sm:max-w-xs">
          The road between the Academy and the four lands never empties. Win duels for XP (first wins give a bonus). Every level grants {SHARDS_PER_LEVEL} shards and brings a new foe. The road never ends:
          an elite every 5 levels, a boss every 10.
        </p>
      </section>

      <ol className="relative ml-4 space-y-6 border-l-2 border-slate-800 pl-6 sm:ml-0 sm:pl-10">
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
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {items.map((m) => (
                    <Milestone key={m.id} m={m} reached={reached} profile={profile} />
                  ))}
                </div>
              ) : (
                <p className={`text-sm ${reached ? "text-slate-400" : "text-slate-600"}`}>
                  <Icon name="shard" /> {SHARDS_PER_LEVEL} shards
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex flex-col items-center gap-2 text-center">
        <p className="font-serif text-sm italic text-slate-500">The road goes ever on…</p>
        <Button onClick={() => setShown((n) => n + 10)}>
          <Icon name="map" /> Show the next 10 levels
        </Button>
      </div>
    </Screen>
  );
}
