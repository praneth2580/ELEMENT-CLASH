import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { ModifierChips } from "../components/GameUI";
import { Button, Modal, Panel, Screen, SectionTitle } from "../components/ui";
import SceneBackdrop from "../story/SceneBackdrop";
import { speakerInfo } from "../story/speakers";
import { CHAPTERS } from "../story/chapters";
import { allyBoons, currentBeat, currentDuel, sceneLines, storyFinished } from "../scripts/story";
import { isDeckPlayable } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";
import { sfx } from "../audio";

const ENDING_NAMES = { balance: "Balance restored", crowned: "The new Sovereign", free: "The free winds" };

/** One line of dialogue: portrait on the speaker's side, name plate, text. */
function DialogueLine({ speaker, text, playerName }) {
  const info = speakerInfo(speaker, playerName);
  const narrator = info.side === "none";
  return (
    <div className={`flex items-end gap-3 ${info.side === "right" ? "flex-row-reverse text-right" : ""}`}>
      {info.portrait && <Portrait portrait={info.portrait} size={72} title={info.name} className="h-14 w-14 shrink-0 drop-shadow-xl sm:h-[72px] sm:w-[72px]" />}
      <div className="min-w-0 flex-1">
        {info.name && <div className="ec-title text-xs text-amber-300 sm:text-sm">{info.name}</div>}
        <p className={`mt-0.5 text-[15px] leading-relaxed sm:text-base ${narrator ? "font-serif italic text-slate-300" : "text-slate-100"}`}>{text}</p>
      </div>
    </div>
  );
}

/** Plays a list of lines one at a time; calls onDone after the last. `end` renders instead of "Next" at the end. */
function LinePlayer({ lines, playerName, onDone, end }) {
  const [i, setI] = useState(0);
  const last = i >= lines.length - 1;
  const next = () => (last ? onDone?.() : setI((n) => n + 1));

  useEffect(() => {
    function onKey(e) {
      if ((e.key === "Enter" || e.key === " ") && !(last && end)) {
        e.preventDefault();
        sfx("tick");
        next();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const [speaker, text] = lines[Math.min(i, lines.length - 1)] ?? ["narrator", ""];
  return (
    <div className="space-y-3">
      <button type="button" className="block w-full text-left" onClick={() => !(last && end) && next()} aria-label="Next line" data-sfx="tick">
        <DialogueLine speaker={speaker} text={text} playerName={playerName} />
      </button>
      {last && end ? (
        end
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            {i + 1} / {lines.length}
          </span>
          <div className="flex gap-2">
            {!last && (
              <Button size="sm" variant="ghost" onClick={() => setI(lines.length - 1)}>
                Skip
              </Button>
            )}
            <Button size="sm" variant="primary" onClick={next} data-sfx="tick">
              {last ? "Continue" : "Next"} <Icon name="forward" />
            </Button>
          </div>
        </div>
      )}
    </div>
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

/** The pre-duel panel: who you face, its modifiers, your allies, your deck. */
function DuelBeat({ duel, onFight }) {
  const { profile } = useProfile();
  const { opponent, beat } = duel;
  const allies = beat.allies ? allyBoons(profile.story.flags) : [];
  const playable = profile.decks.filter((d) => isDeckPlayable(profile, d));
  const [deckId, setDeckId] = useState(playable.some((d) => d.id === profile.activeDeckId) ? profile.activeDeckId : playable[0]?.id);
  const [speaker, text] = sceneLines([beat.intro], profile.story.flags, profile.playerName)[0] ?? [];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Portrait portrait={opponent.portrait} size={88} title={opponent.name} className="h-16 w-16 shrink-0 drop-shadow-xl sm:h-[88px] sm:w-[88px]" />
        <div className="min-w-0">
          <div className="ec-label !text-rose-300">{opponent.boss ? "Boss duel" : "Duel"}</div>
          <h3 className="font-display text-lg font-bold text-amber-50 sm:text-xl">{opponent.name}</h3>
          <p className="text-sm text-slate-400">
            {opponent.title} · {opponent.maxHP} HP
          </p>
        </div>
      </div>
      {speaker && <DialogueLine speaker={speaker} text={text} playerName={profile.playerName} />}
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
  );
}

function ChapterBook({ story }) {
  return (
    <Panel className="p-4 sm:p-5">
      <SectionTitle icon="book">Chapters</SectionTitle>
      <ol className="space-y-1.5">
        {CHAPTERS.map((c, i) => {
          const done = story.completed.includes(c.id);
          const current = i === story.chapter;
          const firstAct = c.act === "regions" && CHAPTERS[i - 1]?.act === "main";
          return (
            <React.Fragment key={c.id}>
              {firstAct && <li className="ec-label pt-2 !text-amber-300">After the crown: the region acts</li>}
              <li className={`flex items-center gap-2 rounded border px-3 py-2 text-sm ${current ? "border-amber-400/70 bg-amber-400/10" : "border-slate-800"} ${!done && !current ? "opacity-50" : ""}`}>
                <Icon name={done ? "check" : current ? "play" : "lock"} className={done ? "text-emerald-300" : current ? "text-amber-300" : "text-slate-500"} />
                <span className="min-w-0 flex-1 truncate">
                  <b className="text-slate-100">{c.act === "main" ? `Chapter ${i + 1}` : c.subtitle}:</b> {done || current ? c.title : "???"}
                </span>
              </li>
            </React.Fragment>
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

  let body;
  if (reply) {
    body = <LinePlayer key="reply" lines={reply.lines} playerName={playerName} onDone={() => setReply(null)} />;
  } else if (storyFinished(story)) {
    body = (
      <div className="space-y-2 text-center">
        <p className="ec-title text-lg text-amber-200">The story is complete — for now.</p>
        <p className="text-slate-300">
          Ending reached: {story.endings.map((e) => ENDING_NAMES[e] ?? e).join(", ") || "—"}. The road goes on: free duels, the endless journey and the Rift await.
        </p>
        <Button variant="primary" onClick={() => navigate("/")}>
          Main menu
        </Button>
      </div>
    );
  } else if (beat?.type === "scene") {
    const lines = sceneLines(beat.lines, story.flags, playerName);
    body = (
      <LinePlayer
        key={beatKey}
        lines={lines}
        playerName={playerName}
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
    body = <DuelBeat key={beatKey} duel={duel} onFight={(deckId) => navigate("/battle", { state: { mode: "story", deckId } })} />;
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
                {scenery.act === "main" ? `Chapter ${CHAPTERS.indexOf(scenery) + 1} · ${scenery.subtitle}` : scenery.subtitle}
              </div>
              <h2 className="font-display text-2xl font-bold text-amber-50 drop-shadow sm:text-3xl">{scenery.title}</h2>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-slate-950/85 p-4 backdrop-blur-sm sm:p-5">{body}</div>
          </div>
        </section>

        <ChapterBook story={story} />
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
            <Button className="w-full" variant="primary" onClick={() => setFinished(null)}>
              {storyFinished(story) ? "Close" : "On to the next chapter"}
            </Button>
          </div>
        )}
      </Modal>
    </Screen>
  );
}
