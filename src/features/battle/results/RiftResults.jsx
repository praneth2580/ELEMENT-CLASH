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
      <p className="text-sm text-slate-400">
        Rift depth {reward.depth} · Round {round} · You {player.HP} HP · {opponent.name} {ai.HP} HP
      </p>
      {reward.runOver ? (
        <RunOver summary={reward.summary} />
      ) : (
        <div className="space-y-2 rounded-xl bg-slate-950/60 p-3">
          <p className="ec-title text-lg text-amber-300">Depth {reward.depth} cleared</p>
          <div className="flex justify-center gap-4 text-lg font-bold">
            <span className="text-cyan-200">
              +{reward.shards} <Icon name="shard" />
            </span>
            <span className="text-fuchsia-200">+{reward.essence} Essence</span>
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
