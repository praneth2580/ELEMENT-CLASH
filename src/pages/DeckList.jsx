import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { DeckStack } from "../cosmetics/DeckLook";
import { deckBack, deckCover, sanitizeDeckLook } from "../cosmetics/cosmetics";
import { Button, buttonClass, LockedNotice, Modal, Screen } from "../components/ui";
import { deckSummary, validateDeck } from "../scripts/deckRules";
import { deckSlots, isUnlocked } from "../scripts/journey";
import { canCreateDeck } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";
import { DeckElements } from "./MatchSetup";
import Tip from "../components/Tip";

export default function DeckList() {
  const { profile, level, createDeck, deleteDeck, saveDeck } = useProfile();
  const navigate = useNavigate();
  const [toDelete, setToDelete] = useState(null);
  const canBuild = isUnlocked("deckBuilder", level);
  const slots = deckSlots(level);
  const full = !canCreateDeck(profile);

  if (!canBuild) {
    return (
      <Screen title="Decks">
        <LockedNotice feature="deckBuilder" />
        <p className="mt-6 text-center text-sm font-extrabold text-white">
          Until then, duel with your starter decks: {profile.decks.map((d) => d.name).join(" and ")}.
        </p>
      </Screen>
    );
  }

  function newDeck(name, cards, look = {}) {
    const deck = createDeck(name, cards);
    if (look.back || look.cover) saveDeck({ ...deck, ...look });
    navigate(`/decks/${deck.id}`);
  }

  return (
    <Screen
      title="Decks"
      actions={
        <Button variant="primary" size="sm" disabled={full} onClick={() => newDeck("New deck", [])} aria-label="New deck">
          +<span className="hidden wide:inline"> New deck</span>
        </Button>
      }
    >
      <Tip id="decks" title="Building a deck" className="mb-4">
        Mix cheap and pricey cards, and add a few units or traps: every card you play charges your Ascension meter, and an Ascendant card gets its element's bonus, so pick the elements whose bonus suits your plan. Not sure where to start? Open a deck and use auto-fill.
      </Tip>
      <p className="ec-panel mb-4 px-4 py-3 text-xs text-slate-200 sm:text-sm">
        A deck has exactly 20 cards with at least 6 Attacks. You can include up to 3 copies of Common and
        Uncommon cards, 2 of Rare and Epic, and 1 of each Legendary — as long as you own them.{" "}
        <span className={`font-black ${full ? "text-rose-400" : "text-amber-400"}`}>
          Deck slots: {profile.decks.length}/{slots}
          {full && " — level up for more slots."}
        </span>
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {profile.decks.map((deck) => {
          const { valid, errors } = validateDeck(deck.cards, profile.collection);
          const { types, avgCost } = deckSummary(deck.cards);
          return (
            <article key={deck.id} className={`ec-panel flex flex-col p-4 ${deck.id === profile.activeDeckId ? "ec-panel-gold" : ""}`}>
              <div className="flex items-start gap-3">
                {/* the deck itself: its box, with its card back peeking out */}
                <Link to={`/decks/${deck.id}`} title={`${deckCover(deck).name} cover, ${deckBack(deck).name} back`} className="shrink-0">
                  <DeckStack deck={deck} width={72} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`shrink-0 rounded-full border-2 border-outline px-2.5 py-px font-display text-xs uppercase tracking-wide text-white ${
                        valid ? "bg-emerald-500 shadow-[inset_0_-2px_0_#2f9a06]" : "bg-rose-500 shadow-[inset_0_-2px_0_#b01e2c]"
                      }`}
                    >
                      {valid ? "Ready" : "Incomplete"}
                    </span>
                    {deck.id === profile.activeDeckId && (
                      <span className="text-lg text-amber-400 drop-shadow-[0_2px_0_#0b1b45]" title="Last deck you played">
                        <Icon name="star" filled />
                      </span>
                    )}
                  </div>
                  <h2 className="ec-title mt-1.5 break-words text-xl">{deck.name}</h2>
                  <div className="mt-1.5">
                    <DeckElements cards={deck.cards} />
                  </div>
                </div>
              </div>
              <p className="tabular mt-3 flex flex-wrap gap-1.5 text-sm font-extrabold text-slate-100">
                <span className="ec-tag !border-[3px] !text-sm">
                  <Icon name="sword" className="text-rose-400" /> {types.Attack}
                </span>
                <span className="ec-tag !border-[3px] !text-sm">
                  <Icon name="shield" className="text-sky-400" /> {types.Defend}
                </span>
                <span className="ec-tag !border-[3px] !text-sm">
                  <Icon name="heart" className="text-emerald-400" /> {types.Heal}
                </span>
                <span className="ec-tag !border-[3px] !text-sm">
                  <Icon name="aura" className="text-amber-400" /> avg {avgCost.toFixed(1)}
                </span>
              </p>
              {!valid && <p className="mt-2 text-xs font-extrabold text-rose-400">{errors[0]}</p>}
              <div className="mt-auto grid grid-cols-2 gap-2 pt-4 sm:flex sm:flex-wrap">
                <Link to={`/decks/${deck.id}`} className={buttonClass("primary", "sm")}>
                  Edit
                </Link>
                <Button size="sm" disabled={full} onClick={() => newDeck(`${deck.name} copy`.slice(0, 40), [...deck.cards], sanitizeDeckLook(deck))}>
                  Duplicate
                </Button>
                <Link to={`/analysis?deck=${deck.id}`} className={buttonClass("success", "sm")}>
                  Analyse
                </Link>
                <Button size="sm" variant="neutral" onClick={() => setToDelete(deck)}>
                  Delete
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {profile.decks.length === 0 && (
        <p className="ec-title mt-8 text-center text-lg">No decks yet — create one to start playing.</p>
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete deck?">
        <p className="mb-4 text-center text-slate-300">
          “{toDelete?.name}” will be deleted. Your cards stay in your collection.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="neutral" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              deleteDeck(toDelete.id);
              setToDelete(null);
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </Screen>
  );
}
