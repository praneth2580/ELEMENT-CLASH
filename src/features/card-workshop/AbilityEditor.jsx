import React, { useState } from "react";
import Icon from "../../components/Icon";
import { Button, buttonClass } from "../../components/ui";
import {
  ABILITY_LIBRARY,
  CONDITIONS,
  EFFECTS,
  MODIFIER_KEYS,
  TARGETS,
  TRIGGERS,
  describeAbility,
  newAbility,
  resolveAbilities,
  scoreAbility,
  validateAbility,
} from "../../cards/abilities/abilities";
import { FAMILIES } from "../../cards/types/families";
import { Field, NumberField, Select, Toggle, chipClass } from "./fields";

// Builds abilities from the registries: trigger → conditions → target →
// effects (+ modifiers) → costs. Library abilities can be added by reference
// and turned into an editable copy.

const labelsOf = (reg) => Object.fromEntries(Object.entries(reg).map(([k, v]) => [k, v.label]));
const TRASH = buttonClass("danger", "sm", "!h-10 !min-h-0 !w-10 shrink-0 !rounded-[0.75rem] !p-0 sm:!min-h-0");
const ICON_CHOICES = ["sparkle", "damage", "burn", "poison", "freeze", "stun", "silence", "root", "heart", "shield", "buff", "debuff", "reflect", "summon", "cleanse", "revive", "aura", "air", "water", "earth", "fire", "bolt"];

function ConditionRow({ condition, onChange, onRemove }) {
  const def = CONDITIONS[condition.type];
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-[0.9rem] border-[3px] border-outline bg-slate-950/45 p-2">
      <div className="min-w-[9rem] flex-1">
        <Select
          value={condition.type}
          onChange={(type) => onChange({ type, value: CONDITIONS[type].param.default })}
          options={Object.keys(CONDITIONS)}
          labels={labelsOf(CONDITIONS)}
          aria-label="Condition"
        />
      </div>
      <div className="w-36">
        {def.param.kind === "enum" ? (
          <Select value={condition.value} onChange={(value) => onChange({ ...condition, value })} options={def.param.options} labels={Object.fromEntries(def.param.options.map((o) => [o, o]))} aria-label="Condition value" />
        ) : (
          <input
            type="number"
            className="ec-input tabular text-sm"
            min={def.param.min}
            max={def.param.max}
            value={condition.value}
            aria-label="Condition value"
            onChange={(e) => onChange({ ...condition, value: Math.min(def.param.max, Math.max(def.param.min, Math.round(Number(e.target.value) || def.param.min))) })}
          />
        )}
      </div>
      <button type="button" className={TRASH} onClick={onRemove} aria-label="Remove condition">
        <Icon name="trash" />
      </button>
    </div>
  );
}

function EffectRow({ effect, onChange, onRemove, canRemove }) {
  const def = EFFECTS[effect.type];
  return (
    <div className="space-y-2 rounded-[0.9rem] border-[3px] border-outline bg-slate-950/45 p-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Select value={effect.type} onChange={(type) => onChange({ ...effect, type, value: EFFECTS[type].flat ? 1 : effect.value || 5 })} options={Object.keys(EFFECTS)} labels={labelsOf(EFFECTS)} aria-label="Effect" />
        </div>
        {canRemove && (
          <button type="button" className={TRASH} onClick={onRemove} aria-label="Remove effect">
            <Icon name="trash" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {!def.flat && <NumberField value={effect.value} onChange={(value) => onChange({ ...effect, value })} min={1} max={99} ariaLabel={`${def.label} value`} />}
        <NumberField value={effect.duration ?? 0} onChange={(duration) => onChange({ ...effect, duration })} min={0} max={10} ariaLabel="Effect duration (turns)" suffix="turns" />
      </div>
    </div>
  );
}

function AbilityForm({ ability, onChange, onRemove }) {
  const errors = validateAbility(ability);
  const set = (k, v) => onChange({ ...ability, [k]: v });
  const setMod = (k, v) => onChange({ ...ability, modifiers: { ...(ability.modifiers ?? {}), [k]: v } });
  const [showMods, setShowMods] = useState(Object.keys(ability.modifiers ?? {}).length > 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Field label="Name">
          <input className="ec-input text-sm" value={ability.name} maxLength={40} onChange={(e) => set("name", e.target.value)} aria-label="Ability name" />
        </Field>
        <Field label="Icon">
          <Select value={ability.icon ?? "sparkle"} onChange={(v) => set("icon", v)} options={ICON_CHOICES} labels={Object.fromEntries(ICON_CHOICES.map((i) => [i, i]))} aria-label="Ability icon" />
        </Field>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Trigger">
          <Select value={ability.trigger} onChange={(v) => set("trigger", v)} options={Object.keys(TRIGGERS)} labels={labelsOf(TRIGGERS)} aria-label="Trigger" />
        </Field>
        <Field label="Target">
          <Select value={ability.target} onChange={(v) => set("target", v)} options={Object.keys(TARGETS)} labels={labelsOf(TARGETS)} aria-label="Target" />
        </Field>
      </div>

      <div>
        <div className="ec-label mb-1">Conditions</div>
        <div className="space-y-2">
          {(ability.conditions ?? []).map((c, i) => (
            <ConditionRow
              key={i}
              condition={c}
              onChange={(next) => set("conditions", ability.conditions.map((x, j) => (j === i ? next : x)))}
              onRemove={() => set("conditions", ability.conditions.filter((_, j) => j !== i))}
            />
          ))}
          {(ability.conditions ?? []).length < 3 && (
            <button type="button" className={chipClass(false)} onClick={() => set("conditions", [...(ability.conditions ?? []), { type: "healthBelow", value: 50 }])}>
              <Icon name="plus" /> Add condition
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="ec-label mb-1">Effects</div>
        <div className="space-y-2">
          {(ability.effects ?? []).map((e, i) => (
            <EffectRow
              key={i}
              effect={e}
              canRemove={ability.effects.length > 1}
              onChange={(next) => set("effects", ability.effects.map((x, j) => (j === i ? next : x)))}
              onRemove={() => set("effects", ability.effects.filter((_, j) => j !== i))}
            />
          ))}
          {(ability.effects ?? []).length < 4 && (
            <button type="button" className={chipClass(false)} onClick={() => set("effects", [...(ability.effects ?? []), { type: "damage", value: 5 }])}>
              <Icon name="plus" /> Add effect
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {["auraCost", "cooldown", "duration"].map((k) => (
          <Field key={k} label={{ auraCost: "Aura cost", cooldown: "Cooldown", duration: "Duration" }[k]}>
            <input type="number" className="ec-input tabular text-sm" min={0} max={10} value={ability[k] ?? 0} aria-label={k} onChange={(e) => set(k, Math.min(10, Math.max(0, Math.round(Number(e.target.value) || 0))))} />
          </Field>
        ))}
      </div>

      <button type="button" className={chipClass(showMods)} onClick={() => setShowMods((s) => !s)} aria-expanded={showMods}>
        <Icon name={showMods ? "chevronDown" : "forward"} strokeWidth={2.6} /> Modifiers
      </button>
      {showMods && (
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(MODIFIER_KEYS).map(([k, m]) => (
            <Field key={k} label={m.label}>
              {m.kind === "boolean" ? (
                <Toggle value={ability.modifiers?.[k]} onChange={(v) => setMod(k, v)} />
              ) : (
                <input
                  type="number"
                  className="ec-input tabular text-sm"
                  min={m.min}
                  max={m.max}
                  step={m.step ?? 1}
                  value={ability.modifiers?.[k] ?? ""}
                  placeholder="—"
                  aria-label={m.label}
                  onChange={(e) => {
                    if (e.target.value === "") {
                      const { [k]: _gone, ...rest } = ability.modifiers ?? {};
                      onChange({ ...ability, modifiers: rest });
                    } else setMod(k, Math.min(m.max, Math.max(m.min, Number(e.target.value))));
                  }}
                />
              )}
            </Field>
          ))}
        </div>
      )}

      <p className="rounded-[0.9rem] border-[3px] border-outline bg-slate-800 px-3 py-2 text-sm font-bold leading-relaxed text-white shadow-[inset_0_-3px_0_rgba(0,0,0,.2)]">
        <Icon name="scroll" className="text-amber-400" /> {describeAbility({ ...ability, description: undefined })}
      </p>
      <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-300">
        <span className="tabular">
          Strength estimate: <b className="font-display text-sm font-normal text-amber-400">{scoreAbility(ability)}</b> points
        </span>
        <button type="button" className={buttonClass("danger", "sm")} onClick={onRemove}>
          <Icon name="trash" /> Remove ability
        </button>
      </div>
      {errors.length > 0 && (
        <ul className="rounded-[0.9rem] border-[3px] border-outline bg-rose-500/20 px-3 py-2 text-xs font-extrabold text-rose-200">
          {errors.map((e) => (
            <li key={e}>
              <Icon name="warning" /> {e}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AbilityEditor({ card, onChange }) {
  const fam = FAMILIES[card.family];
  const entries = card.abilities ?? [];
  const resolved = resolveAbilities(entries);
  const [open, setOpen] = useState(0);
  const [libraryPick, setLibraryPick] = useState("");
  const full = entries.length >= fam.maxAbilities;

  const setAt = (i, next) => onChange({ ...card, abilities: entries.map((a, j) => (j === i ? next : a)) });
  const removeAt = (i) => {
    onChange({ ...card, abilities: entries.filter((_, j) => j !== i) });
    setOpen(-1);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-300">
        {fam.label} cards can have up to {fam.maxAbilities} abilit{fam.maxAbilities > 1 ? "ies" : "y"}. Each one is a trigger, optional
        conditions, a target and one or more effects.
      </p>
      {entries.map((entry, i) => {
        const a = resolved[i];
        const isRef = Boolean(entry.ref);
        return (
          <div key={a?.id ?? i} className="overflow-hidden rounded-[1rem] border-[3px] border-outline bg-slate-800 shadow-[0_3px_0_rgba(11,27,69,.55)]">
            <button type="button" className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3 py-2 text-left shadow-[inset_0_-3px_0_rgba(0,0,0,.2),inset_0_2px_0_rgba(255,255,255,.08)] transition-colors hover:bg-slate-700" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              <span className="flex min-w-0 items-center gap-2 font-display text-base text-white">
                <Icon name={a?.icon ?? "sparkle"} className="text-amber-400" />
                <span className="truncate">{a?.name ?? "Unknown ability"}</span>
                {isRef && <span className="ec-tag">Library</span>}
              </span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-outline bg-slate-950 text-white">
                <Icon name="chevronDown" strokeWidth={3} className={`transition-transform duration-200 ${open === i ? "rotate-180" : ""}`} />
              </span>
            </button>
            {open === i && (
              <div className="border-t-[3px] border-outline bg-slate-900 p-3">
                {isRef ? (
                  <div className="space-y-2 text-sm">
                    <p className="text-slate-100">{describeAbility(a)}</p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => setAt(i, { ...a, id: `${a.id}-${Date.now().toString(36)}`, ref: undefined })}>
                        <Icon name="workshop" /> Customise
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => removeAt(i)}>
                        <Icon name="trash" /> Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <AbilityForm ability={a} onChange={(next) => setAt(i, next)} onRemove={() => removeAt(i)} />
                )}
              </div>
            )}
          </div>
        );
      })}

      {!full ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              onChange({ ...card, abilities: [...entries, newAbility(entries.length)] });
              setOpen(entries.length);
            }}
          >
            <Icon name="plus" /> New ability
          </Button>
          <div className="flex gap-2">
            <select className="ec-input text-sm" value={libraryPick} onChange={(e) => setLibraryPick(e.target.value)} aria-label="Ability library">
              <option value="">From library…</option>
              {Object.values(ABILITY_LIBRARY).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              disabled={!libraryPick}
              onClick={() => {
                onChange({ ...card, abilities: [...entries, { ref: libraryPick }] });
                setOpen(entries.length);
                setLibraryPick("");
              }}
            >
              Add
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-xs font-extrabold text-slate-300">Ability slots full.</p>
      )}
    </div>
  );
}
