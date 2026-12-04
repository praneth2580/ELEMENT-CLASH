// Pieces every results screen shares: the header (a closing line, the
// result icon, the final HP) and the rewards block for duels that earn XP.

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../../components/Icon";
import Portrait from "../../../components/Portrait";
import { Button, LevelBadge, XpBar } from "../../../components/ui";
import { getOpponent } from "../../../scripts/opponents";
import { useProfile } from "../../../state/ProfileContext";
import { lineText, speechClass } from "../speech";
import { sfx } from "../../../audio";

export const RESULT_TEXT = {
  win: { icon: "trophy", title: "Victory!", color: "text-amber-400" },
  loss: { icon: "skull", title: "Defeat", color: "text-rose-400" },
  draw: { icon: "shield", title: "Draw", color: "text-slate-300" },
};

/** A closing line (with its speaker's portrait), the result icon and the final HP. */
export function ResultHeader({ result, quote, portrait, speakerName, narration, round, player, ai, opponent, extra }) {
  return (
    <>
      {quote && (
        <div className="flex items-center justify-center gap-3">
          {portrait && <Portrait portrait={portrait} size={64} title={speakerName} className="h-12 w-12 sm:h-16 sm:w-16" />}
          <p className={`${narration ? "speech narration" : speechClass(quote)} text-left`}>{lineText(quote)}</p>
        </div>
      )}
      <p className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-950 text-3xl ${RESULT_TEXT[result].color}`}>
        <Icon name={RESULT_TEXT[result].icon} />
      </p>
      <p className="tabular text-sm text-slate-400">
        {extra}Round {round} · You {player.HP} HP · {opponent.name} {ai.HP} HP
      </p>
    </>
  );
}

const isFoe = (m) => m.kind === "opponent" || m.kind === "encounter";

/** The foe a level-up just introduced, if any (for a "Challenge …" button). */
export const newFoeFrom = (reward) => reward?.levelUp?.milestones.find(isFoe) ?? null;

/** Shards, XP (animated), Essence, first win, level-ups and win streak. */
export function MatchRewards({ outcome, opponent }) {
  const { profile } = useProfile();
  const { reward } = outcome;
  const leveled = reward.levelAfter > reward.levelBefore;

  const [shownXp, setShownXp] = useState(outcome.xpBefore);
  useEffect(() => {
    const t = setTimeout(() => setShownXp(outcome.xpBefore + reward.xp), 350);
    return () => clearTimeout(t);
  }, [outcome.xpBefore, reward.xp]);

  useEffect(() => {
    if (leveled) sfx("levelUp", { delay: 1.2 });
  }, [leveled]);

  return (
    <>
      {outcome.forfeit ? (
        <p className="text-slate-400">Forfeited — no rewards.</p>
      ) : (
        <div className="space-y-3 rounded-2xl bg-slate-950 p-3">
          <div className="tabular flex flex-wrap justify-center gap-x-5 gap-y-1 font-display text-base font-semibold">
            <span className="inline-flex items-center gap-1.5 text-slate-100">
              +{reward.shards} <Icon name="shard" className="text-cyan-400" />
            </span>
            <span className="text-amber-400">+{reward.xp} XP</span>
            {reward.essence > 0 && <span className="text-fuchsia-300">+{reward.essence} Essence</span>}
          </div>
          {reward.firstWin && (
            <p className="text-sm text-amber-400">
              <Icon name="star" /> First victory over {opponent.name}!
            </p>
          )}
          <div className="flex items-center gap-2">
            <LevelBadge level={reward.levelAfter} />
            <XpBar xp={shownXp} className="flex-1 text-left" />
          </div>
        </div>
      )}

      {leveled && (
        <div className="level-up space-y-2 rounded-2xl border border-amber-400/40 bg-amber-400/[.08] p-3 text-left">
          <p className="ec-title text-center text-lg text-amber-400">
            <Icon name="evolve" /> Level up! Level {reward.levelAfter}
          </p>
          <p className="tabular text-center text-sm text-slate-300">
            +{reward.levelUp.shards} <Icon name="shard" className="text-cyan-400" />
            {reward.levelUp.packs ? ` · +${reward.levelUp.packs} free pack${reward.levelUp.packs > 1 ? "s" : ""}` : ""}
          </p>
          <ul className="space-y-1">
            {reward.levelUp.milestones.map((m) => (
              <li key={m.id} className="flex items-center gap-2 text-sm">
                {isFoe(m) ? (
                  <Portrait portrait={getOpponent(m.opponentId).portrait} size={28} />
                ) : (
                  <span className="w-7 text-center text-lg text-amber-400">
                    <Icon name={m.icon} />
                  </span>
                )}
                <span>
                  <b>{m.kind === "encounter" ? `New foe: ${m.title}` : m.title}</b>
                  <span className="text-slate-400"> — {m.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {profile.stats.streak > 1 && (
        <p className="text-sm text-slate-300">
          <Icon name="fire" className="text-fire-500" /> {profile.stats.streak}-win streak!
        </p>
      )}
    </>
  );
}

/** "View match log" and "Main menu", at the bottom of every results screen. */
export function ResultFooter({ logId }) {
  const navigate = useNavigate();
  return (
    <>
      {logId && (
        <Button onClick={() => navigate(`/logs?id=${logId}`)}>
          <Icon name="scroll" /> View match log
        </Button>
      )}
      <Button variant="ghost" onClick={() => navigate("/")}>
        Main menu
      </Button>
    </>
  );
}
