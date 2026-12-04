import React from "react";
import Icon from "../components/Icon";
import { ButtonLink, Screen, StatTile } from "../components/ui";
import { CARDS } from "../scripts/cardPool";
import Portrait from "../components/Portrait";
import { getOpponent, opponentsUpTo } from "../scripts/opponents";
import { uniqueOwned } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";

const RESULT_STYLE = {
  win: "bg-emerald-500/15 text-emerald-300",
  loss: "bg-rose-500/15 text-rose-300",
  draw: "bg-slate-800 text-slate-300",
};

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
        <StatTile label="Matches" icon="swords" value={stats.played} />
        <StatTile label="Win rate" icon="trophy" value={pct(stats.wins, stats.played)} hint={`${stats.wins}W · ${stats.losses}L · ${stats.draws}D`} />
        <StatTile label="Win streak" icon="fire" value={stats.streak} hint={`Best: ${stats.bestStreak}`} />
        <StatTile label="Shards earned" icon="shard" value={stats.shardsEarned} hint={`${uniqueOwned(profile)}/${CARDS.length} cards collected`} />
      </div>

      <h2 className="ec-title mb-3 mt-6 text-sm text-slate-100 sm:mt-8">By opponent</h2>
      <div className="ec-panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="whitespace-nowrap text-xs text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium sm:px-4">Opponent</th>
              <th className="hidden px-4 py-2 font-medium sm:table-cell">Played</th>
              <th className="px-3 py-2 text-center font-medium sm:px-4 sm:text-left">
                <span className="sm:hidden">W–L</span>
                <span className="hidden sm:inline">Wins</span>
              </th>
              <th className="hidden px-4 py-2 font-medium sm:table-cell">Losses</th>
              <th className="px-3 py-2 text-right font-medium sm:px-4 sm:text-left">Win rate</th>
            </tr>
          </thead>
          <tbody>
            {/* Everyone you can face, newest first — the road is endless, so only those met or unlocked. */}
            {[...opponentsUpTo(level)].reverse().map((d) => {
              const r = stats.byOpponent[d.id] ?? { played: 0, wins: 0, losses: 0, draws: 0 };
              return (
                <tr key={d.id} className="tabular border-t border-white/[.06]">
                  <td className="w-full max-w-0 px-3 py-2 sm:px-4">
                    <span className="flex min-w-0 items-center gap-2" title={d.name}>
                      <Portrait portrait={d.portrait} size={28} /> <span className="truncate">{d.name}</span>
                    </span>
                  </td>
                  <td className="hidden px-4 py-2 sm:table-cell">{r.played}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-center sm:px-4 sm:text-left">
                    <span className="sm:hidden">
                      {r.wins}–{r.losses}
                    </span>
                    <span className="hidden sm:inline">{r.wins}</span>
                  </td>
                  <td className="hidden px-4 py-2 sm:table-cell">{r.losses}</td>
                  <td className="px-3 py-2 text-right sm:px-4 sm:text-left">{pct(r.wins, r.played)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="ec-title mb-3 mt-6 text-sm text-slate-100 sm:mt-8">Recent matches</h2>
      {history.length === 0 ? (
        <p className="text-slate-400">No matches yet.</p>
      ) : (
        <ul className="space-y-2">
          {history.map((match, i) => {
            const d = getOpponent(match.opponentId);
            return (
              <li
                key={i}
                className="ec-panel flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm sm:px-4 sm:py-2"
              >
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${RESULT_STYLE[match.result]}`}>
                  {match.forfeit ? "forfeit" : match.result}
                </span>
                <span className="flex items-center gap-1.5">
                  vs <Portrait portrait={d.portrait} size={22} /> {d.name}
                </span>
                <span className="w-full text-slate-400 sm:w-auto">
                  with {match.deckName} · {match.rounds} rounds
                </span>
                <span className="tabular text-slate-300 sm:ml-auto">
                  +<Icon name="shard" className="text-cyan-400" />
                  {match.shards} · <span className="text-amber-400">+{match.xp} XP</span>
                </span>
                <span className="text-xs text-slate-500">{new Date(match.date).toLocaleString()}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Screen>
  );
}
