import React from "react";
import { Screen, StatTile } from "../components/ui";
import { CARDS } from "../scripts/cardPool";
import Portrait from "../components/Portrait";
import { OPPONENTS, getOpponent } from "../scripts/opponents";
import { uniqueOwned } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";

const RESULT_STYLE = {
  win: "bg-emerald-900/70 text-emerald-200",
  loss: "bg-rose-900/70 text-rose-200",
  draw: "bg-slate-700 text-slate-200",
};

const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

export default function Stats() {
  const { profile, level } = useProfile();
  const { stats, history } = profile;

  return (
    <Screen title="Stats">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Matches" value={stats.played} />
        <StatTile label="Win rate" value={pct(stats.wins, stats.played)} hint={`${stats.wins}W · ${stats.losses}L · ${stats.draws}D`} />
        <StatTile label="Win streak" value={stats.streak} hint={`Best: ${stats.bestStreak}`} />
        <StatTile label="Shards earned" value={`💎${stats.shardsEarned}`} hint={`${uniqueOwned(profile)}/${CARDS.length} cards collected`} />
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">By opponent</h2>
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="px-4 py-2 font-medium">Opponent</th>
              <th className="px-4 py-2 font-medium">Played</th>
              <th className="px-4 py-2 font-medium">Wins</th>
              <th className="px-4 py-2 font-medium">Losses</th>
              <th className="px-4 py-2 font-medium">Win rate</th>
            </tr>
          </thead>
          <tbody>
            {OPPONENTS.filter((o) => o.unlockLevel <= level).map((d) => {
              const r = stats.byOpponent[d.id];
              return (
                <tr key={d.id} className="border-t border-slate-800">
                  <td className="px-4 py-2">
                    <span className="flex items-center gap-2">
                      <Portrait portrait={d.portrait} size={28} /> {d.name}
                    </span>
                  </td>
                  <td className="px-4 py-2">{r.played}</td>
                  <td className="px-4 py-2">{r.wins}</td>
                  <td className="px-4 py-2">{r.losses}</td>
                  <td className="px-4 py-2">{pct(r.wins, r.played)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Recent matches</h2>
      {history.length === 0 ? (
        <p className="text-slate-400">No matches yet.</p>
      ) : (
        <ul className="space-y-2">
          {history.map((match, i) => {
            const d = getOpponent(match.opponentId);
            return (
              <li
                key={i}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-2 text-sm"
              >
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${RESULT_STYLE[match.result]}`}>
                  {match.forfeit ? "forfeit" : match.result}
                </span>
                <span className="flex items-center gap-1.5">
                  vs <Portrait portrait={d.portrait} size={22} /> {d.name}
                </span>
                <span className="text-slate-400">with {match.deckName}</span>
                <span className="text-slate-400">· {match.rounds} rounds</span>
                <span className="ml-auto text-cyan-200">
                  +💎{match.shards} · +{match.xp} XP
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
