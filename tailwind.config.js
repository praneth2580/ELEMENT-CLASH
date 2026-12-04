/** @type {import('tailwindcss').Config} */

// Element Clash — "four fields". A quiet graphite-and-paper interface where
// the only saturated colours are the four elements (and brass, kept for
// level, XP and rewards). The standard Tailwind colour names are re-pointed at
// these scales so every screen shares one palette.
//
//   graphite #15171B  page        paper #F1EFEA  text, primary actions
//   surface  #1D2025  panels      line  #33373E  hairlines
//   fire #FF6A3D · water #3E8EFF · earth #3FB57A · air #7FD8E6 · brass #E5B84B

// Neutrals: slate-950 is the page, slate-100 is paper.
const ink = {
  50: "#f8f7f4", 100: "#f1efea", 200: "#dcdad5", 300: "#b8bbc1", 400: "#8e939c",
  500: "#6b7079", 600: "#4b4f57", 700: "#33373e", 800: "#262a30", 900: "#1d2025", 950: "#15171b",
};
// Brass: level, XP, rewards — used sparingly.
const gold = {
  50: "#fcf7e8", 100: "#f8ecc8", 200: "#f1db97", 300: "#ebc96c", 400: "#e5b84b",
  500: "#c99a2e", 600: "#a07a22", 700: "#76591a", 800: "#4f3c13", 900: "#33270d", 950: "#1d1607",
};
// Danger, damage, health.
const crimson = {
  50: "#fff0f0", 100: "#ffdcdc", 200: "#ffbcbc", 300: "#ff9191", 400: "#fb6a6e",
  500: "#ef4a52", 600: "#cf343e", 700: "#a52831", 800: "#741f26", 900: "#4a161b", 950: "#2a0c0f",
};
// Earth; also success.
const verdant = {
  50: "#ecfaf2", 100: "#d2f3e0", 200: "#a8e6c3", 300: "#74d29f", 400: "#4fc187",
  500: "#3fb57a", 600: "#2e9161", 700: "#26704d", 800: "#1e543b", 900: "#163a2a", 950: "#0b2017",
};
// Air.
const air = {
  50: "#effbfd", 100: "#d8f4f8", 200: "#b6eaf1", 300: "#99e1eb", 400: "#7fd8e6",
  500: "#4fbccd", 600: "#3596a6", 700: "#2c7784", 800: "#245c66", 900: "#1a4048", 950: "#0d2329",
};
// Water.
const water = {
  50: "#eef5ff", 100: "#d9e8ff", 200: "#b7d3ff", 300: "#8bb8ff", 400: "#5f9dff",
  500: "#3e8eff", 600: "#2a6fdb", 700: "#2457ab", 800: "#1e437f", 900: "#172f56", 950: "#0c1a31",
};
// Fire.
const fire = {
  50: "#fff3ee", 100: "#ffe2d6", 200: "#ffc4ad", 300: "#ff9e7d", 400: "#ff8158",
  500: "#ff6a3d", 600: "#e04f24", 700: "#b33d1b", 800: "#7f2d16", 900: "#521e10", 950: "#2d1008",
};
// Violet: the Rift, Epic cards, chests.
const violet = {
  50: "#f5f2ff", 100: "#ebe5ff", 200: "#d7ccff", 300: "#bda9ff", 400: "#a589ff",
  500: "#8d6bf5", 600: "#7352d6", 700: "#5a40a8", 800: "#41307a", 900: "#2b2150", 950: "#18122d",
};

module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  // Only apply hover styles on devices that can actually hover, so taps on
  // phones don't leave cards "stuck" in their hover state.
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    // The full list, smallest first, so each breakpoint's rules come after the
    // smaller ones in the CSS. (Object screens like `short` turn off Tailwind's
    // min-[…] / max-[…] variants, so in-between phone widths are named here.)
    screens: {
      phone: "375px", // standard phones and up (vs. 320px ones)
      wide: "420px", // large phones: room for side-by-side layouts
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
      // Small, short phones (e.g. 375×667): the battle screen tightens up to fit without scrolling.
      short: { raw: "(max-width: 639px) and (max-height: 740px)" },
      // Phones held sideways (and very short windows): the duel switches to two columns.
      land: { raw: "(orientation: landscape) and (max-height: 540px)" },
    },
    extend: {
      colors: {
        slate: ink,
        stone: ink,
        zinc: ink,
        gray: ink,
        amber: gold,
        yellow: gold,
        rose: crimson,
        red: crimson,
        emerald: verdant,
        green: verdant,
        lime: verdant,
        cyan: air,
        teal: air,
        sky: water,
        blue: water,
        orange: fire,
        fuchsia: violet,
        purple: violet,
        violet,
        ink,
        gold,
        fire,
        water,
        earth: verdant,
        air,
        paper: "#f1efea",
        graphite: "#15171b",
      },
      fontFamily: {
        display: ["Unbounded", "Geist", "system-ui", "sans-serif"],
        sans: ["Geist", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      spacing: {
        "safe-b": "env(safe-area-inset-bottom)",
        "safe-t": "env(safe-area-inset-top)",
      },
    },
  },
  plugins: [],
};
