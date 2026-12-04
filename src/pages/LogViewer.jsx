import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CHART_COLORS, ChartFrame, DataTable, LineChart } from "../components/charts";
import { stripEmoji } from "../components/GameUI";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { Button, Modal, Panel, Screen, StatTile } from "../components/ui";
import { clearLogs, deleteLog, loadLogs } from "../scripts/matchLogs";
import { getOpponent, isOpponentId } from "../scripts/opponents";

// Turn-by-turn review of recent duels: HP over the match, per-round stats and
// the full battle log.

const RESULT_STYLE = {
  win: "bg-emerald-500 shadow-[inset_0_-2px_0_#2f9a06]",
  loss: "bg-rose-500 shadow-[inset_0_-2px_0_#b01e2c]",
  draw: "bg-muted-500 shadow-[inset_0_-2px_0_#2a2c4d]",
};
const PILL = "inline-flex items-center rounded-full border-2 border-outline px-2.5 py-px font-display text-xs uppercase tracking-wide text-white";
const ACTOR = { Player: "text-cyan-300", AI: "text-orange-300", system: "text-slate-300" };

function MatchDetail({ log, onDelete }) {
  const opponent = isOpponentId(log.opponentId) ? getOpponent(log.opponentId) : null;
  const points = log.timeline;
  // One x tick per round (at the first point of that round).
  const ticks = useMemo(() => {
    const seen = new Set();
    const out = [];
    points.forEach((p, i) => {
      if (!seen.has(p.round)) {
        seen.add(p.round);
        out.push({ index: i, label: `R${p.round}` });
      }
    });
    const step = Math.ceil(out.length / 10);
    return out.filter((_, i) => i % step === 0);
  }, [points]);
  const perRound = useMemo(() => {
    const last = new Map();
    for (const p of points) last.set(p.round, p);
    return [...last.values()];
  }, [points]);
  const byRound = useMemo(() => {
    const m = new Map();
    for (const e of log.entries) {
      if (!m.has(e.round)) m.set(e.round, []);
      m.get(e.round).push(e);
    }
    return [...m.entries()];
  }, [log.entries]);
  const s = log.summary;
  const foeLabel = opponent?.shortName ?? "Foe";

  return (
    <div className="min-w-0 space-y-4">
      <Panel gold className="flex items-center gap-3 p-3 sm:p-4">
        {opponent && <Portrait portrait={opponent.portrait} size={64} title={opponent.name} className="h-12 w-12 sm:h-16 sm:w-16" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`${PILL} ${RESULT_STYLE[log.result]}`}>{log.forfeit ? "forfeit" : log.result}</span>
            <span className="ec-title truncate text-xl">vs {log.opponentName}</span>
          </div>
          <div className="mt-0.5 text-xs font-extrabold text-slate-300">
            {log.deckName} · {s.rounds} rounds · {new Date(log.date).toLocaleString()}
          </div>
        </div>
        <Button size="sm" variant="danger" className="!w-10 !px-0" onClick={onDelete} aria-label="Delete this log">
          <Icon name="trash" />
        </Button>
      </Panel>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <StatTile label="Damage dealt" icon="sword" value={s.damageDealt} />
        <StatTile label="Damage taken" icon="shield" value={s.damageTaken} />
        <StatTile label="Healed" icon="heart" value={s.healed} />
        <StatTile label="Cards played" icon="deck" value={s.cardsPlayed} />
        <StatTile label="Skips" icon="forward" value={s.skips} />
      </div>

      <ChartFrame
        title="Health over the duel"
        subtitle="After every move · hover or tap for details"
        table={{
          columns: ["#", "Round", "You HP", `${foeLabel} HP`],
          rows: points.map((p, i) => [i + 1, p.round, p.playerHP, p.aiHP]),
        }}
      >
        {points.length < 3 ? (
          <p className="py-6 text-center text-sm font-extrabold text-slate-300">Too few moves to chart — this duel ended almost as soon as it began.</p>
        ) : (
        <LineChart
          series={[
            { id: "you", label: "You", color: CHART_COLORS.you, values: points.map((p) => p.playerHP) },
            { id: "foe", label: foeLabel, color: CHART_COLORS.foe, values: points.map((p) => p.aiHP) },
          ]}
          xTicks={ticks}
          xLabel={(i) => `Round ${points[i].round} · ${points[i].turn === "ai" ? "after your move" : "after their move"}`}
        />
        )}
      </ChartFrame>

      <ChartFrame title="Turn stats" subtitle="End of each round">
        <DataTable
          columns={["Round", "You HP", "Shield", "Aura", `${foeLabel} HP`, "Shield", "Aura"]}
          rows={perRound.map((p) => [p.round, p.playerHP, p.playerShield, p.playerAura, p.aiHP, p.aiShield, p.aiAura])}
        />
      </ChartFrame>

      <Panel className="p-3 sm:p-4">
        <div className="ec-title mb-2 text-base sm:text-lg">Battle log</div>
        <ol className="max-h-[28rem] space-y-3 overflow-y-auto pr-1 text-sm">
          {byRound.map(([round, entries]) => (
            <li key={round}>
              <div className="mb-1 inline-block rounded-full border-2 border-outline bg-slate-950 px-2.5 py-px text-[11px] font-black uppercase tracking-wide text-amber-400">
                {round === 0 ? "Start" : `Round ${round}`}
              </div>
              <ul className="space-y-0.5">
                {entries.map((e, i) => (
                  <li key={i} className={ACTOR[e.actor] ?? "text-slate-300"}>
                    {stripEmoji(e.text)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

export default function LogViewer() {
  const [params, setParams] = useSearchParams();
  const [logs, setLogs] = useState(() => loadLogs());
  const [confirmClear, setConfirmClear] = useState(false);
  const selectedId = params.get("id") ?? logs[0]?.id;
  const selected = logs.find((l) => l.id === selectedId) ?? null;

  return (
    <Screen
      title="Match logs"
      back="/stats"
      backLabel="Stats"
      wide
      actions={
        logs.length > 0 && (
          <Button size="sm" variant="danger" onClick={() => setConfirmClear(true)}>
            <Icon name="trash" /> <span className="hidden sm:inline">Clear</span>
          </Button>
        )
      }
    >
      {logs.length === 0 ? (
        <Panel className="mx-auto max-w-md p-8 text-center">
          <span className="ec-hex mx-auto flex h-16 w-[4.5rem] items-stretch bg-outline p-[3px]">
            <span className="ec-hex flex flex-1 items-center justify-center bg-[#1f86ff] text-white shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.35)]">
              <Icon name="scroll" size="1.75rem" className="drop-shadow-[0_2px_0_#0b1b45]" />
            </span>
          </span>
          <h2 className="ec-title mt-3 text-xl">No duels recorded yet</h2>
          <p className="mt-2 text-sm text-slate-300">Every duel you finish is logged here turn by turn — the last 30 are kept.</p>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <nav aria-label="Recorded duels" className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 lg:mx-0 lg:block lg:max-h-[calc(100vh-7rem)] lg:space-y-2 lg:overflow-y-auto lg:px-0">
            {logs.map((l) => {
              const o = isOpponentId(l.opponentId) ? getOpponent(l.opponentId) : null;
              const active = l.id === selected?.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setParams({ id: l.id })}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-60 shrink-0 items-center gap-2.5 rounded-[1rem] border-[3px] border-outline p-2.5 text-left transition-[background-color,transform] active:translate-y-0.5 lg:w-full ${
                    active
                      ? "bg-[#1f86ff] shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.3),0_3px_0_#0b1b45]"
                      : "bg-slate-900 shadow-[inset_0_-4px_0_rgba(0,0,0,.18),0_3px_0_rgba(11,27,69,.55)] hover:bg-slate-800"
                  }`}
                >
                  {o && <Portrait portrait={o.portrait} size={40} title={o.name} className="h-10 w-10" />}
                  <span className="min-w-0">
                    <span className="ec-title block truncate text-base">{l.opponentName}</span>
                    <span className={`block text-[11px] font-extrabold ${active ? "text-white" : "text-slate-300"}`}>
                      <span className={`font-black capitalize ${active ? "" : l.result === "win" ? "text-emerald-400" : l.result === "loss" ? "text-rose-400" : ""}`}>{l.forfeit ? "Forfeit" : l.result}</span> ·{" "}
                      {l.summary.rounds} rds · {new Date(l.date).toLocaleDateString()}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
          {selected ? (
            <MatchDetail
              log={selected}
              onDelete={() => {
                const next = deleteLog(selected.id);
                setLogs(next);
                setParams(next[0] ? { id: next[0].id } : {});
              }}
            />
          ) : (
            <p className="ec-title text-lg">That log is no longer available.</p>
          )}
        </div>
      )}

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear all match logs?">
        <p className="mb-4 text-center text-slate-300">All {logs.length} recorded duels will be deleted. Your stats and progress are not affected.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="neutral" onClick={() => setConfirmClear(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              setLogs(clearLogs());
              setParams({});
              setConfirmClear(false);
            }}
          >
            Clear
          </Button>
        </div>
      </Modal>
    </Screen>
  );
}
