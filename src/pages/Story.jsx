import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { ModifierChips } from "../components/GameUI";
import { Button, ElementIcon, Modal, Panel, Screen, SectionTitle } from "../components/ui";
import SceneBackdrop from "../story/SceneBackdrop";
import ComicPlayer, { ComicPanel } from "../story/ComicPlayer";
import { speakerInfo } from "../story/speakers";
import { CHAPTERS, VILLAIN } from "../story/chapters";
import { ARENAS } from "../scripts/arenas";
import { getOpponent } from "../scripts/opponents";
import { allyBoons, currentBeat, currentDuel, sceneLines, storyFinished } from "../scripts/story";
import { isDeckPlayable } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";

const ENDING_NAMES = { balance: "Balance restored", crowned: "The new Sovereign", free: "The free winds" };

/** Power 1–5: how hard a story duel is. */
function PowerPips({ power }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Power ${power} of 5`} title={`Power ${power} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`h-2 w-4 rounded-sm ${n <= power ? (power >= 5 ? "bg-fuchsia-400" : power >= 4 ? "bg-rose-400" : "bg-amber-300") : "bg-slate-700"}`} />
      ))}
    </span>
  );
}

function ChoiceButtons({ choice, onChoose }) {
  return (
    <div className="space-y-2">
      <p className="ec-title text-sm text-amber-200">{choice.prompt}</p>
      {choice.options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChoose(o)}
          data-sfx="choice"
          className="block w-full rounded-md border border-amber-500/40 bg-slate-950/80 px-4 py-3 text-left transition hover:border-amber-300 hover:bg-amber-400/10"
        >
          <span className="font-semibold text-amber-50">{o.label}</span>
          {o.hint && <span className="mt-0.5 block text-xs text-slate-400">{o.hint}</span>}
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
  const foeFigure = { name: opponent.shortName ?? opponent.name, portrait: opponent.portrait, side: "left" };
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
          seed={`${chapter.id}-duel-${duel.index}`}
          tilt={-0.6}
        />
      )}
      <div className="space-y-3">
        <div>
          <div className="ec-label !text-rose-300">{beat.power >= 5 ? "Final duel" : opponent.boss || opponent.rank === "boss" ? "Boss duel" : "Duel"}</div>
          <h3 className="font-display text-lg font-bold text-amber-50 sm:text-xl">{opponent.name}</h3>
          <p className="text-sm text-slate-400">
            {opponent.title} · {opponent.maxHP} HP
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          Power <PowerPips power={duel.power} />
        </div>
        {arena && (
          <p className="text-xs text-slate-400">
            <Icon name="field" className="text-amber-300" /> <b className="text-slate-200">{arena.name}</b> — {arena.text}
          </p>
        )}
        <ModifierChips modifiers={opponent.modifiers} />
        {allies.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Allies">
            {allies.map((a) => (
              <span key={a.id} className="ec-tag !border-emerald-600/60 !text-emerald-200" title={a.text}>
                <Icon name="heart" /> {a.name}: {a.text}
              </span>
            ))}
          </div>
        )}
        {playable.length > 1 && (
          <label className="block text-sm text-slate-300">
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

/** The four chapters as one timeline, running into the villain at the end. */
function StoryTimeline({ story }) {
  const villain = getOpponent(VILLAIN);
  const finished = storyFinished(story);
  const reached = story.met.includes(VILLAIN) || finished;
  return (
    <Panel className="p-4 sm:p-5">
      <SectionTitle icon="book">The timeline</SectionTitle>
      <ol className="relative grid grid-cols-5 gap-1 text-center">
        <li aria-hidden="true" className="pointer-events-none absolute left-[10%] right-[10%] top-[22px] h-0.5 bg-gradient-to-r from-orange-400/60 via-lime-400/50 to-fuchsia-500/70" />
        {CHAPTERS.map((c, i) => {
          const done = story.completed.includes(c.id);
          const current = i === story.chapter;
          const open = done || current;
          return (
            <li key={c.id} className="relative flex flex-col items-center gap-1">
              <span
                className={`grid h-11 w-11 place-items-center rounded-full border-2 bg-slate-950 text-xl ${current ? "border-amber-300 shadow-[0_0_14px_rgba(252,211,77,0.6)]" : done ? "border-emerald-400/70" : "border-slate-700 opacity-50"}`}
              >
                {open ? <ElementIcon element={c.element} /> : <Icon name="lock" className="text-slate-500" />}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                <span className="sm:hidden">Ch {i + 1}</span>
                <span className="hidden sm:inline">Chapter {i + 1}</span>
              </span>
              <span className={`text-xs font-semibold leading-tight sm:text-sm ${open ? "text-slate-100" : "text-slate-600"}`}>{open ? c.title : "???"}</span>
              {done && <Icon name="check" className="text-xs text-emerald-300" />}
            </li>
          );
        })}
        <li className="relative flex flex-col items-center gap-1">
          <Portrait portrait={villain.portrait} size={44} title={reached ? villain.name : "Unknown"} dim={!reached} className="h-11 w-11" />
          <span className="text-[10px] uppercase tracking-wider text-fuchsia-300/80">The end</span>
          <span className={`text-xs font-semibold leading-tight sm:text-sm ${reached ? "text-fuchsia-200" : "text-slate-600"}`}>{reached ? villain.shortName ?? villain.name : "???"}</span>
        </li>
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

  let body;
  if (reply) {
    body = <ComicPlayer key="reply" lines={reply.lines} playerName={playerName} element={reply.chapter.element} seed={`${reply.chapter.id}-reply`} onDone={() => setReply(null)} />;
  } else if (storyFinished(story)) {
    body = (
      <div className="space-y-2 text-center">
        <p className="ec-title text-lg text-amber-200">The story is complete — for now.</p>
        <p className="text-slate-300">
          Ending reached: {story.endings.map((e) => ENDING_NAMES[e] ?? e).join(", ") || "—"}. The road goes on: rematch any rival in Duel, walk the endless
          Journey, or go down into the Rift that Nyx tore open.
        </p>
        <Button variant="primary" onClick={() => navigate("/")}>
          Main menu
        </Button>
      </div>
    );
  } else if (beat?.type === "scene") {
    const lines = sceneLines(beat.lines, story.flags, playerName);
    body = (
      <ComicPlayer
        key={beatKey}
        lines={lines}
        playerName={playerName}
        element={chapter.element}
        seed={beatKey}
        onDone={() => !beat.choice && advanceStory()}
        end={
          beat.choice ? (
            <ChoiceButtons
              choice={beat.choice}
              onChoose={(o) => {
                const lines = sceneLines(o.reply ?? [], { ...story.flags, ...o.set }, playerName);
                if (lines.length) setReply({ lines, chapter });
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
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/80" />
          <div className="relative flex min-h-[26rem] flex-col justify-between gap-6 p-4 sm:min-h-[30rem] sm:p-6">
            <div>
              <div className="ec-label !text-amber-300 [text-shadow:0_1px_3px_#000,0_0_8px_#000]">
                Chapter {CHAPTERS.indexOf(scenery) + 1} of {CHAPTERS.length} · {scenery.subtitle}
              </div>
              <h2 className="font-display text-2xl font-bold text-amber-50 drop-shadow sm:text-3xl">{scenery.title}</h2>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-slate-950/90 p-4 sm:p-5">{body}</div>
          </div>
        </section>

        <StoryTimeline story={story} />
      </div>

      <Modal open={Boolean(finished) && !reply} onClose={() => setFinished(null)} title={finished ? `${finished.title} — complete` : ""}>
        {finished && (
          <div className="space-y-4 text-center">
            <p className="flex justify-center gap-4 text-lg font-bold">
              {finished.rewards?.shards ? (
                <span className="text-cyan-200">
                  +{finished.rewards.shards} <Icon name="shard" />
                </span>
              ) : null}
              {finished.rewards?.packs ? (
                <span className="text-fuchsia-200">
                  <Icon name="pack" /> {finished.rewards.packs} free pack{finished.rewards.packs > 1 ? "s" : ""}
                </span>
              ) : null}
            </p>
            {CHAPTERS[CHAPTERS.indexOf(finished) + 1] ? (
              <p className="text-sm text-slate-300">
                The trail leads on to <b className="text-amber-200">Chapter {CHAPTERS.indexOf(finished) + 2}: {CHAPTERS[CHAPTERS.indexOf(finished) + 1].title}</b> —{" "}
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
