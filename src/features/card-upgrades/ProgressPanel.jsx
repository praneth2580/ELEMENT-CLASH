import React, { useState } from "react";
import Icon from "../../components/Icon";
import { Button } from "../../components/ui";
import { ATTRIBUTES } from "../../cards/attributes/registry";
import { copyLimitFor } from "../../cards/core/registry";
import {
  STAGES,
  canUpgrade,
  copiesInDecks,
  evolutionStatus,
  getProgress,
  levelUpStatus,
  masteryInfo,
  maxLevelFor,
  salvageStatus,
  starSpecialBonus,
  starStatus,
  upgradeOptions,
  upgradePoints,
  xpToNextLevel,
} from "../../cards/progression/cardProgression";
import { FEATURES, isUnlocked } from "../../scripts/journey";
import { canCraft, craftCost } from "../../scripts/progression";
import { useProfile } from "../../state/ProfileContext";
import { CountPill, GlossBar, HexIcon, ShardCost } from "../card-collection/kit";

// Levelling, attribute upgrades, evolution, mastery and duplicate
// management for one card. All rules live in cardProgression.js; this only
// shows their status and calls the profile actions.

// Each section is an outlined well with a bright hexagon icon.
function Row({ title, icon, color = "#1f86ff", children, right }) {
  return (
    <section className="rounded-[1rem] border-[3px] border-outline bg-slate-950/45 p-3 sm:p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="ec-title flex min-w-0 items-center gap-2 text-base">
          <HexIcon name={icon} color={color} className="h-8 w-9 text-base" /> {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export default function ProgressPanel({ def }) {
  const { profile, level, levelUpCard, upgradeCard, resetCardUpgrades, evolveCard, addCardStar, salvageCopy, craftCard } = useProfile();
  const [error, setError] = useState("");
  const p = getProgress(profile, def.id);
  const owned = profile.collection[def.id] || 0;
  const limit = copyLimitFor(def);
  const lvl = levelUpStatus(profile, def);
  const points = upgradePoints(p);
  const options = upgradeOptions(def);
  const evo = evolutionStatus(profile, def);
  const star = starStatus(profile, def);
  const mastery = masteryInfo(p);
  const salvage = salvageStatus(profile, def);
  const craftOpen = isUnlocked("crafting", level);
  const inDecks = copiesInDecks(profile, def.id);

  const run = (fn) => {
    setError("");
    try {
      fn();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-[1rem] border-[3px] border-outline bg-rose-500 px-3 py-2 text-sm font-extrabold text-white shadow-[inset_0_-4px_0_#b01e2c]">
          <Icon name="warning" /> {error}
        </p>
      )}

      <Row title="Copies" icon="copy" color="#3dd8f5" right={<CountPill>{owned} / {limit}</CountPill>}>
        <p className="text-sm text-slate-300">
          {inDecks ? `Your decks use up to ${inDecks}. ` : ""}
          {owned > 1 ? "Spare copies can be salvaged for shards." : owned === 1 ? "One copy owned." : "You don't own this card yet."}
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {def.origin !== "fusion" && (
            <Button size="sm" variant="primary" disabled={!canCraft(profile, def)} onClick={() => run(() => craftCard(def.id))}>
              <Icon name="anvil" />{" "}
              {owned >= limit ? (
                "Max copies"
              ) : craftOpen ? (
                <>
                  Craft <ShardCost amount={craftCost(def)} />
                </>
              ) : (
                `Craft (Lv ${FEATURES.crafting.level})`
              )}
            </Button>
          )}
          <Button size="sm" variant="danger" disabled={!salvage.ok} title={salvage.reason} onClick={() => run(() => salvageCopy(def))}>
            <Icon name="shard" /> Salvage spare {salvage.ok && <ShardCost amount={salvage.refund} prefix="+" />}
          </Button>
        </div>
      </Row>

      {owned > 0 && (
        <>
          <Row
            title={`Level ${p.level} / ${maxLevelFor(p)}`}
            icon="xp"
            color="#fac602"
            right={<span className="ec-tag">{STAGES[p.stage].name}</span>}
          >
            <GlossBar value={lvl.capped ? 1 : p.xp} max={lvl.capped ? 1 : xpToNextLevel(p.level)} className="h-6">
              {lvl.capped ? "Level cap" : `${Math.min(p.xp, lvl.need)} / ${lvl.need} card XP`}
            </GlossBar>
            <p className="mt-1.5 text-xs text-slate-300">Earn XP by playing this card in duels</p>
            <Button size="sm" variant="primary" className="mt-3 w-full" disabled={!lvl.ok} onClick={() => run(() => levelUpCard(def))}>
              <Icon name="evolve" /> Level up <ShardCost amount={lvl.cost} />
            </Button>
            {!lvl.ok && <p className="mt-1.5 text-xs font-extrabold text-slate-300">{lvl.reason}</p>}
          </Row>

          <Row
            title="Upgrades"
            icon="anvil"
            color="#ff6a1a"
            right={
              <span className={`ec-tag tabular ${points.free ? "bg-amber-400 text-outline" : ""}`}>
                {points.free} point{points.free === 1 ? "" : "s"} free
              </span>
            }
          >
            {options.length === 0 ? (
              <p className="text-sm text-slate-300">This card has nothing to upgrade.</p>
            ) : (
              <ul className="space-y-2">
                {options.map((u) => {
                  const spent = p.upgrades?.[u.key] ?? 0;
                  const check = canUpgrade(profile, def, u.key);
                  const label = u.label ?? ATTRIBUTES[u.key]?.label ?? u.key;
                  return (
                    <li key={u.key} className="flex items-center gap-3 rounded-[0.8rem] border-2 border-outline bg-slate-800 py-1.5 pl-3 pr-1.5">
                      <span className="min-w-0 flex-1 text-sm font-extrabold text-white">
                        {label}
                        <span className="ml-2 text-xs text-slate-300">
                          {u.perPoint > 0 ? "+" : ""}
                          {u.perPoint} per point
                        </span>
                      </span>
                      <span className="flex gap-1" aria-label={`${spent} of ${u.maxPoints}`}>
                        {Array.from({ length: u.maxPoints }, (_, i) => (
                          <i
                            key={i}
                            className={`h-3.5 w-3.5 rounded-[4px] border-2 border-outline ${
                              i < spent ? "bg-amber-400 shadow-[inset_0_-2px_0_#d48a00]" : "bg-slate-950"
                            }`}
                          />
                        ))}
                      </span>
                      <Button size="sm" variant="success" className="!h-10 !min-h-0 !w-10 shrink-0 !rounded-[0.75rem] !p-0 sm:!h-9 sm:!w-9" disabled={!check.ok} title={check.reason || `Upgrade ${label}`} aria-label={`Upgrade ${label}`} onClick={() => run(() => upgradeCard(def, u.key))}>
                        <Icon name="plus" strokeWidth={3} />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            {points.spent > 0 && (
              <Button size="sm" variant="neutral" className="mt-2.5" onClick={() => run(() => resetCardUpgrades(def))}>
                <Icon name="refresh" /> Reset upgrades (free)
              </Button>
            )}
          </Row>

          <Row title={evo.done ? "Fully awakened" : `${evo.target.name === "Ascended" ? "Ascend" : "Awaken"}`} icon="sparkle" color="#8f45f5">
            {evo.done ? (
              <p className="text-sm text-slate-300">This card has reached its final form.</p>
            ) : (
              <>
                <p className="mb-2 text-sm text-slate-300">
                  {evo.target.name === "Ascended"
                    ? "Ascending raises the level cap to 8, adds +10% to the card's main stats, an upgrade point and a glowing frame."
                    : `Awakening raises the cap to 10, adds another +10%, strengthens its special${def.evolution?.awakenedAbility ? ` and unlocks ${def.evolution.awakenedAbility.name}` : ""}, with an animated frame.`}
                </p>
                <ul className="mb-3 flex flex-wrap gap-1.5 text-sm">
                  {evo.requirements.map((r) => (
                    <li key={r.label} className={`ec-tag ${r.met ? "bg-emerald-500 text-white" : "text-slate-300"}`}>
                      <Icon name={r.met ? "check" : "close"} strokeWidth={2.6} /> {r.label}
                    </li>
                  ))}
                </ul>
                <Button size="sm" variant="primary" className="w-full" disabled={!evo.ok} onClick={() => run(() => evolveCard(def))}>
                  <Icon name="sparkle" /> {evo.target.name === "Ascended" ? "Ascend" : "Awaken"} <ShardCost amount={evo.cost} />
                </Button>
              </>
            )}
          </Row>

          {/* Stars: endless growth once the card is Awakened and maxed out */}
          <Row title={`Stars${star.stars ? ` ★${star.stars}` : ""}`} icon="star" color="#fac602" right={star.stars > 0 && <span className="ec-tag text-amber-300">+{star.stars} main stats{starSpecialBonus(star.stars) ? `, +${starSpecialBonus(star.stars)} special` : ""}</span>}>
            {star.unlocked ? (
              <>
                <p className="mb-2 text-sm text-slate-300">Each star adds +1 to the card's main stats (and +1 special every third star). There is no limit — each costs a little more.</p>
                <Button size="sm" variant="primary" className="w-full" disabled={!star.ok} onClick={() => run(() => addCardStar(def))}>
                  <Icon name="star" /> Add star ★{star.stars + 1} <ShardCost amount={star.cost} />
                </Button>
              </>
            ) : (
              <p className="text-sm text-slate-300">
                <Icon name="lock" className="text-amber-400" /> Awaken this card and reach level {STAGES[2].maxLevel} to start adding stars — endless +1 upgrades.
              </p>
            )}
          </Row>

          <Row title={`Mastery: ${mastery.title}`} icon="crown" color="#8f45f5" right={<span className="ec-tag tabular">{mastery.uses} plays</span>}>
            {mastery.next !== null ? (
              <>
                <GlossBar value={mastery.uses} max={mastery.next} fill="#a76bff" lip="#5f22b8" className="h-6">
                  {mastery.uses} / {mastery.next}
                </GlossBar>
                <p className="tabular mt-1.5 text-xs text-slate-300">
                  {mastery.next - mastery.uses} more plays for the next mastery rank
                </p>
              </>
            ) : (
              <p className="font-display text-base text-amber-400">Grandmaster: every mastery reward earned.</p>
            )}
            {mastery.reward && <p className="mt-1.5 text-xs text-slate-200">Reward earned: <span className="font-extrabold text-amber-400">{mastery.reward}</span></p>}
          </Row>

          {p.history?.length > 0 && (
            <Row title="History" icon="scroll" color="#40436c">
              <ul className="space-y-0.5 text-xs text-slate-300">
                {p.history.map((h, i) => (
                  <li key={i}>
                    {new Date(h.at).toLocaleDateString()} — {h.type}: {ATTRIBUTES[h.detail]?.label ?? h.detail}
                  </li>
                ))}
              </ul>
            </Row>
          )}
        </>
      )}
    </div>
  );
}
