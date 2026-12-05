import React, { useCallback, useEffect, useState } from "react";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { Button } from "../components/ui";
import { prefetchLines, say, sfx, stopVoice, useVoiceSpeaking } from "../audio";
import LegendArt from "./LegendArt";
import SceneBackdrop from "./SceneBackdrop";
import { speakerInfo } from "./speakers";

// Story scenes as motion comics: every line is a panel, and the scene plays
// itself like a short video — each panel holds for as long as its line takes
// to read, then the next one comes in. Tap (or Enter / →) to go on sooner;
// Space pauses; ← goes back.
//
// Two layouts: inline (three panels make a strip, inside the page) and
// `fullscreen` — a cinema mode that takes over the whole screen, one big
// panel at a time, used for the scenes between and before story duels.

export const PANELS_PER_STRIP = 3;

/** How long a panel holds, in ms: long enough to read its line. */
export const panelDuration = (text = "", art = null) => Math.min(6500, Math.max(2600, 1600 + text.length * 50)) + (art ? 800 : 0);

const isShout = (text) => /[A-Z]{3}/.test(text) && text === text.toUpperCase();

/**
 * One comic panel. `speaker` is who talks (speakerInfo) — null for a caption;
 * `partner` is whoever they talk to, shown smaller across the panel.
 * `fill`: fill the parent (full-screen cinema) instead of a 4:3 frame — the
 * scene's backdrop fills the screen and any illustration sits on it, whole.
 */
export function ComicPanel({ text, speaker = null, partner = null, art = null, element = "Neutral", seed = "panel", fill = false, className = "" }) {
  const caption = !speaker;
  const right = speaker?.side === "right";
  // The partner stands across from the speaker (or, under a caption, in the speaker's place).
  const partnerRight = speaker ? !right : partner?.side === "right";
  return (
    <figure
      className={`comic-panel relative overflow-hidden ${fill ? "is-fill h-full w-full" : "aspect-[4/3]"} ${className}`}
      aria-label={caption ? text : `${speaker.name}: ${text}`}
    >
      <div className="comic-pan absolute inset-0">
        {fill ? (
          <>
            <SceneBackdrop element={element} seed={seed} className="absolute inset-0 h-full w-full" />
            {art && <LegendArt scene={art} className="absolute inset-0 h-full w-full" />}
          </>
        ) : art ? (
          <LegendArt scene={art} className="h-full w-full" />
        ) : (
          <SceneBackdrop element={element} seed={seed} className="h-full w-full" />
        )}
      </div>
      {(!art || fill) && <div className={`pointer-events-none absolute inset-0 ${fill ? "comic-vignette" : "bg-slate-950/25"}`} />}

      {partner && (
        <div className={`comic-figure absolute bottom-[4%] aspect-square ${speaker ? "is-partner h-[30%]" : "h-[44%]"} ${partnerRight ? "right-[4%] from-right" : "left-[4%] from-left"}`}>
          <Portrait portrait={partner.portrait} size={120} title={partner.name} className="h-full w-full" />
        </div>
      )}
      {speaker?.portrait && (
        <div className={`comic-figure absolute bottom-[4%] aspect-square ${art ? "h-[30%]" : "h-[44%]"} ${right ? "right-[4%] from-right" : "left-[4%] from-left"}`}>
          <Portrait portrait={speaker.portrait} size={120} title={speaker.name} className="h-full w-full" />
        </div>
      )}

      {caption ? (
        <figcaption className={`comic-caption absolute left-[4%] right-[16%] ${art ? "is-low bottom-[5%]" : "top-[5%]"}`}>{text}</figcaption>
      ) : (
        <figcaption className={`comic-bubble absolute top-[6%] ${right ? "right-[5%] left-[12%] is-right" : "left-[5%] right-[12%]"} ${isShout(text) ? "is-shout" : ""}`}>
          <span className="comic-name">{speaker.name}</span>
          {text}
        </figcaption>
      )}
    </figure>
  );
}

/** The speaker and partner (whoever spoke before them, if someone else) for each line. */
function cast(lines, playerName) {
  let last = null;
  return lines.map(([speaker]) => {
    const who = speaker === "narrator" ? null : speakerInfo(speaker, playerName);
    const partner = who && last && last !== speaker ? speakerInfo(last, playerName) : null;
    if (speaker !== "narrator") last = speaker;
    return { who, partner };
  });
}

/**
 * Plays `lines` ([[speaker, text, art?], …]) as a comic. `onDone` runs from the
 * Continue button after the last panel; `end` (e.g. a choice) replaces it.
 *
 * Full screen: `fullscreen` turns on cinema mode. `label` (e.g. "Chapter 1 ·
 * Sparks") sits in the corner; `intro` ({ kicker, title }) shows a title card
 * over the first panel, for a chapter's opening scene; `onExit` adds a way out
 * (and Esc).
 */
export default function ComicPlayer({ lines, playerName, element = "Neutral", seed = "story", onDone, end, fullscreen = false, label = null, intro = null, onExit = null }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const last = i >= lines.length - 1;
  const [reachedEnd, setFinished] = useState(lines.length <= 1);
  const finished = reachedEnd && last; // the last panel has played out
  const people = cast(lines, playerName);

  // Each panel is voiced by its speaker (captions by the narrator), and the
  // panel holds until the line has been said.
  const speaking = useVoiceSpeaking();
  const [speaker, spoken] = lines[i] ?? [];
  useEffect(() => {
    if (spoken) say(speaker, spoken);
    prefetchLines(lines.slice(i + 1, i + 3)); // the next panels' recordings, so they start without a gap
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, speaker, spoken]);
  useEffect(() => () => stopVoice(), []);

  const next = useCallback(() => {
    sfx("tick");
    if (last) setFinished(true);
    else setI((n) => n + 1);
  }, [last]);
  const back = () => {
    setFinished(false);
    setI((n) => Math.max(0, n - 1));
  };
  const skip = () => {
    setI(lines.length - 1);
    setFinished(true);
  };

  useEffect(() => {
    function onKey(e) {
      if (e.target.closest?.("input, select, textarea")) return;
      if (e.key === "Enter" || e.key === "ArrowRight") {
        if (finished && end) return;
        e.preventDefault();
        if (finished) onDone?.();
        else next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "Escape" && fullscreen && onExit) {
        e.preventDefault();
        onExit();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The page behind a full-screen scene doesn't scroll.
  useEffect(() => {
    if (!fullscreen) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [fullscreen]);

  const [, text, art] = lines[i] ?? [];

  // the "video" controls: one progress segment per panel
  const progress = (
    <div className="flex items-center gap-1" aria-hidden="true">
      {lines.map((_, k) => (
        <div key={k} className="comic-progress h-3 flex-1 overflow-hidden rounded-full border-2 border-outline bg-slate-950">
          <div
            key={k === i ? `run-${i}` : "done"}
            className={`h-full rounded-full bg-amber-400 shadow-[inset_0_-2px_0_#d48a00,inset_0_1px_0_rgba(255,255,255,.45)] ${k < i || (k === i && finished) ? "w-full" : k === i ? "comic-progress-run" : "w-0"}`}
            style={k === i && !finished ? { animationDuration: `${panelDuration(text, art)}ms`, animationPlayState: playing && !speaking ? "running" : "paused" } : undefined}
            onAnimationEnd={k === i ? next : undefined}
          />
        </div>
      ))}
    </div>
  );

  const controls =
    finished && end ? (
      end
    ) : (
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button size="sm" variant="secondary" className="!w-10 !px-0" onClick={back} disabled={i === 0} aria-label="Previous panel">
            <Icon name="back" strokeWidth={3} />
          </Button>
          <Button size="sm" variant="secondary" className="!w-10 !px-0" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} disabled={finished}>
            <Icon name={playing ? "pause" : "play"} strokeWidth={3} />
          </Button>
          <span className="tabular ml-1 font-display text-sm text-white">
            {i + 1} / {lines.length}
          </span>
        </div>
        <div className="flex gap-2">
          {!finished && (
            <Button size="sm" variant="neutral" onClick={skip}>
              Skip
            </Button>
          )}
          {finished ? (
            <Button size="sm" variant="primary" onClick={() => onDone?.()} data-sfx="tick">
              Continue <Icon name="forward" />
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={next} data-sfx="none">
              Next <Icon name="forward" />
            </Button>
          )}
        </div>
      </div>
    );

  if (fullscreen) {
    return (
      <div className="comic-cinema fixed inset-0 z-50 bg-slate-950" role="dialog" aria-modal="true" aria-label={label ?? "Story scene"}>
        <button type="button" className="absolute inset-0 block h-full w-full text-left" onClick={() => !finished && next()} aria-label="Next panel" data-sfx="none">
          <ComicPanel
            key={i}
            fill
            text={text}
            art={art}
            speaker={people[i].who}
            partner={people[i].partner}
            element={element}
            seed={`${seed}-${i}`}
            className="is-current"
          />
        </button>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-5">
          {label ? (
            <span className="inline-flex rounded-full border-[3px] border-outline bg-slate-900/90 px-3 py-1 text-xs font-black text-amber-400 shadow-[inset_0_-3px_0_rgba(0,0,0,.25)]">{label}</span>
          ) : (
            <span />
          )}
          {onExit && (
            <Button size="sm" variant="neutral" className="pointer-events-auto" onClick={onExit} aria-label="Leave the story">
              <Icon name="close" strokeWidth={3} /> <span className="hidden sm:inline">Exit</span>
            </Button>
          )}
        </div>

        {intro && i === 0 && (
          <div className="cinema-title pointer-events-none absolute inset-0 grid place-items-center px-6 text-center" aria-hidden="true">
            <div>
              <div className="font-display text-sm uppercase tracking-[0.3em] text-amber-400 sm:text-base">{intro.kicker}</div>
              <div className="ec-title mt-2 text-5xl sm:text-7xl">{intro.title}</div>
            </div>
          </div>
        )}

        <div className="comic-cinema-bar absolute inset-x-0 bottom-0 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-10 sm:px-5">
          <div className="mx-auto max-w-3xl space-y-2">
            {progress}
            {controls}
          </div>
        </div>
      </div>
    );
  }

  const stripStart = Math.floor(i / PANELS_PER_STRIP) * PANELS_PER_STRIP;
  const strip = lines.slice(stripStart, i + 1);

  return (
    <div className="space-y-3">
      <button type="button" className="comic-strip block w-full text-left" onClick={() => !finished && next()} aria-label="Next panel" data-sfx="none">
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          {strip.map(([, lineText, lineArt], k) => {
            const index = stripStart + k;
            const current = index === i;
            return (
              <ComicPanel
                key={index}
                text={lineText}
                art={lineArt}
                speaker={people[index].who}
                partner={people[index].partner}
                element={element}
                seed={`${seed}-${index}`}
                className={current ? "is-current" : "is-past hidden sm:block"}
              />
            );
          })}
        </div>
      </button>
      {progress}
      {controls}
    </div>
  );
}
