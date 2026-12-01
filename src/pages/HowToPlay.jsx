import React from "react";
import Card from "../components/Card";
import { ElementLegend } from "../components/GameUI";
import { ButtonLink, Screen } from "../components/ui";
import { CARDS, COPY_LIMITS, RARITY_COLORS, RARITY_ORDER } from "../scripts/cardPool";
import { DECK_SIZE, MIN_ATTACKS } from "../scripts/deckRules";
import { CRAFT_COST, PACK_COST, PACK_SIZE } from "../scripts/progression";
import { FEATURES, FIRST_WIN_XP } from "../scripts/journey";
import {
  ADVANTAGE_MULTIPLIER,
  AURA_PER_ROUND,
  DISADVANTAGE_MULTIPLIER,
  FATIGUE_START,
  HAND_SIZE,
  MAX_AURA,
  MAX_HP,
  MAX_ROUNDS,
  MAX_SHIELD,
} from "../scripts/rules";
import "../Card.css";

function Section({ icon, title, children }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="mb-3 text-lg font-semibold">
        {icon} {title}
      </h2>
      <div className="space-y-2 text-slate-300">{children}</div>
    </section>
  );
}

const SPECIALS = [
  ["❤️", "Heal", "Restore HP right away."],
  ["🛡️", "Block", "Reduce the next hit you take."],
  ["✨", "Buff", "Your next attack deals extra damage."],
  ["☠️", "Debuff", "Your opponent's next attack deals less damage."],
  ["🔥", "Damage-over-time", "Your opponent loses HP at the start of the next few rounds. Ignores shield."],
];

export default function HowToPlay() {
  const example = CARDS.find((c) => c.type === "Attack" && c.rarity === "Rare") ?? CARDS[0];

  return (
    <Screen title="How to Play">
      <div className="space-y-4">
        <Section icon="🎯" title="Goal">
          <p>
            Duel an AI opponent. Both start with {MAX_HP} HP — bring theirs to 0 to win. Each round you
            play one card from your hand of {HAND_SIZE}, then your opponent plays one.
          </p>
        </Section>

        <Section icon="🃏" title="Reading a card">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <Card {...example} size="md" />
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li><b>Element</b> (top): decides elemental advantage and sets your stance.</li>
              <li><b>Rarity</b>: rarer cards are stronger, but you may include fewer copies.</li>
              <li><b>Type and value</b>: ⚔️ Attack deals the value as damage, 🛡️ Defend adds it to your shield (max {MAX_SHIELD}), ❤️ Heal restores it as HP.</li>
              <li><b>🌟 Cost</b> (gold orb, top left): aura needed to trigger the special.</li>
              <li><b>Rarity gem</b> (top right) and frame: Legendary cards have a gold frame; Epic and Legendary cards shimmer.</li>
              <li><b>Text box</b>: the main effect, then the special in gold.</li>
              <li><b>Value</b> (bottom right) and <b>element</b> (bottom left).</li>
            </ul>
          </div>
        </Section>

        <Section icon="🌀" title="Elements and stance">
          <ElementLegend />
          <p>
            The element of the last card someone played is their <b>stance</b>. Attacking a stance your
            element beats deals <b>×{ADVANTAGE_MULTIPLIER}</b> damage. Attacking a stance that beats yours deals{" "}
            <b>×{DISADVANTAGE_MULTIPLIER}</b>. Attack cards in your hand show ▲ or ▼ and the real damage they'll deal.
          </p>
          <p>Every card you play changes your own stance, so think about what your opponent can hit you with next.</p>
        </Section>

        <Section icon="🌟" title="Aura and specials">
          <p>
            Both sides gain {AURA_PER_ROUND} aura at the start of every round, up to {MAX_AURA}. When you play
            a card and have at least its cost, its special triggers and that aura is spent. Otherwise only the
            main effect happens. Cards that will trigger glow gold.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SPECIALS.map(([icon, name, text]) => (
              <li key={name} className="rounded-lg bg-slate-800/70 px-3 py-2 text-sm">
                {icon} <b>{name}</b> — {text}
              </li>
            ))}
          </ul>
        </Section>

        <Section icon="💥" title="Damage, shield and the end of the game">
          <p>When an attack lands, block is used first, then shield absorbs, then HP takes the rest.</p>
          <p>Shield loses half its value at the start of your turn, so it protects best against the next hit.</p>
          <p>
            From round {FATIGUE_START}, fatigue drains both sides a little more each round. If round {MAX_ROUNDS}{" "}
            passes, whoever has more HP wins.
          </p>
        </Section>

        <Section icon="🧰" title="Decks">
          <p>
            A deck has exactly {DECK_SIZE} cards with at least {MIN_ATTACKS} Attacks. Copy limits:
          </p>
          <ul className="flex flex-wrap gap-3 text-sm">
            {RARITY_ORDER.map((r) => (
              <li key={r} style={{ color: RARITY_COLORS[r] }}>
                {r} ×{COPY_LIMITS[r]}
              </li>
            ))}
          </ul>
          <p>You start with two ready-made decks built from your Common cards.</p>
        </Section>

        <Section icon="🗺️" title="Your journey">
          <p>
            Every duel earns XP — more for wins and tougher rivals, plus a +{FIRST_WIN_XP} XP bonus the first time you beat
            each one. Levelling up introduces new rivals with their own personalities and decks, unlocks features
            (Deck Builder at level {FEATURES.deckBuilder.level}, Card Packs at {FEATURES.packs.level}, Crafting at{" "}
            {FEATURES.crafting.level}), and grants shards, free packs and extra deck slots. See the full timeline on the
            Journey screen.
          </p>
        </Section>

        <Section icon="💎" title="Shards, packs and crafting">
          <p>
            Every duel earns shards. Spend 💎{PACK_COST} on a pack of {PACK_SIZE} random cards, or craft exactly the card you
            want (from 💎{CRAFT_COST.Common} for a Common to 💎{CRAFT_COST.Legendary} for a Legendary).
          </p>
        </Section>

        <div className="flex justify-center pt-2">
          <ButtonLink to="/play" variant="primary" size="lg">
            ⚔️ Start playing
          </ButtonLink>
        </div>
      </div>
    </Screen>
  );
}
