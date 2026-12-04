import React from "react";
import Icon from "../../components/Icon";
import { ATTRIBUTES, ATTRIBUTE_GROUPS } from "../../cards/attributes/registry";
import { FAMILIES } from "../../cards/types/families";
import { Field, MultiChips, NumberField, Select, Toggle, chipClass } from "./fields";

// Edits only the attributes the card's family uses. Required attributes are
// always present; optional ones can be added and removed, so cards never
// carry attributes that don't apply to them.

function AttributeInput({ k, value, onChange }) {
  const def = ATTRIBUTES[k];
  switch (def.kind) {
    case "boolean":
      return <Toggle value={value} onChange={onChange} />;
    case "enum":
      return <Select value={value} onChange={onChange} options={def.options} aria-label={def.label} />;
    case "list":
      return <MultiChips value={value} options={def.options} onChange={onChange} />;
    default:
      return <NumberField value={value} onChange={onChange} min={def.min} max={def.max} step={def.step ?? 1} suffix={def.kind === "percent" ? "%" : def.unit} ariaLabel={def.label} />;
  }
}

export default function AttributeEditor({ card, onChange }) {
  const fam = FAMILIES[card.family];
  const stats = card.stats ?? {};
  const required = Object.keys(fam.attributes.required);
  const optional = Object.keys(fam.attributes.optional);
  const present = optional.filter((k) => stats[k] !== undefined);
  const absent = optional.filter((k) => stats[k] === undefined);

  const set = (k, v) => onChange({ ...card, stats: { ...stats, [k]: v } });
  const remove = (k) => {
    const { [k]: _gone, ...rest } = stats;
    onChange({ ...card, stats: rest });
  };
  const add = (k) => set(k, fam.attributes.optional[k]);

  const group = (keys) =>
    Object.keys(ATTRIBUTE_GROUPS)
      .map((g) => ({ g, keys: keys.filter((k) => ATTRIBUTES[k].group === g) }))
      .filter((x) => x.keys.length);

  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-300">
        {fam.label} cards use these attributes. Higher values cost more of the card's balance budget (see Balance).
      </p>
      {group([...required, ...present]).map(({ g, keys }) => (
        <div key={g} className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="ec-title shrink-0 text-sm">{ATTRIBUTE_GROUPS[g]}</span>
            <span className="ec-divider flex-1" aria-hidden="true" />
          </div>
          {keys.map((k) => (
            <div key={k} className="relative">
              <Field label={`${ATTRIBUTES[k].label}${required.includes(k) ? " *" : ""}`}>
                <AttributeInput k={k} value={stats[k]} onChange={(v) => set(k, v)} />
              </Field>
              {!required.includes(k) && (
                <button type="button" className="absolute right-0 top-0 inline-flex items-center gap-1 rounded-full border-2 border-outline bg-slate-950 px-2 text-xs font-extrabold text-slate-300 transition-colors hover:bg-rose-500 hover:text-white" onClick={() => remove(k)} aria-label={`Remove ${ATTRIBUTES[k].label}`}>
                  <Icon name="close" /> Remove
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
      {absent.length > 0 && (
        <div>
          <div className="ec-label mb-2">Add optional attribute</div>
          <div className="flex flex-wrap gap-1.5">
            {absent.map((k) => (
              <button key={k} type="button" onClick={() => add(k)} className={chipClass(false)}>
                <Icon name="plus" /> {ATTRIBUTES[k].label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
