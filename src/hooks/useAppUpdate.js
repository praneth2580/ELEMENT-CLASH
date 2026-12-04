import { useSyncExternalStore } from "react";
import { applyUpdate, checkForUpdate, subscribe, updateStatus } from "../pwa";

// One string, so React only re-renders when something actually changed.
const snapshot = () => {
  const s = updateStatus();
  return `${s.current}|${s.latest ?? ""}|${s.available ? 1 : 0}|${s.checking ? 1 : 0}`;
};

/**
 * The app's version and whether a newer one is out:
 *   current    the running version ("dev" outside a production build)
 *   latest     the newest version seen online, null until checked
 *   available  a newer version is ready — update() switches to it
 *   checking   a check is in flight
 *   check()    look now (resolves the new status)
 *   update()   activate the new version and reload
 */
export default function useAppUpdate() {
  const [current, latest, available, checking] = useSyncExternalStore(subscribe, snapshot, snapshot).split("|");
  return {
    current,
    latest: latest || null,
    available: available === "1",
    checking: checking === "1",
    check: checkForUpdate,
    update: applyUpdate,
  };
}
