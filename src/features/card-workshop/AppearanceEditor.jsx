import React from "react";
import Icon from "../../components/Icon";
import { Button } from "../../components/ui";
import { ART_SCENES, BACKGROUND_STYLES, FINISH_OVERRIDES, FRAME_STYLES, VISUAL_VARIANTS } from "../../cards/core/schema";
import { EMBLEM_IDS, autoEmblem } from "../../cards/rendering/CardArtwork";
import { RARITY_FINISHES } from "../../cards/themes/themes";
import { Field, NumberField, Select } from "./fields";

// Artwork and appearance. These only change the card's visual layer — never
// its statistics (the balance step proves it: the budget doesn't move).

const titleCase = (s) => s.replace(/(^|-)([a-z])/g, (_, d, c) => `${d ? " " : ""}${c.toUpperCase()}`);
const labels = (list) => Object.fromEntries(list.map((x) => [x, titleCase(x)]));

export function ArtworkEditor({ card, onChange }) {
  const v = card.visual;
  const setVisual = (patch) => onChange({ ...card, visual: { ...v, ...patch } });
  const setArt = (patch) => setVisual({ art: { ...v.art, ...patch } });
  const setPos = (patch) => setVisual({ artPosition: { ...v.artPosition, ...patch } });
  const auto = autoEmblem(card);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Scene">
        <Select value={v.art.scene} onChange={(scene) => setArt({ scene })} options={ART_SCENES} labels={labels(ART_SCENES)} aria-label="Art scene" />
      </Field>
      <Field label="Subject">
        <Select
          value={v.art.emblem}
          onChange={(emblem) => setArt({ emblem })}
          options={["auto", ...EMBLEM_IDS]}
          labels={{ auto: `Automatic${auto ? ` (${titleCase(auto)})` : " (landscape)"}`, ...labels(EMBLEM_IDS) }}
          aria-label="Art subject"
        />
      </Field>
      <Field label="Horizontal position">
        <NumberField value={v.artPosition.x} onChange={(x) => setPos({ x })} min={-40} max={40} ariaLabel="Art horizontal position" />
      </Field>
      <Field label="Vertical position">
        <NumberField value={v.artPosition.y} onChange={(y) => setPos({ y })} min={-40} max={40} ariaLabel="Art vertical position" />
      </Field>
      <Field label="Subject scale">
        <NumberField value={v.artPosition.scale} onChange={(scale) => setPos({ scale })} min={0.6} max={2} step={0.1} ariaLabel="Art scale" />
      </Field>
      <div className="flex items-end gap-2">
        <Button size="sm" className="flex-1" onClick={() => setArt({ seed: `${card.id}-${Math.random().toString(36).slice(2, 8)}` })}>
          <Icon name="refresh" /> New variation
        </Button>
        <Button size="sm" variant="neutral" onClick={() => setVisual({ artPosition: { x: 0, y: 0, scale: 1 } })}>
          Reset
        </Button>
      </div>
    </div>
  );
}

export function AppearanceEditor({ card, onChange }) {
  const v = card.visual;
  const setVisual = (patch) => onChange({ ...card, visual: { ...v, ...patch } });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Frame">
          <Select value={v.frame} onChange={(frame) => setVisual({ frame })} options={FRAME_STYLES} labels={{ ...labels(FRAME_STYLES), element: `Element (${card.element})` }} aria-label="Frame" />
        </Field>
        <Field label="Background">
          <Select value={v.background} onChange={(background) => setVisual({ background })} options={BACKGROUND_STYLES} labels={{ ...labels(BACKGROUND_STYLES), element: `Element (${card.element})` }} aria-label="Background" />
        </Field>
        <Field label="Finish">
          <Select value={v.finish} onChange={(finish) => setVisual({ finish })} options={FINISH_OVERRIDES} labels={{ ...labels(FINISH_OVERRIDES), auto: `From rarity (${RARITY_FINISHES[card.rarity]?.finish})` }} aria-label="Finish" />
        </Field>
        <Field label="Layout variant">
          <Select value={v.variant} onChange={(variant) => setVisual({ variant })} options={VISUAL_VARIANTS} labels={labels(VISUAL_VARIANTS)} aria-label="Layout variant" />
        </Field>
      </div>
      <p className="rounded-[0.9rem] border-[3px] border-outline bg-slate-950/45 px-3 py-2 text-xs leading-relaxed text-slate-300">
        <Icon name="info" className="text-cyan-300" /> Rarity effects: <b className="font-extrabold text-white">{card.rarity}</b> — {RARITY_FINISHES[card.rarity]?.label}. Change rarity in
        Identity. Appearance never changes a card's statistics.
      </p>
    </div>
  );
}
