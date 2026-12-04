import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { ModifierChips } from "../components/GameUI";
import { Button, buttonClass, Modal, Panel, Screen, SectionTitle } from "../components/ui";
import { FEATURES } from "../scripts/journey";
import { isDeckPlayable } from "../scripts/progression";
import { REST_HEAL, REST_SHARE, riftDuelReward, riftEndBonus, riftFoe, riftMaxHp, riftRank } from "../scripts/rift";
import { BOONS } from "../scripts/traits";
import { useProfile } from "../state/ProfileContext";
import Tip from "../components/Tip";

const RANK_LABEL = { foe: "Foe", elite: "Elite", boss: "Boss" };

const TAG = "inline-flex items-center gap-1.5 rounded-full border-[3px] border-outline bg-slate-950 px-2.5 py-1 font-extrabold text-white";

/** A hexagon icon badge with a dark rim. */
function HexIcon({ icon, color = "#8f45f5", lip = "#5f22b8", className = "h-14 w-[3.9rem] text-2xl" }) {
  return (
    <span className={`ec-hex flex shrink-0 items-stretch bg-outline p-[3px] ${className}`}>
      <span
        className="ec-hex flex flex-1 items-center justify-center text-white"
        style={{ background: color, boxShadow: `inset 0 -5px 0 ${lip}, inset 0 3px 0 rgba(255,255,255,.35)` }}
      >
        <Icon name={icon} className="drop-shadow-[0_2px_0_#0b1b45]" />
      </span>
    </span>
  );
}

function HpBar({ hp, max }) {
  const pct = Math.max(0, Math.round((hp / max) * 100));
  const color =
    pct > 50
      ? "bg-emerald-500 shadow-[inset_0_-3px_0_#2f9a06,inset_0_2px_0_rgba(255,255,255,.45)]"
      : pct > 25
      ? "bg-orange-500 shadow-[inset_0_-3px_0_#c2410c,inset_0_2px_0_rgba(255,255,255,.45)]"
      : "bg-rose-500 shadow-[inset_0_-3px_0_#b01e2c,inset_0_2px_0_rgba(255,255,255,.45)]";
  return (
    <div role="meter" aria-label="Run HP" aria-valuenow={hp} aria-valuemax={max}>
      <div className="mb-1 text-[11px] font-black uppercase tracking-wide text-amber-400">
        <Icon name="heart" className="mr-1 text-rose-500" /> Run HP
      </div>
      <div className="relative h-7 overflow-hidden rounded-full border-[3px] border-outline bg-slate-950">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
        <span className="tabular absolute inset-0 flex items-center justify-center font-display text-sm leading-none text-white">
          {hp} / {max}
        </span>
      </div>
    </div>
  );
}

/** One boon as a choice (or as an owned chip with `compact`). */
function BoonCard({ id, stacks = 0, onChoose }) {
  const boon = BOONS[id];
  return (
    <button
      type="button"
      onClick={onChoose}
      data-sfx="boon"
      className="ec-panel group flex flex-col items-center gap-2 p-4 text-center transition-[background-color,transform] hover:bg-slate-800 active:translate-y-0.5"
      aria-label={`Choose ${boon.name}`}
    >
      <span className="transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:-rotate-6 group-hover:scale-110">
        <HexIcon icon={boon.icon} />
      </span>
      <span className="ec-title text-lg">{boon.name}</span>
      <span className="text-sm text-slate-200">{boon.describe()}</span>
      {stacks > 0 && (
        <span className="rounded-full border-2 border-outline bg-violet-500 px-2 py-px font-display text-xs uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#5f22b8]">
          You have ×{stacks}
        </span>
      )}
    </button>
  );
}

function StartRun() {
  const { profile, startRiftRun } = useProfile();
  const playable = profile.decks.filter((d) => isDeckPlayable(profile, d));
  const [deckId, setDeckId] = useState(playable.some((d) => d.id === profile.activeDeckId) ? profile.activeDeckId : playable[0]?.id);
  const { rift } = profile;

  return (
    <div className="space-y-4">
      <Panel gold className="p-4 sm:p-5">
        <SectionTitle icon="summon">Into the Rift</SectionTitle>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-200 marker:text-amber-400">
          <li>Take one deck through an endless chain of foes. Each one is tougher, with an elite every 5 depths and a boss every 10.</li>
          <li>
            Your HP carries over between duels. After each win you rest: {REST_HEAL} HP plus {Math.round(REST_SHARE * 100)}% of what you're missing.
          </li>
          <li>After every win, choose one of three boons. Boons stack and last for the whole run.</li>
          <li>Foes gain modifiers as you go deeper — there is no bottom.</li>
          <li>Every win pays shards and Essence. When the run ends you get a bonus that grows with the square of your depth.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className={TAG}>
            <Icon name="trophy" className="text-amber-400" /> Deepest: {rift.best}
          </span>
          <span className={TAG}>
            <Icon name="refresh" className="text-cyan-300" /> Runs: {rift.runs}
          </span>
        </div>
      </Panel>

      <Panel className="p-4 sm:p-5">
        <SectionTitle icon="deck">Choose a deck</SectionTitle>
        {playable.length === 0 ? (
          <p className="text-sm text-slate-300">
            You have no playable deck. <Link to="/decks" className="text-slate-100 underline underline-offset-2">Build one</Link> first.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {playable.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeckId(d.id)}
                aria-pressed={d.id === deckId}
                className={`flex min-h-[48px] items-center justify-between gap-2 rounded-[0.9rem] border-[3px] border-outline px-3 py-2 text-left transition-[background-color,transform] active:translate-y-0.5 ${
                  d.id === deckId
                    ? "bg-[#1f86ff] shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.3)]"
                    : "bg-slate-950 hover:bg-slate-800"
                }`}
              >
                <span className="ec-title text-base">{d.name}</span>
                {d.id === deckId && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-outline bg-amber-400 text-white shadow-[inset_0_-2px_0_#d48a00]">
                    <Icon name="check" strokeWidth={3.5} className="drop-shadow-[0_1px_0_#0b1b45]" />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <Button variant="violet" size="lg" className="mt-4 w-full sm:w-auto" disabled={!deckId} onClick={() => startRiftRun(deckId)}>
          <Icon name="summon" /> Begin a run
        </Button>
      </Panel>
    </div>
  );
}

function ActiveRun() {
  const { profile, chooseRiftBoon, abandonRiftRun } = useProfile();
  const navigate = useNavigate();
  const run = profile.rift.current;
  const deck = profile.decks.find((d) => d.id === run.deckId);
  const [confirm, setConfirm] = useState(false);
  const [summary, setSummary] = useState(null);
  const maxHp = riftMaxHp(run);
  const cleared = run.depth - 1;

  if (summary) return <RunOver summary={summary} />;

  return (
    <div className="space-y-4">
      <Panel gold className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black uppercase tracking-wide text-amber-400">Rift run · {deck?.name}</div>
            <h2 className="ec-title tabular text-3xl">Depth {run.depth}</h2>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className={TAG}>
              <Icon name="shard" className="text-cyan-300" /> +{run.shards} this run
            </span>
            <span className={TAG}>
              <Icon name="sparkle" className="text-fuchsia-300" /> +{run.essence} Essence
            </span>
          </div>
        </div>
        <div className="mt-3">
          <HpBar hp={run.hp} max={maxHp} />
        </div>
        {Object.keys(run.boons).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Your boons">
            {Object.entries(run.boons).map(([id, n]) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-full border-2 border-outline bg-violet-500 px-2.5 py-0.5 text-xs font-black text-white shadow-[inset_0_-3px_0_#5f22b8]"
                title={BOONS[id].describe()}
              >
                <Icon name={BOONS[id].icon} /> {BOONS[id].name}
                {n > 1 && <b className="ml-0.5">×{n}</b>}
              </span>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs font-extrabold text-slate-300">
          If the run ended now you'd get +{riftEndBonus(cleared)} bonus Essence for {cleared} depth{cleared === 1 ? "" : "s"} cleared.
        </p>
      </Panel>

      {run.offer ? (
        <Panel className="p-4 sm:p-5">
          <SectionTitle icon="star">Victory — choose a boon</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-3">
            {run.offer.map((id) => (
              <BoonCard key={id} id={id} stacks={run.boons[id] ?? 0} onChoose={() => chooseRiftBoon(id)} />
            ))}
          </div>
        </Panel>
      ) : (
        <NextFoe run={run} onFight={() => navigate("/battle", { state: { mode: "rift" } })} />
      )}

      <div className="flex justify-center">
        <Button variant="neutral" onClick={() => setConfirm(true)}>
          <Icon name="flag" /> End this run
        </Button>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="End this run?">
        <p className="mb-4 text-center text-slate-300">You keep everything earned so far and get the depth bonus (+{riftEndBonus(cleared)} Essence).</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setConfirm(false)}>Keep going</Button>
          <Button
            variant="danger"
            onClick={() => {
              setConfirm(false);
              setSummary(abandonRiftRun());
            }}
          >
            End run
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function NextFoe({ run, onFight }) {
  const foe = riftFoe(run.seed, run.depth);
  const rank = riftRank(run.depth);
  const reward = riftDuelReward(run.depth, foe);
  return (
    <Panel className="relative overflow-hidden p-4 sm:p-5">
      <div className="relative flex items-center gap-4">
        <Portrait portrait={foe.portrait} size={96} title={foe.name} className="h-20 w-20 shrink-0 sm:h-24 sm:w-24" />
        <div className="min-w-0">
          <div
            className={`text-[11px] font-black uppercase tracking-wide ${rank === "boss" ? "text-rose-400" : rank === "elite" ? "text-fuchsia-300" : "text-amber-400"}`}
          >
            {RANK_LABEL[rank]} at depth {run.depth}
          </div>
          <h3 className="ec-title mt-0.5 text-2xl">{foe.name}</h3>
          <p className="text-sm font-extrabold text-slate-300">
            {foe.personality} · {foe.maxHP} HP
          </p>
        </div>
      </div>
      <ModifierChips modifiers={foe.modifiers} className="relative mt-3" />
      <p className="relative mt-3 text-sm text-slate-200">
        Win: +{reward.shards} shards, +{reward.essence} Essence{run.boons.greed ? " (more with Greed)" : ""}.
      </p>
      <Button variant="primary" size="lg" className="relative mt-4 w-full sm:w-auto" onClick={onFight}>
        <Icon name="swords" /> Fight
      </Button>
    </Panel>
  );
}

export function RunOver({ summary }) {
  return (
    <Panel gold className="p-5 text-center">
      <div className="reward-pop flex justify-center">
        <HexIcon icon="summon" className="h-20 w-[5.6rem] text-4xl" />
      </div>
      <h2 className="ec-title mt-2 text-3xl">Run over</h2>
      <p className="mt-2 text-slate-200">
        You cleared <b className="font-display text-lg text-white">{summary.cleared}</b> depth{summary.cleared === 1 ? "" : "s"}.
        {summary.newBest && (
          <span className="ml-1.5 inline-block rounded-full border-2 border-outline bg-amber-400 px-2 py-px align-middle font-display text-xs uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#d48a00]">
            New best!
          </span>
        )}
      </p>
      <p className="tabular mt-2 font-display text-2xl">
        <span className="text-fuchsia-300">+{summary.bonusEssence} bonus Essence</span>
      </p>
      <p className="text-sm text-slate-300">
        This run: +{summary.shards} shards · +{summary.essence} Essence in total · deepest ever: {summary.best}
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link to="/rewards" className={buttonClass("secondary")}>
          <Icon name="crown" /> Reward track
        </Link>
      </div>
    </Panel>
  );
}

export default function Rift() {
  const { profile, level } = useProfile();
  const unlockAt = FEATURES.rift.level;
  return (
    <Screen title="The Rift">
      {level >= unlockAt && (
        <Tip id="rift" title="How the Rift works" className="mb-4">
          Where Nyx fell, the summit tore open — and things keep climbing out. A run is a chain of duels against ever-stronger foes. Your HP carries over (with a short rest between duels), and every win lets you
          pick a boon. One loss ends the run — the deeper you got, the bigger the reward.
        </Tip>
      )}
      {level < unlockAt ? (
        <Panel className="mx-auto max-w-lg p-6 text-center">
          <HexIcon icon="lock" color="#40436c" lip="#2a2c4d" className="mx-auto h-16 w-[4.5rem] text-3xl" />
          <p className="ec-title mt-3 text-lg">The Rift opens at level {unlockAt}.</p>
        </Panel>
      ) : profile.rift.current ? (
        <ActiveRun />
      ) : (
        <StartRun />
      )}
    </Screen>
  );
}
