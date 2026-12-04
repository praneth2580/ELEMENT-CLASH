// VISUAL theme registries. Element themes, rarity finishes, frame styles and
// backgrounds only ever produce colours and class names — nothing here can
// change a card's statistics. Every family layout uses the same themes.

export const ELEMENT_THEMES = {
  // accent: the element's flat colour (the card's poster). deep: its shadow
  // tone (shapes on the poster). ink: text set on the accent. glow: the colour
  // effects use (combat flashes, rings).
  Fire: {
    name: "Fire",
    icon: "fire",
    texture: "embers",
    frame: "molten",
    metal: ["#2d1008", "#b33d1b", "#ff9e7d", "#7f2d16"],
    accent: "#ff6a3d",
    deep: "#c4401c",
    light: "#ffb08f",
    glow: "#ff6a3d",
    ink: "#15171b",
    bg: ["#1d2025", "#262a30", "#15171b"],
    art: { sky: ["#c4401c", "#ff6a3d", "#ffb08f"], halo: "#ffb08f", accent: "#ffe2d6" },
  },
  Water: {
    name: "Water",
    icon: "water",
    texture: "ripples",
    frame: "glass",
    metal: ["#0c1a31", "#2457ab", "#8bb8ff", "#1e437f"],
    accent: "#3e8eff",
    deep: "#2160c9",
    light: "#9cc3ff",
    glow: "#3e8eff",
    ink: "#f1efea",
    bg: ["#1d2025", "#262a30", "#15171b"],
    art: { sky: ["#2160c9", "#3e8eff", "#9cc3ff"], halo: "#9cc3ff", accent: "#d9e8ff" },
  },
  Earth: {
    name: "Earth",
    icon: "earth",
    texture: "stone",
    frame: "stone",
    metal: ["#0b2017", "#26704d", "#74d29f", "#1e543b"],
    accent: "#3fb57a",
    deep: "#25844f",
    light: "#93dbb2",
    glow: "#3fb57a",
    ink: "#15171b",
    bg: ["#1d2025", "#262a30", "#15171b"],
    art: { sky: ["#25844f", "#3fb57a", "#93dbb2"], halo: "#93dbb2", accent: "#d2f3e0" },
  },
  Air: {
    name: "Air",
    icon: "air",
    texture: "wind",
    frame: "silver",
    metal: ["#0d2329", "#2c7784", "#b6eaf1", "#245c66"],
    accent: "#7fd8e6",
    deep: "#45adbf",
    light: "#c5eef4",
    glow: "#7fd8e6",
    ink: "#15171b",
    bg: ["#1d2025", "#262a30", "#15171b"],
    art: { sky: ["#45adbf", "#7fd8e6", "#c5eef4"], halo: "#c5eef4", accent: "#effbfd" },
  },
  Neutral: {
    name: "Neutral",
    icon: "neutral",
    texture: "steel",
    frame: "steel",
    metal: ["#15171b", "#4b4f57", "#b8bbc1", "#33373e"],
    accent: "#b8b2a7",
    deep: "#8a8478",
    light: "#d9d4cb",
    glow: "#dcdad5",
    ink: "#15171b",
    bg: ["#1d2025", "#262a30", "#15171b"],
    art: { sky: ["#8a8478", "#b8b2a7", "#d9d4cb"], halo: "#d9d4cb", accent: "#f1efea" },
  },
};

// Rarity finishes. In this design rarity is told by the card's edge and a
// dot (gem) after its name; Collectibility lives in ../rarities/rarities.js.
export const RARITY_FINISHES = {
  Common: { frame: "matte", ornaments: 0, finish: "matte", animated: false, gem: "#8e939c", label: "Plain edge" },
  Uncommon: { frame: "engraved", ornaments: 0, finish: "matte", animated: false, gem: "#74d29f", label: "Plain edge, green mark" },
  Rare: { frame: "metallic", ornaments: 1, finish: "metallic", animated: false, gem: "#5f9dff", label: "Blue edge" },
  Epic: { frame: "ornate", ornaments: 2, finish: "metallic", animated: true, gem: "#a589ff", label: "Violet edge" },
  Legendary: { frame: "foil", ornaments: 3, finish: "foil", animated: true, gem: "#e5b84b", label: "Brass edge" },
  Mythic: { frame: "mythic", ornaments: 3, finish: "prismatic", animated: true, gem: "#ff8158", label: "Spectrum edge" },
};

// Optional frame styles that replace the element metal.
export const FRAME_METALS = {
  gilded: ["#2a1d06", "#9c7524", "#f4dc8f", "#5a420f"],
  obsidian: ["#050507", "#1f1d26", "#5c5869", "#121117"],
  silver: ["#1d2128", "#8b939f", "#f2f4f7", "#454c57"],
  bronze: ["#21120a", "#7c4a26", "#d79a63", "#45260f"],
};

export const BACKGROUNDS = {
  night: ["#0a0d18", "#141a2c", "#05070d"],
  dawn: ["#22120f", "#3a2420", "#120a09"],
  abyss: ["#040507", "#0c0e12", "#000000"],
  parchment: ["#2a2418", "#3b3324", "#17130c"],
};

const FINISH_OVERRIDE_CLASS = { matte: "matte", metallic: "metallic", foil: "foil", prismatic: "prismatic" };

/**
 * CSS custom properties + class names for a card. Pure function of the
 * card's identity (element, rarity) and visual layer.
 */
export function cardTheme(card) {
  const el = ELEMENT_THEMES[card.element] ?? ELEMENT_THEMES.Neutral;
  const rarity = RARITY_FINISHES[card.rarity] ?? RARITY_FINISHES.Common;
  const visual = card.visual ?? {};
  const metal = FRAME_METALS[visual.frame] ?? el.metal;
  const bg = BACKGROUNDS[visual.background] ?? el.bg;
  const finish = FINISH_OVERRIDE_CLASS[visual.finish] ?? rarity.finish;
  const style = {
    "--m1": metal[0],
    "--m2": metal[1],
    "--m3": metal[2],
    "--m4": metal[3],
    "--accent": el.accent,
    "--accent-deep": el.deep,
    "--glow": el.glow,
    "--ink": el.ink,
    "--bg1": bg[0],
    "--bg2": bg[1],
    "--bg3": bg[2],
    "--gem": rarity.gem,
  };
  const classes = [
    `el-${(card.element ?? "neutral").toLowerCase()}`,
    `tex-${el.texture}`,
    `frm-${visual.frame && visual.frame !== "element" ? visual.frame : el.frame}`,
    `rf-${rarity.frame}`,
    `fx-${finish}`,
    `orn-${rarity.ornaments}`,
    rarity.animated ? "is-animated" : "",
    `var-${visual.variant ?? "standard"}`,
  ];
  return { style, classes: classes.filter(Boolean).join(" "), element: el, rarity };
}
