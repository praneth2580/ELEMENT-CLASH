import { CHAPTERS } from "../story/chapters";
import { SPEAKER_IDS } from "../story/speakers";
import { getCard } from "./cardPool";
import { createProfile, sanitizeProfile, unlockedOpponents } from "./progression";
import { advanceStory, afterStoryDuel, beginStory, chooseStory, currentBeat, currentDuel, sanitizeStory, sceneLines, storyFinished, storyFoe } from "./story";
import { OPPONENTS } from "./opponents";

const FLAGS = { ally: ["mara", "ignis"], zephyra: ["spared", "captured"], ending: ["balance", "crowned", "free"] };

/** Plays the whole story, making the given choices and winning every duel. Returns { profile, log }. */
function playThrough(picks) {
  let p = beginStory(createProfile());
  const log = { duels: [], scenes: 0 };
  for (let guard = 0; guard < 500 && !storyFinished(p.story); guard++) {
    const at = currentBeat(p.story);
    if (at.beat.type === "duel") {
      log.duels.push(currentDuel(p.story).opponent);
      p = afterStoryDuel(p, "win");
    } else if (at.beat.choice) {
      p = chooseStory(p, picks[at.beat.choice.id]);
    } else {
      log.scenes += 1;
      p = advanceStory(p);
    }
  }
  return { profile: p, log };
}

describe("story data", () => {
  test("every speaker, foe, reward card and condition is valid", () => {
    for (const chapter of CHAPTERS) {
      expect(chapter.beats.length).toBeGreaterThan(0);
      chapter.beats.forEach((beat, i) => {
        for (const [k, v] of Object.entries(beat.when ?? {})) expect(FLAGS[k]).toContain(v);
        if (beat.type === "scene") {
          for (const l of beat.lines) {
            const [speaker] = Array.isArray(l) ? l : l.line;
            expect(SPEAKER_IDS).toContain(speaker);
          }
          for (const o of beat.choice?.options ?? []) {
            for (const [k, v] of Object.entries(o.set)) expect(FLAGS[k]).toContain(v);
            if (o.reward?.card) expect(getCard(o.reward.card)).not.toBeNull();
          }
        } else {
          const foe = storyFoe(beat, chapter.id, i);
          expect(foe.name).toBeTruthy();
          expect(foe.maxHP).toBeGreaterThan(0);
          expect(foe.reward.win).toBeGreaterThan(0);
        }
      });
    }
  });
});

describe("playing the story", () => {
  const paths = [];
  for (const ally of FLAGS.ally) for (const zephyra of FLAGS.zephyra) for (const crown of FLAGS.ending) paths.push({ ally, zephyra, crown });

  test.each(paths)("every path reaches an ending: %o", ({ ally, zephyra, crown }) => {
    const { profile, log } = playThrough({ ally, zephyra, crown });
    expect(storyFinished(profile.story)).toBe(true);
    expect(profile.story.completed).toHaveLength(CHAPTERS.length);
    expect(profile.story.endings).toEqual([crown]);
    expect(profile.story.flags).toMatchObject({ ally, zephyra, ending: crown });
    // every story rival is met along the way
    expect(new Set(profile.story.met)).toEqual(new Set(OPPONENTS.map((o) => o.id)));
    expect(profile.track.titles.length).toBe(1);
    expect(log.duels.length).toBeGreaterThan(20);
    // the ally choice gave its card
    expect(profile.collection[ally === "mara" ? "burning-frosted-strike" : "searing-magma-fist"]).toBeGreaterThan(0);
  });

  test("choices change the story: Ignis's mood, the Hollow ambush and the finale's allies", () => {
    const mara = playThrough({ ally: "mara", zephyra: "captured", crown: "free" }).log.duels;
    const ignis = playThrough({ ally: "ignis", zephyra: "spared", crown: "free" }).log.duels;
    const ignisDuel = (duels) => duels.find((d) => d.id === "ignis");
    expect(ignisDuel(mara).modifiers.map((m) => m.id)).toContain("ferocious");
    expect(ignisDuel(ignis).modifiers).toEqual([]);
    const ambush = (duels) => duels.find((d) => d.id.startsWith("story-ch6"));
    expect(ambush(mara).rank).toBe("elite");
    expect(ambush(ignis).rank).toBe("foe");
  });

  test("losing a duel leaves the story where it was; chapters pay their rewards", () => {
    let p = beginStory(createProfile());
    p = advanceStory(p); // ch1 opening scene
    expect(currentDuel(p.story).opponent.id).toBe("pip");
    expect(p.story.met).toEqual(["pip"]);
    const before = p.story;
    expect(afterStoryDuel(p, "loss").story).toEqual(before);
    p = afterStoryDuel(p, "win");
    const shards = p.shards;
    p = advanceStory(p); // closing scene → chapter complete
    expect(p.story.chapter).toBe(1);
    expect(p.shards).toBe(shards + CHAPTERS[0].rewards.shards);
  });

  test("scene lines fill in the player's name and honour conditional lines", () => {
    const lines = sceneLines([["sel", "Hello, {name}."], { when: { ending: "free" }, line: ["narrator", "Wild."] }], { ending: "balance" }, "Ash");
    expect(lines).toEqual([["sel", "Hello, Ash."]]);
  });
});

describe("rivals and saves", () => {
  test("free Duel lists only rivals met in the story (plus road foes)", () => {
    const fresh = createProfile();
    expect(unlockedOpponents(fresh)).toEqual([]);
    const met = { ...fresh, story: { ...fresh.story, met: ["pip", "mara"] } };
    expect(unlockedOpponents(met).map((o) => o.id)).toEqual(["pip", "mara"]);
  });

  test("saves from before the story keep the rivals their level unlocked", () => {
    expect(sanitizeStory(undefined, 6).met).toEqual(["pip", "mara", "brakk", "zephyra"]);
    const old = { ...createProfile(), version: 4, xp: 5000 };
    delete old.story;
    expect(sanitizeProfile(JSON.parse(JSON.stringify(old))).story.met.length).toBeGreaterThan(3);
    expect(sanitizeProfile(JSON.parse(JSON.stringify(createProfile()))).story.met).toEqual([]);
  });
});
