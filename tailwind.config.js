/** @type {import('tailwindcss').Config} */

// Element Clash — casual arcade look. A saturated blue field, deep navy
// panels with heavy outlines, chunky 3D buttons, and bright signal colours.
// The standard Tailwind colour names are re-pointed at these scales so every
// screen shares one palette.
//
//   field   #1f6fe0   page          navy  #15306a  panels     outline #0b1b45
//   yellow  #fac602   main action   green #53ce17  positive   blue    #1474e0
//   slate   #40436c   neutral       red   #ef3b4a  danger

// Navy: slate-950 is the deepest well, slate-900 a panel, slate-100 text.
const ink = {
  50: "#ffffff", 100: "#f4f8ff", 200: "#d8e6ff", 300: "#aec8f5", 400: "#86a8e3",
  500: "#6286c9", 600: "#4467aa", 700: "#2c4c8f", 800: "#1e3d7d", 900: "#15306a", 950: "#0e2356",
};
// Yellow: the main action, level, XP, rewards.
const gold = {
  50: "#fffbe6", 100: "#fff3b8", 200: "#ffe77a", 300: "#ffdb3d", 400: "#fac602",
  500: "#e8a800", 600: "#c78400", 700: "#9a6200", 800: "#6b4300", 900: "#422900", 950: "#241600",
};
// Danger, damage, health.
const crimson = {
  50: "#fff0f1", 100: "#ffdadd", 200: "#ffb5bb", 300: "#ff8891", 400: "#ff5f6b",
  500: "#ef3b4a", 600: "#cc2635", 700: "#a11c29", 800: "#741520", 900: "#4a0e15", 950: "#29070b",
};
// Green: positive, earth.
const verdant = {
  50: "#f1fde8", 100: "#ddf9c9", 200: "#bdf29a", 300: "#93e65f", 400: "#6fd935",
  500: "#53ce17", 600: "#3fa80d", 700: "#33820f", 800: "#286311", 900: "#1b440d", 950: "#0e2606",
};
// Air.
const air = {
  50: "#ecfdff", 100: "#cdf8ff", 200: "#a0f0fd", 300: "#6ae5fa", 400: "#3dd8f5",
  500: "#17bfe0", 600: "#0e98b9", 700: "#117795", 800: "#145d74", 900: "#12404f", 950: "#08242e",
};
// Blue: secondary actions, water.
const water = {
  50: "#ebf5ff", 100: "#d3e9ff", 200: "#a9d2ff", 300: "#74b4ff", 400: "#4396ff",
  500: "#1474e0", 600: "#0f5cbc", 700: "#0f4a96", 800: "#103b74", 900: "#0e2a51", 950: "#08172e",
};
// Fire.
const fire = {
  50: "#fff4ec", 100: "#ffe3d1", 200: "#ffc4a1", 300: "#ff9e66", 400: "#ff7f3a",
  500: "#ff6a1a", 600: "#e04e08", 700: "#b33b09", 800: "#7f2c0b", 900: "#521d08", 950: "#2d0f04",
};
// Violet: the Rift, Epic cards, chests.
const violet = {
  50: "#f6f0ff", 100: "#ebdeff", 200: "#d7bdff", 300: "#bf93ff", 400: "#a76bff",
  500: "#8f45f5", 600: "#7330d6", 700: "#5a24a8", 800: "#411b7a", 900: "#2a1250", 950: "#170a2d",
};
// Slate-purple: neutral buttons.
const muted = {
  400: "#5a5e92", 500: "#40436c", 600: "#2f3154", 700: "#23253f",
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
        muted,
        paper: "#f4f8ff",
        outline: "#0b1b45",
        field: "#1f6fe0",
      },
      fontFamily: {
        display: ["\"Lilita One\"", "Nunito", "system-ui", "sans-serif"],
        sans: ["Nunito", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      spacing: {
        "safe-b": "env(safe-area-inset-bottom)",
        "safe-t": "env(safe-area-inset-top)",
      },
    },
  },
  plugins: [],
};
