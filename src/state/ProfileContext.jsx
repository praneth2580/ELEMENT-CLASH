import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as progression from "../scripts/progression";
import * as cards from "../cards/progression/cardProgression";
import * as rift from "../scripts/rift";
import * as rewards from "../scripts/rewards";
import * as story from "../scripts/story";
import { sanitizeCard } from "../cards/core/migrate";
import { withCustom } from "../cards/core/registry";

// The keys keep the game's original name ("element-clash/…") on purpose: the
// game is now Elementide, but renaming them would lose every player's progress.
const STORAGE_KEY = "element-clash/profile";
// Everything the game saves in the browser lives under this prefix
// (profile, match logs, …), so "clear all data" can find it all.
const STORAGE_PREFIX = "element-clash/";

/** Removes every key the game has saved in this browser. */
function clearStoredData() {
  try {
    const storage = window.localStorage;
    const keys = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => storage.removeItem(key));
  } catch {
    // Storage unavailable: nothing was saved, so there is nothing to clear.
  }
}

function loadProfile() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return progression.sanitizeProfile(raw ? JSON.parse(raw) : null);
  } catch {
    return progression.createProfile();
  }
}

function saveProfile(profile) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable (private mode, quota). The game still works
    // for this session; progress just won't survive a reload.
  }
}

const ProfileContext = createContext(null);

/**
 * Holds the player's profile (collection, decks, shards, stats, settings),
 * persists it to localStorage and exposes actions that change it.
 */
export function ProfileProvider({ children, initialProfile }) {
  const [profile, setProfile] = useState(() => initialProfile ?? loadProfile());
  // Latest profile, so actions can compute results synchronously and return them.
  const latest = useRef(profile);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const commit = useCallback((next) => {
    latest.current = next;
    setProfile(next);
  }, []);

  const actions = useMemo(
    () => ({
      openPack() {
        const { profile: next, results } = progression.openPack(latest.current);
        commit(next);
        return results;
      },
      craftCard(id) {
        commit(progression.craftCard(latest.current, id));
      },
      createDeck(name, cards) {
        const { profile: next, deck } = progression.createDeck(latest.current, name, cards);
        commit(next);
        return deck;
      },
      saveDeck(deck) {
        commit(progression.saveDeck(latest.current, deck));
      },
      deleteDeck(deckId) {
        commit(progression.deleteDeck(latest.current, deckId));
      },
      setActiveDeck(deckId) {
        commit({ ...latest.current, activeDeckId: deckId });
      },
      setPlayerName(name) {
        const trimmed = String(name).slice(0, 24);
        commit({ ...latest.current, playerName: trimmed });
      },
      updateSettings(changes) {
        commit({ ...latest.current, settings: { ...latest.current.settings, ...changes } });
      },
      recordMatch(match) {
        const { profile: next, reward } = progression.recordMatch(latest.current, match);
        commit(next);
        return reward;
      },
      resetProgress() {
        commit(progression.createProfile());
      },

      // ---- the story ----
      advanceStory() {
        commit(story.advanceStory(latest.current));
      },
      chooseStory(optionId) {
        commit(story.chooseStory(latest.current, optionId));
      },
      /** Records a story duel (XP, shards, stats) and moves the story on after a win. Returns the reward. */
      recordStoryDuel({ result, opponent, rounds, deckName, forfeit = false }) {
        const { profile: next, reward } = progression.recordMatch(latest.current, { result, opponentId: opponent.id, opponent, rounds, deckName, forfeit });
        commit(story.afterStoryDuel(next, forfeit ? "loss" : result));
        return reward;
      },

      // ---- the Rift (endless runs) ----
      startRiftRun(deckId) {
        commit(rift.startRun(latest.current, deckId));
      },
      /** Records the current Rift duel; returns the reward summary for the results screen. */
      recordRiftDuel(result) {
        const { profile: next, reward } = rift.recordRiftDuel(latest.current, result);
        commit(next);
        return reward;
      },
      chooseRiftBoon(boonId) {
        commit(rift.chooseBoon(latest.current, boonId));
      },
      abandonRiftRun() {
        const { profile: next, summary } = rift.abandonRun(latest.current);
        commit(next);
        return summary;
      },

      // ---- reward track ----
      claimChest() {
        const { profile: next, chest } = rewards.claimChest(latest.current);
        commit(next);
        return chest;
      },
      setTitle(title) {
        commit(rewards.setTitle(latest.current, title));
      },
      /** Deletes everything saved (profile, custom cards, settings, match logs) and starts fresh. */
      clearAllData() {
        clearStoredData();
        commit(progression.createProfile());
      },

      // ---- card system ----
      recordCardUsage(playedIds, result) {
        commit(cards.recordCardUsage(latest.current, playedIds, result));
      },
      levelUpCard(def) {
        commit(cards.levelUp(latest.current, def));
      },
      upgradeCard(def, key) {
        commit(cards.applyUpgrade(latest.current, def, key));
      },
      resetCardUpgrades(def) {
        commit(cards.resetUpgrades(latest.current, def));
      },
      evolveCard(def) {
        commit(cards.evolve(latest.current, def));
      },
      addCardStar(def) {
        commit(cards.addStar(latest.current, def));
      },
      toggleFavourite(id) {
        commit(cards.toggleFavourite(latest.current, id));
      },
      salvageCopy(def) {
        commit(cards.salvageCopy(latest.current, def));
      },
      fuseCards(a, b) {
        const { profile: next, card } = cards.fuseCards(latest.current, a, b);
        commit(next);
        return card;
      },
      /** Saves (creates or replaces) a workshop design. Always re-sanitised. */
      saveCustomCard(design, status = "saved") {
        const now = new Date().toISOString();
        const existing = latest.current.customCards.find((c) => c.id === design.id);
        if (!existing && latest.current.customCards.length >= progression.MAX_CUSTOM_CARDS) {
          throw new Error(`You can keep up to ${progression.MAX_CUSTOM_CARDS} designs.`);
        }
        const { card } = sanitizeCard(
          { ...design, meta: { ...(existing?.meta ?? {}), ...(design.meta ?? {}), status, createdAt: existing?.meta?.createdAt ?? now, updatedAt: now } },
          { origin: existing?.origin === "fusion" ? "fusion" : "custom" }
        );
        if (!card.id.startsWith("custom-")) throw new Error("Invalid design id");
        const customCards = existing
          ? latest.current.customCards.map((c) => (c.id === card.id ? card : c))
          : [...latest.current.customCards, card];
        commit({ ...latest.current, customCards });
        return card;
      },
      deleteCustomCard(id) {
        const { [id]: _removed, ...collection } = latest.current.collection;
        const { [id]: _progress, ...cardProgress } = latest.current.cardProgress;
        commit({
          ...latest.current,
          collection,
          cardProgress,
          customCards: latest.current.customCards.filter((c) => c.id !== id),
          favourites: latest.current.favourites.filter((f) => f !== id),
        });
      },
    }),
    [commit]
  );

  const registry = useMemo(() => withCustom(profile.customCards), [profile.customCards]);
  const value = useMemo(
    () => ({ profile, level: progression.getLevel(profile), registry, ...actions }),
    [profile, registry, actions]
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside <ProfileProvider>");
  return context;
}
