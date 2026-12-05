<p align="center"><img src="public/logo.svg" alt="Elementide emblem" width="160" /></p>

# 🌪️ Elementide - A Turn-Based Card Battle Game

Welcome to **Elementide**, a fast-paced 2D elemental card battler where you strategically duel your opponent using the forces of **Fire**, **Water**, **Earth**, and **Air**! 💥

## 🎮 Demo

🔗 **Website:** [praneth2580.github.io/ELEMENT-CLASH](https://praneth2580.github.io/ELEMENT-CLASH/) · **Play now:** [praneth2580.github.io/ELEMENT-CLASH/play](https://praneth2580.github.io/ELEMENT-CLASH/play/)

*Elementide was called Element Clash until December 2026. The repository and the address keep the old name for now, and so do the browser storage keys (`element-clash/…`), so nobody's progress is lost.*

## 🃏 Game Features

- **Seven AI rivals with personalities**: each has a name, an illustrated portrait, a bio, a favourite element, their own deck style, a play style that changes how the AI thinks, and a *temperament* that sets how they play at the table: how long they think, whether they hesitate or bluff, when they ascend a card, and how their mood (confident, nervous, desperate, angry, triumphant) shifts as the duel turns, shown on their portrait and in what they say
- **Journey (levels 1–15)**: win XP from duels; each level unlocks new rivals, features (Deck Builder, Card Packs, Crafting), deck slots, shards and free packs — all shown on a timeline
- **Illustrated cards**: animated SVG art per element (flames, waves, mountains, wind) with sword / shield / heart emblems, rarity frames and gems, holographic shine on Epic and Legendary cards
- **Animated battles**: a card-table layout (felt, wooden rim, your hand fanned out, the opponent's hand as a face-down pile), cards you drag from your hand onto the table (or onto an enemy unit), units on the board that strike and fall, a full-table flash when a card ascends, 3D tilt on hover, floating damage numbers, hit shakes, round banners, speech bubbles, confetti and level-up celebrations
- **Deck builder**, **collection** with packs and crafting, **stats** per rival
- **Card backs and deck covers**: each deck picks its own back and cover from twelve designs: Classic, one per kingdom (Emberforged, Tidebound, Root Covenant and Skyborne for the story chapters, Iron Concord at level 5), feats (Riftwalker for Rift depth 10, Thunderstreak for 5 wins in a row, Gemkeeper for 80 different cards, Champion at level 15), and the legends' own (beat Nyx or the Elemental Sovereign). Rivals deal from their kingdom's backs; Nyx, the Sovereign and Rift foes from theirs. Designs live in [`src/cosmetics`](src/cosmetics)
- **130 cards** across four elements and five rarities: Attack, Shield and Heal cards plus board cards — Units, Spells, Equipment, Relics, Fields and Traps
- **Battlefields**: every journey and Rift duel is fought on one of ten battlefields with its own rule
- **Ascension**: every card you play fills a meter; when it's full, evolve a card into an Ascendant (above Mythic) for one big play
- **Elemental advantage**: Fire > Air > Earth > Water > Fire
- **Sound, music and voices**:
  - **Effects** are layered synths through a shared reverb, echo and compressor: card plays per element, hits that scale with damage, shields, units arriving, striking and falling, gear, relics, fields, traps set and sprung, ascensions, raised stakes (a gong), cards dealt, a heartbeat when you're nearly out, pack reveals that grow with rarity, chests and level-ups.
  - **Music** is real recordings (six CC0 tracks from OpenGameArt, credited in [`public/music/CREDITS.md`](public/music/CREDITS.md)), streamed and remixed live: a track per screen, battles recoloured by the opponent's element, Nyx and the Sovereign get remixes of their own (tracks slowed like tape and layered), and the mix opens up as the duel gets close. Tracks loop with a crossfade.
  - **Voiceovers**: every character speaks their lines in battle and in the story, in a voice cast to their personality (Pip bright and breathless, Brakk a slow gravel growl, Nyx cold and echoing, the Sovereign vast and deep), and their mood changes the delivery as much as their temperament allows. *Spoken* plays every line as recorded in the character's own voice: each was rendered once with a neural text-to-speech model, cast by personality (a blend of voices, a speed and a pitch), and ships as a small MP3 — see [`tools/voice`](tools/voice). Golems are machines and keep a synthesised, grinding voice; *Character* voices are synthesised for everyone, with effects. Beasts growl, hiss and roar instead. The music dips under every line.
  - **Haptics** on phones that allow web vibration (Android): a tap for every card, a thump when you're hit that grows with the damage, a heartbeat when you're nearly out, and buzzes for Ascension, wins and rare cards. What happens to the opponent is felt lightly or not at all. It works with the sound muted ([`src/audio/haptics.js`](src/audio/haptics.js)).
  - Effects, music and voice volumes, voice style, vibration on/off and a preview of every character's voice are in Settings. The code is in [`src/audio`](src/audio).
- **Tutorial**: a new player's first duel is coached step by step (aura, playing cards, Ascension, ending the turn, rounds and fatigue). Replay it any time as a practice duel from How to Play or Settings; a few one-time tips explain the other screens.
- Pause menu, forfeit, rematch, keyboard shortcuts (1–5 to play, A to ascend a card, E to end your turn, Esc for the menu)
- Progress is saved in your browser (localStorage)

## 🧙 The Rivals

| Met in | Rival | Personality | Style |
|---|---|---|---|
| Ch. 1 | **Pip Emberwick**, the Eager Apprentice | Clumsy & cheerful | Common cards, frequent misplays |
| Ch. 2 | **Mara Tidecaller**, Keeper of the Still Waters | Patient & defensive | Shields and heals, waits you out |
| Ch. 3 | **Brakk Stonefist**, the Unmovable | Loud & aggressive | 14-attack deck, rarely defends |
| Ch. 4 | **Zephyra Galewhisper**, the Laughing Wind | Tricky & playful | Debuffs and damage over time |
| Ch. 5 | **Ignis**, the Ember Lord | Proud & relentless | Rare and Epic cards, constant pressure |
| Ch. 7 | **Nyx**, the Void Archmage | Cold & calculating | Builds a deck that counters yours |
| Ch. 8 | **The Elemental Sovereign** (boss) | Ancient & absolute | 110 HP, legendary deck, all four elements |

Personalities are data in [`opponents.js`](src/scripts/opponents.js): the `ai.style` weights change what the AI values (damage, safety, shields, damage-over-time, saving aura), so Brakk really does play recklessly and Mara really does turtle. Their temperaments are in [`temperament.js`](src/scripts/temperament.js): Pip is eager and quick, Mara calm and patient, Brakk a brute who ascends at once, Zephyra a trickster who feints before playing, Ignis proud and quick to anger, Nyx cold and unreadable, and the Sovereign ancient and unhurried. Mood changes how boldly they play, how fast they act and what they say.

## 🗺️ Journey

XP per level grows by 50 each level (100, 150, 200, …). Wins give more XP than losses, tougher rivals give more, and the first win against each rival gives +50 XP. Every level grants 💎50.

| Level | Unlocks |
|---|---|
| 1 | Two starter decks (meet Pip in chapter 1 of the story) |
| 2 | Mara, **Deck Builder**, 4 deck slots |
| 3 | **Card Packs**, a free pack |
| 4 | Brakk, **The Rift** |
| 5 | **Crafting**, +200 shards |
| 6 | Zephyra |
| 7 | 8 deck slots, 2 free packs |
| 8 | Ignis |
| 9 | +400 shards |
| 10 | Nyx |
| 11 | 12 deck slots, 3 free packs |
| 12 | The Elemental Sovereign |
| 13 / 15 | +600 / +1000 shards |

## 📖 How to Play

**Rounds and turns.** Turns alternate: you take a turn, then the AI takes its turn. One of each is a round, and you always move first.

**Aura and cards.** At the start of your turn you gain 🌟 3 aura. Every card costs 1–5 aura. Play as many cards as you can pay for, in any order, then end your turn. Unspent aura carries over (max 6). You hold 5 cards and draw back up to 5 at the end of your turn. Played cards go to a discard pile, which is reshuffled when the deck runs out. Tap a card to play it, or drag it onto the table — or onto an enemy unit to strike that unit. If nothing in your hand is affordable, your turn ends by itself after a 3-second countdown.

| Card type | Effect |
|---|---|
| ⚔️ Attack | Deals its value as damage to the opponent (or to the unit you aim it at) |
| 🛡️ Defend | Adds its value to your shield (max 30) |
| ❤️ Heal | Restores its value in HP |
| 🐺 Unit | Stays on your side of the board (up to 3) and strikes at the end of each of your turns from the turn after it arrives. *Guard* units must be struck first |
| ✨ Spell | A one-off effect: damage and root, summon wolves, reflect, rally |
| 🗡️ Equipment | Worn for a few turns or uses: more attack, shield each turn, extra draws, more max HP |
| 🔮 Relic | Up to 2; fires by itself when its condition is met, a limited number of times |
| 🌄 Field | Lays a rule over the battlefield for a few rounds (replacing any other field) |
| 🪤 Trap | Set face down (up to 2); springs when the foe attacks or plays a card |

Every Attack, Shield and Heal card also has a **special** that triggers whenever it's played (heal, block, buff, debuff or burn). Uncommon and better cards also have a **keyword**: Pierce, Drain, Chain, Finisher, Swift, Thorns, Fortify, Energize, Cleanse or Overflow.

**Opening hand and turn choices.** Before the first turn you may pick any cards in your opening hand and redraw them, once. Once per turn you may *swap* a card: drop it on the swap slot (or use the Swap button) to put it back and draw another.

**The table.** The cards a side plays stay on the table until its turn ends; then the table is cleared and the other side plays. Units, gear, relics and traps stay. The AI decides its turn only when its turn starts, so you never see its plan, only its HP, board, effects and hand size — and its mood.

**Stance & elemental advantage.** The element of the last card someone played is their *stance*. Attacks against a stance your element beats deal **×1.5** damage; attacks against a stance that beats yours deal **×0.5**. End your turn on an element that resists what the AI is likely to play.

**Battlefields.** Journey and Rift duels are fought on a battlefield whose rule applies to both sides (story duels may set their own; practice is plain ground). It's shown on the badge under the round counter.

| Battlefield | Rule |
|---|---|
| Molten Caldera | Fire cards are worth 3 more, Water cards 2 less |
| Tidepool Grotto | Everyone draws an extra card at the end of each turn |
| Stonehold Pass | Shields don't wear off between turns |
| Galespire Heights | The first card each turn costs 1 less |
| Still Grove | No stances: elements are never strong or weak |
| Ley Nexus | +1 aura every turn, and aura builds up to 8 |
| Blood Moon | Attacks deal 25% more, healing is halved |
| Rift Scar | Fatigue starts in round 4 |
| Wellspring | Ascension meters charge twice as fast |
| Moonlit Shrine | Healing restores 50% more |

**Ascension.** One rule: *playing cards fills your meter; when it's full, press Ascend and pick a card — its numbers double for its next play, plus its element's bonus.*

- **Fill.** Every card you play charges the meter by its aura cost (6 per aura, so a 3-cost card fills it three times as fast as a 1-cost one). That's about one or two Ascensions a duel.
- **Ascend.** When it's full, press **Ascend** (or A) and pick any attack, shield, heal or unit in your hand. Until it's played it's Ascendant: its numbers ×2 (units: attack and health), same aura cost, plus its element's bonus. Neutral cards ascend too, with no bonus. Once played it goes to the discard pile as its old self.

| Element | Bonus when an Ascendant card is played |
|---|---|
| 🔥 Blaze | The foe burns for 4 a turn for 3 turns |
| 💧 Tide | Restore 8 HP and cleanse |
| 🌿 Stone | Gain 10 shield |
| 🌪️ Gale | Draw a card and gain 1 aura |

Rivals play by the same rules: they pick the card whose Ascendant form helps most, and their temperament decides whether they ascend at once, wait until they can play it, or hold it for the kill. You see the flash (and the card's name) when they ascend.

**Clash.** In journey duels each side may call Clash once, doubling the stakes (×2, or ×4 if both do). A win pays shards and XP times the stakes; a loss earns that much less. Rivals clash when they like their chances. Forfeits always count at ×1.

**Damage order.** Block is used first, then shield absorbs, then HP. Shield loses half its value at the start of your turn.

**Ending.** Reduce the opponent to 0 HP to win. From round 7 (round 4 in the Rift Scar), *fatigue* costs both sides 1 HP more each round. After round 20, the side with more HP wins.

## 📖 The Story

The main game is a story ([`src/story/chapters.js`](src/story/chapters.js)) in **four chapters, one per element**, on one timeline:

| Chapter | Where | Rival | Boss | Clue to the next |
|---|---|---|---|---|
| 1 · Sparks (Fire) | The Academy, the Ember Court | Pip, Ignis | a void-threaded beast in the caldera | a void shard crusted with sea salt |
| 2 · Tides (Water) | The Drowned Coast | Mara | the drowned bell | Nyx's notes and a map of the High Pass |
| 3 · Stone (Earth) | The High Pass, the Hollow | Brakk | Nyx herself (she escapes) | she flies up the storm to the crown |
| 4 · Storm (Air) | The summit | Zephyra, the Sovereign | **Nyx, crowned in void** | — the Rift she leaves behind |

- **Scenes are motion comics** ([`ComicPlayer.jsx`](src/story/ComicPlayer.jsx)): each line is a panel (speech bubble or caption, the speakers' portraits, a panning backdrop or a drawn illustration from [`LegendArt.jsx`](src/story/LegendArt.jsx)), three panels to a strip, auto-playing with a progress bar, pause, back and skip.
- **Power scaling**: every story duel has a power (1–5) and a fixed battlefield from the story; foes are tuned with the balance sim so each chapter is a step up (`npm run sim -- -t story`).
- **Rivals are met in the story**; once met, they can be challenged any time in Duel. Road foes still unlock with your level.
- **Choices**: who stands with you at the summit (Mara or Ignis — your ally and a reward card), whether you spare the sky-thief Zephyra (she flies you up the storm, and helps in the finale), and the crown's fate — **three endings** (restore the Sovereign, wear the crown, or shatter it), each with its own epilogue and title.
- In the biggest duels **your allies fight beside you** (start shield, extra damage or extra aura).
- Losing a story duel costs nothing; try again until you win. Chapters pay shards and packs.
- Saves from the older nine-chapter story restart at chapter 1, keeping the rivals already met and endings reached.

The story engine ([`story.js`](src/scripts/story.js)) is data-driven: a chapter is a list of scene and duel beats, and any beat or line can depend on flags set by choices.

## ♾️ Endless Play

**Endless journey.** After the story (level 15) every level has a generated foe, with an elite every 5 levels and a boss every 10. Past level 40, foes gain stacking **modifiers** (one more every 4 levels, extra on elites and bosses), and their rewards grow with no cap:

| Modifier | Effect (per stack) |
|---|---|
| Armoured | +3 shield at the start of each of its turns |
| Vigorous | +12% max HP |
| Ferocious | Its attacks deal +2 |
| Arcane | Extra aura at the start and every other turn |
| Searing | You lose 2 HP at the start of each of your turns |
| Regenerating | Heals 3 at the start of each of its turns |
| Thorned | Thorns 3 every turn |
| Warded | Blocks 4 of the first hit each turn |

**The Rift** (level 4). An endless roguelike run: one deck against a seeded chain of foes, an elite every 5 depths and a boss every 10, modifiers stacking ever faster. HP carries over (after each win you rest: 15 HP + about a third of what's missing), and after every win you pick 1 of 3 stacking **boons** (Fury, Bulwark, Stoneskin, Mending, Second Wind, Focus, Spiked Armour, Vitality, Respite, Greed). Each win pays shards and Essence; when the run ends you get a bonus of 2·depth² + 10·depth Essence.

**Reward track.** Every duel earns **Essence**, which fills an endless track of chests ([`rewards.js`](src/scripts/rewards.js)): chest *n* costs 100 + 25·(*n*−1) Essence and holds 50 + 12·*n* shards, a pack every 3rd chest, a generated **title** every 5th, and a ×3 jackpot every 10th. Tiers climb forever: Bronze, Silver, Gold, Platinum, Diamond, Mythic I, II, III…

**Card stars.** Once a card is Awakened at level 10, add stars for shards: each is +1 to its main stats (+1 special every third star), costs 20% more than the last, and has no limit.

## 🧰 Decks, Collection & Progression

**Deck rules.** A deck has exactly **20 cards** with at least **6 Attacks**, using only cards you own. Copy limits depend on rarity:

| Rarity | Max copies | Craft cost |
|---|---|---|
| Common | 3 | 💎30 |
| Uncommon | 3 | 💎60 |
| Rare | 2 | 💎120 |
| Epic | 2 | 💎240 |
| Legendary | 1 | 💎480 |

**Starting out.** New players get every Common card ×2, a few board cards (Stonewarden, Sister Lumen), two ready-made decks (*Ember & Gale*, *Tide & Stone*), each mixing 1-, 2- and 3-aura cards with six board cards, and 💎150. Saved profiles from before version 6 are given the starter board cards when they load.

**Shards.** Every duel earns shards, from 💎30 for beating Pip to 💎200 for beating the Sovereign. Forfeits earn nothing.

**Packs.** 💎100 buys 3 random cards; the last is always Uncommon or better. Copies above the limit are converted back into shards.

**Card pool.** [`src/cards.json`](src/cards.json) is generated by [`cardFactory.js`](src/scripts/cardFactory.js) from a fixed seed: 25 cards per element (9 Attack, 8 Defend, 8 Heal). Value follows aura cost (1–3; Commons are spread across all three costs), rarity adds a little power, and Uncommon and better cards get a keyword ([`keywords.js`](src/scripts/keywords.js)). Preview other seeds on the `#/gen` page. The 30 board cards are defined in [`predefined.js`](src/cards/data/predefined.js) with their duel rules in [`duelSpecs.js`](src/cards/data/duelSpecs.js).

## 🧭 Pages

| Route | Page |
|---|---|
| `#/` | Main menu |
| `#/story` | The story: scenes, choices and story duels |
| `#/play` | Duel any rival you've met (and road foes by level) |
| `#/journey` | Level timeline and unlocks |
| `#/rift` | The Rift: endless runs, boons, next foe |
| `#/rewards` | Essence, the chest track and titles |
| `#/battle` | The match |
| `#/decks`, `#/decks/:id` | Deck list and deck builder |
| `#/collection` | Collection, packs and crafting |
| `#/stats` | Record and match history |
| `#/how-to-play` | Full rules |
| `#/settings` | AI speed, reset progress, clear all saved data, developer tools |
| `#/dev` | Debug battle: both hands visible, the AI's planned turn, "auto-play my turn" |
| `#/gen` | Card pool generator (preview seeds, copy JSON) |
| `#/demo` | Showcase: card art, rarities, states, card back, portraits |

## 🗂️ Code Structure

```
src/
  scripts/                # game logic — plain JS, no React
    rules.js              # constants, elemental advantage, board cards, traps, resolveCard()
    arenas.js             # the ten battlefields and their rules
    burst.js              # Ascension: the meter, Ascendant cards, element bonuses
    temperament.js        # how each rival plays at the table: pacing, moods, lines
    keywords.js           # card keywords (Pierce, Thorns, …)
    Entity.js             # HP, shield, aura, effects, deck/hand/discard
    Player.js, Ai.js      # Ai.js plans a whole turn by simulating every affordable card order
    GameEngine.js         # turn order (you, then the AI), rounds, fatigue, winner, battle log
    traits.js             # foe modifiers and Rift boons, as traits the engine applies
    rift.js               # the Rift: seeded runs, boons, rewards
    story.js              # story progress: beats, choices, flags, rivals met, chapter rewards
    rewards.js            # Essence, the endless chest track, titles
    cardFactory.js        # seeded card-pool generator (produces cards.json)
    cardPool.js           # card lookup, copy limits, filtering/sorting
    deckRules.js          # deck validation, themed decks, auto-fill
    opponents.js          # rivals: personality, portrait, dialogue, deck & play style
    journey.js            # XP curve, levels, unlocks and level rewards
    progression.js        # profile, XP, packs, crafting, rewards, stats
  story/                  # chapters.js (the script), speakers.js, SceneBackdrop.jsx
  audio/                  # sound: engine (Web Audio graph), sfx recipes, music (streamed tracks, live remixes),
                          # voice (recorded lines + synthesised fallback), AudioDirector, useBattleSounds
  features/battle/        # the duel screen's parts: modes.js (journey / rift / story / practice —
                          # setup, recording, results), useMatchRecording, results/, effects,
                          # TableCards (the table), Board (units, gear chips, Ascension meter and flash, battlefield badge),
                          # useDragPlay (drag to play), CombatantBar (seats),
                          # tutorial/ (coach steps and overlay)
  state/ProfileContext.jsx  # profile in React + localStorage persistence
  hooks/useGame.js        # connects the engine to React, runs AI turns
  components/             # Card + CardArt (SVG card art), Portrait (SVG characters),
                          # OpponentCard, CardFilters, GameUI (panels, log), ui (buttons, modal, XP bar)
  pages/                  # MainMenu, Journey, MatchSetup, Battle, DeckList, DeckBuilder,
                          # Collection, Stats, HowToPlay, Settings + dev tools
  Card.css, Battle.css    # card design and all animations (respects reduced motion)
```

Game logic is unit-tested in [`src/scripts/`](src/scripts/) and the menus are tested end-to-end in [`src/App.test.js`](src/App.test.js).

Balance is checked with bot simulations in [`tools/sim/`](tools/sim/) — `npm run sim` prints duel win rates by bot skill, a ladder of foes, Rift depth and every story duel. Pick one report with `npm run sim -- -t rift`; `N=2000` / `RUNS=100` take bigger samples.

## 🎨 Card Art

Card illustrations are flat posters drawn in SVG ([`src/cards/rendering/`](src/cards/rendering/)):

- **Poster field** ([`poster.jsx`](src/cards/rendering/poster.jsx)): each element is a flat field of its colour with one bold motif in its shadow and light tones — fire's rising peaks, water's waves, earth's ridges, air's streaks, neutral's dot grid — plus a disc of light. Each card's seed varies the shapes, so no two cards match. Story backdrops use the same field.
- **Subjects**: the 25 knights, robed figures, beasts, weapons and relics are pre-rendered 3D images in `public/art/subjects/`, made by `npm run art:subjects` ([`tools/render-subjects.mjs`](tools/render-subjects.mjs), no dependencies). Each is modelled from smooth signed-distance shapes ([`tools/subjects/models.mjs`](tools/subjects/models.mjs)) and ray-marched ([`tools/subjects/render.mjs`](tools/subjects/render.mjs)). On the card the render is posterized at runtime into three flat graphite tones, and a second greyscale pass (eyes, runes, rim light) is laid on top in the element's light tone. Pass ids to re-render a few: `npm run art:subjects -- warrior orb`.

`#/demo?only=illustrations` (or any section name) shows one part of the card showcase.

**Long card grids** (Collection, Deck Builder, Workshop) stay smooth on phones in two ways:

- [`VirtualGrid`](src/components/VirtualGrid.jsx) works like Android's RecyclerView: only the rows on screen (plus two either side) exist, rows are a fixed pool of holders reused as you scroll, and new cards are built a few per frame, nearest the screen first, with a cheap placeholder until then.
- Inside `<ArtAsPicture>`, card art is shown as a picture of itself: one image instead of ~250 SVG elements. [`artSnapshots.js`](src/cards/rendering/artSnapshots.js) draws each card's art once (off the page, at the screen's pixel density), keeps it in the browser's cache for later visits, and the Collection draws the rest of the cards ahead in idle time.

## 🏷️ Logo, Icons & Sharing

- **Emblem**: [`public/logo.svg`](public/logo.svg) (four flat quarter-discs — fire, air, water and earth — turning like a pinwheel; it reads at any size) and a pared-down [`public/logo-small.svg`](public/logo-small.svg) for favicons and other tiny sizes.
- **Icons**: `npm run icons` ([`tools/icons/build-icons.mjs`](tools/icons/build-icons.mjs), uses headless Chrome) renders every icon listed in `public/logos/icons.json` (Android, iOS, Windows tiles and splash screens), the maskable icons, `logo.png`, `favicon.ico` and the 1200×630 link preview `og-image.png`. `npm run icons -- og` rebuilds just the preview. After changing icons, bump `VERSION` in `public/service-worker.js` so installed copies pick them up.
- **The website and the game are two pages.** The production build ([`tools/build-site.mjs`](tools/build-site.mjs), run after `npm run build`) lays them out as:
  - **`/`, the landing page** ([`public/landing.html`](public/landing.html)): a static marketing page in plain HTML and CSS, built for search. It has the title and description, a canonical URL, Open Graph and Twitter Card tags, `WebSite` + `VideoGame` + `FAQPage` structured data, a feature tour, the rivals, screenshots, how to play and an FAQ. It is never shown in the game: installed apps (standalone display) and old `#/…` game links are sent straight to `play/` before anything is drawn, and returning players see "Continue" instead of "Play". While developing, it's at `/ELEMENT-CLASH/landing.html`.
  - **`/play/`, the game** (CRA's `index.html`, marked `noindex` so searches lead to the landing page). Installed apps start here (`start_url` in the manifest), and unknown addresses are redirected here by `public/404.html`.
  - The service worker caches each page on its own, so both work offline. The sitemap lists the landing page, dated at build time.
- **Site address**: `REACT_APP_SITE_URL` in [`.env`](.env) fills in the landing page's canonical and preview URLs (`%SITE_URL%`) and the sitemap. If the game moves to its own domain, change it there, in `robots.txt`, and in the `/ELEMENT-CLASH` base path in `public/404.html`.
- Each screen sets the browser tab's title (e.g. "Collection · Elementide").
- **Installing**: [`src/pwa.js`](src/pwa.js) works out how this browser installs apps — the browser's own dialog (Chrome, Edge, Samsung Internet), Share → Add to Home Screen (iPhone/iPad), File → Add to Dock (Safari on Mac) or the menu (Firefox on Android) — and the home screen's button says the right thing ("Install the app", "Add to Home Screen"…). [`InstallPrompt`](src/components/InstallPrompt.jsx) suggests installing on its own once a player has finished two duels, on the home screen only; "Not now" waits 3, 7, then 21 days, and it stops after the fourth or "Don't ask again". Nothing shows once the app is installed.

## 🧑‍💻 Built With

- ⚛️ **React** - UI framework
- 🎨 **Tailwind CSS** + **CSS3** - Styling
- 🧠 Plain JavaScript modules for game logic
- 🧭 **React Router** (hash routing for GitHub Pages)

## 🚀 Getting Started (Local Dev)

```bash
# 1. Clone the repo
git clone https://github.com/praneth2580/ELEMENT-CLASH.git

# 2. Move into the directory
cd ELEMENT-CLASH

# 3. Install dependencies
npm install

# 4. Start local dev server
npm start

# Run tests
npm test

# Balance simulations (bots play thousands of duels)
npm run sim

# Rebuild every icon and the link preview from public/logo.svg
npm run icons

# Deploy to GitHub Pages with a new version number (commit your work first)
npm run deploy          # minor: 1.4.0 → 1.5.0 (the default)
npm run deploy major    # major: 1.4.0 → 2.0.0   (also: npm run deploy:major)
npm run deploy patch    # patch: 1.4.0 → 1.4.1
```

`npm run deploy` bumps `version` in package.json, builds (the version is
stamped into the service worker and `build/version.json`), publishes to the
`gh-pages` branch, then commits the bump as `Release vX.Y.Z`, tags it and
pushes. Open tabs and installed apps check `version.json` and show an
**Update** button (also in Settings → Updates, with the running version).
