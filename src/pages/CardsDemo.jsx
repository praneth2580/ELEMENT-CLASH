// Developer showcase: every card family, element theme, rarity finish,
// frame / background / finish / layout variant and card state, plus the
// card back and every portrait. Used to check the renderer visually.
import React, { createContext, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import Card, { CardBack } from "../components/Card";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import { Screen, SectionTitle } from "../components/ui";
import { BASE_CARDS } from "../cards/core/registry";
import { BACKGROUND_STYLES, FINISH_OVERRIDES, FRAME_STYLES, VISUAL_VARIANTS, cloneCard } from "../cards/core/schema";
import { ELEMENT_IDS } from "../cards/elements/elements";
import { RARITY_IDS } from "../cards/rarities/rarities";
import CardView from "../cards/rendering/CardView";
import CardArtwork, { EMBLEM_IDS } from "../cards/rendering/CardArtwork";
import { FAMILY_IDS } from "../cards/types/families";
import { CARDS } from "../scripts/cardPool";
import { OPPONENTS, opponentsUpTo } from "../scripts/opponents";
import "../Card.css";
import { ArenaScene } from "../features/battle/ArenaBackdrop";
import { ARENAS, ARENA_IDS } from "../scripts/arenas";

const variant = (card, patch) => {
  const c = cloneCard(card);
  return { ...c, ...patch, visual: { ...c.visual, ...(patch.visual ?? {}) } };
};

// ?only=<words> shows just the sections whose title contains them (e.g.
// #/demo?only=illustrations), handy for checking one part of the renderer.
const OnlyContext = createContext("");

function Row({ title, children }) {
  const only = useContext(OnlyContext);
  if (only && !title.toLowerCase().includes(only)) return null;
  return (
    <section className="mb-10">
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-wrap items-end gap-4">{children}</div>
    </section>
  );
}

const Labelled = ({ label, children }) => (
  <figure className="flex flex-col items-center gap-1.5">
    {children}
    <figcaption className="text-xs font-extrabold text-white [text-shadow:0_1px_0_#0b1b45]">{label}</figcaption>
  </figure>
);

// One generated encounter of every species (the first one the road produces).
function encounterSamples() {
  const seen = new Map();
  for (const o of opponentsUpTo(120)) if (o.generated && !seen.has(o.species)) seen.set(o.species, o);
  return [...seen.values()];
}

export default function CardsDemo() {
  const [params] = useSearchParams();
  return (
    <OnlyContext.Provider value={(params.get("only") ?? "").toLowerCase()}>
      <Showcase />
    </OnlyContext.Provider>
  );
}

function Showcase() {
  const byFamily = FAMILY_IDS.map((f) => BASE_CARDS.find((c) => c.family === f && c.origin === "base") ?? BASE_CARDS.find((c) => c.family === f));
  const sample = BASE_CARDS.find((c) => c.id === "char-ember-knight");
  const spell = BASE_CARDS[0];

  return (
    <Screen title="Card showcase" back="/settings" backLabel="Settings" wide>
      {/* Each battlefield as a phone (portrait) and a wide screen would crop it. */}
      <Row title="Battlefields">
        {ARENA_IDS.map((id) => (
          <Labelled key={id} label={ARENAS[id].name}>
            <div className="flex items-end gap-2">
              <ArenaScene arena={id} className="h-[260px] w-[120px] rounded-[0.9rem] border-[3px] border-outline" />
              <ArenaScene arena={id} className="h-[170px] w-[265px] rounded-[0.9rem] border-[3px] border-outline" />
            </div>
          </Labelled>
        ))}
      </Row>
      <Row title="Card families">
        {byFamily.map((c) => (
          <Labelled key={c.id} label={c.family}>
            <CardView card={c} size="md" />
          </Labelled>
        ))}
      </Row>

      <Row title="Illustrations">
        {EMBLEM_IDS.map((emblem, i) => {
          const element = ELEMENT_IDS[i % ELEMENT_IDS.length];
          const art = { id: emblem, family: "Spell", subtype: "Attack", element, rarity: "Rare", visual: { art: { scene: element, emblem, seed: emblem } } };
          return (
            <Labelled key={emblem} label={emblem}>
              <div className="cv-art !m-0" style={{ width: 240, height: 180 }}>
                <CardArtwork card={art} />
              </div>
            </Labelled>
          );
        })}
        {["Weather", "Terrain", "Elemental Zone", "Hazard"].map((sub, i) => (
          <Labelled key={sub} label={`field: ${sub}`}>
            <div className="cv-art !m-0" style={{ width: 240, height: 180 }}>
              <CardArtwork card={{ id: sub, family: "Field", subtype: sub, element: ELEMENT_IDS[i], rarity: "Rare", visual: { art: { scene: ELEMENT_IDS[i], emblem: "auto", seed: sub } } }} />
            </div>
          </Labelled>
        ))}
      </Row>

      <Row title="Element themes">
        {ELEMENT_IDS.map((el) => (
          <Labelled key={el} label={el}>
            <CardView card={variant(sample, { element: el, visual: { art: { ...sample.visual.art, scene: el } } })} size="sm" />
          </Labelled>
        ))}
      </Row>

      <Row title="Rarity finishes">
        {RARITY_IDS.map((r) => (
          <Labelled key={r} label={r}>
            <CardView card={variant(spell, { rarity: r })} size="sm" />
          </Labelled>
        ))}
      </Row>

      <Row title="Frames">
        {FRAME_STYLES.map((f) => (
          <Labelled key={f} label={f}>
            <CardView card={variant(sample, { visual: { frame: f } })} size="sm" />
          </Labelled>
        ))}
      </Row>

      <Row title="Backgrounds, finishes and layouts">
        {BACKGROUND_STYLES.map((b) => (
          <Labelled key={b} label={`bg: ${b}`}>
            <CardView card={variant(spell, { visual: { background: b } })} size="sm" />
          </Labelled>
        ))}
        {FINISH_OVERRIDES.filter((f) => f !== "auto").map((f) => (
          <Labelled key={f} label={`finish: ${f}`}>
            <CardView card={variant(spell, { visual: { finish: f } })} size="sm" />
          </Labelled>
        ))}
        {VISUAL_VARIANTS.map((v) => (
          <Labelled key={v} label={`layout: ${v}`}>
            <CardView card={variant(sample, { visual: { variant: v } })} size="sm" />
          </Labelled>
        ))}
      </Row>

      <Row title="States and progression">
        <Labelled label="special ready">
          <Card {...CARDS[0]} specialReady size="sm" />
        </Labelled>
        <Labelled label="locked">
          <Card {...CARDS[1]} locked count="0/3" size="sm" />
        </Labelled>
        <Labelled label="matchup + upgraded value">
          <Card {...CARDS[2]} badge="NEW" matchup="strong" displayValue={CARDS[2].value + 8} size="sm" />
        </Labelled>
        <Labelled label="ascended, mastery 2">
          <CardView card={sample} progress={{ level: 6, stage: 1 }} mastery={2} size="sm" />
        </Labelled>
        <Labelled label="awakened, mastery 4">
          <CardView card={sample} progress={{ level: 10, stage: 2 }} mastery={4} size="sm" />
        </Labelled>
        <Labelled label="duel hand">
          <Card {...CARDS[3]} size="hand" />
        </Labelled>
        <Labelled label="battlefield">
          <Card {...CARDS[4]} size="field" />
        </Labelled>
        <Labelled label="card back">
          <CardBack size="sm" />
        </Labelled>
      </Row>

      <Row title="Portraits">
        {[{ id: "you", name: "You", portrait: PLAYER_PORTRAIT }, ...OPPONENTS, ...encounterSamples()].map((o) => (
          <Labelled key={o.id} label={o.generated ? `${o.name} (${o.species})` : o.name}>
            <Portrait portrait={o.portrait} size={110} title={o.name} />
          </Labelled>
        ))}
      </Row>
    </Screen>
  );
}
