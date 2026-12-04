import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { Button, buttonClass, LevelBadge, Screen, XpBar } from "../components/ui";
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

/** A bright rounded icon tile with a dark outline and a darker lip. */
function IconTile({ icon, color, className = "" }) {
  return (
    <span
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-[3px] border-outline text-2xl text-white sm:h-14 sm:w-14 ${className}`}
      style={{ background: color, boxShadow: `inset 0 -4px 0 color-mix(in srgb, ${color} 62%, #000), inset 0 3px 0 rgba(255,255,255,.35)` }}
    >
      <Icon name={icon} className="drop-shadow-[0_2px_0_#0b1b45]" />
    </span>
  );
}

const KIND_COLOR = { feature: "#53ce17", slots: "#1f86ff" };
const LOCKED = "#40436c";
const ROW = "ec-panel flex items-center gap-3 p-2.5 sm:p-3";

function Milestone({ m, reached, profile }) {
  if (m.kind === "region") {
    return (
      <div
        className="relative flex items-center gap-3 overflow-hidden rounded-[1.25rem] border-[3px] border-outline bg-violet-500 p-3 shadow-[inset_0_-5px_0_#5f22b8,inset_0_3px_0_rgba(255,255,255,.3),0_4px_0_rgba(11,27,69,.55)] sm:col-span-2"
      >
        <Icon name="map" className="pointer-events-none absolute -right-2 -top-3 rotate-[-10deg] text-[5.5rem] text-white opacity-20" aria-hidden="true" />
        <IconTile icon="map" color="#fac602" />
        <div className="relative min-w-0 flex-1">
          <div className="text-[11px] font-black uppercase tracking-wide text-amber-300">New region</div>
          <div className="ec-title text-lg">{m.title}</div>
          <div className="text-xs font-extrabold text-white/90">{m.description}</div>
        </div>
      </div>
    );
  }
  if (m.kind === "opponent" || m.kind === "encounter") {
    const o = getOpponent(m.opponentId);
    const record = profile.stats.byOpponent[o.id];
    const boss = o.boss || o.rank === "boss";
    const content = (
      <div className={`${ROW} ${reached ? "transition-[background-color,transform] hover:bg-slate-800 active:translate-y-0.5" : "!bg-slate-950"}`}>
        <Portrait portrait={o.portrait} size={56} dim={!reached} title={reached ? o.name : "Locked rival"} className="h-12 w-12 sm:h-14 sm:w-14" />
        <div className="min-w-0 flex-1">
          <div className={`text-[11px] font-black uppercase tracking-wide ${boss ? "text-rose-400" : reached ? "text-amber-400" : "text-slate-400"}`}>{foeLabel(o)}</div>
          <div className={`ec-title truncate text-base ${reached ? "" : "!text-slate-300"}`}>{reached ? o.name : "???"}</div>
          <div className="truncate text-xs text-slate-300">
            {reached ? (o.generated ? o.title : `${o.title} · ${o.personality}`) : o.generated ? "Something waits on the road ahead" : "Reach this level to meet them"}
          </div>
        </div>
        {reached &&
          (record?.wins ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-outline bg-emerald-500 px-2 py-0.5 font-display text-xs uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#2f9a06]">
              <Icon name="check" strokeWidth={3} /> Defeated
            </span>
          ) : (
            <span className={buttonClass("secondary", "sm", "pointer-events-none shrink-0 !min-h-[36px]")}>
              Duel <Icon name="forward" strokeWidth={3} />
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
    <div className={`${ROW} ${reached ? "" : "!bg-slate-950"}`}>
      <IconTile icon={m.icon} color={reached ? KIND_COLOR[m.kind] ?? "#fac602" : LOCKED} className={reached ? "" : "!text-slate-300"} />
      <div className="min-w-0 flex-1">
        <div className={`text-[11px] font-black uppercase tracking-wide ${reached ? "text-amber-400" : "text-slate-400"}`}>
          {m.kind === "feature" ? "Feature" : m.kind === "slots" ? "Upgrade" : "Reward"}
        </div>
        <div className={`ec-title text-base ${reached ? "" : "!text-slate-300"}`}>{m.title}</div>
        <div className="text-xs text-slate-300">{m.description}</div>
      </div>
      {reached && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[3px] border-outline bg-emerald-500 text-white shadow-[inset_0_-3px_0_#2f9a06]">
          <Icon name="check" strokeWidth={3.5} className="drop-shadow-[0_1px_0_#0b1b45]" />
        </span>
      )}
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
      <section className="ec-panel ec-panel-gold mb-6 flex flex-wrap items-center gap-3 p-4 sm:mb-8 sm:gap-5 sm:p-5">
        <LevelBadge level={level} className="!h-16 !min-w-[4.4rem] [&>span]:!text-3xl" />
        <div className="min-w-0 flex-1 sm:min-w-[12rem]">
          <div className="text-[11px] font-black uppercase tracking-wide text-amber-400">Level {level}</div>
          <div className="ec-title text-xl sm:text-2xl">
            {profile.playerName}
            {level > STORY_LEVEL && (
              <span className="ml-2 inline-block rounded-full border-2 border-outline bg-amber-400 px-2 py-px align-middle font-display text-[11px] uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#d48a00]">
                Beyond the Sovereign
              </span>
            )}
          </div>
          <XpBar xp={profile.xp} className="mt-2 [&>div:last-child]:font-extrabold [&>div:last-child]:text-slate-300" />
        </div>
        <p className="w-full text-sm text-slate-300 sm:w-auto sm:max-w-xs">
          The road between the Academy and the four lands never empties. Win duels for XP (first wins give a bonus). Every level grants {SHARDS_PER_LEVEL} shards and brings a new foe. The road never ends:
          an elite every 5 levels, a boss every 10.
        </p>
      </section>

      <ol className="relative ml-5 space-y-6 pl-7 before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[10px] before:-translate-x-1/2 before:rounded-full before:border-[3px] before:border-outline before:bg-[#0e2356] sm:ml-6 sm:pl-11">
        {levels.map((lvl) => {
          const reached = level >= lvl;
          const current = level === lvl;
          const items = milestonesAt(lvl);
          return (
            <li key={lvl} ref={current ? currentRef : undefined} className="relative">
              <span
                className={`ec-hex absolute top-0 flex -translate-x-1/2 items-stretch bg-outline p-[3px] ${
                  current ? "-left-7 -mt-1 h-11 w-12 sm:-left-11" : "-left-7 h-9 w-10 sm:-left-11"
                }`}
              >
                <span
                  className={`ec-hex tabular flex flex-1 items-center justify-center font-display text-white ${
                    current
                      ? "bg-amber-400 text-lg shadow-[inset_0_-4px_0_#d48a00,inset_0_3px_0_rgba(255,255,255,.4)]"
                      : reached
                      ? "bg-[#1f86ff] text-sm shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.35)]"
                      : "bg-muted-500 text-sm !text-slate-300 shadow-[inset_0_-4px_0_#2a2c4d]"
                  }`}
                >
                  {lvl}
                </span>
              </span>
              <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="ec-title text-base sm:text-lg">Level {lvl}</h2>
                <span className="tabular text-xs font-extrabold text-white">{lvl === 1 ? "Start" : `${xpForLevel(lvl)} XP`}</span>
                {current && (
                  <span className="rounded-full border-2 border-outline bg-amber-400 px-2 py-px font-display text-[11px] uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#d48a00]">
                    You are here
                  </span>
                )}
              </div>
              {items.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {items.map((m) => (
                    <Milestone key={m.id} m={m} reached={reached} profile={profile} />
                  ))}
                </div>
              ) : (
                <p className={`ec-tag !border-[3px] !px-2.5 !py-1 !text-sm ${reached ? "" : "!text-slate-400"}`}>
                  <Icon name="shard" className={reached ? "text-cyan-300" : ""} /> {SHARDS_PER_LEVEL} shards
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex flex-col items-center gap-2 text-center">
        <p className="ec-title text-base">The road goes ever on…</p>
        <Button variant="success" onClick={() => setShown((n) => n + 10)}>
          <Icon name="map" /> Show the next 10 levels
        </Button>
      </div>
    </Screen>
  );
}
