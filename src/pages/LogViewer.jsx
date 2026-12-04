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
  win: "!bg-emerald-500/15 !text-emerald-300",
  loss: "!bg-rose-500/15 !text-rose-300",
  draw: "!text-slate-300",
};
const ACTOR = { Player: "text-sky-300", AI: "text-orange-300", system: "text-slate-400" };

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
            <span className={`ec-tag capitalize ${RESULT_STYLE[log.result]}`}>{log.forfeit ? "forfeit" : log.result}</span>
            <span className="ec-title truncate text-slate-100">vs {log.opponentName}</span>
          </div>
          <div className="text-xs text-slate-400">
            {log.deckName} · {s.rounds} rounds · {new Date(log.date).toLocaleString()}
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onDelete} aria-label="Delete this log">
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
          <p className="py-6 text-center text-sm text-slate-500">Too few moves to chart — this duel ended almost as soon as it began.</p>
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
        <div className="ec-title mb-2 text-sm text-slate-100">Battle log</div>
        <ol className="max-h-[28rem] space-y-3 overflow-y-auto pr-1 text-sm">
          {byRound.map(([round, entries]) => (
            <li key={round}>
              <div className="ec-label mb-1">{round === 0 ? "Start" : `Round ${round}`}</div>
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
          <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>
            <Icon name="trash" /> <span className="hidden sm:inline">Clear</span>
          </Button>
        )
      }
    >
      {logs.length === 0 ? (
        <Panel className="mx-auto max-w-md p-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-slate-300">
            <Icon name="scroll" size="1.5rem" />
          </span>
          <h2 className="ec-title mt-3 text-slate-100">No duels recorded yet</h2>
          <p className="mt-2 text-sm text-slate-400">Every duel you finish is logged here turn by turn — the last 30 are kept.</p>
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
                  className={`flex w-60 shrink-0 items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors lg:w-full ${
                    active ? "border-transparent bg-slate-800 ring-2 ring-inset ring-slate-100" : "border-white/[.06] bg-slate-900 hover:bg-slate-800"
                  }`}
                >
                  {o && <Portrait portrait={o.portrait} size={40} title={o.name} />}
                  <span className="min-w-0">
                    <span className="ec-title block truncate text-sm text-slate-100">{l.opponentName}</span>
                    <span className="block text-[11px] text-slate-400">
                      <span className={`capitalize ${l.result === "win" ? "text-emerald-300" : l.result === "loss" ? "text-rose-300" : ""}`}>{l.forfeit ? "Forfeit" : l.result}</span> ·{" "}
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
            <p className="text-slate-400">That log is no longer available.</p>
          )}
        </div>
      )}

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear all match logs?">
        <p className="mb-4 text-center text-slate-300">All {logs.length} recorded duels will be deleted. Your stats and progress are not affected.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setConfirmClear(false)}>Cancel</Button>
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
