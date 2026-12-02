import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../../components/Icon";
import { Button } from "../../../components/ui";
import { sceneLines } from "../../../scripts/story";
import { speakerInfo } from "../../../story/speakers";
import { useProfile } from "../../../state/ProfileContext";
import { MatchRewards, ResultFooter, ResultHeader } from "./shared";

/** Results of a story duel: the script's own closing line; on with the story, or try again. */
export default function StoryResults({ outcome, opponent, round, player, ai, onRematch, context }) {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const won = outcome.result === "win" && !outcome.forfeit;
  const [line] = useState(() => {
    const scripted = (won ? context.beat.win : context.beat.loss)?.[0];
    return scripted ? sceneLines([scripted], profile.story.flags, profile.playerName)[0] : null;
  });
  const speaker = line ? speakerInfo(line[0], profile.playerName) : null;

  return (
    <div className="space-y-4 text-center">
      <ResultHeader
        result={outcome.result}
        quote={line?.[1]}
        portrait={speaker?.portrait}
        speakerName={speaker?.name}
        narration={speaker?.side === "none"}
        round={round}
        player={player}
        ai={ai}
        opponent={opponent}
      />
      <MatchRewards outcome={outcome} opponent={opponent} />
      <div className="grid gap-2">
        {won ? (
          <Button variant="primary" onClick={() => navigate("/story", { replace: true })}>
            <Icon name="book" /> Continue the story
          </Button>
        ) : (
          <>
            <Button variant="primary" onClick={onRematch}>
              <Icon name="refresh" /> Try again
            </Button>
            <Button onClick={() => navigate("/story", { replace: true })}>
              <Icon name="book" /> Back to the story
            </Button>
          </>
        )}
        <ResultFooter logId={outcome.logId} />
      </div>
    </div>
  );
}
