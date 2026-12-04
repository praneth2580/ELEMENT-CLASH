// How the predefined board cards (predefined.js) play in a duel. Their
// collection stats are lore-scale (a 70-health knight); in a duel every card
// uses the numbers here, which match the duel's scale (100 HP, 1–3 aura
// cards dealing 8–26). The card face shows these numbers and `text`.
//
// kind:
//   unit       stays on your side of the board (max 3). At the end of your
//              turn it strikes the enemy (their Guard unit first). It can't
//              strike the turn it arrives unless it's swift. Attacks can be
//              aimed at it; at 0 health it falls.
//   spell      resolves once, like the original cards
//   equipment  one slot: a new piece replaces the old. Lasts `turns` of
//              your turns, or `uses` attacks.
//   relic      up to 2; acts on its own until its charges run out
//   field      one for the whole duel: a new field replaces the old. Bends
//              the rules (see arenas.js) for `rounds` rounds.
//   trap       hidden, up to 2: springs when its condition is met

export const DUEL_SPECS = {
  // ---------------------------------------------------------------- units
  "char-ember-knight": { kind: "unit", cost: 3, attack: 5, health: 14, burn: 2, text: "Her strikes burn: 2 damage a turn for 2 turns." },
  "char-tidecaller": { kind: "unit", cost: 3, attack: 3, health: 12, endHeal: 4, text: "At the end of your turn, restore 4 HP." },
  "char-stonewarden": { kind: "unit", cost: 2, attack: 2, health: 18, guard: true, text: "Guard: enemy attacks and units must strike him first." },
  "char-galeblade": { kind: "unit", cost: 2, attack: 6, health: 7, swift: true, text: "Swift: strikes the turn she arrives." },
  "char-thornback": { kind: "unit", cost: 2, attack: 3, health: 12, thorns: 3, text: "Whoever attacks it takes 3 damage back." },
  "char-sister-lumen": { kind: "unit", cost: 2, attack: 1, health: 10, arriveHeal: 6, cleanse: true, text: "On arrival: restore 6 HP and remove burns and curses." },
  "char-ashen-wyrm": { kind: "unit", cost: 5, attack: 9, health: 25, arriveDamage: 8, text: "On arrival: 8 damage to the enemy, straight through shield." },

  // ---------------------------------------------------------------- spells
  "spell-frost-bind": { kind: "spell", cost: 2, damage: 6, root: 2, text: "Deal 6 damage. The foe gets 2 less aura next turn." },
  "spell-call-of-the-pack": { kind: "spell", cost: 3, summon: { count: 2, attack: 3, health: 6, name: "Wolf" }, text: "Two wolves (3 attack, 6 health) join your side." },
  "spell-mirror-ward": { kind: "spell", cost: 2, shield: 8, reflect: 50, text: "Gain 8 shield. The next attack against you hits its owner for half." },
  "spell-tempest-rally": { kind: "spell", cost: 1, rally: 2, draw: 1, text: "Your units strike +2 this turn. Draw a card." },

  // ------------------------------------------------------------- equipment
  "equip-cinderforged-blade": { kind: "equipment", cost: 2, attackBonus: 4, uses: 3, text: "Your attacks deal +4. Breaks after 3 attacks." },
  "equip-tidewoven-mail": { kind: "equipment", cost: 2, turnShield: 5, maxHp: 6, turns: 3, text: "+6 max HP. Gain 5 shield at the start of your next 3 turns." },
  "equip-crown-of-gales": { kind: "equipment", cost: 3, extraDraw: 1, turns: 3, text: "Draw an extra card at the end of your next 3 turns." },
  "equip-iron-signet": { kind: "equipment", cost: 1, turnShield: 3, turns: 4, text: "Gain 3 shield at the start of your next 4 turns." },
  "equip-heart-of-the-mountain": { kind: "equipment", cost: 4, maxHp: 15, heal: 15, shieldKeep: true, turns: 4, text: "+15 max HP, restore 15. Your shield doesn't wear off for 4 turns." },

  // ---------------------------------------------------------------- relics
  "relic-ember-idol": { kind: "relic", cost: 1, charges: 3, trigger: "turnStart", buff: 3, text: "Start of your turn: your next attack deals +3." },
  "relic-aegis-stone": { kind: "relic", cost: 1, charges: 1, trigger: "lowHealth", shield: 20, text: "When you fall below 30% HP: gain 20 shield." },
  "relic-prism-of-winds": { kind: "relic", cost: 2, charges: 4, trigger: "cardPlayed", burstBoost: 2, text: "Your next 4 cards charge your Ascension twice as much." },
  "relic-aura-chalice": { kind: "relic", cost: 1, charges: 3, trigger: "turnStart", aura: 1, text: "Start of your turn: +1 aura." },
  "relic-wanderers-compass": { kind: "relic", cost: 1, charges: 2, trigger: "turnEnd", draw: 1, text: "End of your turn: draw an extra card." },

  // ---------------------------------------------------------------- fields
  "field-scorching-sun": { kind: "field", cost: 2, rounds: 3, rule: { elementBonus: { Fire: 4 } }, text: "For 3 rounds, Fire cards are worth 4 more." },
  "field-sunken-ruins": { kind: "field", cost: 2, rounds: 4, rule: { elementBonus: { Water: 3 }, healBonus: 3 }, text: "For 4 rounds, Water cards are worth 3 more and healing restores 3 more." },
  "field-ley-nexus": { kind: "field", cost: 1, rounds: 3, rule: { turnAura: 1, maxAura: 8 }, text: "For 3 rounds, everyone gains +1 aura a turn (up to 8)." },
  "field-ashfall": { kind: "field", cost: 2, rounds: 3, burnOpponent: 3, rule: { elementBonus: { Earth: 2 } }, text: "For 3 rounds, your foe takes 3 at the start of each turn. Earth cards +2." },

  // ----------------------------------------------------------------- traps
  "trap-spike-pit": { kind: "trap", cost: 1, trigger: "attacked", damage: 10, text: "When the foe attacks you: they take 10 damage." },
  "trap-riposte-rune": { kind: "trap", cost: 2, trigger: "attacked", damage: 6, weaken: 4, charges: 2, text: "Twice, when the foe attacks you: they take 6 and their attack deals 4 less." },
  "trap-tangleroot": { kind: "trap", cost: 2, trigger: "enemyCard", drain: 2, text: "When the foe plays a card: they lose 2 aura." },
  "trap-hex-snare": { kind: "trap", cost: 3, trigger: "enemyCard", damage: 6, weaken: 6, text: "When the foe plays a card: they take 6 and their next attack deals 6 less." },
  "trap-stoneshell-ward": { kind: "trap", cost: 3, trigger: "lowHealth", shield: 25, cleanse: true, text: "When you fall below 30% HP: gain 25 shield and remove burns and curses." },
};

// The type a duel card has in a deck (and on the deck builder's filters).
export const DUEL_TYPES = { unit: "Unit", spell: "Spell", equipment: "Equipment", relic: "Relic", field: "Field", trap: "Trap" };
