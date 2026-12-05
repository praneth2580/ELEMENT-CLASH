import { CHAPTERS, VILLAIN } from "../story/chapters";
import { ARENAS } from "./arenas";
import { SPEAKER_IDS } from "../story/speakers";
import { getCard } from "./cardPool";
import { createProfile, sanitizeProfile, unlockedOpponents } from "./progression";
import { LEGEND_SCENES } from "../story/LegendArt";
import { STORY_VERSION, advanceStory, afterStoryDuel, beginStory, chooseStory, currentBeat, currentDuel, sanitizeStory, sceneLines, storyFinished, storyFoe } from "./story";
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
          expect(ARENAS[beat.arena]).toBeTruthy(); // every duel is fought somewhere in the story
          expect(beat.power).toBeGreaterThanOrEqual(1);
          expect(beat.power).toBeLessThanOrEqual(5);
        }
      });
    }
  });
});

describe("the timeline", () => {
  test("four chapters, one per element, each a step up in power, ending with the villain", () => {
    expect(CHAPTERS.map((c) => c.element)).toEqual(["Fire", "Water", "Earth", "Air"]);
    const peak = CHAPTERS.map((c) => Math.max(...c.beats.filter((b) => b.type === "duel").map((b) => b.power)));
    for (let i = 1; i < peak.length; i++) expect(peak[i]).toBeGreaterThanOrEqual(peak[i - 1]);
    const finale = CHAPTERS.at(-1).beats.filter((b) => b.type === "duel").at(-1);
    expect(finale.foe.opponent).toBe(VILLAIN);
    expect(finale.power).toBe(5);
    expect(finale.allies).toBe(true);
  });

  test("the villain is foreshadowed: every chapter before the last has a void-threaded boss or Nyx herself", () => {
    for (const chapter of CHAPTERS.slice(0, -1)) {
      const duels = chapter.beats.filter((b) => b.type === "duel");
      expect(duels.some((b) => b.foe.opponent === VILLAIN || /void/i.test(b.foe.title ?? ""))).toBe(true);
    }
  });

  test("scene lines stay comic-short", () => {
    for (const chapter of CHAPTERS)
      for (const beat of chapter.beats)
        for (const l of beat.lines ?? []) expect((Array.isArray(l) ? l : l.line)[1].length).toBeLessThanOrEqual(80);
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
    expect(log.duels.length).toBeGreaterThanOrEqual(12);
    // the ally choice gave its card
    expect(profile.collection[ally === "mara" ? "burning-frosted-strike" : "searing-magma-fist"]).toBeGreaterThan(0);
  });

  test("choices change the story: the climb up the storm and the finale's allies", () => {
    const captured = playThrough({ ally: "mara", zephyra: "captured", crown: "free" }).log.duels;
    const spared = playThrough({ ally: "ignis", zephyra: "spared", crown: "free" }).log.duels;
    const storm = (duels) => duels.find((d) => d.id.startsWith("story-air"));
    expect(storm(captured).rank).toBe("elite");
    expect(storm(spared).rank).toBe("foe");
  });

  test("losing a duel leaves the story where it was; chapters pay their rewards", () => {
    let p = beginStory(createProfile());
    p = advanceStory(p); // the opening comic
    const first = currentDuel(p.story);
    expect(first.opponent.id).toBe("pip");
    expect(first.arena).toBe("nexus");
    expect(p.story.met).toEqual(["pip"]);
    const before = p.story;
    expect(afterStoryDuel(p, "loss").story).toEqual(before);
    let shards = p.shards;
    for (let guard = 0; guard < 50 && p.story.chapter === 0; guard++) {
      const at = currentBeat(p.story);
      if (at.beat.type === "duel") p = afterStoryDuel(p, "win");
      else {
        if (at.index === at.chapter.beats.length - 1) shards = p.shards;
        p = advanceStory(p);
      }
    }
    expect(p.story.chapter).toBe(1);
    expect(p.shards).toBe(shards + CHAPTERS[0].rewards.shards);
  });

  test("scene lines fill in the player's name and honour conditional lines", () => {
    const lines = sceneLines([["sel", "Hello, {name}."], { when: { ending: "free" }, line: ["narrator", "Wild."] }], { ending: "balance" }, "Ash");
    expect(lines).toEqual([["sel", "Hello, Ash."]]);
  });

  test("a line's illustration is kept, and every one named in the story exists", () => {
    expect(sceneLines([["narrator", "Hi, {name}.", "winds"]], {}, "Ash")).toEqual([["narrator", "Hi, Ash.", "winds"]]);
    const named = CHAPTERS.flatMap((c) => c.beats.flatMap((b) => b.lines ?? [])).map((l) => (Array.isArray(l) ? l : l.line)[2]).filter(Boolean);
    expect(named.length).toBeGreaterThan(0);
    for (const art of named) expect(LEGEND_SCENES).toContain(art);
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

  test("a save from the old nine-chapter story restarts at chapter 1, keeping rivals met and endings", () => {
    const old = { chapter: 7, beat: 2, flags: { ally: "mara" }, choices: { ally: "mara" }, met: ["pip", "mara", "nyx"], completed: ["ch1", "ch2"], endings: ["free"] };
    const story = sanitizeStory(old);
    expect(story).toMatchObject({ chapter: 0, beat: 0, flags: {}, completed: [], met: ["pip", "mara", "nyx"], endings: ["free"], version: STORY_VERSION });
    // …and a current save is kept as it is
    const current = { ...old, chapter: 2, beat: 1, completed: ["fire", "water"], version: STORY_VERSION };
    expect(sanitizeStory(current)).toMatchObject({ chapter: 2, beat: 1, completed: ["fire", "water"], flags: { ally: "mara" } });
  });
});

describe("the story timeline's duels", () => {
  const { storyDuels, emptyStory } = require("./story");
  const duelIndexes = (c) => CHAPTERS[c].beats.map((b, i) => (b.type === "duel" && !b.when ? i : -1)).filter((i) => i >= 0);

  test("a new story: the first duel is next (and named), the rest of the chapter is a mystery, later chapters locked", () => {
    const t = storyDuels(emptyStory());
    expect(t[0].status).toBe("current");
    expect(t[0].duels[0]).toMatchObject({ status: "next" });
    expect(t[0].duels[0].opponent.name).toBeTruthy();
    expect(t[0].duels.slice(1).every((d) => d.status === "ahead" && d.opponent === null)).toBe(true);
    expect(t.slice(1).every((c) => c.status === "locked" && c.duels.every((d) => d.status === "locked" && d.opponent === null))).toBe(true);
  });

  test("partway through a chapter: duels already fought are done, the next one is next", () => {
    const [first, second] = duelIndexes(0);
    const t = storyDuels({ ...emptyStory(), beat: first + 1 });
    expect(t[0].duels[0].status).toBe("done");
    expect(t[0].duels[1]).toMatchObject({ index: second, status: "next" });
  });

  test("finished chapters show every duel done, with its opponent; exactly one duel is ever next", () => {
    const t = storyDuels({ ...emptyStory(), chapter: 2, completed: [CHAPTERS[0].id, CHAPTERS[1].id] });
    expect(t[0].duels.every((d) => d.status === "done" && d.opponent)).toBe(true);
    expect(t[1].duels.every((d) => d.status === "done")).toBe(true);
    expect(t.flatMap((c) => c.duels).filter((d) => d.status === "next")).toHaveLength(1);
  });

  test("a branching duel only appears once the choice behind it is made", () => {
    const count = (flags) => storyDuels({ ...emptyStory(), flags }).flatMap((c) => c.duels).length;
    expect(count({ zephyra: "spared" })).toBeGreaterThan(count({}));
  });
});
