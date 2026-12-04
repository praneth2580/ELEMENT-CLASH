import React, { useCallback, useEffect, useState } from "react";
import Icon from "../components/Icon";
import Portrait from "../components/Portrait";
import { Button } from "../components/ui";
import { sfx } from "../audio";
import LegendArt from "./LegendArt";
import SceneBackdrop from "./SceneBackdrop";
import { speakerInfo } from "./speakers";

// Story scenes as motion comics: every line is a panel, three panels make a
// strip, and the strip plays itself like a short video — each panel holds for
// as long as its line takes to read, then the next one slides in. Tap (or
// Enter / →) to go on sooner; Space pauses; ← goes back.

export const PANELS_PER_STRIP = 3;

/** How long a panel holds, in ms: long enough to read its line. */
export const panelDuration = (text = "", art = null) => Math.min(6500, Math.max(2600, 1600 + text.length * 50)) + (art ? 800 : 0);

const isShout = (text) => /[A-Z]{3}/.test(text) && text === text.toUpperCase();

/**
 * One comic panel. `speaker` is who talks (speakerInfo) — null for a caption;
 * `partner` is whoever they talk to, shown smaller across the panel.
 */
export function ComicPanel({ text, speaker = null, partner = null, art = null, element = "Neutral", seed = "panel", tilt = 0, className = "" }) {
  const caption = !speaker;
  const right = speaker?.side === "right";
  // The partner stands across from the speaker (or, under a caption, in the speaker's place).
  const partnerRight = speaker ? !right : partner?.side === "right";
  return (
    <figure
      className={`comic-panel relative aspect-[4/3] overflow-hidden ${className}`}
      style={{ "--tilt": `${tilt}deg` }}
      aria-label={caption ? text : `${speaker.name}: ${text}`}
    >
      <div className="comic-pan absolute inset-0">
        {art ? (
          <LegendArt scene={art} className="h-full w-full" />
        ) : (
          <SceneBackdrop element={element} seed={seed} className="h-full w-full" />
        )}
      </div>
      <div className="comic-halftone pointer-events-none absolute inset-0" />
      {!art && <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />}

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
        <figcaption className={`comic-caption absolute left-[4%] right-[16%] ${art ? "bottom-[5%]" : "top-[5%]"}`}>{text}</figcaption>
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
 */
export default function ComicPlayer({ lines, playerName, element = "Neutral", seed = "story", onDone, end }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const last = i >= lines.length - 1;
  const [reachedEnd, setFinished] = useState(lines.length <= 1);
  const finished = reachedEnd && last; // the last panel has played out
  const people = cast(lines, playerName);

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
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const stripStart = Math.floor(i / PANELS_PER_STRIP) * PANELS_PER_STRIP;
  const strip = lines.slice(stripStart, i + 1);
  const [, text, art] = lines[i] ?? [];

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
                tilt={index % 2 ? 0.6 : -0.6}
                className={current ? "is-current" : "is-past hidden sm:block"}
              />
            );
          })}
        </div>
      </button>

      {/* the "video" controls: one progress segment per panel */}
      <div className="flex items-center gap-1" aria-hidden="true">
        {lines.map((_, k) => (
          <div key={k} className="comic-progress h-1 flex-1 overflow-hidden rounded-full bg-slate-700/70">
            <div
              key={k === i ? `run-${i}` : "done"}
              className={`h-full bg-amber-300 ${k < i || (k === i && finished) ? "w-full" : k === i ? "comic-progress-run" : "w-0"}`}
              style={k === i && !finished ? { animationDuration: `${panelDuration(text, art)}ms`, animationPlayState: playing ? "running" : "paused" } : undefined}
              onAnimationEnd={k === i ? next : undefined}
            />
          </div>
        ))}
      </div>

      {finished && end ? (
        end
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={back} disabled={i === 0} aria-label="Previous panel">
              <Icon name="back" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} disabled={finished}>
              <Icon name={playing ? "pause" : "play"} />
            </Button>
            <span className="ml-1 text-xs text-slate-500">
              {i + 1} / {lines.length}
            </span>
          </div>
          <div className="flex gap-2">
            {!finished && (
              <Button size="sm" variant="ghost" onClick={skip}>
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
      )}
    </div>
  );
}
