import React from "react";
import Icon from "../components/Icon";
import { ButtonLink, Panel, Screen } from "../components/ui";
import { CARDS } from "../scripts/cardPool";
import Portrait from "../components/Portrait";
import { getOpponent, opponentsUpTo } from "../scripts/opponents";
import { uniqueOwned } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";

const RESULT_STYLE = {
  win: "bg-emerald-500 shadow-[inset_0_-3px_0_#2f9a06]",
  loss: "bg-rose-500 shadow-[inset_0_-3px_0_#b01e2c]",
  draw: "bg-muted-500 shadow-[inset_0_-3px_0_#2a2c4d]",
};

/** A chunky stat: a bright icon tile, a big outlined number and its caption. */
function StatTile({ label, value, hint, icon, color }) {
  return (
    <Panel className="flex items-center gap-2.5 p-2.5 sm:gap-3 sm:p-4">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.8rem] border-[3px] border-outline text-xl text-white sm:h-14 sm:w-14 sm:text-[1.7rem]"
        style={{ background: color, boxShadow: `inset 0 -4px 0 color-mix(in srgb, ${color} 62%, #000), inset 0 3px 0 rgba(255,255,255,.35)` }}
      >
        <Icon name={icon} className="drop-shadow-[0_2px_0_#0b1b45]" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-black uppercase leading-tight tracking-wide text-amber-400">{label}</div>
        <div className="tabular font-display text-2xl leading-tight text-white sm:text-3xl">{value}</div>
        {hint && <div className="text-[11px] font-extrabold leading-tight text-slate-300">{hint}</div>}
      </div>
    </Panel>
  );
}

/** A small value pill, like a leaderboard score. */
const PILL = "tabular inline-flex min-w-[3rem] items-center justify-center rounded-full border-[3px] border-outline bg-slate-950 px-2.5 py-0.5 font-display text-sm text-white";

const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

export default function Stats() {
  const { profile, level } = useProfile();
  const { stats, history } = profile;

  return (
    <Screen
      title="Stats"
      actions={
        <ButtonLink to="/logs" size="sm">
          <Icon name="scroll" /> <span className="hidden sm:inline">Match logs</span>
        </ButtonLink>
      }
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <StatTile label="Matches" icon="swords" color="#1f86ff" value={stats.played} />
        <StatTile label="Win rate" icon="trophy" color="#fac602" value={pct(stats.wins, stats.played)} hint={`${stats.wins}W · ${stats.losses}L · ${stats.draws}D`} />
        <StatTile label="Win streak" icon="fire" color="#ff6a1a" value={stats.streak} hint={`Best: ${stats.bestStreak}`} />
        <StatTile label="Shards earned" icon="shard" color="#1fc4e8" value={stats.shardsEarned} hint={`${uniqueOwned(profile)}/${CARDS.length} cards collected`} />
      </div>

      <h2 className="ec-title mb-3 mt-6 text-lg sm:mt-8 sm:text-xl">By opponent</h2>
      <Panel className="p-2 sm:p-3">
        <div className="flex items-center gap-2 px-2 pb-2 text-[11px] font-black uppercase tracking-wide text-amber-400">
          <span className="flex-1">Opponent</span>
          <span className="w-[3.5rem] text-center sm:w-[4.5rem]">W–L</span>
          <span className="w-[4rem] whitespace-nowrap text-center sm:w-[4.5rem]">Win rate</span>
        </div>
        <ol className="space-y-1.5">
          {/* Everyone you can face, newest first — the road is endless, so only those met or unlocked. */}
          {[...opponentsUpTo(level)].reverse().map((d) => {
            const r = stats.byOpponent[d.id] ?? { played: 0, wins: 0, losses: 0, draws: 0 };
            const best = r.wins > 0 && r.wins >= r.losses;
            return (
              <li
                key={d.id}
                className={`tabular flex items-center gap-2 rounded-[0.9rem] border-[3px] border-outline px-2 py-1.5 shadow-[inset_0_-3px_0_rgba(0,0,0,.2),inset_0_2px_0_rgba(255,255,255,.08)] ${
                  best ? "bg-[#1f86ff]" : "bg-slate-800"
                }`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5" title={d.name}>
                  <Portrait portrait={d.portrait} size={40} className="h-10 w-10 shrink-0" />
                  <span className="min-w-0">
                    <span className="ec-title block truncate text-[0.95rem]">{d.name}</span>
                    <span className="block text-[11px] font-extrabold text-slate-200">
                      {r.played} played{r.draws ? ` · ${r.draws} drawn` : ""}
                    </span>
                  </span>
                </span>
                <span className="flex w-[3.5rem] justify-center sm:w-[4.5rem]">
                  <span className={PILL}>
                    {r.wins}–{r.losses}
                  </span>
                </span>
                <span className="flex w-[4rem] justify-center sm:w-[4.5rem]">
                  <span className={`${PILL} ${r.played ? "!bg-amber-400 shadow-[inset_0_-3px_0_#d48a00]" : ""}`}>{pct(r.wins, r.played)}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </Panel>

      <h2 className="ec-title mb-3 mt-6 text-lg sm:mt-8 sm:text-xl">Recent matches</h2>
      {history.length === 0 ? (
        <Panel className="p-4 text-center font-extrabold text-slate-200">No matches yet.</Panel>
      ) : (
        <ul className="space-y-2">
          {history.map((match, i) => {
            const d = getOpponent(match.opponentId);
            return (
              <li
                key={i}
                className="ec-panel flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm sm:px-4 sm:py-2"
              >
                <span className={`rounded-full border-2 border-outline px-2.5 py-0.5 font-display text-xs uppercase tracking-wide text-white ${RESULT_STYLE[match.result]}`}>
                  {match.forfeit ? "forfeit" : match.result}
                </span>
                <span className="flex items-center gap-1.5 font-extrabold">
                  vs <Portrait portrait={d.portrait} size={28} className="h-7 w-7" /> <span className="ec-title text-[0.95rem]">{d.name}</span>
                </span>
                <span className="w-full text-slate-300 sm:w-auto">
                  with {match.deckName} · {match.rounds} rounds
                </span>
                <span className="tabular font-extrabold text-slate-100 sm:ml-auto">
                  +<Icon name="shard" className="text-cyan-400" />
                  {match.shards} · <span className="text-amber-400">+{match.xp} XP</span>
                </span>
                <span className="text-xs text-slate-400">{new Date(match.date).toLocaleString()}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Screen>
  );
}
