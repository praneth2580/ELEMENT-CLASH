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

const optionClass = (active) =>
  `flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors ${
    active ? "border-amber-400/80 bg-amber-400/15 text-amber-100" : "border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200"
  }`;

export default function QuickCreate({ card, choices, onChoose, validation, onSave, onAdvanced, existing }) {
  const set = (patch) => onChoose({ ...choices, ...patch });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <Panel className="space-y-4 p-4">
        <SectionTitle icon="sparkle">Pick a few things — we'll make the card</SectionTitle>
        {existing && (
          <p className="rounded border border-amber-800/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
            <Icon name="warning" /> Changing a choice here replaces this design's details with a freshly generated card.
          </p>
        )}

        <Field label="Card type">
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {FAMILY_IDS.map((f) => (
              <button key={f} type="button" aria-pressed={choices.family === f} title={FAMILIES[f].description} onClick={() => set({ family: f })} className={optionClass(choices.family === f)}>
                <Icon name={FAMILIES[f].icon} size="1.25rem" /> {f}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Element">
          <div className="grid grid-cols-5 gap-1.5">
            {ELEMENT_IDS.map((el) => (
              <button key={el} type="button" aria-pressed={choices.element === el} title={el} onClick={() => set({ element: el })} className={optionClass(choices.element === el)}>
                <ElementIcon element={el} className="text-lg" /> {el}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Role">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {ROLE_IDS.map((r) => (
              <button key={r} type="button" aria-pressed={choices.role === r} onClick={() => set({ role: r })} className={optionClass(choices.role === r)}>
                <Icon name={ROLES[r].icon} size="1.25rem" /> {ROLES[r].label}
                <span className="text-[10px] font-normal normal-case tracking-normal text-slate-500">{ROLES[r].hint}</span>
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
            className="ec-input"
            value={choices.name}
            maxLength={40}
            placeholder={card.name}
            onChange={(e) => set({ name: e.target.value })}
            aria-label="Card name"
          />
        </Field>

        <div className="grid gap-2 sm:grid-cols-3">
          <Button onClick={() => set({ seed: choices.seed + 1 })} title="Same choices, a different card">
            <Icon name="refresh" /> Reroll
          </Button>
          <Button variant="primary" disabled={validation.state === "invalid"} onClick={() => onSave("saved")}>
            <Icon name="check" /> Save card
          </Button>
          <Button variant="ghost" onClick={onAdvanced}>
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
