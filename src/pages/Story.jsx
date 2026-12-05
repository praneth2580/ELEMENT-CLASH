import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { ModifierChips } from "../components/GameUI";
import { Button, ElementIcon, Modal, Panel, Screen, SectionTitle } from "../components/ui";
import SceneBackdrop from "../story/SceneBackdrop";
import ComicPlayer, { ComicPanel } from "../story/ComicPlayer";
import { speakerInfo } from "../story/speakers";
import { CHAPTERS } from "../story/chapters";
import { ARENAS } from "../scripts/arenas";
import { allyBoons, currentBeat, currentDuel, sceneLines, storyDuels, storyFinished } from "../scripts/story";
import { isDeckPlayable } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";

const ENDING_NAMES = { balance: "Balance restored", crowned: "The new Sovereign", free: "The free winds" };

/** Power 1–5: how hard a story duel is. */
function PowerPips({ power }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Power ${power} of 5`} title={`Power ${power} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`h-3.5 w-5 rounded-full border-2 border-outline ${
            n <= power
              ? `${power >= 5 ? "bg-violet-500" : power >= 4 ? "bg-rose-500" : "bg-amber-400"} shadow-[inset_0_-2px_0_rgba(0,0,0,.25),inset_0_1px_0_rgba(255,255,255,.45)]`
              : "bg-slate-950"
          }`}
        />
      ))}
    </span>
  );
}

function ChoiceButtons({ choice, onChoose }) {
  return (
    <div className="space-y-2">
      <p className="ec-title text-lg">{choice.prompt}</p>
      {choice.options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChoose(o)}
          data-sfx="choice"
          className="block min-h-[48px] w-full rounded-[1rem] border-[3px] border-outline bg-[#1f86ff] px-4 py-3 text-left shadow-[inset_0_-5px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.3),0_3px_0_#0b1b45] transition-[transform,box-shadow,filter] hover:brightness-110 active:translate-y-[3px] active:shadow-[inset_0_-2px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.3)]"
        >
          <span className="ec-title text-base">{o.label}</span>
          {o.hint && <span className="mt-0.5 block text-xs font-extrabold text-white/90">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

/** The pre-duel panel: the foe's comic panel, then where, how hard, your allies and your deck. */
function DuelBeat({ duel, chapter, onFight }) {
  const { profile } = useProfile();
  const { opponent, beat } = duel;
  const allies = beat.allies ? allyBoons(profile.story.flags) : [];
  const playable = profile.decks.filter((d) => isDeckPlayable(profile, d));
  const [deckId, setDeckId] = useState(playable.some((d) => d.id === profile.activeDeckId) ? profile.activeDeckId : playable[0]?.id);
  const [speakerId, text] = sceneLines([beat.intro], profile.story.flags, profile.playerName)[0] ?? [];
  const arena = ARENAS[duel.arena];
  const foeFigure = { id: opponent.id, name: opponent.shortName ?? opponent.name, portrait: opponent.portrait, side: "left" };
  const speaker = speakerId && speakerId !== "narrator" ? speakerInfo(speakerId, profile.playerName) : null;
  const foeSpeaks = speakerId === opponent.id;

  return (
    <div className="grid gap-4 sm:grid-cols-[1.1fr_1fr] sm:items-start">
      {text && (
        <ComicPanel
          text={text}
          speaker={speaker}
          partner={foeSpeaks ? null : foeFigure}
          element={chapter.element}
          place={beat.place}
          seed={`${chapter.id}-duel-${duel.index}`}
        />
      )}
      <div className="space-y-3">
        <div>
          <div className="text-[11px] font-black uppercase tracking-wide text-rose-400">{beat.power >= 5 ? "Final duel" : opponent.boss || opponent.rank === "boss" ? "Boss duel" : "Duel"}</div>
          <h3 className="ec-title mt-0.5 text-2xl sm:text-3xl">{opponent.name}</h3>
          <p className="text-sm font-extrabold text-slate-300">
            {opponent.title} · {opponent.maxHP} HP
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-amber-400">
          Power <PowerPips power={duel.power} />
        </div>
        {arena && (
          <p className="text-xs text-slate-300">
            <Icon name="field" className="text-amber-400" /> <b className="font-black text-white">{arena.name}</b> — {arena.text}
          </p>
        )}
        <ModifierChips modifiers={opponent.modifiers} />
        {allies.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Allies">
            {allies.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1 rounded-full border-2 border-outline bg-emerald-500 px-2.5 py-0.5 text-xs font-black text-white shadow-[inset_0_-3px_0_#2f9a06]"
                title={a.text}
              >
                <Icon name="heart" /> {a.name}: {a.text}
              </span>
            ))}
          </div>
        )}
        {playable.length > 1 && (
          <label className="block text-sm font-extrabold text-slate-200">
            Deck{" "}
            <select className="ec-input ml-1 inline-block w-auto" value={deckId} onChange={(e) => setDeckId(e.target.value)} aria-label="Deck">
              {playable.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <Button variant="primary" size="lg" className="w-full sm:w-auto" disabled={!deckId} onClick={() => onFight(deckId)}>
          <Icon name="swords" /> Fight
        </Button>
      </div>
    </div>
  );
}

/** One duel on the timeline: the foe's portrait (or a locked "?"), their name, how hard it is, and where you are. */
function DuelNode({ duel }) {
  const { status, opponent, power } = duel;
  const known = Boolean(opponent);
  const label = known ? opponent.shortName ?? opponent.name : "???";
  return (
    <li className="flex w-[4.75rem] shrink-0 flex-col items-center gap-1 text-center" aria-label={`${label}: ${status === "done" ? "won" : status === "next" ? "next duel" : "not reached yet"}`}>
      <span className={`relative rounded-[1.1rem] ${status === "next" ? "shadow-[0_0_0_3px_#fac602,0_0_18px_rgba(250,198,2,.55)]" : ""}`}>
        {known ? (
          <Portrait portrait={opponent.portrait} size={56} title={label} />
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-[1.1rem] border-[3px] border-outline bg-muted-500 shadow-[inset_0_-4px_0_#2a2c4d]">
            <Icon name="lock" className="text-slate-300" />
          </span>
        )}
        {status === "done" && (
          <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-[3px] border-outline bg-emerald-500 text-white">
            <Icon name="check" strokeWidth={4} className="text-xs" />
          </span>
        )}
        {duel.final && known && <Icon name="crown" className="absolute -top-3 left-1/2 -translate-x-1/2 text-amber-400 drop-shadow-[0_1px_0_#0b1b45]" />}
      </span>
      <span className={`w-full truncate text-[11px] font-black leading-tight ${known ? "text-white" : "text-slate-400"}`}>{label}</span>
      {status === "next" ? (
        <span className="rounded-full bg-amber-400 px-1.5 text-[10px] font-black uppercase text-slate-950">Next</span>
      ) : (
        <span className="flex gap-0.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`h-1.5 w-2 rounded-full ${n <= power && status !== "locked" ? (power >= 5 ? "bg-violet-500" : power >= 4 ? "bg-rose-500" : "bg-amber-400") : "bg-slate-700"}`} />
          ))}
        </span>
      )}
    </li>
  );
}

/** The story as a timeline: each chapter, and every duel in it — won, next, or still to come. */
export function StoryTimeline({ story }) {
  const chapters = storyDuels(story);
  return (
    <Panel className="p-4 sm:p-5">
      <SectionTitle icon="book">The timeline</SectionTitle>
      <ol className="relative space-y-3">
        {/* the line running down through the chapters */}
        <li aria-hidden="true" className="pointer-events-none absolute bottom-6 left-[22px] top-6 w-2.5 rounded-full border-2 border-outline bg-slate-950" />
        {chapters.map(({ chapter, number, status, duels }) => {
          const open = status !== "locked";
          return (
            <li key={chapter.id} className="relative flex gap-3">
              <span
                className={`relative z-[1] grid h-11 w-11 shrink-0 place-items-center rounded-full border-[3px] border-outline text-xl ${
                  status === "current"
                    ? "bg-amber-400 shadow-[inset_0_-4px_0_#d48a00,inset_0_3px_0_rgba(255,255,255,.4),0_0_0_3px_#fff]"
                    : status === "done"
                    ? "bg-[#1f86ff] shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.35)]"
                    : "bg-muted-500 shadow-[inset_0_-4px_0_#2a2c4d]"
                }`}
              >
                {open ? (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-950">
                    <ElementIcon element={chapter.element} />
                  </span>
                ) : (
                  <Icon name="lock" className="text-slate-300" />
                )}
              </span>
              <div className="min-w-0 flex-1 rounded-[1rem] border-[3px] border-outline bg-slate-900/80 p-2.5 shadow-[inset_0_-3px_0_rgba(0,0,0,.25)]">
                <div className="mb-2 flex items-baseline gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wide text-amber-400">Chapter {number + 1}</span>
                  <span className={`truncate text-sm font-black ${open ? "text-white" : "text-slate-400"}`}>{open ? chapter.title : "???"}</span>
                  {status === "done" && <Icon name="check" strokeWidth={3.5} className="text-sm text-emerald-400" />}
                  <span className="ml-auto shrink-0 text-[11px] font-extrabold text-slate-400">
                    {duels.filter((d) => d.status === "done").length}/{duels.length} duels
                  </span>
                </div>
                <ol className="flex gap-1.5 overflow-x-auto pb-1">
                  {duels.map((d) => (
                    <DuelNode key={d.index} duel={d} />
                  ))}
                </ol>
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

export default function Story() {
  const { profile, advanceStory, chooseStory } = useProfile();
  const navigate = useNavigate();
  const { story, playerName } = profile;
  const [reply, setReply] = useState(null); // a choice's reply lines, shown before moving on
  const [finished, setFinished] = useState(null); // a chapter just completed: shows its rewards
  const at = currentBeat(story);
  const chapter = at?.chapter;

  // When the chapter index moves on, celebrate the one just finished.
  const [seenChapter, setSeenChapter] = useState(story.chapter);
  useEffect(() => {
    if (story.chapter > seenChapter) setFinished(CHAPTERS[story.chapter - 1]);
    setSeenChapter(story.chapter);
  }, [story.chapter, seenChapter]);

  const beat = at?.beat;
  const duel = beat?.type === "duel" ? currentDuel(story) : null;
  // The backdrop shows the chapter just finished while its reward / reply is up.
  const scenery = reply?.chapter ?? chapter ?? CHAPTERS[CHAPTERS.length - 1];
  const beatKey = `${story.chapter}-${at?.index}`;
  // Scenes play full screen; this names the chapter in their corner.
  const chapterLabel = (c) => `Chapter ${CHAPTERS.indexOf(c) + 1} · ${c.title}`;
  const leave = () => navigate("/");

  let body;
  if (reply) {
    body = (
      <ComicPlayer
        key="reply"
        fullscreen
        label={chapterLabel(reply.chapter)}
        onExit={leave}
        lines={reply.lines}
        playerName={playerName}
        element={reply.chapter.element}
        place={reply.place}
        seed={`${reply.chapter.id}-reply`}
        onDone={() => setReply(null)}
      />
    );
  } else if (storyFinished(story)) {
    body = (
      <div className="space-y-2 text-center">
        <p className="ec-title text-2xl">The story is complete — for now.</p>
        <p className="text-slate-200">
          Ending reached: {story.endings.map((e) => ENDING_NAMES[e] ?? e).join(", ") || "—"}. The road goes on: rematch any rival in Duel, walk the endless
          Journey, or go down into the Rift that Nyx tore open.
        </p>
        <Button variant="primary" onClick={() => navigate("/")}>
          Main menu
        </Button>
      </div>
    );
  } else if (beat?.type === "scene" && finished) {
    // The chapter-complete rewards are up; the next scene waits for them to close.
    body = <p className="text-center font-extrabold text-slate-200">{chapterLabel(chapter)} is about to begin…</p>;
  } else if (beat?.type === "scene") {
    const lines = sceneLines(beat.lines, story.flags, playerName);
    body = (
      <ComicPlayer
        key={beatKey}
        fullscreen
        label={chapterLabel(chapter)}
        intro={at.index === 0 ? { kicker: `Chapter ${story.chapter + 1}`, title: chapter.title } : null}
        onExit={leave}
        lines={lines}
        playerName={playerName}
        element={chapter.element}
        place={beat.place}
        seed={beatKey}
        onDone={() => !beat.choice && advanceStory()}
        end={
          beat.choice ? (
            <ChoiceButtons
              choice={beat.choice}
              onChoose={(o) => {
                const lines = sceneLines(o.reply ?? [], { ...story.flags, ...o.set }, playerName);
                if (lines.length) setReply({ lines, chapter, place: beat.place });
                chooseStory(o.id);
              }}
            />
          ) : null
        }
      />
    );
  } else if (duel) {
    body = <DuelBeat key={beatKey} duel={duel} chapter={chapter} onFight={(deckId) => navigate("/battle", { state: { mode: "story", deckId } })} />;
  }

  return (
    <Screen title="Story">
      <div className="space-y-4">
        <section className="ec-panel relative overflow-hidden" aria-label="Story scene">
          <SceneBackdrop element={scenery.element} seed={scenery.id} className="absolute inset-0 h-full w-full" />
          <div className="pointer-events-none absolute inset-0 bg-slate-950/35" />
          <div className="relative flex min-h-[26rem] flex-col justify-between gap-6 p-4 sm:min-h-[30rem] sm:p-6">
            <div>
              <span className="inline-flex rounded-full border-[3px] border-outline bg-slate-900 px-3 py-1 text-xs font-black text-amber-400 shadow-[inset_0_-3px_0_rgba(0,0,0,.25)]">
                Chapter {CHAPTERS.indexOf(scenery) + 1} of {CHAPTERS.length} · {scenery.subtitle}
              </span>
              <h2 className="ec-title mt-2 text-3xl sm:text-4xl">{scenery.title}</h2>
            </div>
            <div className="rounded-[1.1rem] border-[3px] border-outline bg-slate-900/95 p-3 shadow-[inset_0_3px_0_rgba(255,255,255,.08),0_4px_0_rgba(11,27,69,.55)] sm:p-5">{body}</div>
          </div>
        </section>

        <StoryTimeline story={story} />
      </div>

      <Modal open={Boolean(finished) && !reply} onClose={() => setFinished(null)} title={finished ? `${finished.title} — complete` : ""}>
        {finished && (
          <div className="space-y-4 text-center">
            <p className="tabular flex flex-wrap justify-center gap-3 font-display text-xl">
              {finished.rewards?.shards ? (
                <span className="reward-pop inline-flex items-center gap-1.5 rounded-[1rem] border-[3px] border-outline bg-slate-950 px-4 py-2 text-cyan-300">
                  +{finished.rewards.shards} <Icon name="shard" />
                </span>
              ) : null}
              {finished.rewards?.packs ? (
                <span className="reward-pop inline-flex items-center gap-1.5 rounded-[1rem] border-[3px] border-outline bg-violet-500 px-4 py-2 text-white shadow-[inset_0_-4px_0_#5f22b8]" style={{ animationDelay: "120ms" }}>
                  <Icon name="pack" /> {finished.rewards.packs} free pack{finished.rewards.packs > 1 ? "s" : ""}
                </span>
              ) : null}
            </p>
            {CHAPTERS[CHAPTERS.indexOf(finished) + 1] ? (
              <p className="text-sm text-slate-200">
                The trail leads on to <b className="font-black text-amber-400">Chapter {CHAPTERS.indexOf(finished) + 2}: {CHAPTERS[CHAPTERS.indexOf(finished) + 1].title}</b> —{" "}
                {CHAPTERS[CHAPTERS.indexOf(finished) + 1].subtitle}.
              </p>
            ) : null}
            <Button className="w-full" variant="primary" onClick={() => setFinished(null)}>
              {storyFinished(story) ? "Close" : "On to the next chapter"}
            </Button>
          </div>
        )}
      </Modal>
    </Screen>
  );
}
