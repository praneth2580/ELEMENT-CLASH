import { VOICE_PROFILES, deliveryFor, isBeast, voiceProfileFor } from "./profiles";
import { pickVoice, scoreVoice, spokenText } from "./speech";
import { syllables } from "./babble";
import { say, stopVoice, VOICE_CAST, voiceSample } from "./index";
import { SPEAKER_IDS } from "../../story/speakers";
import { OPPONENTS } from "../../scripts/opponents";
import { generateFoe } from "../../scripts/encounters";
import { sanitizeProfile, createProfile } from "../../scripts/progression";

const voice = (name, lang = "en-US", extra = {}) => ({ name, lang, voiceURI: name, localService: true, ...extra });

describe("voice profiles", () => {
  test("every story speaker and every rival has a voice of their own", () => {
    for (const id of [...SPEAKER_IDS, ...OPPONENTS.map((o) => o.id)]) {
      expect(VOICE_PROFILES[id]).toBeTruthy();
      expect(voiceProfileFor(id).id).toBe(id);
    }
    // the rivals all sound different
    const pitches = OPPONENTS.map((o) => `${VOICE_PROFILES[o.id].pitch}:${VOICE_PROFILES[o.id].rate}`);
    expect(new Set(pitches).size).toBe(OPPONENTS.length);
  });

  test("generated foes get their species' voice, varied a little per foe", () => {
    const road = voiceProfileFor(generateFoe({ level: 5, salt: 1, rank: "foe", regionId: "borderlands" }));
    expect(road.pitch).toBeGreaterThanOrEqual(0);
    expect(road.pitch).toBeLessThanOrEqual(2);
    expect(road.castKey).toMatch(/^species:/);
    const a = voiceProfileFor({ id: "wild-11", kind: "human", species: "bandit" });
    const b = voiceProfileFor({ id: "wild-42", kind: "human", species: "bandit" });
    expect(a.label).toBe(b.label);
    expect(a.pitch).not.toBe(b.pitch);
    expect(isBeast({ kind: "beast", species: "wolf", id: "wild-3" })).toBe(true);
    expect(isBeast(OPPONENTS.find((o) => o.id === "ignis"))).toBe(false); // a beast, but a talking one
  });

  test("moods move a voice as far as the temperament lets them", () => {
    const pip = VOICE_PROFILES.pip;
    const nyx = VOICE_PROFILES.nyx;
    const pipNervous = deliveryFor("Okay, okay.", "nervous", pip.swing);
    const nyxNervous = deliveryFor("Okay, okay.", "nervous", nyx.swing);
    expect(pipNervous.pitch).toBeGreaterThan(nyxNervous.pitch * 3);
    expect(pipNervous.rate).toBeGreaterThan(1.05);
    expect(deliveryFor("Calm.", "angry", 1).pitch).toBeLessThan(0);
  });

  test("the text itself is read for delivery: shouts, exclamations, questions", () => {
    expect(deliveryFor("YOU'LL PAY FOR THAT!").shout).toBe(true);
    expect(deliveryFor("You'll pay for that!").shout).toBe(false);
    expect(deliveryFor("You'll pay for that!").exclaim).toBe(true);
    expect(deliveryFor("Which one?").question).toBe(true);
  });

  test("every character in the Settings cast has a sample line", () => {
    for (const id of VOICE_CAST) {
      const s = voiceSample(id);
      expect(s.line.length).toBeGreaterThan(3);
      expect(s.label).toBeTruthy();
    }
  });
});

describe("spoken voices", () => {
  const list = [
    voice("Microsoft David - English (United States)"),
    voice("Microsoft Zira - English (United States)"),
    voice("Microsoft Mark - English (United States)"),
    voice("Google UK English Female", "en-GB", { localService: false }),
    voice("Google UK English Male", "en-GB", { localService: false }),
    voice("Bad News", "en-US"),
  ];

  test("registers and accents steer the casting", () => {
    expect(scoreVoice(list[0], VOICE_PROFILES.brakk)).toBeGreaterThan(scoreVoice(list[1], VOICE_PROFILES.brakk));
    expect(scoreVoice(list[1], VOICE_PROFILES.pip)).toBeGreaterThan(scoreVoice(list[0], VOICE_PROFILES.pip));
    expect(scoreVoice(list[5], VOICE_PROFILES.pip)).toBeLessThan(0); // novelty voices are never cast
  });

  test("the cast spreads over the voices installed and stays put", () => {
    const castMap = new Map();
    const picked = ["narrator", "pip", "mara", "brakk", "ignis"].map((id) => pickVoice({ id, ...VOICE_PROFILES[id] }, list, castMap));
    expect(new Set(picked).size).toBeGreaterThanOrEqual(4);
    expect(picked).not.toContain(list[5]);
    expect(pickVoice({ id: "pip", ...VOICE_PROFILES.pip }, list, castMap)).toBe(picked[1]);
  });

  test("lines are cleaned up for speaking", () => {
    expect(spokenText("*growls* Get 'em!")).toBe("Get 'em!");
    expect(spokenText("YOU'LL PAY FOR THAT!")).toBe("You'll Pay For That!");
    expect(spokenText("I DON'T FALL!")).toBe("I Don't Fall!");
    expect(spokenText("Wait — I know this…")).toBe("Wait, I know this...");
  });
});

describe("character voices", () => {
  test("a line becomes syllables with pauses after punctuation", () => {
    const s = syllables("Hello there. Ready?");
    expect(s.length).toBeGreaterThanOrEqual(4);
    expect(s.some((x) => x.pause > 0.2)).toBe(true);
    expect(syllables("a ".repeat(80)).length).toBeLessThanOrEqual(28);
    expect(syllables("*growls*")).toHaveLength(0);
  });

  test("without Web Audio or speech (tests, old browsers) saying a line is a quiet no-op", () => {
    expect(() => say("pip", "Let's go!")).not.toThrow();
    expect(() => stopVoice()).not.toThrow();
  });
});

describe("voice settings", () => {
  test("are kept and checked on load", () => {
    const p = createProfile();
    expect(p.settings).toMatchObject({ voiceVolume: 0.8, voiceMode: "spoken" });
    const loaded = sanitizeProfile({ ...p, settings: { ...p.settings, voiceVolume: 7, voiceMode: "shout" } });
    expect(loaded.settings).toMatchObject({ voiceVolume: 1, voiceMode: "spoken" });
    const off = sanitizeProfile({ ...p, settings: { ...p.settings, voiceMode: "off", voiceVolume: 0.3 } });
    expect(off.settings).toMatchObject({ voiceVolume: 0.3, voiceMode: "off" });
  });
});
