/** @type {import('tailwindcss').Config} */

// Element Clash palette: dark steel ("slate"), antique gold ("amber") and
// muted, desaturated accents. The standard Tailwind colour names are
// re-pointed at these scales so every screen shares one dark-fantasy palette.
const ink = {
  50: "#eef0f4", 100: "#dde1e8", 200: "#c3c8d2", 300: "#9ba2af", 400: "#747c8b",
  500: "#565d6b", 600: "#3e4451", 700: "#2c313c", 800: "#1c2029", 900: "#12151c", 950: "#090b10",
};
const gold = {
  50: "#fbf6e6", 100: "#f5e9c4", 200: "#ecd894", 300: "#e2c46c", 400: "#d4ab4a",
  500: "#b98e32", 600: "#94701f", 700: "#6f5317", 800: "#4d3a12", 900: "#33270d", 950: "#1d1607",
};
const crimson = {
  50: "#fbeeee", 100: "#f5d6d6", 200: "#eab3b3", 300: "#dc8b8b", 400: "#c96262",
  500: "#b04343", 600: "#902f33", 700: "#722428", 800: "#541b1f", 900: "#3b1316", 950: "#230a0c",
};
const verdigris = {
  50: "#ecf7f1", 100: "#d4eee0", 200: "#b0dcc5", 300: "#86c3a4", 400: "#5ea884",
  500: "#418a68", 600: "#317053", 700: "#275a43", 800: "#1d4233", 900: "#142e24", 950: "#0a1913",
};
const steel = {
  50: "#eef6f8", 100: "#d6eaee", 200: "#b3d6de", 300: "#88bcc7", 400: "#609fad",
  500: "#468391", 600: "#376874", 700: "#2c535d", 800: "#213d45", 900: "#172b31", 950: "#0c1a1e",
};
const azure = {
  50: "#eef4fa", 100: "#d8e5f3", 200: "#b6cfe8", 300: "#8db1d7", 400: "#6892c2",
  500: "#4d77a8", 600: "#3c5e88", 700: "#304b6c", 800: "#243850", 900: "#192737", 950: "#0d151f",
};
const amethyst = {
  50: "#f6f0fa", 100: "#eadcf3", 200: "#d7bee7", 300: "#bd98d6", 400: "#a175c1",
  500: "#8558a5", 600: "#6b4586", 700: "#55376a", 800: "#3e2a4e", 900: "#2b1d36", 950: "#180f1f",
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
        amber: gold,
        yellow: gold,
        rose: crimson,
        red: crimson,
        emerald: verdigris,
        green: verdigris,
        cyan: steel,
        sky: azure,
        fuchsia: amethyst,
        purple: amethyst,
        ink,
        gold,
      },
      fontFamily: {
        display: ["Cinzel", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      spacing: {
        "safe-b": "env(safe-area-inset-bottom)",
        "safe-t": "env(safe-area-inset-top)",
      },
    },
  },
  plugins: [],
};
