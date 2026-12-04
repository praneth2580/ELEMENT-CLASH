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
    accent: "#ff6a1a",
    deep: "#d9430a",
    light: "#ffc06b",
    glow: "#ff6a1a",
    ink: "#0b1b45",
    bg: ["#15306a", "#1e3d7d", "#0e2356"],
    art: { sky: ["#d9430a", "#ff6a1a", "#ffc06b"], halo: "#ffc06b", accent: "#ff6a1a" },
  },
  Water: {
    name: "Water",
    icon: "water",
    texture: "ripples",
    frame: "glass",
    metal: ["#0c1a31", "#2457ab", "#8bb8ff", "#1e437f"],
    accent: "#1f86ff",
    deep: "#0b58c2",
    light: "#8fd0ff",
    glow: "#1f86ff",
    ink: "#ffffff",
    bg: ["#15306a", "#1e3d7d", "#0e2356"],
    art: { sky: ["#0b58c2", "#1f86ff", "#8fd0ff"], halo: "#8fd0ff", accent: "#1f86ff" },
  },
  Earth: {
    name: "Earth",
    icon: "earth",
    texture: "stone",
    frame: "stone",
    metal: ["#0b2017", "#26704d", "#74d29f", "#1e543b"],
    accent: "#53ce17",
    deep: "#2f9a06",
    light: "#c4f27a",
    glow: "#53ce17",
    ink: "#0b1b45",
    bg: ["#15306a", "#1e3d7d", "#0e2356"],
    art: { sky: ["#2f9a06", "#53ce17", "#c4f27a"], halo: "#c4f27a", accent: "#53ce17" },
  },
  Air: {
    name: "Air",
    icon: "air",
    texture: "wind",
    frame: "silver",
    metal: ["#0d2329", "#2c7784", "#b6eaf1", "#245c66"],
    accent: "#3dd8f5",
    deep: "#12a3c9",
    light: "#d4f8ff",
    glow: "#3dd8f5",
    ink: "#0b1b45",
    bg: ["#15306a", "#1e3d7d", "#0e2356"],
    art: { sky: ["#12a3c9", "#3dd8f5", "#d4f8ff"], halo: "#d4f8ff", accent: "#3dd8f5" },
  },
  Neutral: {
    name: "Neutral",
    icon: "neutral",
    texture: "steel",
    frame: "steel",
    metal: ["#15171b", "#4b4f57", "#b8bbc1", "#33373e"],
    accent: "#a9b4d0",
    deep: "#7280a8",
    light: "#e6ebf7",
    glow: "#d8e6ff",
    ink: "#0b1b45",
    bg: ["#15306a", "#1e3d7d", "#0e2356"],
    art: { sky: ["#7280a8", "#a9b4d0", "#e6ebf7"], halo: "#e6ebf7", accent: "#ffffff" },
  },
};

// Rarity finishes. In this design rarity is told by the card's edge and a
// dot (gem) after its name; Collectibility lives in ../rarities/rarities.js.
export const RARITY_FINISHES = {
  Common: { frame: "matte", ornaments: 0, finish: "matte", animated: false, gem: "#aab6cc", label: "Silver ring" },
  Uncommon: { frame: "engraved", ornaments: 0, finish: "matte", animated: false, gem: "#53ce17", label: "Green ring" },
  Rare: { frame: "metallic", ornaments: 1, finish: "metallic", animated: false, gem: "#1f86ff", label: "Blue ring" },
  Epic: { frame: "ornate", ornaments: 2, finish: "metallic", animated: true, gem: "#a76bff", label: "Violet ring" },
  Legendary: { frame: "foil", ornaments: 3, finish: "foil", animated: true, gem: "#fac602", label: "Gold ring" },
  Mythic: { frame: "mythic", ornaments: 3, finish: "prismatic", animated: true, gem: "#ff4d8d", label: "Rainbow ring" },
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
