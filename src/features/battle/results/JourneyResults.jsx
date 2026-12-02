import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../../components/Icon";
import { Button } from "../../../components/ui";
import { pickLine } from "../../../scripts/opponents";
import { canOpenPack } from "../../../scripts/progression";
import { useProfile } from "../../../state/ProfileContext";
import { MatchRewards, ResultFooter, ResultHeader, newFoeFrom } from "./shared";

/** Results of a free duel: rewards, level-ups, rematch or a newly unlocked foe. */
export default function JourneyResults({ outcome, opponent, round, player, ai, onRematch }) {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const newFoe = newFoeFrom(outcome.reward);
  // The opponent's reaction: their "lose" line when you win, and vice versa.
  const [quote] = useState(() => pickLine(opponent, outcome.result === "win" ? "lose" : outcome.result === "loss" ? "win" : "intro"));

  return (
    <div className="space-y-4 text-center">
      <ResultHeader result={outcome.result} quote={quote} portrait={opponent.portrait} speakerName={opponent.name} round={round} player={player} ai={ai} opponent={opponent} />
      <MatchRewards outcome={outcome} opponent={opponent} />
      <div className="grid gap-2">
        {newFoe ? (
          <>
            <Button variant="primary" onClick={() => navigate(`/play?opponent=${newFoe.opponentId}`)}>
              <Icon name="swords" /> Challenge {newFoe.title}
            </Button>
            <Button onClick={onRematch}>
              <Icon name="refresh" /> Rematch {opponent.name}
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={onRematch}>
            <Icon name="refresh" /> Rematch
          </Button>
        )}
        <Button onClick={() => navigate("/play")}>Choose another duel</Button>
        {canOpenPack(profile) && (
          <Button onClick={() => navigate("/collection")}>
            <Icon name="pack" /> Open packs
          </Button>
        )}
        <ResultFooter logId={outcome.logId} />
      </div>
    </div>
  );
}
