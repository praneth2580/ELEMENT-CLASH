import React from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../../components/Icon";
import { Button } from "../../../components/ui";
import { ResultHeader } from "./shared";

/** Results of a practice (tutorial) duel: nothing is recorded. */
export default function PracticeResults({ outcome, opponent, round, player, ai, onRematch, context }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-4 text-center">
      <ResultHeader result={outcome.result} round={round} player={player} ai={ai} opponent={opponent} />
      <p className="font-extrabold text-slate-200">{outcome.result === "win" ? "Tutorial complete — you know everything you need. Good luck out there!" : "Practice makes perfect. Nothing was lost."}</p>
      <div className="grid gap-2">
        <Button variant="primary" onClick={() => navigate(context.returnTo ?? "/", { replace: true })}>
          <Icon name="back" /> Done
        </Button>
        <Button onClick={onRematch}>
          <Icon name="refresh" /> Practise again
        </Button>
      </div>
    </div>
  );
}
