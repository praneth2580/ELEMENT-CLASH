// The story: where the player is in it, and everything that moves them on.
//
// profile.story = {
//   chapter, beat   — the next beat to play (an index into CHAPTERS[chapter].beats;
//                     beats whose `when` doesn't match the flags are skipped)
//   flags           — set by choices ({ ally: "mara", … })
//   choices         — { choiceId: optionId }
//   met             — rival ids met in the story (they can then be challenged in Duel)
//   completed       — chapter ids finished
//   endings         — endings reached
//   version         — STORY_VERSION; saves from an older story restart at
//                     chapter 1 (keeping the rivals met and endings reached)
// }
//
// All functions are pure (profile in → profile out).

import { CHAPTERS, CHAPTER_IDS } from "../story/chapters";
import { copyLimit, getCard } from "./cardPool";
import { generateFoe } from "./encounters";
import { OPPONENTS, getOpponent } from "./opponents";
import { emptyTrack } from "./rewards";
import { mergeTraits } from "./traits";
import { MAX_HP } from "./rules";

const RIVAL_IDS = new Set(OPPONENTS.map((o) => o.id));

/** Bumped when the chapters change shape (2: the four element chapters). */
export const STORY_VERSION = 2;

export const emptyStory = () => ({ chapter: 0, beat: 0, flags: {}, choices: {}, met: [], completed: [], endings: [], version: STORY_VERSION });

export const flagsMatch = (when, flags) => !when || Object.entries(when).every(([k, v]) => flags?.[k] === v);

export const storyFinished = (story) => story.chapter >= CHAPTERS.length;
export const currentChapter = (story) => CHAPTERS[story.chapter] ?? null;

/** Index of the first beat at or after `from` that applies with these flags, or -1 if the chapter is over. */
function nextBeatIndex(chapter, from, flags) {
  for (let i = from; i < chapter.beats.length; i++) if (flagsMatch(chapter.beats[i].when, flags)) return i;
  return -1;
}

/** The beat to play now: { beat, index, chapter } — or null when the story is finished. */
export function currentBeat(story) {
  const chapter = currentChapter(story);
  if (!chapter) return null;
  const index = nextBeatIndex(chapter, story.beat, story.flags);
  return index < 0 ? { beat: null, index: chapter.beats.length, chapter } : { beat: chapter.beats[index], index, chapter };
}

/** A scene's lines for these flags, with "{name}" filled in: [[speaker, text], …]. */
export function sceneLines(lines = [], flags = {}, playerName = "You") {
  return lines
    .map((l) => (Array.isArray(l) ? l : flagsMatch(l.when, flags) ? l.line : null))
    .filter(Boolean)
    .map(([speaker, text, art]) => (art ? [speaker, text.replaceAll("{name}", playerName), art] : [speaker, text.replaceAll("{name}", playerName)]));
}

// ---- duels ----------------------------------------------------------------------

/** The opponent object for a story duel beat (rival with overrides, or a generated road foe). */
export function storyFoe(beat, chapterId, index) {
  const f = beat.foe;
  const base = f.opponent ? getOpponent(f.opponent) : generateFoe({ ...f.generate, id: `story-${chapterId}-${index}` });
  const named = { ...(f.name ? { name: f.name } : {}), ...(f.shortName ? { shortName: f.shortName } : {}), ...(f.title ? { title: f.title } : {}) };
  return {
    ...base,
    ...named,
    ...(beat.title ? { title: beat.title } : {}),
    maxHP: beat.maxHP ?? base.maxHP ?? MAX_HP,
    modifiers: [...(base.modifiers ?? []), ...(beat.modifiers ?? [])],
    story: true,
  };
}

/** Allies who fight beside you in the big duels, by the choices you made. */
export function allyBoons(flags) {
  const out = [];
  if (flags.ally === "mara") out.push({ id: "mara", name: "Mara's tide", text: "Start with 10 shield; your heals restore +2.", traits: { startShield: 10, healBonus: 2 } });
  if (flags.ally === "ignis") out.push({ id: "ignis", name: "Ignis's flame", text: "Your attacks deal +2.", traits: { attackBonus: 2 } });
  if (flags.zephyra === "spared") out.push({ id: "zephyra", name: "Zephyra's tailwind", text: "Start with 2 extra aura.", traits: { startAura: 2 } });
  return out;
}

/** Player traits for a duel beat (ally help only where the beat says so). */
export const storyTraits = (beat, flags) => (beat?.allies ? mergeTraits(...allyBoons(flags).map((a) => a.traits)) : mergeTraits());

/** The current beat if it's a duel: { beat, index, chapter, opponent, traits } — else null. */
export function currentDuel(story) {
  const at = currentBeat(story);
  if (!at?.beat || at.beat.type !== "duel") return null;
  return { ...at, opponent: storyFoe(at.beat, at.chapter.id, at.index), traits: storyTraits(at.beat, story.flags), arena: at.beat.arena ?? null, power: at.beat.power ?? 1 };
}

// ---- moving on --------------------------------------------------------------------

/** Rivals in the upcoming beat become "met" (playable in Duel from then on). */
function meetUpcoming(story) {
  const at = currentBeat(story);
  const id = at?.beat?.type === "duel" ? at.beat.foe.opponent : null;
  return id && RIVAL_IDS.has(id) && !story.met.includes(id) ? { ...story, met: [...story.met, id] } : story;
}

function grantCard(profile, id) {
  const card = getCard(id);
  if (!card) return profile;
  const owned = profile.collection[id] || 0;
  return owned >= copyLimit(card) ? { ...profile, shards: profile.shards + 50 } : { ...profile, collection: { ...profile.collection, [id]: owned + 1 } };
}

function grantTitle(profile, title) {
  const track = profile.track ?? emptyTrack();
  return track.titles.includes(title) ? profile : { ...profile, track: { ...track, titles: [...track.titles, title] } };
}

/** Moves past the beat at `index`; finishing the chapter pays its rewards. */
function stepPast(profile, index) {
  const story = profile.story;
  const chapter = currentChapter(story);
  const next = nextBeatIndex(chapter, index + 1, story.flags);
  if (next >= 0) return { ...profile, story: meetUpcoming({ ...story, beat: next }) };
  // chapter complete
  const r = chapter.rewards ?? {};
  const done = {
    ...profile,
    shards: profile.shards + (r.shards ?? 0),
    freePacks: profile.freePacks + (r.packs ?? 0),
    story: {
      ...story,
      chapter: story.chapter + 1,
      beat: 0,
      completed: story.completed.includes(chapter.id) ? story.completed : [...story.completed, chapter.id],
      endings: story.flags.ending && !story.endings.includes(story.flags.ending) ? [...story.endings, story.flags.ending] : story.endings,
    },
  };
  if (storyFinished(done.story)) return done;
  const start = currentBeat(done.story);
  return { ...done, story: meetUpcoming({ ...done.story, beat: start.index }) };
}

/** Finishes the current scene (one without a choice, or after its choice). Grants any scene reward. */
export function advanceStory(profile) {
  const at = currentBeat(profile.story);
  if (!at?.beat || at.beat.type !== "scene" || at.beat.choice) return profile;
  const withReward = at.beat.reward?.title ? grantTitle(profile, at.beat.reward.title) : profile;
  return stepPast(withReward, at.index);
}

/** Makes a choice in the current scene: sets flags, grants its reward and moves on. */
export function chooseStory(profile, optionId) {
  const at = currentBeat(profile.story);
  const choice = at?.beat?.choice;
  const option = choice?.options.find((o) => o.id === optionId);
  if (!option) return profile;
  let next = { ...profile, story: { ...profile.story, flags: { ...profile.story.flags, ...option.set }, choices: { ...profile.story.choices, [choice.id]: option.id } } };
  if (option.reward?.card) next = grantCard(next, option.reward.card);
  if (option.reward?.shards) next = { ...next, shards: next.shards + option.reward.shards };
  return stepPast(next, at.index);
}

/** After a story duel: a win moves the story on; a loss (or forfeit) leaves it where it was. */
export function afterStoryDuel(profile, result) {
  const at = currentBeat(profile.story);
  if (!at?.beat || at.beat.type !== "duel" || result !== "win") return profile;
  return stepPast(profile, at.index);
}

/** Starts the story (marks the first rival as met if the first beat is a duel). */
export function beginStory(profile) {
  return { ...profile, story: meetUpcoming(profile.story ?? emptyStory()) };
}

/**
 * Every chapter's duels, for the story timeline:
 * [{ chapter, number, status, duels: [{ index, opponent, power, final, status }] }].
 *
 * A chapter is "done", "current" or "locked". A duel is "done" (won), "next"
 * (the next one to fight), "ahead" (later in the current chapter) or "locked"
 * (a chapter not reached). Branching duels appear once the choice behind them
 * is made. Opponents are only given for duels already reached — "ahead" and
 * "locked" ones stay a mystery.
 */
export function storyDuels(story) {
  const at = currentBeat(story);
  let nextFound = false;
  return CHAPTERS.map((chapter, number) => {
    const status = story.completed.includes(chapter.id) || number < story.chapter ? "done" : number === story.chapter ? "current" : "locked";
    const duels = chapter.beats
      .map((beat, index) => ({ beat, index }))
      .filter(({ beat }) => beat.type === "duel" && flagsMatch(beat.when, story.flags))
      .map(({ beat, index }) => {
        let s = "locked";
        if (status === "done") s = "done";
        else if (status === "current") {
          if (index < at.index) s = "done";
          else if (!nextFound) {
            s = "next";
            nextFound = true;
          } else s = "ahead";
        }
        const known = s === "done" || s === "next";
        return { index, power: beat.power ?? 1, final: (beat.power ?? 1) >= 5, status: s, opponent: known ? storyFoe(beat, chapter.id, index) : null };
      });
    return { chapter, number, status, duels };
  });
}

/** Story progress, for menus: { chapterNo, total, title, subtitle, finished }. */
export function storyProgress(story) {
  const chapter = currentChapter(story);
  return { chapterNo: Math.min(story.chapter + 1, CHAPTERS.length), total: CHAPTERS.length, title: chapter?.title, subtitle: chapter?.subtitle, finished: !chapter };
}

/**
 * Sanitises saved story data. Saves from before the story existed keep the
 * rivals their level had unlocked (`legacyLevel`), so nobody loses access.
 */
export function sanitizeStory(raw, legacyLevel = 0) {
  const fresh = emptyStory();
  if (!raw || typeof raw !== "object") {
    return { ...fresh, met: OPPONENTS.filter((o) => legacyLevel > 0 && o.unlockLevel <= legacyLevel).map((o) => o.id) };
  }
  const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
  const met = Array.isArray(raw.met) ? [...new Set(raw.met.filter((id) => RIVAL_IDS.has(id)))] : [];
  const endings = Array.isArray(raw.endings) ? raw.endings.filter((e) => typeof e === "string") : [];
  // An older story: its chapters no longer exist, so start again from chapter 1.
  if (raw.version !== STORY_VERSION) return { ...fresh, met, endings };
  const chapter = Math.min(count(raw.chapter), CHAPTERS.length);
  const beatsInChapter = CHAPTERS[chapter]?.beats.length ?? 0;
  const strings = (obj) => Object.fromEntries(Object.entries(obj && typeof obj === "object" ? obj : {}).filter(([k, v]) => typeof k === "string" && typeof v === "string"));
  return {
    chapter,
    beat: Math.min(count(raw.beat), beatsInChapter),
    flags: strings(raw.flags),
    choices: strings(raw.choices),
    met,
    completed: Array.isArray(raw.completed) ? raw.completed.filter((id) => CHAPTER_IDS.includes(id)) : [],
    endings,
    version: STORY_VERSION,
  };
}
