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
const saved = () => JSON.parse(window.localStorage.getItem("element-clash/profile"));

beforeEach(() => {
  window.localStorage.clear();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

test("main menu → duel Pip: turns alternate, Pip talks, and a forfeit is recorded", () => {
  renderApp();
  expect(screen.getByRole("heading", { name: /element clash/i })).toBeInTheDocument();
  expect(screen.getByText(/your first duel/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("link", { name: /^enter the duel$/i }));
  expect(screen.getByRole("heading", { name: "Pip Emberwick" })).toBeInTheDocument();
  expect(screen.getAllByText(/unlocks at level/i).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: /start duel/i }));

  // Pip introduces himself.
  expect(screen.getByRole("status")).toHaveTextContent(/./);
  const hand = screen.getAllByRole("button", { name: /^play /i });
  expect(hand).toHaveLength(3);

  fireEvent.click(hand[0]);
  expect(screen.getByText(/pip is thinking/i)).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(3000));
  expect(screen.getAllByText(/^round 2$/i).length).toBeGreaterThan(0); // header (+ banner)

  // Keyboard shortcut plays a card too.
  fireEvent.keyDown(window, { key: "1" });
  expect(screen.getByText(/pip is thinking/i)).toBeInTheDocument();

  // Forfeit through the pause menu records a loss with no rewards.
  act(() => jest.advanceTimersByTime(3000));
  fireEvent.click(screen.getByRole("button", { name: /menu/i }));
  fireEvent.click(screen.getByRole("button", { name: /^forfeit match/i }));
  const results = screen.getByRole("dialog", { name: /defeat/i });
  expect(within(results).getByText(/forfeited/i)).toBeInTheDocument();
  expect(saved().stats).toMatchObject({ played: 1, losses: 1 });
  expect(saved().xp).toBe(0);
});

test("locked rivals can't be picked and the battle route needs a setup", () => {
  renderApp("/battle");
  expect(screen.getByText(/choose your duel/i)).toBeInTheDocument();
  const locked = screen.getAllByRole("button", { name: /unlocks at level 2/i })[0];
  expect(locked).toBeDisabled();
});

test("journey shows the timeline with locked and reached levels", () => {
  renderApp("/journey", atLevel(4));
  expect(screen.getByText(/you are here/i)).toBeInTheDocument();
  expect(screen.getByText("Brakk Stonefist")).toBeInTheDocument();
  expect(screen.getAllByText("???").length).toBeGreaterThan(0); // future rivals stay hidden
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

test("workshop: build a trap from scratch, save it, and it persists as a design", () => {
  renderApp("/workshop");
  expect(screen.getByText(/no designs yet/i)).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: /new card/i })[0]);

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
  fireEvent.click(screen.getByRole("button", { name: /ember knight details/i }));
  const dialog = screen.getByRole("dialog", { name: /ember knight/i });
  expect(within(dialog).getByText(/collection only/i)).toBeInTheDocument();
  expect(within(dialog).getAllByText(/attack/i).length).toBeGreaterThan(0);

  fireEvent.click(within(dialog).getByRole("tab", { name: /progress/i }));
  expect(within(dialog).getByRole("button", { name: /craft/i })).toBeEnabled();

  fireEvent.click(within(dialog).getByRole("button", { name: /^favourite$/i }));
  expect(saved().favourites).toContain("char-ember-knight");
});
