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

// Levelling, attribute upgrades, evolution, mastery and duplicate
// management for one card. All rules live in cardProgression.js; this only
// shows their status and calls the profile actions.

function Row({ title, icon, children, right }) {
  return (
    <section className="border-t border-white/[.06] pt-4 first:border-t-0 first:pt-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="ec-title flex items-center gap-2 text-sm text-slate-100">
          <Icon name={icon} className="text-slate-500" /> {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}

const Bar = ({ value, max, className = "bg-amber-400" }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
    <div className={`h-full rounded-full transition-[width] duration-300 ${className}`} style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
  </div>
);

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
      {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <Row title="Copies" icon="copy" right={<span className="tabular font-display text-sm font-semibold text-slate-100">{owned} / {limit}</span>}>
        <p className="text-sm text-slate-400">
          {inDecks ? `Your decks use up to ${inDecks}. ` : ""}
          {owned > 1 ? "Spare copies can be salvaged for shards." : owned === 1 ? "One copy owned." : "You don't own this card yet."}
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {def.origin !== "fusion" && (
            <Button size="sm" variant={canCraft(profile, def) ? "primary" : "secondary"} disabled={!canCraft(profile, def)} onClick={() => run(() => craftCard(def.id))}>
              <Icon name="anvil" /> {owned >= limit ? "Max copies" : craftOpen ? `Craft · ${craftCost(def)}` : `Craft (Lv ${FEATURES.crafting.level})`}
            </Button>
          )}
          <Button size="sm" disabled={!salvage.ok} title={salvage.reason} onClick={() => run(() => salvageCopy(def))}>
            <Icon name="shard" /> {salvage.ok ? `Salvage spare · +${salvage.refund}` : "Salvage spare"}
          </Button>
        </div>
      </Row>

      {owned > 0 && (
        <>
          <Row
            title={`Level ${p.level} / ${maxLevelFor(p)}`}
            icon="xp"
            right={<span className="text-xs text-slate-400">{STAGES[p.stage].name}</span>}
          >
            <Bar value={p.xp} max={xpToNextLevel(p.level)} />
            <div className="mt-1.5 flex justify-between gap-3 text-xs text-slate-400">
              <span className="tabular">{lvl.capped ? "Level cap" : `${Math.min(p.xp, lvl.need)} / ${lvl.need} card XP`}</span>
              <span>Earn XP by playing this card in duels</span>
            </div>
            <Button size="sm" variant={lvl.ok ? "primary" : "secondary"} className="mt-3 w-full" disabled={!lvl.ok} onClick={() => run(() => levelUpCard(def))}>
              <Icon name="evolve" /> Level up · {lvl.cost}
            </Button>
            {!lvl.ok && <p className="mt-1 text-xs text-slate-500">{lvl.reason}</p>}
          </Row>

          <Row
            title="Upgrades"
            icon="anvil"
            right={
              <span className="tabular text-xs text-amber-400">
                {points.free} point{points.free === 1 ? "" : "s"} free
              </span>
            }
          >
            {options.length === 0 ? (
              <p className="text-sm text-slate-500">This card has nothing to upgrade.</p>
            ) : (
              <ul className="space-y-2">
                {options.map((u) => {
                  const spent = p.upgrades?.[u.key] ?? 0;
                  const check = canUpgrade(profile, def, u.key);
                  const label = u.label ?? ATTRIBUTES[u.key]?.label ?? u.key;
                  return (
                    <li key={u.key} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 text-sm text-slate-300">
                        {label}
                        <span className="ml-2 text-xs text-slate-500">
                          {u.perPoint > 0 ? "+" : ""}
                          {u.perPoint} per point
                        </span>
                      </span>
                      <span className="flex gap-1" aria-label={`${spent} of ${u.maxPoints}`}>
                        {Array.from({ length: u.maxPoints }, (_, i) => (
                          <i key={i} className={`h-2 w-2 rounded-full ${i < spent ? "bg-amber-400" : "bg-slate-700"}`} />
                        ))}
                      </span>
                      <Button size="sm" className="!h-9 !min-h-0 !w-9 !rounded-full !p-0" disabled={!check.ok} title={check.reason || `Upgrade ${label}`} aria-label={`Upgrade ${label}`} onClick={() => run(() => upgradeCard(def, u.key))}>
                        <Icon name="plus" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            {points.spent > 0 && (
              <Button size="sm" variant="ghost" className="mt-2" onClick={() => run(() => resetCardUpgrades(def))}>
                <Icon name="refresh" /> Reset upgrades (free)
              </Button>
            )}
          </Row>

          <Row title={evo.done ? "Fully awakened" : `${evo.target.name === "Ascended" ? "Ascend" : "Awaken"}`} icon="sparkle">
            {evo.done ? (
              <p className="text-sm text-slate-400">This card has reached its final form.</p>
            ) : (
              <>
                <p className="mb-2 text-sm text-slate-400">
                  {evo.target.name === "Ascended"
                    ? "Ascending raises the level cap to 8, adds +10% to the card's main stats, an upgrade point and a glowing frame."
                    : `Awakening raises the cap to 10, adds another +10%, strengthens its special${def.evolution?.awakenedAbility ? ` and unlocks ${def.evolution.awakenedAbility.name}` : ""}, with an animated frame.`}
                </p>
                <ul className="mb-2 space-y-1 text-sm">
                  {evo.requirements.map((r) => (
                    <li key={r.label} className={r.met ? "text-emerald-400" : "text-slate-500"}>
                      <Icon name={r.met ? "check" : "close"} /> {r.label}
                    </li>
                  ))}
                </ul>
                <Button size="sm" variant={evo.ok ? "primary" : "secondary"} className="w-full" disabled={!evo.ok} onClick={() => run(() => evolveCard(def))}>
                  <Icon name="sparkle" /> {evo.target.name === "Ascended" ? "Ascend" : "Awaken"} · {evo.cost}
                </Button>
              </>
            )}
          </Row>

          {/* Stars: endless growth once the card is Awakened and maxed out */}
          <Row title={`Stars${star.stars ? ` ★${star.stars}` : ""}`} icon="star" right={star.stars > 0 && <span className="text-xs text-slate-400">+{star.stars} main stats{starSpecialBonus(star.stars) ? `, +${starSpecialBonus(star.stars)} special` : ""}</span>}>
            {star.unlocked ? (
              <>
                <p className="mb-2 text-sm text-slate-400">Each star adds +1 to the card's main stats (and +1 special every third star). There is no limit — each costs a little more.</p>
                <Button size="sm" variant={star.ok ? "primary" : "secondary"} className="w-full" disabled={!star.ok} onClick={() => run(() => addCardStar(def))}>
                  <Icon name="star" /> Add star ★{star.stars + 1} · {star.cost} <Icon name="shard" />
                </Button>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                <Icon name="lock" /> Awaken this card and reach level {STAGES[2].maxLevel} to start adding stars — endless +1 upgrades.
              </p>
            )}
          </Row>

          <Row title={`Mastery: ${mastery.title}`} icon="crown" right={<span className="text-xs text-slate-400">{mastery.uses} plays</span>}>
            {mastery.next !== null ? (
              <>
                <Bar value={mastery.uses} max={mastery.next} className="bg-fuchsia-400" />
                <p className="tabular mt-1.5 text-xs text-slate-400">
                  {mastery.next - mastery.uses} more plays for the next mastery rank
                </p>
              </>
            ) : (
              <p className="text-sm text-amber-400">Grandmaster: every mastery reward earned.</p>
            )}
            {mastery.reward && <p className="mt-1 text-xs text-slate-300">Reward earned: <span className="text-amber-400">{mastery.reward}</span></p>}
          </Row>

          {p.history?.length > 0 && (
            <Row title="History" icon="scroll">
              <ul className="space-y-0.5 text-xs text-slate-400">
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
