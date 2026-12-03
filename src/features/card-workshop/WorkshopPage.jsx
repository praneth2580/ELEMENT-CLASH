import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Icon from "../../components/Icon";
import { Button, ElementIcon, Modal, Panel, Screen, SectionTitle } from "../../components/ui";
import { resolveAbilities, scoreAbility } from "../../cards/abilities/abilities";
import { FACTION_IDS } from "../../cards/data/factions";
import { ELEMENT_IDS } from "../../cards/elements/elements";
import { RARITY_IDS } from "../../cards/rarities/rarities";
import CardView from "../../cards/rendering/CardView";
import { ArtAsPicture } from "../../cards/rendering/CardArtwork";
import VirtualGrid, { CardSlot } from "../../components/VirtualGrid";
import { FAMILIES, FAMILY_IDS } from "../../cards/types/families";
import { VALIDATION_STATES, validateCard } from "../../cards/validation/validateCard";
import { useProfile } from "../../state/ProfileContext";
import { ElementInfo, ValidationBadge } from "../card-details/CardFacts";
import AbilityEditor from "./AbilityEditor";
import { AppearanceEditor, ArtworkEditor } from "./AppearanceEditor";
import AttributeEditor from "./AttributeEditor";
import { Field, Select } from "./fields";
import PreviewPane from "./PreviewPane";
import QuickCreate, { choicesFromCard, generateFor } from "./QuickCreate";
import { changeType, copyForEditing, exportCard, exportFileName, importCards, newDraft } from "./workshopIO";

// Card Workshop: create, edit, duplicate, validate, import and export card
// designs. Two modes: Quick (a few choices, the card is generated within
// budget — the default for new cards) and Advanced (every attribute,
// ability and visual setting, step by step). Designs are saved in the player's profile (drafts or saved
// cards). They are never duel-ready: the duel engine only plays the
// original duel cards, and custom balance is unproven.

const designKey = (card) => card.id;

const STEPS = [
  { id: "identity", label: "Identity", icon: "user" },
  { id: "attributes", label: "Attributes", icon: "stats" },
  { id: "abilities", label: "Abilities", icon: "sparkle" },
  { id: "artwork", label: "Artwork", icon: "eye" },
  { id: "appearance", label: "Appearance", icon: "collection" },
  { id: "balance", label: "Balance", icon: "compare" },
  { id: "save", label: "Save", icon: "save" },
];

// ---------------------------------------------------------------- designs list

function DesignList() {
  const { profile, saveCustomCard } = useProfile();
  const navigate = useNavigate();
  const [importOpen, setImportOpen] = useState(false);
  const designs = profile.customCards.filter((c) => c.origin === "custom");

  return (
    <Screen title="Card Workshop" back="/collection" backLabel="Collection" wide>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-400">
          Design your own cards: pick a type, element, role and rarity and the card is generated for you — or switch to Advanced to
          set every attribute and ability yourself. Designs are saved on this device. Custom cards can't be played in duels yet.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => setImportOpen(true)}>
            <Icon name="upload" /> Import
          </Button>
          <Button variant="primary" onClick={() => navigate("/workshop/new")}>
            <Icon name="plus" /> New card
          </Button>
        </div>
      </div>

      {designs.length === 0 ? (
        <Panel gold className="mx-auto max-w-lg p-8 text-center">
          <Icon name="workshop" size="2.5rem" className="text-amber-300" />
          <h2 className="ec-title mt-3 text-amber-100">No designs yet</h2>
          <p className="mt-2 text-sm text-slate-400">Start from a blank card, or open any card in your collection and choose “Edit a copy”.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="primary" onClick={() => navigate("/workshop/new")}>
              <Icon name="plus" /> New card
            </Button>
            <Link to="/collection" className="inline-flex items-center rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Browse collection
            </Link>
          </div>
        </Panel>
      ) : (
        <ArtAsPicture>
          <VirtualGrid
            items={designs}
            itemKey={designKey}
            minColumnWidth={150}
            columnGap={16}
            rowGap={24}
            renderItem={(c, ready) => {
              const v = validateCard(c);
              return (
                <Link to={`/workshop/${c.id}`} className="flex flex-col items-center gap-2 transition-transform hover:-translate-y-1" aria-label={`Edit ${c.name}`}>
                  {ready ? <CardView card={c} size="sm" /> : <CardSlot />}
                  <span className="flex flex-wrap justify-center gap-1">
                    {c.meta?.status === "draft" && <span className="ec-tag">Draft</span>}
                    <ValidationBadge state={v.state} />
                  </span>
                </Link>
              );
            }}
          />
        </ArtAsPicture>
      )}

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(cards) => {
          for (const c of cards) saveCustomCard(c, "draft");
          setImportOpen(false);
        }}
        takenIds={new Set(profile.customCards.map((c) => c.id))}
      />
    </Screen>
  );
}

function ImportModal({ open, onClose, onImport, takenIds }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const file = useRef(null);
  const parse = (t) => setResult(importCards(t, new Set(takenIds)));

  return (
    <Modal open={open} onClose={onClose} title="Import cards" wide>
      <div className="space-y-3 text-sm">
        <p className="text-slate-400">Paste exported card JSON or choose a .json file. Everything is checked and cleaned before it's added as a draft.</p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => file.current?.click()}>
            <Icon name="upload" /> Choose file
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 200_000) {
                setResult({ cards: [], error: "That file is too large." });
                return;
              }
              f.text().then((t) => {
                setText(t);
                parse(t);
              });
            }}
          />
        </div>
        <textarea className="ec-input h-36 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder='{"format":"element-clash-card", …}' aria-label="Card JSON" />
        <Button size="sm" disabled={!text.trim()} onClick={() => parse(text)}>
          Check
        </Button>
        {result?.error && <p className="text-rose-300">{result.error}</p>}
        {result?.cards?.length > 0 && (
          <div className="space-y-2">
            {result.cards.map(({ card, notes }) => (
              <div key={card.id} className="flex items-start gap-3 rounded border border-slate-800 p-2">
                <CardView card={card} size="sm" style={{ fontSize: 4 }} />
                <div className="min-w-0 space-y-1">
                  <div className="font-display font-bold text-amber-100">{card.name}</div>
                  <ValidationBadge state={validateCard(card).state} />
                  {notes.length > 0 && (
                    <ul className="text-xs text-slate-400">
                      {notes.slice(0, 6).map((n) => (
                        <li key={n}>• {n}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            <Button variant="primary" className="w-full" onClick={() => onImport(result.cards.map((c) => c.card))}>
              Add {result.cards.length} draft{result.cards.length > 1 ? "s" : ""}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- editor panels

function IdentityEditor({ card, onChange }) {
  const fam = FAMILIES[card.family];
  const set = (patch) => onChange({ ...card, ...patch });
  return (
    <div className="space-y-3">
      <Field label="Name">
        <input className="ec-input" value={card.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} aria-label="Card name" />
      </Field>
      <Field label="Card type">
        <div className="grid grid-cols-3 gap-1.5">
          {FAMILY_IDS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={card.family === f}
              onClick={() => onChange(changeType(card, f, card.subtype))}
              className={`flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-[11px] font-bold uppercase tracking-wider ${
                card.family === f ? "border-amber-400/80 bg-amber-400/15 text-amber-100" : "border-slate-700 bg-slate-950 text-slate-400"
              }`}
            >
              <Icon name={FAMILIES[f].icon} size="1.25rem" /> {f}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Subtype">
        <Select value={card.subtype} onChange={(s) => onChange(changeType(card, card.family, s))} options={fam.subtypes} labels={Object.fromEntries(fam.subtypes.map((s) => [s, s]))} aria-label="Subtype" />
      </Field>
      <Field label="Element">
        <div className="grid grid-cols-5 gap-1.5">
          {ELEMENT_IDS.map((el) => (
            <button
              key={el}
              type="button"
              aria-pressed={card.element === el}
              title={el}
              onClick={() => set({ element: el, visual: { ...card.visual, art: { ...card.visual.art, scene: el } } })}
              className={`flex flex-col items-center gap-0.5 rounded-md border py-2 text-[10px] font-semibold ${
                card.element === el ? "border-amber-400/80 bg-amber-400/15 text-amber-100" : "border-slate-700 bg-slate-950 text-slate-400"
              }`}
            >
              <ElementIcon element={el} className="text-lg" /> {el}
            </button>
          ))}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Rarity">
          <Select value={card.rarity} onChange={(rarity) => set({ rarity })} options={RARITY_IDS} labels={Object.fromEntries(RARITY_IDS.map((r) => [r, r]))} aria-label="Rarity" />
        </Field>
        <Field label="Faction">
          <Select value={card.faction} onChange={(faction) => set({ faction })} options={FACTION_IDS} labels={Object.fromEntries(FACTION_IDS.map((f) => [f, f]))} aria-label="Faction" />
        </Field>
      </div>
      <Field label="Description" hint={`${(card.description ?? "").length}/280 · shown as flavour text`}>
        <textarea className="ec-input h-20" maxLength={280} value={card.description ?? ""} onChange={(e) => set({ description: e.target.value })} aria-label="Description" />
      </Field>
      <Field label="Tags" hint="Comma separated, used for search">
        <input
          className="ec-input"
          value={(card.tags ?? []).join(", ")}
          onChange={(e) => set({ tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 8) })}
          aria-label="Tags"
        />
      </Field>
    </div>
  );
}

const Meter = ({ label, value, limit }) => {
  const ratio = limit ? value / limit : 0;
  const color = ratio <= 1 ? "from-emerald-700 to-emerald-400" : ratio <= 1.3 ? "from-amber-700 to-amber-300" : "from-rose-800 to-rose-400";
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className={ratio > 1 ? "text-amber-200" : "text-slate-400"}>
          {value} / {limit}
        </span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-sm border border-slate-700 bg-slate-950">
        <div className={`h-full bg-gradient-to-r ${color}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
    </div>
  );
};

function BalancePanel({ card, validation }) {
  const b = validation.budget;
  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center gap-2">
        <ValidationBadge state={validation.state} />
        <span className="text-xs text-slate-400">{VALIDATION_STATES[validation.state].description}</span>
      </div>
      {b && (
        <div className="space-y-3">
          <Meter label="Attribute budget" value={b.statPoints} limit={b.statLimit} />
          <Meter label="Ability budget" value={b.abilityPoints} limit={b.abilityLimit} />
          <Meter label="Total" value={b.total} limit={b.limit} />
          <p className="text-xs text-slate-500">
            Budgets depend on the card type{FAMILIES[card.family].budgetPerAura ? " and its aura cost (each aura point buys more power)" : ""} — never on rarity.
            Up to 30% over budget is Experimental; beyond that is Restricted.
          </p>
        </div>
      )}
      {resolveAbilities(card.abilities).length > 0 && (
        <ul className="space-y-1 text-xs text-slate-400">
          {resolveAbilities(card.abilities).map((a, i) => (
            <li key={i} className="flex justify-between">
              <span>{a.name}</span>
              <span>{scoreAbility(a)} pts</span>
            </li>
          ))}
        </ul>
      )}
      {validation.errors.length > 0 && (
        <ul className="space-y-1 rounded border border-rose-800 bg-rose-950/40 p-3 text-rose-200">
          {validation.errors.map((e) => (
            <li key={e}>
              <Icon name="close" /> {e}
            </li>
          ))}
        </ul>
      )}
      {validation.warnings.length > 0 && (
        <ul className="space-y-1 rounded border border-amber-800 bg-amber-950/30 p-3 text-amber-200">
          {validation.warnings.map((e) => (
            <li key={e}>
              <Icon name="warning" /> {e}
            </li>
          ))}
        </ul>
      )}
      <ElementInfo element={card.element} />
    </div>
  );
}

function SavePanel({ card, validation, saved, dirty, onSave, onDuplicate, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const download = () => {
    const blob = new Blob([exportCard(card)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName(card);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="space-y-3 text-sm">
      <p className="text-slate-400">
        {saved ? (dirty ? "You have unsaved changes." : "All changes saved.") : "This design hasn't been saved yet."} Drafts can be incomplete;
        a saved card must not be Invalid.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button onClick={() => onSave("draft")}>
          <Icon name="save" /> Save draft
        </Button>
        <Button variant="primary" disabled={validation.state === "invalid"} onClick={() => onSave("saved")} title={validation.state === "invalid" ? "Fix the errors in Balance first" : ""}>
          <Icon name="check" /> Save card
        </Button>
        <Button onClick={onDuplicate}>
          <Icon name="copy" /> Duplicate
        </Button>
        <Button onClick={download}>
          <Icon name="download" /> Export JSON
        </Button>
      </div>
      {saved &&
        (!confirmDelete ? (
          <Button variant="ghost" className="w-full" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" /> Delete design
          </Button>
        ) : (
          <div className="space-y-2 rounded border border-rose-800 bg-rose-950/30 p-3">
            <p className="text-rose-100">Delete “{card.name}”? This can't be undone.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
              <Button variant="danger" onClick={onDelete}>
                Delete
              </Button>
            </div>
          </div>
        ))}
    </div>
  );
}

// ---------------------------------------------------------------- editor

const MODES = [
  { id: "quick", label: "Quick", icon: "sparkle", hint: "A few choices, generated for you" },
  { id: "advanced", label: "Advanced", icon: "gear", hint: "Every attribute, ability and visual" },
];

function Editor({ initial, isSaved, startMode = "advanced" }) {
  const { saveCustomCard, deleteCustomCard } = useProfile();
  const navigate = useNavigate();
  const [mode, setMode] = useState(startMode);
  const [choices, setChoices] = useState(() => choicesFromCard(initial));
  // A brand-new quick design starts as a generated card rather than a blank one.
  const [card, setCard] = useState(() => (startMode === "quick" && !isSaved ? generateFor(initial, choicesFromCard(initial)) : initial));
  const [saved, setSaved] = useState(isSaved);
  const [dirty, setDirty] = useState(false);
  const [step, setStep] = useState("identity");
  const [flash, setFlash] = useState("");
  const validation = useMemo(() => validateCard(card), [card]);
  const update = (next) => {
    setCard(next);
    setDirty(true);
  };
  const choose = (next) => {
    setChoices(next);
    update(generateFor(card, next));
  };

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(""), 2500);
    return () => clearTimeout(t);
  }, [flash]);

  const save = (status) => {
    try {
      const stored = saveCustomCard(card, status);
      setCard(stored);
      setSaved(true);
      setDirty(false);
      setFlash(status === "draft" ? "Draft saved" : "Card saved");
      navigate(`/workshop/${stored.id}`, { replace: true });
    } catch (e) {
      setFlash(e.message);
    }
  };

  const panels = {
    identity: <IdentityEditor card={card} onChange={update} />,
    attributes: <AttributeEditor card={card} onChange={update} />,
    abilities: <AbilityEditor card={card} onChange={update} />,
    artwork: <ArtworkEditor card={card} onChange={update} />,
    appearance: <AppearanceEditor card={card} onChange={update} />,
    balance: <BalancePanel card={card} validation={validation} />,
    save: (
      <SavePanel
        card={card}
        validation={validation}
        saved={saved}
        dirty={dirty}
        onSave={save}
        onDuplicate={() => {
          const copy = copyForEditing(card);
          navigate("/workshop/new", { state: { draft: copy } });
        }}
        onDelete={() => {
          deleteCustomCard(card.id);
          navigate("/workshop");
        }}
      />
    ),
  };
  const index = STEPS.findIndex((s) => s.id === step);
  // Desktop: identity is always the left panel and artwork/appearance always the bottom panel,
  // so the right panel shows the active step among the others (attributes by default).
  const rightStep = ["attributes", "abilities", "balance", "save"].includes(step) ? step : "attributes";
  const panelTitle = (id) => STEPS.find((s) => s.id === id);

  return (
    <Screen
      title={card.name || "Untitled Card"}
      back="/workshop"
      backLabel="Designs"
      wide
      actions={
        <Button size="sm" onClick={() => save("draft")} className="hidden sm:inline-flex" title="Save as draft">
          <Icon name="save" /> {dirty || !saved ? "Save draft" : "Saved"}
        </Button>
      }
    >
      {flash && (
        <div role="status" className="fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-md border border-amber-500/60 bg-slate-950/95 px-4 py-2 text-sm text-amber-100 shadow-xl">
          {flash}
        </div>
      )}

      {/* Mode: Quick (generated) or Advanced (everything) */}
      <div role="tablist" aria-label="Workshop mode" className="mb-4 grid grid-cols-2 gap-1.5 sm:inline-grid sm:w-auto">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            title={m.hint}
            className={`flex items-center justify-center gap-1.5 rounded-md border px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.1em] ${
              mode === m.id ? "border-amber-400/80 bg-amber-400/15 text-amber-100" : "border-slate-800 bg-slate-950/60 text-slate-500 hover:text-slate-300"
            }`}
          >
            <Icon name={m.icon} /> {m.label}
          </button>
        ))}
      </div>

      {mode === "quick" ? (
        <QuickCreate
          card={card}
          choices={choices}
          onChoose={choose}
          validation={validation}
          onSave={save}
          onAdvanced={() => setMode("advanced")}
          existing={saved || startMode === "advanced"}
        />
      ) : (
        <>
        {/* Step navigation */}
        <nav aria-label="Workshop steps" className="no-scrollbar -mx-3 mb-4 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              aria-current={step === s.id ? "step" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-2 font-display text-[11px] font-bold uppercase tracking-[0.1em] ${
                step === s.id ? "border-amber-400/80 bg-amber-400/15 text-amber-100" : "border-slate-800 bg-slate-950/60 text-slate-500 hover:text-slate-300"
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">{i + 1}</span>
              {s.label}
              {s.id === "balance" && validation.state !== "valid" && <Icon name="warning" className="text-amber-300" />}
            </button>
          ))}
        </nav>

        <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)_23rem]">
          {/* Left: identity */}
          <Panel className={`p-4 ${step === "identity" ? "" : "hidden lg:block"}`}>
            <SectionTitle icon="user">Identity</SectionTitle>
            {panels.identity}
          </Panel>

          {/* Centre: live preview */}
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

          {/* Right: the active step */}
          <Panel className={`p-4 ${["attributes", "abilities", "balance", "save"].includes(step) ? "" : "hidden lg:block"}`}>
            <SectionTitle icon={panelTitle(rightStep).icon}>{panelTitle(rightStep).label}</SectionTitle>
            {panels[rightStep]}
          </Panel>

          {/* Bottom: artwork + appearance */}
          <Panel className={`p-4 lg:col-span-3 ${["artwork", "appearance"].includes(step) ? "" : "hidden lg:block"}`}>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className={step === "appearance" ? "hidden lg:block" : ""}>
                <SectionTitle icon="eye">Artwork</SectionTitle>
                {panels.artwork}
              </div>
              <div className={step === "artwork" ? "hidden lg:block" : ""}>
                <SectionTitle icon="collection">Appearance</SectionTitle>
                {panels.appearance}
              </div>
            </div>
          </Panel>
        </div>

        {/* Phone step controls */}
        <div className="sticky bottom-0 z-10 -mx-3 mt-4 grid grid-cols-2 gap-2 border-t border-slate-800 bg-slate-950 px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
          <Button disabled={index === 0} onClick={() => setStep(STEPS[index - 1].id)}>
            <Icon name="back" /> Back
          </Button>
          {index < STEPS.length - 1 ? (
            <Button variant="primary" onClick={() => setStep(STEPS[index + 1].id)}>
              {STEPS[index + 1].label} <Icon name="forward" />
            </Button>
          ) : (
            <Button variant="primary" disabled={validation.state === "invalid"} onClick={() => save("saved")}>
              <Icon name="check" /> Save card
            </Button>
          )}
        </div>
        </>
      )}
    </Screen>
  );
}

/** /workshop → designs; /workshop/new[?from=id] → new design; /workshop/:id → edit. */
export default function WorkshopPage() {
  const { designId } = useParams();
  const [params] = useSearchParams();
  const { registry, profile } = useProfile();
  const navigate = useNavigate();
  const location = useLocation();
  const fromId = params.get("from");
  const passed = location.state?.draft;

  const start = useMemo(() => {
    if (!designId) return null;
    if (designId === "new") {
      if (passed) return { card: passed, saved: false, mode: "advanced" };
      const source = fromId && registry.get(fromId);
      // A blank new card starts in Quick mode; a copy of an existing card starts in Advanced.
      return source ? { card: copyForEditing(source), saved: false, mode: "advanced" } : { card: newDraft(), saved: false, mode: "quick" };
    }
    const existing = profile.customCards.find((c) => c.id === designId);
    return existing ? { card: existing, saved: true, mode: "advanced" } : undefined;
    // Only when the route changes — not on every profile save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designId, fromId, location.key]);

  useEffect(() => {
    if (start === undefined) navigate("/workshop", { replace: true });
  }, [start, navigate]);

  if (!designId) return <DesignList />;
  if (!start) return null;
  // Keyed by card id: saving a new design (which moves the URL to its id) keeps the editor mounted.
  return <Editor key={start.card.id} initial={start.card} isSaved={start.saved} startMode={start.mode} />;
}
