import React, { useState } from "react";
import Icon from "../components/Icon";
import { Button, Chip, Modal } from "../components/ui";
import { BackArt, CoverArt } from "./art";
import { COSMETICS, COSMETIC_GROUPS, cosmeticProgress, deckBack, deckCover, isCosmeticUnlocked } from "./cosmetics";

/** A deck's cover (the deck box). `width` in px; the height follows (4:5). */
export function DeckCover({ deck, design, width = 72, className = "" }) {
  const look = design ?? deckCover(deck);
  return (
    <span className={`inline-block shrink-0 drop-shadow-[0_3px_0_rgba(11,27,69,.55)] ${className}`} style={{ width }} aria-hidden="true">
      <CoverArt design={look} className="block h-auto w-full" />
    </span>
  );
}

/** The deck as it sits on the table: its box, with a card back peeking out behind. */
export function DeckStack({ deck, width = 76, className = "" }) {
  const backWidth = Math.round(width * 0.62);
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: width + backWidth * 0.32, height: width * 1.25 }} aria-hidden="true">
      <span className="absolute right-0 top-1 rotate-[9deg] drop-shadow-[0_3px_0_rgba(11,27,69,.55)]" style={{ width: backWidth }}>
        <BackArt design={deckBack(deck)} className="block h-auto w-full" />
      </span>
      <DeckCover deck={deck} width={width} className="absolute left-0 top-0" />
    </span>
  );
}

/** One design in the picker: its art, name, and either its motto or how to unlock it. */
function LookTile({ design, kind, unlocked, progress, selected, onPick }) {
  const Art = kind === "back" ? BackArt : CoverArt;
  return (
    <button
      type="button"
      onClick={unlocked ? onPick : undefined}
      aria-pressed={selected}
      aria-disabled={!unlocked}
      title={unlocked ? design.tagline : design.unlock.text}
      className={`relative flex flex-col items-center gap-1.5 rounded-[1rem] border-[3px] border-outline p-2 text-center transition-[background-color,transform] ${
        selected
          ? "bg-[#1f86ff] shadow-[inset_0_-4px_0_#0b58c2,0_0_0_3px_#fac602]"
          : unlocked
          ? "bg-slate-950 hover:bg-slate-800 active:translate-y-px"
          : "cursor-not-allowed bg-slate-950/70"
      }`}
    >
      <span className={`relative block ${kind === "back" ? "w-[58px]" : "w-[70px]"} ${unlocked ? "" : "opacity-45 grayscale"}`}>
        <Art design={design} className="block h-auto w-full" />
      </span>
      {!unlocked && (
        <span className="absolute left-1/2 top-8 grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full border-2 border-outline bg-slate-900 text-white">
          <Icon name="lock" />
        </span>
      )}
      {selected && (
        <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full border-2 border-outline bg-amber-400 text-white shadow-[inset_0_-2px_0_#d48a00]">
          <Icon name="check" strokeWidth={3.5} />
        </span>
      )}
      <span className="font-display text-[0.8rem] leading-tight text-white">{design.name}</span>
      <span className={`text-[0.7rem] font-extrabold leading-snug ${unlocked ? "text-slate-300" : "text-amber-300"}`}>
        {unlocked ? design.tagline : design.unlock.text}
        {!unlocked && "need" in progress && (
          <span className="tabular block text-slate-300">
            {progress.have}/{progress.need}
          </span>
        )}
      </span>
    </button>
  );
}

/**
 * The deck's look: its card back and cover, with a button that opens the
 * picker. `onChange({ back?, cover? })` saves the choice on the deck.
 */
export function DeckLookPanel({ profile, deck, onChange }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("back");
  const [together, setTogether] = useState(deckBack(deck).id === deckCover(deck).id);
  const current = kind === "back" ? deckBack(deck).id : deckCover(deck).id;
  const unlockedCount = COSMETICS.filter((c) => isCosmeticUnlocked(profile, c.id)).length;

  function pick(id) {
    onChange(together ? { back: id, cover: id } : { [kind]: id });
  }

  return (
    <div>
      <span className="ec-label">Card back &amp; cover</span>
      <div className="mt-1 flex items-center gap-3">
        <DeckStack deck={deck} width={56} />
        <div className="min-w-0 flex-1 text-xs font-extrabold text-slate-300">
          <p className="truncate">
            Back: <span className="text-white">{deckBack(deck).name}</span>
          </p>
          <p className="truncate">
            Cover: <span className="text-white">{deckCover(deck).name}</span>
          </p>
          <Button size="sm" className="mt-1.5" onClick={() => setOpen(true)}>
            <Icon name="sparkle" /> Change
          </Button>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Deck look" wide>
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <Chip active={kind === "back"} onClick={() => setKind("back")}>
            Card back
          </Chip>
          <Chip active={kind === "cover"} onClick={() => setKind("cover")}>
            Deck cover
          </Chip>
        </div>
        <label className="mb-4 flex items-center justify-center gap-2 text-sm font-extrabold text-slate-200">
          <input type="checkbox" checked={together} onChange={(e) => setTogether(e.target.checked)} className="h-4 w-4 accent-amber-400" />
          Pick the back and cover together
        </label>
        <p className="mb-4 text-center text-xs font-extrabold text-slate-300">
          {unlockedCount}/{COSMETICS.length} designs unlocked. Win them in the story, against the legends, in the Rift and by levelling up.
        </p>
        {COSMETIC_GROUPS.map((group) => {
          const designs = COSMETICS.filter((c) => c.group === group.id);
          return (
            <section key={group.id} className="mb-4">
              <h3 className="ec-title mb-2 text-base">{group.label}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {designs.map((design) => (
                  <LookTile
                    key={design.id}
                    design={design}
                    kind={kind}
                    unlocked={isCosmeticUnlocked(profile, design.id)}
                    progress={cosmeticProgress(profile, design.id)}
                    selected={current === design.id}
                    onPick={() => pick(design.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
        <Button variant="primary" className="w-full" onClick={() => setOpen(false)}>
          Done
        </Button>
      </Modal>
    </div>
  );
}
