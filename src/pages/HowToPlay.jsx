import React from "react";
import Card from "../components/Card";
import { ElementLegend } from "../components/GameUI";
import Icon from "../components/Icon";
import { ButtonLink, Panel, Screen } from "../components/ui";
import { FAMILIES, FAMILY_IDS } from "../cards/types/families";
import { RARITY_FINISHES } from "../cards/themes/themes";
import { RARITY_IDS } from "../cards/rarities/rarities";
import { CARDS, COPY_LIMITS, RARITY_COLORS, RARITY_ORDER } from "../scripts/cardPool";
import { DECK_SIZE, MIN_ATTACKS } from "../scripts/deckRules";
import { CRAFT_COST, PACK_COST, PACK_SIZE } from "../scripts/progression";
import { FEATURES, FIRST_WIN_XP } from "../scripts/journey";
import { SCALING_START_LEVEL } from "../scripts/encounters";
import { BOONS, BOON_IDS, MODIFIERS, MODIFIER_IDS } from "../scripts/traits";
import { ARENAS, ARENA_IDS } from "../scripts/arenas";
import { ASCENSIONS, BLEED_FROM } from "../scripts/burst";
import { KEYWORDS, KEYWORD_IDS } from "../scripts/keywords";
import {
  ADVANTAGE_MULTIPLIER,
  AURA_PER_TURN,
  DISADVANTAGE_MULTIPLIER,
  FATIGUE_START,
  HAND_SIZE,
  MAX_AURA,
  MAX_HP,
  MAX_ROUNDS,
  MAX_SHIELD,
  MAX_UNITS,
} from "../scripts/rules";

// Each section's icon sits on a bright tile; the colour comes from the title so the long page reads as distinct blocks.
const TILE_COLORS = ["#fac602", "#1f86ff", "#53ce17", "#ff6a1a", "#8f45f5", "#1fc4e8", "#ef3b4a"];
const tileColor = (title) => TILE_COLORS[[...String(title)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TILE_COLORS.length];

function Section({ icon, title, children }) {
  const color = tileColor(title);
  return (
    <Panel className="p-4 sm:p-5">
      <h2 className="ec-title mb-3 flex items-center gap-3 text-lg sm:text-xl">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.8rem] border-[3px] border-outline text-xl text-white"
          style={{ background: color, boxShadow: `inset 0 -4px 0 color-mix(in srgb, ${color} 62%, #000), inset 0 3px 0 rgba(255,255,255,.35)` }}
        >
          <Icon name={icon} className="drop-shadow-[0_2px_0_#0b1b45]" />
        </span>
        {title}
      </h2>
      <div className="space-y-2 text-sm text-slate-200 sm:text-base [&_b]:font-black [&_b]:text-white">{children}</div>
    </Panel>
  );
}

const TILE = "rounded-[0.9rem] border-[3px] border-outline bg-slate-950 px-3 py-2 text-sm shadow-[inset_0_2px_0_rgba(255,255,255,.05)]";

const SPECIALS = [
  ["heart", "Heal", "Restore HP right away."],
  ["shield", "Block", "Reduce the next hit you take."],
  ["buff", "Buff", "Your next attack deals extra damage."],
  ["debuff", "Debuff", "Your opponent's next attack deals less damage."],
  ["burn", "Burn (damage over time)", "Your opponent loses HP at the start of their next few turns. Ignores shield."],
];

const Tile = ({ icon, name, children }) => (
  <li className={TILE}>
    <Icon name={icon} className="text-amber-400" /> <b className="font-black text-white">{name}</b> — {children}
  </li>
);

export default function HowToPlay() {
  const example = CARDS.find((c) => c.type === "Attack" && c.rarity === "Rare") ?? CARDS[0];

  return (
    <Screen title="How to play">
      <div className="space-y-4">
        <Panel gold className="flex flex-col items-center gap-3 p-4 text-center sm:flex-row sm:text-left">
          <p className="flex-1 text-sm text-slate-200">
            <b className="ec-title block text-xl">Learn by playing.</b> A guided practice duel against Pip shows you aura, cards, Ascension and turns one step at a
            time. Nothing is recorded.
          </p>
          <ButtonLink variant="primary" to="/battle" state={{ mode: "practice", tutorial: true, returnTo: "/how-to-play" }}>
            <Icon name="play" /> Play the tutorial
          </ButtonLink>
        </Panel>

        <Section icon="target" title="Goal">
          <p>Duel an AI opponent. Both start with {MAX_HP} HP — bring theirs to 0 to win.</p>
        </Section>

        <Section icon="book" title="The story">
          <p>
            The story is four chapters, one per element — <b>Sparks</b> (Fire), <b>Tides</b> (Water), <b>Stone</b> (Earth) and <b>Storm</b> (Air) —
            on one timeline. Each chapter's boss carries the same black void threads and leaves a clue to the next, and all four lead to{" "}
            <b>Nyx, the Void Archmage</b>.
          </p>
          <p>
            Scenes play as <b>comics</b>: panels slide in by themselves like a short video. Tap or press Enter to go on sooner, Space to pause, ←
            to go back. Every story duel is fought at a place from the story, and shows its <b>power</b> (1–5) — each chapter is a step up.
          </p>
          <p>
            You meet every rival in the story, and once met they can be challenged any time in <b>Duel</b>. Lose a story duel and you simply try
            again — the story waits for you.
          </p>
          <p>
            A few <b>choices</b> matter: who stands with you at the summit (and a reward card), sparing or capturing a thief changes the climb,
            and the crown's fate decides your ending. In the biggest duels your allies fight beside you.
          </p>
        </Section>

        <Section icon="hourglass" title="Rounds and turns">
          <p>
            Turns simply alternate: <b>you take a turn, then your opponent takes theirs</b>. One of each makes a round, and you always move
            first.
          </p>
          <p>
            At the start of your turn you gain <b>{AURA_PER_TURN} aura</b>. Every card costs aura to play (the gold orb). Play as many cards as you
            can pay for, in any order, then <b>end your turn</b>. Unspent aura carries over, up to {MAX_AURA}, so you can save for a big turn. At the
            end of your turn you draw back up to {HAND_SIZE} cards.
          </p>
          <p>
            Drag a card onto the table to play it (or click it; on a touch screen, tap to read it and tap again to play). Once a turn you may{" "}
            <b>swap</b> a card — discard it and draw another — and before your first move you can send back any cards of your opening hand. When
            you can't afford anything, your turn ends by itself after a few seconds.
          </p>
        </Section>

        <Section icon="field" title="Battlefields">
          <p>Every free duel, Rift depth and story duel is fought somewhere, and the place bends one rule for both sides:</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {ARENA_IDS.map((id) => (
              <Tile key={id} icon={ARENAS[id].icon} name={ARENAS[id].name}>
                {ARENAS[id].text}
              </Tile>
            ))}
          </ul>
          <p>A Field card laid down during a duel adds its own rule on top for a few rounds.</p>
        </Section>

        <Section icon="deck" title="Reading a duel card">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <Card {...example} size="md" />
            <ul className="list-disc space-y-1 pl-5 text-sm marker:text-amber-400">
              <li><b>Gold orb</b> (top left): the aura it costs to play.</li>
              <li><b>Name plate</b> with the card's <b>element</b> on the right. The frame's metal matches the element.</li>
              <li><b>Type line</b>: card type and subtype, and the rarity.</li>
              <li><b>Text box</b>: the main effect, then its keyword (Uncommon and better) and its special.</li>
              <li><b>Value gem</b> (bottom right): damage, shield (max {MAX_SHIELD}) or healing. In a duel it shows the real damage after buffs and element advantage.</li>
              <li><b>Footer</b>: collection number and rarity gem. Rare and better cards get ornate corners; Legendary and Mythic cards shimmer.</li>
            </ul>
          </div>
        </Section>

        <Section icon="neutral" title="Elements and stance">
          <ElementLegend />
          <p>
            The element of the last card someone played is their <b>stance</b>. Attacking a stance your element beats deals{" "}
            <b>×{ADVANTAGE_MULTIPLIER}</b> damage. Attacking a stance that beats yours deals <b>×{DISADVANTAGE_MULTIPLIER}</b>. Attack cards in
            your hand show ▲ or ▼ and the real damage they'll deal. Your stance is whatever you play <i>last</i> in your turn, so finish on an
            element that resists the attack your opponent is about to make.
          </p>
        </Section>

        <Section icon="sparkle" title="Ascension">
          <p>
            The meter under your health builds toward an <b>Ascension</b>: one of your cards evolves into an <b className="text-fuchsia-300">Ascendant</b> —
            a rarity above Mythic — for its next play. It's something you plan for:
          </p>
          <ol className="list-decimal space-y-1 pl-5 marker:font-display marker:text-amber-400">
            <li>
              <b>Attune.</b> Your meter is attuned to one element — at first, the one your deck holds most of. Only cards of that element charge it
              (a 3-aura card three times as much as a 1-aura card); in your hand they wear a small glowing dot. Tap the meter's icon to re-attune
              during your turn, but half the charge spills out.
            </li>
            <li>
              <b>Seal.</b> A full meter is only <i>primed</i>. It can ascend a card once its element's <b>seal</b> is met — set it up first.
            </li>
            <li>
              <b>Ascend.</b> Press <b>Ascend</b> and pick a card of the attuned element in your hand (an attack, shield, heal or unit). Until you play
              it, it's Ascendant: its numbers multiplied at the same aura cost — the lower its rarity, the higher it climbs (a Common ×2, an
              Uncommon ×1.9, a Rare ×1.8, an Epic ×1.7, a Legendary ×1.6, a Mythic ×1.5) — plus its element's bonus when it's played. Every card of
              that element you played earlier the same turn adds +0.15× (<i>resonance</i>, up to three). Once played, it goes back to normal.
            </li>
          </ol>
          <ul className="grid gap-2 sm:grid-cols-2">
            {Object.entries(ASCENSIONS).map(([element, a]) => (
              <Tile key={element} icon={a.icon} name={element}>
                When played, {a.rider}. <b className="font-black text-white">Seal — {a.seal.name}:</b> {a.seal.text}
              </Tile>
            ))}
          </ul>
          <p>
            Holding a charge is a risk: below {Math.round(BLEED_FROM * 100)}% HP your meter <b>bleeds</b> a little at the start of each of your
            turns — the lower your HP, the faster. Your opponent has a meter too, and you'll see when they ascend a card.
          </p>
        </Section>

        <Section icon="character" title="Units, gear, relics, fields and traps">
          <p>
            <b>Units</b> (Character cards) stay on your side — up to {MAX_UNITS} — and strike at the end of each of your turns, starting the turn
            after they arrive (Swift units strike at once). An enemy <b>Guard</b> must be struck first, by your units and your attacks. Drag an
            attack onto an enemy unit to hit it instead of its owner.
          </p>
          <p>
            <b>Equipment</b> takes your one gear slot for a few turns (or attacks). <b>Relics</b> (up to two) act on their own until their charges
            run out. <b>Traps</b> (up to two) are laid face down and spring when their condition is met — the enemy sees only that something is
            there. A <b>Field</b> card changes the battlefield for both sides for a few rounds; a new one replaces it.
          </p>
        </Section>

        <Section icon="swords" title="Clash: raising the stakes">
          <p>
            In free duels either side may call <b>Clash</b> once, on their turn: the stakes double (×4 if both clash). A win pays its shards and XP
            times the stakes; a loss earns that much less. Your opponent clashes when it likes its chances — bolder ones sooner.
          </p>
        </Section>

        <Section icon="sparkle" title="Specials and keywords">
          <p>Every card has a special that triggers whenever it's played:</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SPECIALS.map(([icon, name, text]) => (
              <Tile key={name} icon={icon} name={name}>
                {text}
              </Tile>
            ))}
          </ul>
          <p>Uncommon and better cards also have a keyword:</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {KEYWORD_IDS.map((id) => (
              <Tile key={id} icon={KEYWORDS[id].icon} name={KEYWORDS[id].name}>
                {KEYWORDS[id].describe("X")}
              </Tile>
            ))}
          </ul>
        </Section>

        <Section icon="damage" title="Damage, shield and the end of the game">
          <p>When an attack lands, block is used first, then shield absorbs, then HP takes the rest.</p>
          <p>Shield loses half its value at the start of your turn, so it protects best against the next hit.</p>
          <p>
            From round {FATIGUE_START}, fatigue drains both sides at the start of every round, 1 HP more each round. If round {MAX_ROUNDS} passes,
            whoever has more HP wins.
          </p>
        </Section>

        <Section icon="deck" title="Decks">
          <p>
            A deck has exactly {DECK_SIZE} cards with at least {MIN_ATTACKS} Attacks. Copy limits:
          </p>
          <ul className="flex flex-wrap gap-2 text-sm">
            {RARITY_ORDER.map((r) => (
              <li key={r} className="rounded-full border-[3px] border-outline bg-slate-950 px-3 py-0.5 font-black" style={{ color: RARITY_COLORS[r] }}>
                {r} ×{COPY_LIMITS[r]}
              </li>
            ))}
          </ul>
          <p>You start with two ready-made decks built from your Common cards.</p>
        </Section>

        <Section icon="collection" title="Card types and rarities">
          <p>
            The collection holds six card types, and all the base cards can be played in duels: the original Attack, Shield and Heal spells,
            and the board cards above. Workshop designs are collection only for now.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {FAMILY_IDS.map((f) => (
              <li key={f} className={TILE}>
                <Icon name={FAMILIES[f].icon} className="text-amber-400" /> <b className="font-black text-white">{f}</b> — {FAMILIES[f].description}
              </li>
            ))}
          </ul>
          <p className="text-sm">
            Rarer duel cards cost more aura, hit a little harder and gain a keyword; Common cards are simple. Finishes:{" "}
            {RARITY_IDS.map((r) => `${r} (${RARITY_FINISHES[r].label.toLowerCase()})`).join(", ")}.
          </p>
        </Section>

        <Section icon="evolve" title="Card progression">
          <p>
            Cards you play in duels earn card XP and mastery. Spend shards to level a card up; each level gives an upgrade point to raise one of its
            attributes. At the level cap a card can <b>Ascend</b> and later <b>Awaken</b> for higher caps, stronger stats and a new frame. Upgraded duel
            cards play with their upgraded numbers. Two levelled cards of the same type can be <b>fused</b> into a new card.
          </p>
        </Section>

        <Section icon="workshop" title="Card Workshop">
          <p>
            Design your own cards. In <b>Quick</b> mode you choose a type, element, role and rarity and the card is generated for you — reroll
            until you like it. <b>Advanced</b> mode lets you set every attribute, build abilities from triggers, conditions, targets and effects,
            and pick artwork and a frame. The balance meter shows whether a design is Valid, Experimental (over budget), Restricted or Invalid. Designs
            can be exported and imported as JSON. Custom cards can't be played in duels yet.
          </p>
        </Section>

        <Section icon="map" title="Your journey">
          <p>
            Every duel earns XP — more for wins and tougher rivals, plus a +{FIRST_WIN_XP} XP bonus the first time you beat each one. Levelling up
            introduces new rivals, unlocks features (Deck Builder at level {FEATURES.deckBuilder.level}, Card Packs at {FEATURES.packs.level},
            Crafting at {FEATURES.crafting.level}, the Rift at {FEATURES.rift.level}), and grants shards, free packs and extra deck slots.
          </p>
          <p>
            The road never ends. Past level {SCALING_START_LEVEL}, foes gain <b>modifiers</b> — one more every few levels, more on elites and
            bosses — and their rewards keep growing with them:
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {MODIFIER_IDS.map((id) => (
              <Tile key={id} icon={MODIFIERS[id].icon} name={MODIFIERS[id].name}>
                {MODIFIERS[id].describe(1)}
              </Tile>
            ))}
          </ul>
        </Section>

        <Section icon="summon" title="The Rift">
          <p>
            An endless run: take one deck through a chain of ever-stronger foes, with an elite every 5 depths and a boss every 10. Your HP carries
            over between duels, and you rest a little after each win. After every win choose one of three <b>boons</b> — they stack and last the
            whole run. Lose and the run is over; the deeper you got, the bigger the Essence bonus (it grows with the square of your depth).
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {BOON_IDS.map((id) => (
              <Tile key={id} icon={BOONS[id].icon} name={BOONS[id].name}>
                {BOONS[id].describe()}
              </Tile>
            ))}
          </ul>
        </Section>

        <Section icon="crown" title="Rewards that never run out">
          <p>
            Every duel earns <b>Essence</b>: more for tougher foes, modifiers and deep Rift runs. Essence fills an endless track of chests — each
            costs a little more and holds a little more: shards every time, packs every third chest, a new <b>title</b> every fifth and a jackpot
            every tenth. Chest tiers climb forever: Bronze, Silver, Gold, Platinum, Diamond, then Mythic I, II, III…
          </p>
          <p>
            Cards keep growing too: once a card is Awakened and at its level cap, add <b>stars</b> for shards — each star is +1 to its main stats
            (and +1 special every third star), with no limit.
          </p>
        </Section>

        <Section icon="shard" title="Shards, packs and crafting">
          <p>
            Every duel earns shards. Spend {PACK_COST} on a pack of {PACK_SIZE} random duel cards, or craft exactly the card you want (from{" "}
            {CRAFT_COST.Common} shards for a Common to {CRAFT_COST.Legendary} for a Legendary). Spare copies can be salvaged for shards.
          </p>
        </Section>

        <div className="flex justify-center pt-2">
          <ButtonLink to="/play" variant="primary" size="lg" className="w-full sm:w-auto">
            <Icon name="swords" /> Start playing
          </ButtonLink>
        </div>
      </div>
    </Screen>
  );
}
