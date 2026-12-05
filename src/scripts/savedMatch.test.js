import GameEngine, { SNAPSHOT_VERSION } from "./GameEngine";
import { canAfford } from "./rules";
import { clearSavedMatch, loadSavedMatch, saveMatchPart } from "./savedMatch";

/** Plays a few rounds: the player plays what it can afford, the AI takes its turns. */
function playRounds(game, rounds) {
  for (let r = 0; r < rounds && !game.winner; r++) {
    for (let guard = 0; guard < 10 && game.turn === "player" && !game.winner; guard++) {
      const index = game.player.hand.findIndex((c) => canAfford(c, game.player));
      if (index < 0 || !game.playerPlay(index)) break;
    }
    if (!game.winner && game.turn === "player") game.playerEndTurn();
    if (!game.winner) game.aiPlay();
  }
}

describe("saving a duel in progress", () => {
  test("a snapshot survives JSON and resumes the exact same match", () => {
    const config = { opponent: "mara", arena: "caldera", stakes: true };
    const game = new GameEngine(config);
    playRounds(game, 3);
    expect(game.winner).toBeNull();

    const json = JSON.stringify(game.toSnapshot());
    const resumed = GameEngine.fromSnapshot(JSON.parse(json), config);
    expect(resumed.getState()).toEqual(game.getState());
    expect(resumed.player.foe).toBe(resumed.ai);
    expect(resumed.ai.foe).toBe(resumed.player);
    expect(resumed.player.ctx).toBe(resumed.ctx); // one shared context again
    expect(resumed.ai.ctx).toBe(resumed.ctx);
  });

  test("a resumed match plays on to the end, and can be rematched", () => {
    const config = { opponent: "brakk" };
    const game = new GameEngine(config);
    playRounds(game, 2);
    const resumed = GameEngine.fromSnapshot(JSON.parse(JSON.stringify(game.toSnapshot())), config);
    playRounds(resumed, 40);
    expect(resumed.winner).not.toBeNull();
    resumed.reset();
    expect(resumed.winner).toBeNull();
    expect(resumed.matchId).toBe(game.matchId + 1);
  });

  test("cards copied after a resume never reuse a uid already in play", () => {
    const config = { opponent: "pip" };
    const game = new GameEngine(config);
    const resumed = GameEngine.fromSnapshot(JSON.parse(JSON.stringify(game.toSnapshot())), config);
    const before = Math.max(...[...resumed.player.deck, ...resumed.player.hand, ...resumed.ai.deck, ...resumed.ai.hand].map((c) => c.uid));
    resumed.reset(); // a rematch copies fresh cards
    const fresh = [...resumed.player.deck, ...resumed.player.hand].map((c) => c.uid);
    expect(Math.min(...fresh)).toBeGreaterThan(before);
  });

  test("snapshots from another version are ignored", () => {
    const snapshot = new GameEngine().toSnapshot();
    expect(GameEngine.fromSnapshot({ ...snapshot, version: SNAPSHOT_VERSION + 1 })).toBeNull();
    expect(GameEngine.fromSnapshot(null)).toBeNull();
  });
});

describe("the saved-duel store", () => {
  beforeEach(() => clearSavedMatch());

  test("keeps one duel, resumed only by the same key", () => {
    saveMatchPart("story|deck1|ignis", "engine", { a: 1 });
    saveMatchPart("story|deck1|ignis", "recording", { b: 2 });
    expect(loadSavedMatch("story|deck1|ignis")).toMatchObject({ engine: { a: 1 }, recording: { b: 2 } });
    // Any other duel throws it away.
    expect(loadSavedMatch("journey|deck1|pip")).toBeNull();
    expect(loadSavedMatch("story|deck1|ignis")).toBeNull();
  });

  test("starting a different duel replaces the saved one", () => {
    saveMatchPart("a", "engine", { a: 1 });
    saveMatchPart("b", "engine", { b: 1 });
    expect(loadSavedMatch("b")).toMatchObject({ engine: { b: 1 } });
  });

  test("clearing with a key only clears that duel", () => {
    saveMatchPart("a", "engine", { a: 1 });
    clearSavedMatch("b");
    expect(loadSavedMatch("a")).not.toBeNull();
    clearSavedMatch("a");
    expect(loadSavedMatch("a")).toBeNull();
  });
});
