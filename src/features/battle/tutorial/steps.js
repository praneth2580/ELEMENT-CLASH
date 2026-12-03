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
    text: "Cards you play in one turn form a chain, shown here. Two different elements in one turn set off a combo; play more of one element and the combo grows stronger, more of both and the pair fuses.",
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
    text: "Your cards are swept off the table and {foe} plays theirs. Damage, healing and shields float over each side as they happen.",
    done: (state, start) => (state.turn === "player" && state.round > start.round) || Boolean(state.winner),
  },
  {
    id: "rounds",
    target: "you",
    title: "Round by round",
    text: "You move, then {foe} moves — that's a round. Unspent aura carries over, and from round 7 fatigue starts wearing both sides down, so don't stall for too long.",
  },
  {
    id: "finish",
    title: "You're ready",
    text: "That's everything you need. Finish the duel! You can replay this tutorial any time from How to Play or Settings.",
    last: true,
  },
];
