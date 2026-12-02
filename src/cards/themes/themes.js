// VISUAL theme registries. Element themes, rarity finishes, frame styles and
// backgrounds only ever produce colours and class names — nothing here can
// change a card's statistics. Every family layout uses the same themes.

export const ELEMENT_THEMES = {
  Fire: {
    name: "Fire",
    icon: "fire",
    texture: "embers",
    frame: "molten", // molten metallic borders
    // metal: [shadow, mid, highlight, edge]
    metal: ["#2a0c05", "#9c3d17", "#f2a35c", "#5a1d0a"],
    accent: "#f39a4c",
    glow: "#ff7a2f",
    ink: "#fde4c8",
    bg: ["#1d0a06", "#3a120a", "#0f0605"],
    art: { sky: ["#1a0604", "#7a240c", "#e8682a"], halo: "#ff9a4a", accent: "#ffd08a" },
  },
  Water: {
    name: "Water",
    icon: "water",
    texture: "ripples",
    frame: "glass", // glass-like borders
    metal: ["#06202d", "#2f86a8", "#d6f3ff", "#0f4258"],
    accent: "#6fd0ef",
    glow: "#3fb8e6",
    ink: "#dff5ff",
    bg: ["#061822", "#0b2e40", "#040d13"],
    art: { sky: ["#03111c", "#0b4362", "#2aa3d6"], halo: "#7fdcff", accent: "#c9f1ff" },
  },
  Earth: {
    name: "Earth",
    icon: "earth",
    texture: "stone",
    frame: "stone", // stone with engraved metal
    metal: ["#1d180c", "#6d5c38", "#d4c08d", "#3b311b"],
    accent: "#b8d26a",
    glow: "#9bc24a",
    ink: "#efe7cf",
    bg: ["#14130b", "#26261a", "#0b0b07"],
    art: { sky: ["#0d1208", "#3b4a1c", "#a49a5a"], halo: "#c8e27a", accent: "#e4f0b0" },
  },
  Air: {
    name: "Air",
    icon: "air",
    texture: "wind",
    frame: "silver", // silver metallic frames
    metal: ["#222a35", "#8e9cae", "#f3f6fa", "#4b5666"],
    accent: "#bfe6f0",
    glow: "#a8e4f0",
    ink: "#f1f7fb",
    bg: ["#121822", "#1d2836", "#0a0e14"],
    art: { sky: ["#0c1320", "#3b4b63", "#b7dbe8"], halo: "#e1f6ff", accent: "#ffffff" },
  },
  Neutral: {
    name: "Neutral",
    icon: "neutral",
    texture: "steel",
    frame: "steel", // dark steel, muted accents
    metal: ["#101217", "#454b56", "#a3a9b4", "#262a31"],
    accent: "#b9b3a2",
    glow: "#c9c2ad",
    ink: "#ecebe6",
    bg: ["#121317", "#1c1e24", "#0a0b0d"],
    art: { sky: ["#07070a", "#1b1a20", "#3e3a42"], halo: "#e8d9b0", accent: "#efe9d6" },
  },
};

// Rarity finishes: frame design, border treatment, finish and whether the
// card may animate. Collectibility lives in ../rarities/rarities.js.
export const RARITY_FINISHES = {
  Common: { frame: "matte", ornaments: 0, finish: "matte", animated: false, gem: "#8b93a1", label: "Simple matte frame" },
  Uncommon: { frame: "engraved", ornaments: 0, finish: "matte", animated: false, gem: "#5ea884", label: "Engraved border accents" },
  Rare: { frame: "metallic", ornaments: 1, finish: "metallic", animated: false, gem: "#6892c2", label: "Metallic frame, enhanced artwork" },
  Epic: { frame: "ornate", ornaments: 2, finish: "metallic", animated: true, gem: "#a175c1", label: "Ornate borders and glowing details" },
  Legendary: { frame: "foil", ornaments: 3, finish: "foil", animated: true, gem: "#e2c46c", label: "Animated foil and intricate frame" },
  Mythic: { frame: "mythic", ornaments: 3, finish: "prismatic", animated: true, gem: "#e0485f", label: "Unique frame and cinematic effects" },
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
