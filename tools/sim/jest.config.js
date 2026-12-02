// Balance simulations: bots play thousands of duels against the real engine
// and print win rates. Not part of `npm test`; run them with `npm run sim`.
//
//   npm run sim                          all reports
//   npm run sim -- -t "rift"             one report (duel | ladder | rift | story)
//   N=2000 npm run sim -- -t duel        more matches per policy (default 400)
//   RUNS=100 npm run sim -- -t rift      more Rift runs (default 30)
const path = require("path");
const root = path.resolve(__dirname, "../..");

module.exports = {
  rootDir: root,
  roots: ["<rootDir>/tools/sim"],
  testMatch: ["**/*.sim.js"],
  testEnvironment: "node",
  testTimeout: 30 * 60 * 1000,
  transform: { "\\.[jt]sx?$": ["babel-jest", { presets: ["babel-preset-react-app"], babelrc: false, configFile: false }] },
  transformIgnorePatterns: ["/node_modules/"],
};
