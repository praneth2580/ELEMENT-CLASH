// Exports every spoken line for the voice recorder (see README.md here).
// Run: npx jest --config tools/voice/jest.config.js
const path = require("path");
const root = path.resolve(__dirname, "../..");

module.exports = {
  rootDir: root,
  roots: ["<rootDir>/tools/voice"],
  testMatch: ["**/*.export.js"],
  testEnvironment: "node",
  transform: { "\.[jt]sx?$": ["babel-jest", { presets: ["babel-preset-react-app"], babelrc: false, configFile: false }] },
  transformIgnorePatterns: ["/node_modules/"],
};
