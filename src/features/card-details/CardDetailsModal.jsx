import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../components/Icon";
import { Button, Modal } from "../../components/ui";
import { effectiveCard, getProgress, masteryLevel } from "../../cards/progression/cardProgression";
import CardView from "../../cards/rendering/CardView";
import { validateCard } from "../../cards/validation/validateCard";
import { useProfile } from "../../state/ProfileContext";
import FusionPanel from "../card-upgrades/FusionPanel";
import ProgressPanel from "../card-upgrades/ProgressPanel";
import { AbilityDetails, AttributeTable, DuelReadyBadge, ElementInfo, IdentityList, ValidationBadge } from "./CardFacts";
import CompareView from "./CompareView";
import { CountPill, segBarClass, segTabClass } from "../card-collection/kit";

const WELL = "rounded-[1rem] border-[3px] border-outline bg-slate-950/45 p-3 sm:p-4";

const TABS = [
  { id: "overview", label: "Overview", icon: "eye" },
  { id: "progress", label: "Progress", icon: "evolve" },
  { id: "compare", label: "Compare", icon: "compare" },
  { id: "fusion", label: "Fusion", icon: "fusion" },
];

/** Details for one registry card: big preview, every layer, progression, compare and fusion. */
export default function CardDetailsModal({ cardId, onClose, onOpenCard }) {
  const { profile, registry, toggleFavourite } = useProfile();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const def = cardId ? registry.get(cardId) : null;
  if (!def) return null;

  const owned = profile.collection[def.id] || 0;
  const progress = getProgress(profile, def.id);
  const card = owned ? effectiveCard(def, progress) : def;
  const validation = validateCard(card);
  const favourite = (profile.favourites ?? []).includes(def.id);

  return (
    <Modal open onClose={onClose} title={def.name} xwide>
      <div className="grid gap-6 lg:grid-cols-[auto_1fr] lg:gap-8">
        <div className="flex flex-col items-center gap-3 lg:sticky lg:top-0 lg:self-start">
          <CardView card={card} progress={owned ? progress : undefined} mastery={owned ? masteryLevel(progress) : 0} size="lg" />
          <div className="flex flex-wrap justify-center gap-1.5">
            <ValidationBadge state={validation.state} />
            <DuelReadyBadge card={def} />
            <span className={`ec-tag tabular ${owned ? "bg-[#1f86ff] text-white" : "text-slate-300"}`}>{owned ? `${owned} owned` : "Not owned"}</span>
          </div>
          <div className="grid w-full grid-cols-2 gap-2">
            <Button size="sm" variant={favourite ? "primary" : "neutral"} onClick={() => toggleFavourite(def.id)} aria-pressed={favourite}>
              <Icon name="star" filled={favourite} /> {favourite ? "Favourited" : "Favourite"}
            </Button>
            <Button size="sm" onClick={() => navigate(`/workshop/new?from=${encodeURIComponent(def.id)}`)} title="Open an editable copy in the Card Workshop">
              <Icon name="workshop" /> Edit a copy
            </Button>
          </div>
        </div>

        <div className="min-w-0">
          <div role="tablist" className={segBarClass("no-scrollbar mb-5 overflow-x-auto")}>
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={segTabClass(tab === t.id, "min-w-0 flex-1 !shrink px-1 text-[0.8rem] phone:text-[0.85rem] sm:px-3 sm:text-[0.95rem]")}
              >
                <Icon name={t.icon} className="hidden drop-shadow-[0_2px_0_#0b1b45] sm:inline" /> {t.label}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="space-y-4">
              <div className={WELL}>
                <IdentityList card={def} />
              </div>
              {def.description && def.origin !== "legacy" && (
                <p className="rounded-[1rem] border-[3px] border-outline bg-slate-800 px-4 py-3 text-sm italic leading-relaxed text-slate-200">“{def.description}”</p>
              )}
              {(validation.errors.length > 0 || validation.warnings.length > 0) && (
                <ul className="space-y-1 rounded-[1rem] border-[3px] border-outline bg-rose-500/20 px-3 py-2 text-xs text-slate-100">
                  {[...validation.errors, ...validation.warnings].map((m) => (
                    <li key={m}><Icon name="warning" className="text-rose-300" /> {m}</li>
                  ))}
                </ul>
              )}
              <section className={WELL}>
                <h3 className="ec-title mb-3 flex items-center justify-between gap-2 text-base">
                  Attributes
                  {owned && progress.level > 1 ? <CountPill className="!h-7 text-[0.85rem]">Level {progress.level}</CountPill> : null}
                </h3>
                <AttributeTable card={card} />
              </section>
              <section className={WELL}>
                <h3 className="ec-title mb-3 text-base">Abilities</h3>
                <AbilityDetails card={card} />
              </section>
              <section className={WELL}>
                <h3 className="ec-title mb-3 text-base">Element</h3>
                <ElementInfo element={def.element} />
              </section>
              {def.meta?.fusion && (
                <p className="text-sm text-slate-300">
                  <Icon name="fusion" className="text-fuchsia-300" /> Fused from{" "}
                  {def.meta.fusion.parents.map((id, i) => (
                    <React.Fragment key={id}>
                      {i > 0 && " and "}
                      <button type="button" className="font-extrabold text-amber-400 underline decoration-amber-400/50 decoration-2 underline-offset-2 hover:decoration-amber-400" onClick={() => onOpenCard?.(id)}>
                        {registry.get(id)?.name ?? id}
                      </button>
                    </React.Fragment>
                  ))}
                  .
                </p>
              )}
            </div>
          )}
          {tab === "progress" && <ProgressPanel def={def} />}
          {tab === "compare" && <CompareView card={card} />}
          {tab === "fusion" && <FusionPanel def={def} onFused={(c) => onOpenCard?.(c.id)} />}
        </div>
      </div>
    </Modal>
  );
}
