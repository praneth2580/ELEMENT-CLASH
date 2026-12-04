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
            <span className="ec-tag tabular">{owned ? `${owned} owned` : "Not owned"}</span>
          </div>
          <div className="grid w-full grid-cols-2 gap-2">
            <Button size="sm" onClick={() => toggleFavourite(def.id)} aria-pressed={favourite}>
              <Icon name="star" filled={favourite} /> {favourite ? "Favourited" : "Favourite"}
            </Button>
            <Button size="sm" onClick={() => navigate(`/workshop/new?from=${encodeURIComponent(def.id)}`)} title="Open an editable copy in the Card Workshop">
              <Icon name="workshop" /> Edit a copy
            </Button>
          </div>
        </div>

        <div className="min-w-0">
          <div role="tablist" className="no-scrollbar -mx-1 mb-5 flex gap-1 overflow-x-auto px-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8rem] font-medium transition-colors ${
                  tab === t.id ? "bg-slate-100 text-slate-950" : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
                }`}
              >
                <Icon name={t.icon} /> {t.label}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="space-y-6">
              <IdentityList card={def} />
              {def.description && def.origin !== "legacy" && (
                <p className="border-l-2 border-slate-700 pl-3 text-sm italic leading-relaxed text-slate-400">“{def.description}”</p>
              )}
              {(validation.errors.length > 0 || validation.warnings.length > 0) && (
                <ul className="space-y-1 text-xs text-slate-300">
                  {[...validation.errors, ...validation.warnings].map((m) => (
                    <li key={m}><Icon name="warning" className="text-rose-400" /> {m}</li>
                  ))}
                </ul>
              )}
              <section className="border-t border-white/[.06] pt-5">
                <h3 className="ec-title mb-3 text-sm text-slate-100">Attributes{owned && progress.level > 1 ? ` (level ${progress.level})` : ""}</h3>
                <AttributeTable card={card} />
              </section>
              <section className="border-t border-white/[.06] pt-5">
                <h3 className="ec-title mb-3 text-sm text-slate-100">Abilities</h3>
                <AbilityDetails card={card} />
              </section>
              <section className="border-t border-white/[.06] pt-5">
                <h3 className="ec-title mb-3 text-sm text-slate-100">Element</h3>
                <ElementInfo element={def.element} />
              </section>
              {def.meta?.fusion && (
                <p className="text-sm text-slate-400">
                  <Icon name="fusion" className="text-slate-500" /> Fused from{" "}
                  {def.meta.fusion.parents.map((id, i) => (
                    <React.Fragment key={id}>
                      {i > 0 && " and "}
                      <button type="button" className="text-slate-100 underline decoration-slate-600 underline-offset-2 hover:decoration-slate-300" onClick={() => onOpenCard?.(id)}>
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
