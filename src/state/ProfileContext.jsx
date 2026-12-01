import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as progression from "../scripts/progression";

const STORAGE_KEY = "element-clash/profile";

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
    }),
    [commit]
  );

  const value = useMemo(
    () => ({ profile, level: progression.getLevel(profile), ...actions }),
    [profile, actions]
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside <ProfileProvider>");
  return context;
}
