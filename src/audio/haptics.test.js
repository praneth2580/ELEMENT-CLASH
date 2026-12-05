import { configureHaptics, haptic, patternFor } from "./haptics";
import { createProfile, defaultSettings, sanitizeProfile } from "../scripts/progression";

describe("haptics", () => {
  let vibrate;
  let clock = 0;
  beforeEach(() => {
    jest.useFakeTimers();
    clock += 100000; // well past anything an earlier test left playing
    jest.spyOn(performance, "now").mockImplementation(() => clock);
    vibrate = jest.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true, writable: true });
    configureHaptics({ haptics: true });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test("a hit you take thumps harder the more it hurts; one you land is a light tap", () => {
    const small = patternFor("hit", { amount: 4, foe: false });
    const big = patternFor("hit", { amount: 20, foe: false });
    const landed = patternFor("hit", { amount: 20, foe: true });
    expect(big[0]).toBeGreaterThan(small[0]);
    expect(big.length).toBeGreaterThan(1); // a big hit lands twice
    expect(landed[0]).toBeLessThan(big[0]);
  });

  test("only what happens to you is felt: the opponent's shields, heals and cards aren't", () => {
    expect(patternFor("shield", { foe: true })).toBeNull();
    expect(patternFor("heal", { foe: true })).toBeNull();
    expect(patternFor("play", { foe: true })).toBeNull();
    expect(patternFor("shield", { foe: false })).not.toBeNull();
    expect(patternFor("foeTurn")).toBeNull();
  });

  test("rarer cards buzz longer", () => {
    const total = (p) => p.reduce((a, b) => a + b, 0);
    expect(total(patternFor("reveal", { rarity: "Legendary" }))).toBeGreaterThan(total(patternFor("reveal", { rarity: "Rare" })));
    expect(total(patternFor("reveal", { rarity: "Rare" }))).toBeGreaterThan(total(patternFor("reveal", { rarity: "Common" })));
  });

  test("vibrates with the sound, after the sound's delay", () => {
    haptic("click");
    expect(vibrate).toHaveBeenLastCalledWith([8]);
    clock += 500;
    haptic("victory", { delay: 0.35 });
    expect(vibrate).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(350);
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  test("a weaker pattern doesn't cut a stronger one short, and rapid repeats are felt once", () => {
    haptic("hit", { amount: 20, foe: false });
    clock += 10;
    haptic("tick");
    expect(vibrate).toHaveBeenCalledTimes(1);
    clock += 500;
    haptic("deal");
    clock += 20;
    haptic("deal");
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  test("turned off, nothing vibrates (and anything playing stops)", () => {
    configureHaptics({ haptics: false });
    expect(vibrate).toHaveBeenLastCalledWith(0);
    vibrate.mockClear();
    haptic("defeat");
    expect(vibrate).not.toHaveBeenCalled();
  });

  test("the setting defaults to on and survives loading a save", () => {
    expect(defaultSettings().haptics).toBe(true);
    const p = createProfile();
    expect(sanitizeProfile({ ...p, settings: { ...p.settings, haptics: false } }).settings.haptics).toBe(false);
    expect(sanitizeProfile({ ...p, settings: { ...p.settings, haptics: "yes" } }).settings.haptics).toBe(true);
  });
});
