// The kinds of duel the battle screen can host. Each mode says how a duel is
// set up from the route state, what the engine needs, how the result is
// recorded and which results screen follows. The battle screen itself is the
// same for all of them.
//
//   journey  — a free duel against a rival or road foe   ({ deckId, opponentId })
//   rift     — the current Rift run's next duel           ({ mode: "rift" })
//   story    — the current story beat's duel              ({ mode: "story", deckId })
//   practice — a tutorial duel against Pip; nothing kept  ({ mode: "practice", deckId?, returnTo? })
// Any mode can add { tutorial: true } to show the coach (a new player gets it anyway).

import { pickArena } from "../../scripts/arenas";
import { validateDeck } from "../../scripts/deckRules";
import { getOpponent } from "../../scripts/opponents";
import { isDeckPlayable, unlockedOpponents } from "../../scripts/progression";
import { riftFoe } from "../../scripts/rift";
import { currentDuel } from "../../scripts/story";
import { boonTraits } from "../../scripts/traits";
import JourneyResults from "./results/JourneyResults";
import PracticeResults from "./results/PracticeResults";
import RiftResults from "./results/RiftResults";
import StoryResults from "./results/StoryResults";

export const BATTLE_MODES = {
  journey: {
    fallback: "/play",
    resolve(profile, setup) {
      const opponent = setup.opponentId ? getOpponent(setup.opponentId) : null;
      return { deckId: setup.deckId, opponent, available: Boolean(opponent) && unlockedOpponents(profile).some((o) => o.id === opponent.id) };
    },
    // A random battlefield, and either side may Clash to raise the stakes.
    engine: () => ({ arena: pickArena(), stakes: true }),
    record: (actions, { result, forfeit, snapshot, opponent, deck }) =>
      actions.recordMatch({ result, opponentId: opponent.id, rounds: snapshot.round, deckName: deck.name, forfeit, stakes: forfeit ? 1 : snapshot.stakes }),
    keepsProgress: true,
    forfeitNote: "Forfeiting counts as a loss and earns nothing.",
    Results: JourneyResults,
  },

  rift: {
    fallback: "/rift",
    resolve(profile) {
      const run = profile.rift?.current;
      return { context: run, deckId: run?.deckId, opponent: run ? riftFoe(run.seed, run.depth) : null, available: Boolean(run) && !run.offer };
    },
    // Boons, and the HP carried over from the last duel.
    // Each depth has its own battlefield (the same if the duel is replayed).
    engine: (run) => ({ playerTraits: boonTraits(run.boons), playerHP: run.hp, arena: pickArena(run.seed * 7919 + run.depth * 104729) }),
    record: (actions, { result, forfeit, snapshot }) => actions.recordRiftDuel({ result, hpLeft: snapshot.player.HP, forfeit }),
    keepsProgress: true,
    forfeitNote: "Forfeiting ends your Rift run (you still get the depth bonus).",
    Results: RiftResults,
  },

  story: {
    fallback: "/story",
    resolve(profile, setup) {
      const duel = currentDuel(profile.story);
      return { context: duel, deckId: setup.deckId, opponent: duel?.opponent ?? null, available: Boolean(duel) };
    },
    // Allies who fight beside you.
    engine: (duel) => ({ playerTraits: duel.traits, arena: duel.arena ?? pickArena() }),
    record: (actions, { result, forfeit, snapshot, opponent, deck }) =>
      actions.recordStoryDuel({ result, opponent, rounds: snapshot.round, deckName: deck.name, forfeit }),
    keepsProgress: true,
    forfeitNote: "Forfeiting counts as a loss — the story waits for you to try again.",
    Results: StoryResults,
  },

  practice: {
    fallback: "/how-to-play",
    resolve(profile, setup) {
      const deck = profile.decks.find((d) => d.id === setup.deckId && isDeckPlayable(profile, d)) ?? profile.decks.find((d) => isDeckPlayable(profile, d));
      return { context: { returnTo: setup.returnTo }, deckId: deck?.id, opponent: getOpponent("pip"), available: true };
    },
    engine: () => ({}), // plain ground: nothing to learn but the basics
    record: () => null,
    keepsProgress: false,
    forfeitNote: "This is practice: nothing is recorded.",
    Results: PracticeResults,
  },
};

/**
 * Everything the battle screen needs from the route state: the mode, deck,
 * opponent, mode context (Rift run, story beat…) and whether it can start.
 */
export function resolveBattle(profile, setup) {
  const modeId = BATTLE_MODES[setup?.mode] ? setup.mode : "journey";
  const mode = BATTLE_MODES[modeId];
  const r = mode.resolve(profile, setup ?? {});
  const deck = profile.decks.find((d) => d.id === r.deckId) ?? null;
  const startable = Boolean(deck && r.opponent && r.available) && validateDeck(deck.cards, profile.collection).valid;
  // The coach shows when asked for, and in a new player's first duel (outside the Rift).
  const tutorial = Boolean(setup?.tutorial) || (!profile.settings?.tutorialDone && modeId !== "rift");
  return { modeId, mode, deck, opponent: r.opponent, context: r.context ?? null, startable, tutorial };
}
