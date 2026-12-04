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
    text: "Drag a card onto the table to play it — or click it, or press 1–5.",
    touchText: "Drag a card onto the table to play it. Or tap it to read it, then tap it again to play it.",
    needsTurn: true,
    done: playedSince,
  },
  {
    id: "burst",
    target: "you",
    title: "Charge your Ascension",
    text: "The meter under your health is attuned to one element (tap its icon to change it). Only cards of that element charge it — they wear a small glowing dot. When it's full and its seal is met (Fire needs the foe's shield broken, Earth needs 10 shield, and so on), press Ascend and pick a card of that element: it becomes Ascendant, a rarity above Mythic, with far bigger numbers for its next play (the lower its rarity, the higher it climbs). Careful: below 75% HP the meter bleeds a little each turn.",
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
    text: "Your cards are swept off the table and {foe} plays theirs. Units you've called strike at the end of your turn, and damage, healing and shields float over each side as they happen.",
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
