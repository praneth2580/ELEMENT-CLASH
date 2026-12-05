// Who can speak in story scenes. Rivals reuse their opponent portraits;
// story-only characters bring their own. "player" is the player (their name
// comes from the profile) and "narrator" has no portrait.

import { PLAYER_PORTRAIT } from "../components/Portrait";
import { getOpponent } from "../scripts/opponents";

const STORY_CHARACTERS = {
  sel: {
    name: "Archivist Sel",
    portrait: { art: "sel", bg: ["#14121c", "#8f7fd6"], kind: "human", skin: "#c9a27e", hair: "#d8d2c4", head: "hood", outfit: "robe", outfitColor: "#2c2440", age: "old", mouth: "calm", accent: "#b8a8ff" },
  },
};

/** { name, portrait, side } for a speaker id ("narrator", "player", a rival id or a story character). */
export function speakerInfo(id, playerName = "You") {
  if (id === "narrator") return { name: null, portrait: null, side: "none" };
  if (id === "player") return { id, name: playerName, portrait: PLAYER_PORTRAIT, side: "right" };
  if (STORY_CHARACTERS[id]) return { id, ...STORY_CHARACTERS[id], side: "left" };
  const o = getOpponent(id);
  return { id, name: o.shortName ?? o.name, portrait: o.portrait, side: "left" };
}

export const SPEAKER_IDS = ["narrator", "player", "sel", "pip", "mara", "brakk", "zephyra", "ignis", "nyx", "sovereign"];
