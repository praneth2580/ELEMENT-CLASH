import React from "react";
import Icon from "../../components/Icon";
import { Button, Chip, ElementIcon, Panel, SectionTitle } from "../../components/ui";
import { ELEMENT_IDS } from "../../cards/elements/elements";
import { RARITY_IDS } from "../../cards/rarities/rarities";
import { FAMILIES, FAMILY_IDS } from "../../cards/types/families";
import { ValidationBadge } from "../card-details/CardFacts";
import { Field } from "./fields";
import PreviewPane from "./PreviewPane";
import { ROLES, ROLE_IDS, generateQuickCard } from "./quickGenerate";

// Quick mode: a few choices, and the card is generated for you (name,
// attributes, abilities and look, always within the balance budget).
// Every detail can still be fine-tuned in Advanced mode.

/** The quick-mode choices that best match an existing card. */
export function choicesFromCard(card) {
  return {
    family: card.family,
    element: card.element,
    rarity: card.rarity,
    role: ROLE_IDS.find((r) => card.tags?.includes(r)) ?? "offense",
    seed: 1,
    name: "",
  };
}

/** A generated card that keeps the design's id (so saving updates the same design). */
export function generateFor(card, choices) {
  const generated = generateQuickCard(choices);
  return {
    ...generated,
    id: card.id,
    visual: { ...generated.visual, art: { ...generated.visual.art, seed: `${card.id}-${choices.seed}` } },
  };
}

const roleClass = (active) =>
  `flex min-h-[44px] flex-col items-start gap-0.5 rounded-[0.9rem] border-[3px] border-outline px-3 py-2 text-left transition-[background-color,color,transform] active:translate-y-px ${
    active
      ? "bg-[#1f86ff] text-white shadow-[inset_0_-4px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.3)]"
      : "bg-slate-950 text-slate-200 shadow-[inset_0_-3px_0_rgba(0,0,0,.25)] hover:bg-slate-900 hover:text-white"
  }`;

export default function QuickCreate({ card, choices, onChoose, validation, onSave, onAdvanced, existing }) {
  const set = (patch) => onChoose({ ...choices, ...patch });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <Panel className="space-y-5 p-4 sm:p-5">
        <SectionTitle icon="sparkle" className="!mb-0">Pick a few things — we'll make the card</SectionTitle>
        {existing && (
          <p className="rounded-[0.9rem] border-[3px] border-outline bg-amber-400/15 px-3 py-2 text-xs font-extrabold text-slate-100">
            <Icon name="warning" className="text-amber-400" /> Changing a choice here replaces this design's details with a freshly generated card.
          </p>
        )}

        <Field label="Card type">
          <div className="flex flex-wrap gap-1.5">
            {FAMILY_IDS.map((f) => (
              <Chip key={f} active={choices.family === f} title={FAMILIES[f].description} onClick={() => set({ family: f })}>
                <Icon name={FAMILIES[f].icon} /> {f}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Element">
          <div className="flex flex-wrap gap-1.5">
            {ELEMENT_IDS.map((el) => (
              <Chip key={el} active={choices.element === el} title={el} onClick={() => set({ element: el })}>
                <ElementIcon element={el} /> {el}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Role">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {ROLE_IDS.map((r) => (
              <button key={r} type="button" aria-pressed={choices.role === r} onClick={() => set({ role: r })} className={roleClass(choices.role === r)}>
                <span className="flex items-center gap-1.5 font-display text-[0.95rem]">
                  <Icon name={ROLES[r].icon} /> {ROLES[r].label}
                </span>
                <span className={`text-xs font-bold ${choices.role === r ? "text-white/90" : "text-slate-400"}`}>{ROLES[r].hint}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label="Rarity" hint="Rarer cards get a second ability">
          <div className="flex flex-wrap gap-1.5">
            {RARITY_IDS.map((r) => (
              <Chip key={r} active={choices.rarity === r} onClick={() => set({ rarity: r })}>
                {r}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Name" hint="Optional — leave empty for a generated name">
          <input
            className="ec-input text-sm"
            value={choices.name}
            maxLength={40}
            placeholder={card.name}
            onChange={(e) => set({ name: e.target.value })}
            aria-label="Card name"
          />
        </Field>

        <div className="grid gap-2 border-t-[3px] border-slate-950/70 pt-4 sm:grid-cols-3">
          <Button onClick={() => set({ seed: choices.seed + 1 })} title="Same choices, a different card">
            <Icon name="refresh" /> Reroll
          </Button>
          <Button variant="primary" disabled={validation.state === "invalid"} onClick={() => onSave("saved")}>
            <Icon name="check" /> Save card
          </Button>
          <Button variant="neutral" onClick={onAdvanced}>
            <Icon name="gear" /> Fine-tune
          </Button>
        </div>
      </Panel>

      <div className="order-first lg:order-none">
        <div className="lg:sticky lg:top-20">
          <Panel className="p-3">
            <PreviewPane card={card} />
            <div className="mt-2 flex justify-center">
              <ValidationBadge state={validation.state} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
