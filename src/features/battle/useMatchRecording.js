// Records each finished duel exactly once: the mode's own result (journey
// stats, Rift run, story progress), card XP, and the match log with its HP
// timeline. Also counts the turns the player ended without playing.

import { useCallback, useEffect, useRef, useState } from "react";
import { buildMatchLog, saveLog, snapshot as timelinePoint } from "../../scripts/matchLogs";
import { loadSavedMatch, saveMatchPart } from "../../scripts/savedMatch";
import { useProfile } from "../../state/ProfileContext";

/**
 * persistKey: the duel's save key (see useGame). The recording so far — cards
 * played, skipped turns, the HP timeline — is saved with the duel, so a
 * resumed duel still records everything from its first turn.
 */
export default function useMatchRecording({ state, mode, opponent, deck, endTurn, persistKey = null }) {
  const actions = useProfile();
  const { recordCardUsage, profile } = actions;
  const { matchId, lastPlayed } = state;
  const [outcome, setOutcome] = useState(null); // { result, reward, forfeit, xpBefore, logId }
  // A resumed duel: what was recorded before the refresh.
  const [resumed] = useState(() => {
    const saved = persistKey ? loadSavedMatch(persistKey)?.recording : null;
    return saved && saved.matchId === matchId ? saved : null;
  });

  // Cards the player has played this match (for card XP and mastery).
  const played = useRef({ matchId, ids: resumed?.played ?? [], skips: resumed?.skips ?? 0 });
  // The last play already counted, by identity (a resumed duel's last play was counted before the refresh).
  const counted = useRef(lastPlayed.Player);
  useEffect(() => {
    if (played.current.matchId !== matchId) played.current = { matchId, ids: [], skips: 0 };
    if (lastPlayed.Player && lastPlayed.Player !== counted.current) played.current.ids.push(lastPlayed.Player.id);
    counted.current = lastPlayed.Player;
  }, [lastPlayed.Player, matchId]);

  // Ending a turn without playing anything counts as a skip in the match log.
  const turnPlays = state.player.turnPlays.length;
  const finishTurn = useCallback(() => {
    if (played.current.matchId === matchId && turnPlays === 0) played.current.skips += 1;
    endTurn();
  }, [endTurn, matchId, turnPlays]);

  // Timeline for the match log: both sides' HP, shield and aura after every action.
  const timeline = useRef({ matchId, points: resumed?.timeline ?? [] });
  useEffect(() => {
    if (timeline.current.matchId !== state.matchId) timeline.current = { matchId: state.matchId, points: [] };
    const point = timelinePoint(state);
    const last = timeline.current.points[timeline.current.points.length - 1];
    if (!last || JSON.stringify(last) !== JSON.stringify(point)) timeline.current.points.push(point);
  }, [state]);

  const recorded = useRef(new Set());
  const finishMatch = useCallback(
    (snapshot, { forfeited = false } = {}) => {
      if (!snapshot.winner || recorded.current.has(snapshot.matchId)) return;
      recorded.current.add(snapshot.matchId);
      const result = snapshot.winner === "Player" ? "win" : snapshot.winner === "AI" ? "loss" : "draw";
      const xpBefore = profile.xp;
      const reward = mode.record(actions, { result, forfeit: forfeited, snapshot, opponent, deck });
      const mine = played.current.matchId === snapshot.matchId ? played.current : { ids: [], skips: 0 };
      let logId = null;
      if (mode.keepsProgress) {
        // Forfeits earn nothing — including card XP.
        if (!forfeited) recordCardUsage(mine.ids, result);
        const log = buildMatchLog({
          opponent,
          deckName: deck.name,
          result,
          forfeit: forfeited,
          entries: snapshot.log,
          // A forfeit zeroes your HP; that isn't damage, so the final point is left out.
          timeline: [...(timeline.current.matchId === snapshot.matchId ? timeline.current.points : []), ...(forfeited ? [] : [timelinePoint(snapshot)])],
          played: mine.ids,
          skips: mine.skips,
        });
        saveLog(log);
        logId = log.id;
      }
      setOutcome({ result, reward, forfeit: forfeited, xpBefore, logId });
    },
    // `actions` changes identity with every profile change; the functions inside are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, opponent, deck, profile.xp, recordCardUsage]
  );

  // Saved with the duel while it runs (after the effects above have updated it).
  useEffect(() => {
    if (!persistKey || state.winner || played.current.matchId !== state.matchId) return;
    saveMatchPart(persistKey, "recording", { matchId: state.matchId, played: played.current.ids, skips: played.current.skips, timeline: timeline.current.points });
  }, [persistKey, state]);

  useEffect(() => {
    finishMatch(state);
  }, [state, finishMatch]);

  return { outcome, setOutcome, finishMatch, finishTurn };
}
