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
      <div className="grid gap-5 lg:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-3 lg:sticky lg:top-0 lg:self-start">
          <CardView card={card} progress={owned ? progress : undefined} mastery={owned ? masteryLevel(progress) : 0} size="lg" />
          <div className="flex flex-wrap justify-center gap-1.5">
            <ValidationBadge state={validation.state} />
            <DuelReadyBadge card={def} />
            <span className="ec-tag">{owned ? `${owned} owned` : "Not owned"}</span>
          </div>
          <div className="grid w-full grid-cols-2 gap-2">
            <Button size="sm" onClick={() => toggleFavourite(def.id)} aria-pressed={favourite}>
              <Icon name="star" filled={favourite} className={favourite ? "text-amber-300" : ""} /> {favourite ? "Favourited" : "Favourite"}
            </Button>
            <Button size="sm" onClick={() => navigate(`/workshop/new?from=${encodeURIComponent(def.id)}`)} title="Open an editable copy in the Card Workshop">
              <Icon name="workshop" /> Edit a copy
            </Button>
          </div>
        </div>

        <div className="min-w-0">
          <div role="tablist" className="no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto border-b border-slate-800 px-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                  tab === t.id ? "border-amber-400 text-amber-200" : "border-transparent text-slate-500 hover:text-slate-300"
                }`}
              >
                <Icon name={t.icon} /> {t.label}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="space-y-5">
              <IdentityList card={def} />
              {def.description && def.origin !== "legacy" && <p className="font-serif italic text-slate-400">“{def.description}”</p>}
              {(validation.errors.length > 0 || validation.warnings.length > 0) && (
                <ul className="space-y-0.5 text-xs text-amber-200/80">
                  {[...validation.errors, ...validation.warnings].map((m) => (
                    <li key={m}><Icon name="warning" /> {m}</li>
                  ))}
                </ul>
              )}
              <div>
                <div className="ec-label mb-2">Attributes{owned && progress.level > 1 ? ` (level ${progress.level})` : ""}</div>
                <AttributeTable card={card} />
              </div>
              <div>
                <div className="ec-label mb-2">Abilities</div>
                <AbilityDetails card={card} />
              </div>
              <div>
                <div className="ec-label mb-2">Element</div>
                <ElementInfo element={def.element} />
              </div>
              {def.meta?.fusion && (
                <p className="text-sm text-slate-400">
                  <Icon name="fusion" /> Fused from{" "}
                  {def.meta.fusion.parents.map((id, i) => (
                    <React.Fragment key={id}>
                      {i > 0 && " and "}
                      <button type="button" className="text-amber-300 underline" onClick={() => onOpenCard?.(id)}>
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
