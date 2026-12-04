import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./App";
import { ProfileProvider } from "./state/ProfileContext";
import { xpForLevel } from "./scripts/journey";
import { PACK_COST, STARTING_SHARDS, createProfile } from "./scripts/progression";

function renderApp(path = "/", profile = createProfile()) {
  return render(
    <ProfileProvider initialProfile={profile}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ProfileProvider>
  );
}

const atLevel = (level) => ({ ...createProfile(), xp: xpForLevel(level) });
// A profile that has met Pip in the story (so he can be challenged in free Duel),
// and so has already had the battle tutorial.
const metPip = (base = createProfile()) => ({
  ...base,
  story: { ...base.story, met: ["pip"] },
  settings: { ...base.settings, tutorialDone: true },
});
const saved = () => JSON.parse(window.localStorage.getItem("element-clash/profile"));

beforeEach(() => {
  window.localStorage.clear();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

// The AI takes its turn in small steps (thinks, picks a card up, plays it), each
// after a pause; let it play until it's your turn again.
const letAiPlay = () => {
  for (let i = 0; i < 40 && !screen.queryByText(/your turn ·/i); i++) act(() => jest.advanceTimersByTime(1500));
};

// A free duel opens with your opening hand: keep it.
const keepHand = () => fireEvent.click(screen.getByRole("button", { name: /^keep$/i }));
const aura = () => Number(screen.getByText(/your turn · \d+ aura/i).textContent.match(/(\d+) aura/)[1]);

test("story: begin from the main menu, read the opening, fight Pip; a loss lets you try again", () => {
  renderApp("/", { ...createProfile(), playerName: "Ash" });
  expect(screen.getByRole("heading", { name: /element clash/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("link", { name: /begin the story/i }));
  expect(screen.getByRole("heading", { name: /^sparks$/i })).toBeInTheDocument();

  // The opening plays as a comic: panel by panel ({name} is the player's name).
  expect(screen.getByText(/four winds tore the world apart/i)).toBeInTheDocument();
  for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
  expect(screen.getByText(/^Ash\. Your trial/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^skip$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^continue/i }));

  // The duel beat: Pip, met in the story, is now open in free Duel too.
  expect(saved().story.met).toEqual(["pip"]);
  fireEvent.click(screen.getByRole("button", { name: /^fight$/i }));
  expect(screen.getAllByRole("button", { name: /^play /i }).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: /^menu$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^forfeit match/i }));
  const results = screen.getByRole("dialog", { name: /defeat/i });
  expect(within(results).getByText(/you should go again/i)).toBeInTheDocument(); // the script's own loss line
  expect(within(results).getByRole("button", { name: /try again/i })).toBeInTheDocument();
  expect(saved().story.chapter).toBe(0); // the story waits for a win
  fireEvent.click(within(results).getByRole("button", { name: /back to the story/i }));
  expect(screen.getByRole("button", { name: /^fight$/i })).toBeInTheDocument();
});

test("free duel with Pip: you and Pip take turns, Pip talks, and a forfeit is recorded", () => {
  renderApp("/play?opponent=pip", metPip());
  expect(screen.getByRole("heading", { name: "Pip Emberwick" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /start duel/i }));

  // Pip introduces himself. First, your opening hand: send cards back or keep it.
  expect(screen.getByRole("status")).toHaveTextContent(/./);
  expect(screen.getByText(/choose your opening hand/i)).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /^redraw /i })).toHaveLength(5);
  keepHand();
  const hand = screen.getAllByRole("button", { name: /^play /i });
  expect(hand).toHaveLength(5);

  // Free duels are fought on a random battlefield; two of them change these numbers.
  const nexus = Boolean(screen.queryAllByText(/ley nexus/i).length); // +1 aura a turn, up to 8
  const grotto = Boolean(screen.queryAllByText(/tidepool grotto/i).length); // an extra card a turn
  const gain = nexus ? 4 : 3;

  // Playing a card spends aura but keeps the turn; you end it yourself.
  expect(aura()).toBe(gain);
  const draws = (button) => /tempest rally/i.test(button.getAttribute("aria-label")); // plays, then draws a card
  fireEvent.click(hand[0]);
  const left = aura();
  expect(left).toBeLessThan(gain);
  expect(screen.getAllByRole("button", { name: /^play /i })).toHaveLength(draws(hand[0]) ? 5 : 4);
  fireEvent.click(screen.getByRole("button", { name: /end turn/i }));
  expect(screen.getAllByText(/pip's turn/i).length).toBeGreaterThan(0);

  // Pip takes his turn, then round 2 starts with yours.
  letAiPlay();
  expect(screen.getAllByText(/^round 2$/i).length).toBeGreaterThan(0);
  expect(aura()).toBe(left + gain); // unspent aura carries over
  const held = grotto ? 6 : 5; // back up to 5 cards
  expect(screen.getAllByRole("button", { name: /^play /i })).toHaveLength(held);

  // Keyboard shortcuts: 1 plays a card, E ends the turn. Pip replies, then
  // round 3 is yours again (aura is capped at 6, or 8 on the Ley Nexus).
  const first = screen.getAllByRole("button", { name: /^play /i })[0];
  fireEvent.keyDown(window, { key: "1" });
  expect(screen.getAllByRole("button", { name: /^play /i })).toHaveLength(draws(first) ? held : held - 1);
  fireEvent.keyDown(window, { key: "e" });
  expect(screen.getAllByText(/pip's turn/i).length).toBeGreaterThan(0);
  letAiPlay();
  expect(screen.getAllByText(/^round 3$/i).length).toBeGreaterThan(0);
  expect(aura()).toBeLessThanOrEqual(nexus ? 8 : 6);
  fireEvent.keyDown(window, { key: "e" });
  expect(screen.getAllByText(/pip's turn/i).length).toBeGreaterThan(0);

  // Forfeit through the pause menu (it works on Pip's turn too) records a loss with no rewards.
  fireEvent.click(screen.getByRole("button", { name: /^menu$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^forfeit match/i }));
  const results = screen.getByRole("dialog", { name: /defeat/i });
  expect(within(results).getByText(/forfeited/i)).toBeInTheDocument();
  expect(saved().stats).toMatchObject({ played: 1, losses: 1 });
  expect(saved().xp).toBe(0);

  // The duel was logged, and the results link to it.
  const logs = JSON.parse(window.localStorage.getItem("element-clash/match-logs"));
  expect(logs).toHaveLength(1);
  expect(logs[0]).toMatchObject({ opponentId: "pip", result: "loss", forfeit: true });
  expect(logs[0].timeline[logs[0].timeline.length - 1].playerHP).toBeGreaterThan(0); // the forfeit isn't "damage"
  expect(within(results).getByRole("button", { name: /view match log/i })).toBeInTheDocument();
});

test("tutorial: replayed from Settings, it coaches a practice duel step by step and records nothing", () => {
  renderApp("/settings", { ...createProfile(), settings: { ...createProfile().settings, tutorialDone: true } });
  fireEvent.click(screen.getByRole("button", { name: /replay the tutorial/i }));
  const coach = () => screen.getByRole("dialog", { name: /tutorial/i });

  // Explanations wait for "Next" (and Pip waits with them).
  expect(within(coach()).getByText(/^win the duel$/i)).toBeInTheDocument();
  fireEvent.click(within(coach()).getByRole("button", { name: /^next$/i }));
  expect(within(coach()).getByText(/^cards cost aura$/i)).toBeInTheDocument();
  fireEvent.click(within(coach()).getByRole("button", { name: /^next$/i }));

  // Steps that ask you to act wait for you to do it.
  expect(within(coach()).getByText(/^play a card$/i)).toBeInTheDocument();
  expect(within(coach()).queryByRole("button", { name: /^next$/i })).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: /^play /i })[0]);
  expect(within(coach()).getByText(/^charge your ascension$/i)).toBeInTheDocument();
  fireEvent.click(within(coach()).getByRole("button", { name: /^next$/i }));
  expect(within(coach()).getByText(/^end your turn$/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /end turn/i }));
  expect(within(coach()).getByText(/^their move$/i)).toBeInTheDocument();
  letAiPlay();
  expect(within(coach()).getByText(/^round by round$/i)).toBeInTheDocument();
  fireEvent.click(within(coach()).getByRole("button", { name: /^next$/i }));
  fireEvent.click(within(coach()).getByRole("button", { name: /let's go/i }));
  expect(screen.queryByRole("dialog", { name: /tutorial/i })).toBeNull();

  // Practice keeps nothing; "Done" goes back to where you came from.
  fireEvent.click(screen.getByRole("button", { name: /^menu$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^forfeit match/i }));
  fireEvent.click(within(screen.getByRole("dialog", { name: /defeat/i })).getByRole("button", { name: /^done$/i }));
  expect(screen.getByRole("heading", { name: /settings/i })).toBeInTheDocument();
  expect(saved().stats.played).toBe(0);
  expect(window.localStorage.getItem("element-clash/match-logs")).toBeNull();
});

test("tutorial: a new player's first duel is coached until they skip it", () => {
  renderApp("/play?opponent=pip", { ...createProfile(), story: { ...createProfile().story, met: ["pip"] } });
  fireEvent.click(screen.getByRole("button", { name: /start duel/i }));
  expect(screen.getByRole("dialog", { name: /tutorial/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /skip tutorial/i }));
  expect(screen.queryByRole("dialog", { name: /tutorial/i })).toBeNull();
  expect(saved().settings.tutorialDone).toBe(true);
});

test("settings: sound can be muted and the volumes are saved", () => {
  renderApp("/settings");
  fireEvent.change(screen.getByRole("slider", { name: /music volume/i }), { target: { value: "20" } });
  fireEvent.click(screen.getByRole("button", { name: /muted/i }));
  expect(saved().settings).toMatchObject({ musicVolume: 0.2, muted: true });
  expect(screen.getByRole("slider", { name: /effects volume/i })).toBeDisabled();
});

test("ending the turn without playing keeps the hand; the log viewer shows the duel", () => {
  const { unmount } = renderApp("/play?opponent=pip", metPip());
  fireEvent.click(screen.getByRole("button", { name: /start duel/i }));
  keepHand();
  const before = screen.getAllByRole("button", { name: /^play /i }).map((b) => b.getAttribute("aria-label"));
  fireEvent.click(screen.getByRole("button", { name: /end turn/i }));
  expect(screen.getAllByText(/pip's turn/i).length).toBeGreaterThan(0);
  // Same hand (plus one card on the Tidepool Grotto, where everyone draws an extra card at the end of a turn).
  const after = screen.getAllByRole("button", { name: /^play /i }).map((b) => b.getAttribute("aria-label"));
  const grotto = screen.queryAllByText(/tidepool grotto/i).length > 0;
  expect(after.slice(0, before.length)).toEqual(before);
  expect(after).toHaveLength(before.length + (grotto ? 1 : 0));
  act(() => jest.advanceTimersByTime(1500));
  fireEvent.click(screen.getByRole("button", { name: /menu/i }));
  fireEvent.click(screen.getByRole("button", { name: /^forfeit match/i }));
  unmount();

  renderApp("/logs");
  expect(screen.getAllByText("Pip Emberwick").length).toBeGreaterThan(0);
  expect(screen.getByText(/health over the duel/i)).toBeInTheDocument();
  expect(screen.getAllByText(/passes/i).length).toBeGreaterThan(0);
});

test("settings: clear all data deletes the profile and match logs, then starts fresh", () => {
  window.localStorage.setItem("element-clash/match-logs", JSON.stringify([{ id: "log-1" }]));
  window.localStorage.setItem("unrelated-site-key", "keep me");
  renderApp("/settings", { ...atLevel(5), playerName: "Veteran" });
  expect(saved().playerName).toBe("Veteran");

  fireEvent.click(screen.getByRole("button", { name: /^clear all data$/i }));
  const dialog = screen.getByRole("dialog", { name: /clear all data/i });
  fireEvent.click(within(dialog).getByRole("button", { name: /cancel/i }));
  expect(saved().playerName).toBe("Veteran");

  fireEvent.click(screen.getByRole("button", { name: /^clear all data$/i }));
  fireEvent.click(screen.getByRole("button", { name: /clear everything/i }));
  expect(window.localStorage.getItem("element-clash/match-logs")).toBeNull();
  expect(window.localStorage.getItem("unrelated-site-key")).toBe("keep me");
  expect(saved()).toMatchObject({ xp: 0, playerName: createProfile().playerName });
  expect(screen.getByRole("link", { name: /begin the story/i })).toBeInTheDocument(); // back at the main menu, a fresh start
});

test("the Rift: start a run, fight the first foe, forfeit, and the run ends with a summary", () => {
  renderApp("/rift", atLevel(5));
  expect(screen.getByText(/into the rift/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /begin a run/i }));
  expect(screen.getByText(/^depth 1$/i)).toBeInTheDocument();
  expect(saved().rift.current.depth).toBe(1);

  fireEvent.click(screen.getByRole("button", { name: /^fight$/i }));
  keepHand();
  expect(screen.getAllByRole("button", { name: /^play /i }).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: /^menu$/i }));
  expect(screen.getByText(/ends your rift run/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^forfeit match/i }));
  expect(screen.getAllByText(/run over/i).length).toBeGreaterThan(0);
  expect(saved().rift.current).toBeNull();
  expect(saved().rift.runs).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: /back to the rift/i }));
  expect(screen.getByRole("button", { name: /begin a run/i })).toBeInTheDocument();
});

test("rewards: Essence fills chests that can be opened, and titles can be worn", () => {
  const profile = { ...createProfile(), track: { essence: 1200, chestsClaimed: 0, titles: [], activeTitle: null } };
  renderApp("/rewards", profile);
  expect(screen.getByText("1,200")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /open chest 1 \(6 ready\)/i }));
  expect(screen.getByRole("dialog", { name: /chest 1 · bronze/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /nice/i }));
  for (let i = 0; i < 5; i++) {
    fireEvent.click(screen.getByRole("button", { name: /open chest/i }));
    fireEvent.click(screen.getByRole("button", { name: /nice/i }));
  }
  expect(saved().track.chestsClaimed).toBe(6); // 1,200 Essence = 6 chests
  fireEvent.click(screen.getByRole("button", { name: "Ember-Walker" }));
  expect(saved().track.activeTitle).toBe("Ember-Walker");
});

test("card analysis describes a deck", () => {
  renderApp("/analysis");
  expect(screen.getByText(/aura cost curve/i)).toBeInTheDocument();
  expect(screen.getByText(/power per aura cost/i)).toBeInTheDocument();
  expect(screen.getAllByText("20").length).toBeGreaterThan(0); // 20-card starter deck
});

test("the battle route needs a setup; unmet rivals and far road foes can't be picked", () => {
  renderApp("/battle", metPip());
  expect(screen.getByText(/choose your duel/i)).toBeInTheDocument();
  expect(screen.queryByText("Mara Tidecaller")).toBeNull(); // not met yet
  const locked = screen.getAllByRole("button", { name: /unlocks at level 3/i })[0];
  expect(locked).toBeDisabled();
});

test("free duel points a brand-new player to the story", () => {
  renderApp("/play");
  expect(screen.getByText(/haven't met any rivals yet/i)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /begin the story/i })).toBeInTheDocument();
});

test("journey shows the timeline with locked and reached levels", () => {
  renderApp("/journey", atLevel(4));
  expect(screen.getByText(/you are here/i)).toBeInTheDocument();
  expect(screen.getAllByText(/the rift/i).length).toBeGreaterThan(0); // level 4 unlock
  expect(screen.getAllByText("???").length).toBeGreaterThan(0); // future road foes stay hidden
});

test("deck builder is locked at level 1", () => {
  renderApp("/decks");
  expect(screen.getByText(/deck builder unlocks at level 2/i)).toBeInTheDocument();
});

test("deck builder: create a deck, auto-fill it, and it becomes playable", () => {
  renderApp("/decks", atLevel(2));
  fireEvent.click(screen.getByRole("button", { name: /new deck/i }));
  expect(screen.getByText("0/20 cards")).toBeInTheDocument();

  fireEvent.click(screen.getAllByRole("button", { name: /^add /i })[0]);
  expect(screen.getByText("1/20 cards")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /auto-fill/i }));
  expect(screen.getByText("20/20 cards")).toBeInTheDocument();
  expect(screen.getByText(/ready to play/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("link", { name: /decks/i }));
  expect(screen.getAllByText("Ready")).toHaveLength(3);
});

test("collection: packs are locked early, then opening one spends shards", () => {
  const { unmount } = renderApp("/collection");
  expect(screen.queryByRole("button", { name: /open pack/i })).not.toBeInTheDocument();
  unmount();

  renderApp("/collection", atLevel(3));
  fireEvent.click(screen.getByRole("button", { name: /open pack/i }));
  const dialog = screen.getByRole("dialog", { name: /pack opened/i });
  expect(within(dialog).getAllByText(/new card|copy|max copies/i)).toHaveLength(3);
  fireEvent.click(within(dialog).getByRole("button", { name: /done/i }));
  expect(saved().shards).toBeLessThanOrEqual(STARTING_SHARDS - PACK_COST + 300);
  expect(saved().shards).not.toBe(STARTING_SHARDS);
});

test("workshop quick mode: a few choices generate a valid card that can be saved", () => {
  renderApp("/workshop");
  fireEvent.click(screen.getAllByRole("button", { name: /new card/i })[0]);
  expect(screen.getByRole("tab", { name: /quick/i })).toHaveAttribute("aria-selected", "true");

  fireEvent.click(screen.getByRole("button", { name: /^character$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^earth$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^defense/i }));
  fireEvent.click(screen.getByRole("button", { name: /^legendary$/i }));
  expect(screen.getAllByText(/^valid$/i).length).toBeGreaterThan(0);

  // A custom name survives rerolls; rerolling changes the rest.
  fireEvent.change(screen.getByRole("textbox", { name: "Card name" }), { target: { value: "Moss Titan" } });
  fireEvent.click(screen.getByRole("button", { name: /reroll/i }));
  expect(screen.getAllByText("Moss Titan").length).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole("button", { name: /save card/i }));
  const designs = saved().customCards;
  expect(designs).toHaveLength(1);
  expect(designs[0]).toMatchObject({ name: "Moss Titan", family: "Character", element: "Earth", rarity: "Legendary", origin: "custom" });
  expect(designs[0].abilities.length).toBeGreaterThan(0);

  // Everything can still be fine-tuned in Advanced mode.
  fireEvent.click(screen.getByRole("tab", { name: /advanced/i }));
  expect(screen.getByRole("navigation", { name: /workshop steps/i })).toBeInTheDocument();
});

test("workshop advanced mode: build a trap from scratch, save it, and it persists as a design", () => {
  renderApp("/workshop");
  expect(screen.getByText(/no designs yet/i)).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: /new card/i })[0]);
  fireEvent.click(screen.getByRole("tab", { name: /advanced/i }));

  fireEvent.change(screen.getByRole("textbox", { name: "Card name" }), { target: { value: "Glass Snare" } });
  fireEvent.click(screen.getByRole("button", { name: /^trap$/i }));
  fireEvent.click(screen.getByRole("button", { name: /^water$/i }));
  expect(screen.getAllByText("Glass Snare").length).toBeGreaterThan(0); // live preview

  // Balance shows the state; then save from the Save step.
  fireEvent.click(screen.getAllByRole("button", { name: /balance/i })[0]);
  expect(screen.getAllByText(/^valid$/i).length).toBeGreaterThan(0);
  fireEvent.click(screen.getAllByRole("button", { name: /save/i }).find((b) => /^save$/i.test(b.textContent.trim())));
  fireEvent.click(screen.getAllByRole("button", { name: /save card/i })[0]);

  const designs = saved().customCards;
  expect(designs).toHaveLength(1);
  expect(designs[0]).toMatchObject({ name: "Glass Snare", family: "Trap", element: "Water", origin: "custom" });
  expect(designs[0].battle).toBeUndefined();
});

test("collection: card details show layers and favourites are saved", () => {
  renderApp("/collection", atLevel(5));
  // The grid only builds the cards near the screen, so find the card first.
  fireEvent.change(screen.getByRole("searchbox", { name: /search cards/i }), { target: { value: "ember knight" } });
  fireEvent.click(screen.getByRole("button", { name: /ember knight details/i }));
  const dialog = screen.getByRole("dialog", { name: /ember knight/i });
  expect(within(dialog).getByText(/duel-ready/i)).toBeInTheDocument();
  expect(within(dialog).getAllByText(/attack/i).length).toBeGreaterThan(0);

  fireEvent.click(within(dialog).getByRole("tab", { name: /progress/i }));
  expect(within(dialog).getByRole("button", { name: /craft/i })).toBeEnabled();

  fireEvent.click(within(dialog).getByRole("button", { name: /^favourite$/i }));
  expect(saved().favourites).toContain("char-ember-knight");
});
