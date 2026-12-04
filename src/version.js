// The running app's version (package.json "version", injected at build time
// through .env). "dev" when the app wasn't started through npm.
export const APP_VERSION = process.env.REACT_APP_VERSION || "dev";
