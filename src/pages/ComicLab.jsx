// Developer page (#/comic): every comic figure in every mood, for checking the art.
import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useProfile } from "../state/ProfileContext";
import { CAST, CastFigure, MOODS } from "../story/comic/cast";
import { PLACES, PlaceArt } from "../story/comic/places";
import { ComicPanel } from "../story/ComicPlayer";
import { CHAPTERS } from "../story/chapters";
import { speakerInfo } from "../story/speakers";
import Portrait from "../components/Portrait";
import { StoryTimeline } from "./Story";
import { emptyStory } from "../scripts/story";
import "../Battle.css";

export default function ComicLab() {
  const params = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  const navigate = useNavigate();
  const { profile } = useProfile();
  // ?battle=practice opens a practice duel (for checking the battle screen headless)
  const battle = params.get("battle");
  useEffect(() => {
    if (battle) navigate("/battle", { state: { mode: battle, deckId: profile.activeDeckId ?? profile.decks[0]?.id } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle, navigate]);
  const only = params.get("only");
  const moods = params.get("moods")?.split(",") ?? MOODS;
  const width = Number(params.get("w") ?? 176);
  const ids = Object.keys(CAST).filter((id) => !only || only.split(",").includes(id));
  // ?story=3-5: scene beats 3 to 5 (counting every scene in story order), each line as a panel
  const story = params.get("story");
  if (story) {
    const [from, to = from] = story.split("-").map(Number);
    const scenes = CHAPTERS.flatMap((c) => c.beats.filter((b) => b.type === "scene").map((b) => ({ ...b, chapter: c })));
    const tall = params.get("tall"); // phone-shaped panels
    return (
      <div className={`grid min-h-screen gap-3 bg-[#f3ead8] p-3 ${params.get("one") ? "comic-cinema grid-cols-1" : tall ? "grid-cols-4" : "grid-cols-2"}`}>
        {scenes.slice(from, to + 1).flatMap((b, n) => {
          let last = null;
          return b.lines.filter(Array.isArray).map(([sp, text, art], i) => {
            const who = sp === "narrator" ? null : speakerInfo(sp, "Ash");
            const partner = who && last && last !== sp ? speakerInfo(last, "Ash") : null;
            if (sp !== "narrator") last = sp;
            return (
              <div key={`${n}-${i}`} className={tall ? "aspect-[9/16]" : "aspect-video"}>
                <ComicPanel fill text={text.replace("{name}", "Ash")} art={art} speaker={who} partner={partner} place={b.place} index={i} element={b.chapter.element} />
              </div>
            );
          });
        })}
      </div>
    );
  }
  // ?banner=1 — the battle's opening banner (with an arena line), frozen at moments of its animation
  if (params.get("banner")) {
    return (
      <div className="min-h-screen space-y-2 bg-[#1f86ff] p-2">
        {[0.1, 0.25, 0.4, 0.6, 1.5].map((t) => (
          <div key={t} className="relative h-36 overflow-hidden border-2 border-black">
            <span className="absolute left-1 top-1 z-30 bg-white px-1 text-xs">{t}s</span>
            <span className="absolute inset-y-0 left-1/2 z-30 w-px bg-red-600" />
            <div className="turn-banner is-long" style={{ position: "absolute" }}>
              <div style={{ animationDelay: `-${t}s`, animationPlayState: "paused" }}>
                Pip Emberwick · Round 1
                <small className="turn-banner-sub">Ley Nexus — +1 aura every turn, and aura builds up to 8.</small>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  // ?timeline=1:4 — the story timeline at chapter 1 (0-based), beat 4, earlier chapters done
  const tl = params.get("timeline");
  if (tl) {
    const [chapter, beat] = tl.split(":").map(Number);
    const story = { ...emptyStory(), chapter, beat, completed: CHAPTERS.slice(0, chapter).map((c) => c.id), flags: { ally: "mara" } };
    return (
      <div className="min-h-screen bg-[#1f86ff] p-4">
        <div className="mx-auto max-w-3xl">
          <StoryTimeline story={story} />
        </div>
      </div>
    );
  }
  if (params.get("portraits")) {
    const who = ["player", "sel", "pip", "mara", "brakk", "zephyra", "ignis", "nyx", "sovereign"].map((id) => speakerInfo(id, "You"));
    return (
      <div className="min-h-screen space-y-4 bg-[#1f86ff] p-4">
        {[40, 72, 120].map((size) => (
          <div key={size} className="flex flex-wrap items-end gap-3">
            {who.map((w) => (
              <Portrait key={w.id} portrait={w.portrait} size={size} title={w.name} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  const places = params.get("places");
  if (places) {
    const list = Object.keys(PLACES).filter((p) => places === "all" || places.split(",").includes(p));
    return (
      <div className="grid min-h-screen grid-cols-2 gap-3 bg-[#f3ead8] p-3">
        {list.map((p) => (
          <figure key={p}>
            <PlaceArt place={p} className="block aspect-video h-auto w-full border-4 border-black" />
            <figcaption className="text-center text-xs font-bold">{p}</figcaption>
          </figure>
        ))}
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#f3ead8] p-4 text-slate-900">
      {ids.map((id) => (
        <section key={id} className="mb-6">
          <h2 className="mb-2 font-display text-xl">{id}</h2>
          <div className="flex flex-wrap gap-3">
            {moods.map((m) => (
              <figure key={m} style={{ width }} className="rounded-lg border-2 border-slate-800 bg-[#9ec9e8]">
                <CastFigure id={id} mood={m} className="block h-auto w-full" />
                <figcaption className="text-center text-xs font-bold">{m}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
