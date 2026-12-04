import React from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../../components/Icon";
import { Button } from "../../../components/ui";
import { RunOver } from "../../../pages/Rift";
import { ResultFooter } from "./shared";

/** Results of a Rift duel: on to the boon choice, or the run's summary. */
export default function RiftResults({ outcome, opponent, round, player, ai }) {
  const navigate = useNavigate();
  const { reward } = outcome;
  if (!reward) return null;
  return (
    <div className="space-y-4 text-center">
      <p className="tabular text-sm font-extrabold text-slate-300">
        Rift depth {reward.depth} · Round {round} · You {player.HP} HP · {opponent.name} {ai.HP} HP
      </p>
      {reward.runOver ? (
        <RunOver summary={reward.summary} />
      ) : (
        <div className="space-y-3 rounded-[1.1rem] border-[3px] border-outline bg-slate-950 p-3 shadow-[inset_0_3px_0_rgba(0,0,0,.25)]">
          <p className="ec-title text-xl text-white">Depth {reward.depth} cleared</p>
          <div className="tabular flex flex-wrap justify-center gap-2">
            <span className="reward-pill">
              +{reward.shards} <Icon name="shard" className="text-cyan-300" />
            </span>
            <span className="reward-pill is-essence">+{reward.essence} Essence</span>
          </div>
          <p className="text-sm text-slate-400">You rest and recover before going deeper.</p>
        </div>
      )}
      <div className="grid gap-2">
        <Button variant="primary" onClick={() => navigate("/rift", { replace: true })}>
          <Icon name={reward.runOver ? "summon" : "star"} /> {reward.runOver ? "Back to the Rift" : "Choose your boon"}
        </Button>
        <ResultFooter logId={outcome.logId} />
      </div>
    </div>
  );
}
