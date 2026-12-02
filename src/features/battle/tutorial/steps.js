// The battle tutorial, one step at a time. Each step points at part of the
// battle screen (a `data-coach` attribute) and either waits for "Next" (and
// holds the opponent meanwhile, so nothing happens while you read) or waits
// for you to do something — `done(state, start)` is checked against the state
// when the step began.
//
// Text may use {foe} for the opponent's short name.

const playedSince = (state, start) => state.lastPlayed.Player && state.lastPlayed.Player.uid !== start.lastPlayed.Player?.uid;

export const TUTORIAL_STEPS = [
  {
    id: "goal",
    target: "foe",
    title: "Win the duel",
    text: "Bring {foe}'s health to 0 before yours runs out. Their health, shield and aura are here; yours sit just above your hand.",
  },
  {
    id: "aura",
    target: "hand",
    title: "Cards cost aura",
    text: "The number in a card's corner is its aura cost. You gain 3 aura every turn and unspent aura carries over (up to 6) — saving up for a big turn is allowed.",
  },
  {
    id: "intent",
    target: "intent",
    title: "Read their intent",
    text: "{foe} always shows what they'll play next turn. A big hit coming? Raise a shield first. Attacks against a foe's element show ▲ when they hit harder.",
  },
  {
    id: "play",
    target: "hand",
    title: "Play a card",
    text: "Click a card, or press 1–5, to play it.",
    touchText: "Tap a card to read it, then tap it again to play it.",
    needsTurn: true,
    done: playedSince,
  },
  {
    id: "combo",
    target: "hint",
    title: "Chain elements",
    text: "Cards you play in one turn form a chain, shown here. A glowing card with a badge would trigger a combo — a bonus for playing the right elements in order.",
  },
  {
    id: "end",
    target: "endturn",
    title: "End your turn",
    text: "Play more cards while you have the aura, then end your turn (E). You'll draw back up to a full hand.",
    needsTurn: true,
    done: (state) => state.turn !== "player" || Boolean(state.winner),
  },
  {
    id: "watch",
    target: "field",
    title: "Their move",
    text: "Now {foe} plays — watch the battlefield. Damage, healing and shields float over each side as they happen.",
    done: (state, start) => (state.turn === "player" && state.round > start.round) || Boolean(state.winner),
  },
  {
    id: "rounds",
    target: "you",
    title: "Turns alternate",
    text: "Who moves first swaps every round. You opened round 1, so {foe} opened round 2 and played twice in a row — and now you get two turns back to back. Plan for it!",
  },
  {
    id: "finish",
    title: "You're ready",
    text: "That's everything you need. Finish the duel! You can replay this tutorial any time from How to Play or Settings.",
    last: true,
  },
];
