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
      <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-slate-800 p-3 sm:col-span-2">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-2xl text-slate-200 sm:h-14 sm:w-14">
          <Icon name="map" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="ec-label">New region</div>
          <div className="ec-title text-slate-100">{m.title}</div>
          <div className="text-xs text-slate-400">{m.description}</div>
        </div>
      </div>
    );
  }
  if (m.kind === "opponent" || m.kind === "encounter") {
    const o = getOpponent(m.opponentId);
    const record = profile.stats.byOpponent[o.id];
    const content = (
      <div
        className={`flex items-center gap-3 rounded-2xl border p-3 ${
          reached ? "border-white/[.06] bg-slate-900" : "border-white/[.04] bg-slate-950"
        } ${reached ? "transition-colors hover:bg-slate-800 active:scale-[0.98]" : ""}`}
      >
        <Portrait portrait={o.portrait} size={56} dim={!reached} title={reached ? o.name : "Locked rival"} className="h-12 w-12 sm:h-14 sm:w-14" />
        <div className="min-w-0 flex-1">
          <div className={`text-xs font-medium first-letter:uppercase ${o.boss || o.rank === "boss" ? "text-rose-400" : "text-slate-400"}`}>{foeLabel(o)}</div>
          <div className={`truncate font-semibold ${reached ? "text-slate-100" : "text-slate-500"}`}>{reached ? o.name : "???"}</div>
          <div className="truncate text-xs text-slate-400">
            {reached ? (o.generated ? o.title : `${o.title} · ${o.personality}`) : o.generated ? "Something waits on the road ahead" : "Reach this level to meet them"}
          </div>
        </div>
        {reached &&
          (record?.wins ? (
            <span className="ec-tag !text-emerald-300">
              <Icon name="check" /> Defeated
            </span>
          ) : (
            <span className="ec-tag !bg-slate-100 font-semibold !text-slate-950">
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
      className={`flex items-center gap-3 rounded-2xl border p-3 ${
        reached ? "border-white/[.06] bg-slate-900" : "border-white/[.04] bg-slate-950 opacity-70"
      }`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl sm:h-14 sm:w-14 ${reached ? "bg-slate-800 text-slate-200" : "bg-slate-900 text-slate-500"}`}>
        <Icon name={m.icon} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-slate-400">
          {m.kind === "feature" ? "Feature" : m.kind === "slots" ? "Upgrade" : "Reward"}
        </div>
        <div className={`font-semibold ${reached ? "text-slate-100" : "text-slate-400"}`}>{m.title}</div>
        <div className="text-xs text-slate-400">{m.description}</div>
      </div>
      {reached && <Icon name="check" className="text-emerald-400" />}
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
      <section className="ec-panel mb-6 flex flex-wrap items-center gap-3 p-4 sm:mb-8 sm:gap-4 sm:p-5">
        <LevelBadge level={level} className="!h-12 !min-w-[3rem] !text-xl" />
        <div className="min-w-0 flex-1 sm:min-w-[12rem]">
          <div className="ec-title text-slate-100">
            {profile.playerName} · Level {level}
            {level > STORY_LEVEL && <span className="ml-2 font-sans text-xs font-normal text-amber-400">Beyond the Sovereign</span>}
          </div>
          <XpBar xp={profile.xp} className="mt-2" />
        </div>
        <p className="w-full text-sm text-slate-400 sm:w-auto sm:max-w-xs">
          The road between the Academy and the four lands never empties. Win duels for XP (first wins give a bonus). Every level grants {SHARDS_PER_LEVEL} shards and brings a new foe. The road never ends:
          an elite every 5 levels, a boss every 10.
        </p>
      </section>

      <ol className="relative ml-4 space-y-6 border-l border-slate-700 pl-6 sm:ml-4 sm:pl-10">
        {levels.map((lvl) => {
          const reached = level >= lvl;
          const current = level === lvl;
          const items = milestonesAt(lvl);
          return (
            <li key={lvl} ref={current ? currentRef : undefined} className="relative">
              <span
                className={`tabular absolute -left-[2.5rem] top-0 flex h-8 w-8 items-center justify-center rounded-full font-display text-xs font-semibold ring-4 ring-slate-950 sm:-left-[3.5rem] ${
                  current
                    ? "bg-amber-400 text-slate-950"
                    : reached
                    ? "bg-slate-100 text-slate-950"
                    : "border border-slate-700 bg-slate-900 text-slate-500"
                }`}
              >
                {lvl}
              </span>
              <div className="mb-2 flex items-baseline gap-2">
                <h2 className={`ec-title text-sm sm:text-base ${reached ? "text-slate-100" : "text-slate-500"}`}>Level {lvl}</h2>
                <span className="tabular text-xs text-slate-500">
                  {lvl === 1 ? "Start" : `${xpForLevel(lvl)} XP`}
                  {current && <span className="ml-2 font-medium text-amber-400">◀ You are here</span>}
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
        <p className="text-sm text-slate-500">The road goes ever on…</p>
        <Button onClick={() => setShown((n) => n + 10)}>
          <Icon name="map" /> Show the next 10 levels
        </Button>
      </div>
    </Screen>
  );
}
