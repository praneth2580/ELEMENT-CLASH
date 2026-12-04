import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { Button, LockedNotice, Modal, Screen } from "../components/ui";
import { deckSummary, validateDeck } from "../scripts/deckRules";
import { deckSlots, isUnlocked } from "../scripts/journey";
import { canCreateDeck } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";
import { DeckElements } from "./MatchSetup";
import Tip from "../components/Tip";

export default function DeckList() {
  const { profile, level, createDeck, deleteDeck } = useProfile();
  const navigate = useNavigate();
  const [toDelete, setToDelete] = useState(null);
  const canBuild = isUnlocked("deckBuilder", level);
  const slots = deckSlots(level);
  const full = !canCreateDeck(profile);

  if (!canBuild) {
    return (
      <Screen title="Decks">
        <LockedNotice feature="deckBuilder" />
        <p className="mt-6 text-center text-sm text-slate-400">
          Until then, duel with your starter decks: {profile.decks.map((d) => d.name).join(" and ")}.
        </p>
      </Screen>
    );
  }

  function newDeck(name, cards) {
    const deck = createDeck(name, cards);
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
        Mix cheap and pricey cards, and add a few units or traps: your Ascension meter is charged only by cards of the element it's attuned to (and only they can ascend), so a deck that leans on one element ascends more often. Not sure where to start? Open a deck and use auto-fill.
      </Tip>
      <p className="mb-4 text-xs text-slate-400 sm:text-sm">
        A deck has exactly 20 cards with at least 6 Attacks. You can include up to 3 copies of Common and
        Uncommon cards, 2 of Rare and Epic, and 1 of each Legendary — as long as you own them.{" "}
        <span className={full ? "text-amber-300" : ""}>
          Deck slots: {profile.decks.length}/{slots}
          {full && " — level up for more slots."}
        </span>
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {profile.decks.map((deck) => {
          const { valid, errors } = validateDeck(deck.cards, profile.collection);
          const { types, avgCost } = deckSummary(deck.cards);
          return (
            <article
              key={deck.id}
              className="ec-panel flex flex-col p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">
                  {deck.name}
                  {deck.id === profile.activeDeckId && (
                    <span className="ml-2 text-xs text-amber-300" title="Last deck you played">
                      <Icon name="star" filled />
                    </span>
                  )}
                </h2>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    valid ? "bg-emerald-900/70 text-emerald-200" : "bg-rose-900/70 text-rose-200"
                  }`}
                >
                  {valid ? "Ready" : "Incomplete"}
                </span>
              </div>
              <div className="mt-2">
                <DeckElements cards={deck.cards} />
              </div>
              <p className="mt-1 text-sm text-slate-400">
                <Icon name="sword" /> {types.Attack} · <Icon name="shield" /> {types.Defend} · <Icon name="heart" /> {types.Heal} ·{" "}
                <Icon name="aura" /> avg {avgCost.toFixed(1)}
              </p>
              {!valid && <p className="mt-1 text-xs text-rose-300">{errors[0]}</p>}
              <div className="mt-auto grid grid-cols-2 gap-2 pt-4 sm:flex sm:flex-wrap">
                <Link
                  to={`/decks/${deck.id}`}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-slate-700 px-3 py-2 text-sm font-semibold hover:bg-slate-600 active:scale-[0.97] sm:min-h-0 sm:py-1.5"
                >
                  Edit
                </Link>
                <Button size="sm" disabled={full} onClick={() => newDeck(`${deck.name} copy`.slice(0, 40), [...deck.cards])}>
                  Duplicate
                </Button>
                <Link
                  to={`/analysis?deck=${deck.id}`}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-300 hover:border-amber-500/60 sm:min-h-0 sm:py-1.5"
                >
                  Analyse
                </Link>
                <Button size="sm" variant="ghost" onClick={() => setToDelete(deck)}>
                  Delete
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {profile.decks.length === 0 && (
        <p className="mt-8 text-center text-slate-400">No decks yet — create one to start playing.</p>
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete deck?">
        <p className="mb-4 text-center text-slate-300">
          “{toDelete?.name}” will be deleted. Your cards stay in your collection.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setToDelete(null)}>Cancel</Button>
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
