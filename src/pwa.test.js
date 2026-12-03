import { initPwa, installMode, isInstalled, promptInstall, rememberInstallAnswer, shouldSuggestInstall } from "./pwa";

const DAY = 24 * 60 * 60 * 1000;

/** What Chrome fires when it's willing to install the app. */
function offerInstall(outcome = "dismissed") {
  const event = new Event("beforeinstallprompt");
  event.prompt = jest.fn();
  event.userChoice = Promise.resolve({ outcome });
  window.dispatchEvent(event);
  return event;
}

beforeAll(() => initPwa());
beforeEach(() => localStorage.clear());

test("no way to install until the browser offers it", () => {
  expect(installMode()).toBe(null); // jsdom: no prompt, not iOS / Safari / Firefox Android
  offerInstall();
  expect(installMode()).toBe("prompt");
});

test("the suggestion waits for two duels, then backs off 3, 7 and 21 days, then stops", () => {
  offerInstall();
  const t0 = Date.UTC(2026, 0, 1);
  expect(shouldSuggestInstall({ duelsPlayed: 1 }, t0)).toBe(false);
  expect(shouldSuggestInstall({ duelsPlayed: 2 }, t0)).toBe(true);

  let now = t0;
  for (const wait of [3, 7, 21]) {
    rememberInstallAnswer("later", now);
    expect(shouldSuggestInstall({ duelsPlayed: 5 }, now + (wait - 1) * DAY)).toBe(false);
    now += wait * DAY;
    expect(shouldSuggestInstall({ duelsPlayed: 5 }, now)).toBe(true);
  }
  rememberInstallAnswer("later", now); // the fourth "Not now"
  expect(shouldSuggestInstall({ duelsPlayed: 5 }, now + 365 * DAY)).toBe(false);
});

test("'Don't ask again' stops the suggestion", () => {
  offerInstall();
  rememberInstallAnswer("never", 0);
  expect(shouldSuggestInstall({ duelsPlayed: 5 }, 1000 * DAY)).toBe(false);
});

test("accepting the browser's dialog marks the app installed: no more buttons or suggestions", async () => {
  const event = offerInstall("accepted");
  expect(await promptInstall()).toBe("accepted");
  expect(event.prompt).toHaveBeenCalled();
  expect(isInstalled()).toBe(true);
  expect(installMode()).toBe(null);
  expect(shouldSuggestInstall({ duelsPlayed: 5 })).toBe(false);
  // If it's uninstalled, the browser offers it again.
  offerInstall();
  expect(isInstalled()).toBe(false);
  expect(installMode()).toBe("prompt");
});
