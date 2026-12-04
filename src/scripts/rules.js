// Core rules of Element Clash. Everything here is plain JS with no React,
// so it can be unit-tested and reused by the AI to simulate moves.
//
// A turn: you get AURA_PER_TURN aura, then play as many cards as you can pay
// for (each card costs its aura cost), then end your turn: your units strike
// and you draw back up to HAND_SIZE. Spending aura charges your Ascension meter
// (burst.js). The battlefield (arenas.js) and any Field card in play bend
// some of these rules.
//
// Card types:
//   Attack / Defend / Heal / Spell  resolve once
//   Unit                            stays on your side and strikes each turn
//   Equipment / Relic               stay with you and act on their own
//   Field                           changes the rules for a few rounds
//   Trap                            lies hidden until its condition is met

import { NO_RULES, combineRules } from "./arenas";
import { applyRider, chargeFor, feedsBurst, BURST_MAX } from "./burst";

export const MAX_HP = 100;
// Aura: +AURA_PER_TURN at the start of your turn. Unspent aura carries over,
// up to MAX_AURA, so saving for a big turn is possible but capped.
export const AURA_PER_TURN = 3;
export const MAX_AURA = 6;
export const MAX_SHIELD = 30;
export const HAND_SIZE = 5;
// Every deck has the same mix of card types so matches stay aggressive.
export const DECK_COMPOSITION = { Attack: 10, Defend: 5, Heal: 5 };
export const MAX_ROUNDS = 20;

// Shield is short-lived: at the start of your turn you keep only this fraction.
export const SHIELD_RETAIN = 0.5;

// Board limits per side.
export const MAX_UNITS = 3;
export const MAX_RELICS = 2;
export const MAX_TRAPS = 2;
export const LOW_HEALTH = 0.3; // "below 30% HP" triggers

// Fatigue: from round FATIGUE_START on, both sides lose HP at the start of
// every round, FATIGUE_STEP more each round (round 7: 1, round 8: 2, …),
// ignoring block and shield. It ramps up gently instead of hitting a cliff.
export const FATIGUE_START = 7;
export const FATIGUE_STEP = 1;

export function fatigueDamage(round, start = FATIGUE_START) {
  return round < start ? 0 : (round - start + 1) * FATIGUE_STEP;
}

export const ADVANTAGE_MULTIPLIER = 1.5;
export const DISADVANTAGE_MULTIPLIER = 0.5;

// Each element beats the next one in the cycle:
// Fire > Air > Earth > Water > Fire
export const ELEMENTS = ["Fire", "Air", "Earth", "Water"];
export const BEATS = { Fire: "Air", Air: "Earth", Earth: "Water", Water: "Fire" };

export const ELEMENT_ICONS = { Fire: "🔥", Water: "💧", Earth: "🌿", Air: "🌪️", Neutral: "✨" };

/**
 * Damage multiplier for an attack of `attackElement` against a defender whose
 * stance (element of the last card they played) is `defenderElement`.
 */
export function elementMultiplier(attackElement, defenderElement) {
  if (!attackElement || !defenderElement) return 1;
  if (BEATS[attackElement] === defenderElement) return ADVANTAGE_MULTIPLIER;
  if (BEATS[defenderElement] === attackElement) return DISADVANTAGE_MULTIPLIER;
  return 1;
}

export function matchupLabel(multiplier) {
  if (multiplier > 1) return "strong";
  if (multiplier < 1) return "weak";
  return "neutral";
}

/** The stance that takes reduced damage from `attackElement`. */
export function resistingStance(attackElement) {
  return Object.keys(BEATS).find((el) => BEATS[el] === attackElement) ?? null;
}

export function sumEffects(effects, type) {
  return (effects ?? []).filter((e) => e.type === type).reduce((sum, e) => sum + (e.value || 0), 0);
}

// ---------------------------------------------------------------- the duel's rules

/** A fresh shared duel context: the battlefield, the Field card in play, and the event feed. */
export function createContext({ arena = null, arenaRule = null } = {}) {
  return { arena, arenaRule, field: null, events: [] };
}

/** The rules in force for `entity` right now (battlefield + Field card). */
export function rulesFor(entity) {
  const ctx = entity?.ctx;
  if (!ctx) return NO_RULES;
  if (!ctx.field) return ctx.arenaRule ? combineRules(ctx.arenaRule) : NO_RULES;
  return combineRules(ctx.arenaRule, ctx.field.rule);
}

const emit = (entity, event) => entity?.ctx?.events?.push({ side: entity.name, ...event });

/** What `card` costs `entity` right now (the battlefield can discount the first card of a turn). */
export function cardCost(card, entity) {
  const base = card?.cost ?? 0;
  const discount = (entity?.turnPlays?.length ?? 0) === 0 ? rulesFor(entity).firstCardDiscount ?? 0 : 0;
  return Math.max(0, base - discount);
}

/** Whether `entity` has enough aura to play `card`. */
export function canAfford(card, entity) {
  return Boolean(card) && entity.aura >= cardCost(card, entity);
}

/** Flat bonus a side's traits add to its cards of this type (boons, foe modifiers). */
export function traitBonus(card, attacker) {
  const t = attacker.traits;
  if (!t) return 0;
  return card.type === "Attack" ? t.attackBonus : card.type === "Defend" ? t.defendBonus : card.type === "Heal" ? t.healBonus : 0;
}

/** The battlefield's bonus for a card's element. */
export function elementBonus(card, entity) {
  return rulesFor(entity).elementBonus?.[card.element] ?? 0;
}

/** Main value (shield / healing) of a non-attack card: traits, battlefield and Field card included. */
export function mainValue(card, attacker) {
  const rules = rulesFor(attacker);
  let value = card.value + traitBonus(card, attacker) + elementBonus(card, attacker);
  if (card.type === "Heal") value = (value + (rules.healBonus ?? 0)) * (1 + (rules.healPct ?? 0) / 100);
  return Math.max(0, Math.round(value));
}

/** Healing after the battlefield's healing changes (for heals that aren't cards). */
export function healAmount(amount, entity) {
  const rules = rulesFor(entity);
  return Math.max(0, Math.round((amount + (rules.healBonus ?? 0)) * (1 + (rules.healPct ?? 0) / 100)));
}

// ---------------------------------------------------------------- targets

/** Units that must be struck first. */
export const guards = (side) => (side.units ?? []).filter((u) => u.guard);

/**
 * Where an attack aimed at `target` (a unit uid, or null for the hero) really
 * lands: a Guard unit always gets in the way. Returns a unit or null (hero).
 */
export function resolveTarget(defender, target) {
  const g = guards(defender);
  const unit = target != null ? (defender.units ?? []).find((u) => u.uid === target) : null;
  if (g.length) return unit?.guard ? unit : g[0];
  return unit ?? null;
}

/**
 * Damage an attack card would deal right now (before block and shield),
 * without consuming any effects. Works with entities or getStats() objects.
 * `target`: an enemy unit's uid, or null for the hero.
 */
export function previewAttackDamage(card, attacker, defender, target = null) {
  return attackBreakdown(card, attacker, defender, resolveTarget(defender, target)).damage;
}

function attackBreakdown(card, attacker, defender, unit = null) {
  const rules = rulesFor(attacker);
  const stance = unit ? unit.element : defender.stance;
  const multiplier = rules.noStance ? 1 : elementMultiplier(card.element, stance);
  const boost = sumEffects(attacker.effects, "buff");
  const weaken = sumEffects(attacker.effects, "debuff");
  const keyword = card.keyword?.type;
  const chain = keyword === "chain" ? (card.keyword.value ?? 0) * (attacker.turnPlays?.length ?? 0) : 0;
  const gear = attacker.equipment?.attackBonus ?? 0;
  const field = elementBonus(card, attacker);
  let base = Math.max(0, card.value + chain + traitBonus(card, attacker) + boost + gear + field - weaken);
  const finisher = keyword === "finisher" && !unit && defender.HP <= defender.maxHP / 2;
  if (finisher) base *= 1.5;
  base *= 1 + (rules.attackPct ?? 0) / 100;
  return { damage: Math.round(base * multiplier), multiplier, boost, weaken, chain, finisher, gear, field };
}

// ---------------------------------------------------------------- playing a card

/**
 * Plays `card` from `attacker` against `defender`, mutating both: pays its
 * aura cost, springs the defender's traps, resolves the card (main effect,
 * special, keyword — or puts it into play), charges the burst and checks
 * low-health triggers. `target` is an enemy unit's uid for attacks (null:
 * the hero).
 *
 * Returns { lines, target } where lines describe what happened.
 */
export function resolveCard(card, attacker, defender, { target = null } = {}) {
  const lines = [];
  const cost = cardCost(card, attacker);
  attacker.spendAura(cost);

  // The defender's traps can spring before the card does anything.
  springTraps(defender, attacker, card.type === "Attack" ? ["enemyCard", "attacked"] : ["enemyCard"], lines);

  let landed = null;
  if (!attacker.isDefeated()) {
    const kind = card.board?.kind;
    if (card.type === "Attack") landed = resolveAttack(card, attacker, defender, target, lines);
    else if (card.type === "Defend") resolveDefend(card, attacker, lines);
    else if (card.type === "Heal") resolveHeal(card, attacker, lines);
    if (kind) resolveBoardCard(card, attacker, defender, lines);
    if (card.special) lines.push(applySpecial(card.special, attacker, defender));
    const keywordLine = applyKeyword(card, attacker);
    if (keywordLine) lines.push(keywordLine);
    if (card.ascended) applyRider(card, attacker, defender, lines);
  }

  chargeBurst(attacker, card, cost);
  checkLowHealth(attacker, lines);
  checkLowHealth(defender, lines);

  attacker.turnPlays = [...(attacker.turnPlays ?? []), card.element];
  attacker.turnTypes = [...(attacker.turnTypes ?? []), card.type];
  attacker.stance = card.element;
  return { lines, target: landed?.uid ?? null };
}

function resolveAttack(card, attacker, defender, target, lines) {
  const who = attacker.label;
  const icon = ELEMENT_ICONS[card.element] || "";
  const keyword = card.keyword?.type;
  const unit = resolveTarget(defender, target);
  const a = attackBreakdown(card, attacker, defender, unit);
  attacker.consumeEffects("buff");
  attacker.consumeEffects("debuff");
  if (attacker.equipment?.uses) wearEquipment(attacker, lines);

  const notes = [];
  if (a.multiplier > 1) notes.push("super effective!");
  if (a.multiplier < 1) notes.push("not very effective");
  if (a.chain) notes.push(`+${a.chain} chain`);
  if (a.finisher) notes.push("finisher");
  if (a.boost) notes.push(`+${a.boost} boost`);
  if (a.gear) notes.push(`+${a.gear} blade`);
  if (a.field > 0) notes.push(`+${a.field} battlefield`);
  if (a.field < 0) notes.push(`${a.field} battlefield`);
  if (a.weaken) notes.push(`-${a.weaken} weakened`);

  if (unit) {
    const dealt = damageUnit(defender, unit, a.damage, attacker, lines);
    if (unit.guard && target !== unit.uid) notes.push(`${unit.name} guards`);
    lines.push(`${who}'s ${icon} ${card.name} hits ${unit.name} for ${dealt}${notes.length ? ` (${notes.join(", ")})` : ""}.`);
    if (unit.thorns) {
      const back = attacker.loseHP(unit.thorns);
      if (back) lines.push(`🌵 ${unit.name}'s spines: ${who} takes ${back}.`);
    }
    return unit;
  }

  // Mirror Ward: the next attack is split with its owner.
  const reflectPct = defender.consumeEffects("reflect");
  let amount = a.damage;
  if (reflectPct > 0) {
    const back = Math.floor((amount * Math.min(100, reflectPct)) / 100);
    amount -= back;
    const lost = attacker.loseHP(back);
    lines.push(`🪞 ${defender.label}'s mirror sends ${lost} back at ${who}.`);
  }
  const hit = defender.takeDamage(amount, { pierce: keyword === "pierce" });
  if (keyword === "pierce") notes.push("pierces shield");
  if (hit.blocked) notes.push(`${hit.blocked} blocked`);
  if (hit.absorbed) notes.push(`${hit.absorbed} absorbed by shield`);
  lines.push(`${who}'s ${icon} ${card.name} hits for ${a.damage}${notes.length ? ` (${notes.join(", ")})` : ""}.`);
  emit(defender, { type: "hit", amount: hit.dealt, absorbed: hit.absorbed });

  const thorns = defender.consumeEffects("thorns");
  if (thorns) {
    const back = attacker.loseHP(thorns);
    lines.push(`🌵 Thorns! ${who} takes ${back} damage back.`);
  }
  if (keyword === "drain" && hit.dealt > 0) {
    const healed = attacker.heal(Math.floor(hit.dealt / 2));
    if (healed) lines.push(`🩸 ${who} drains ${healed} HP.`);
  }
  return null;
}

function resolveDefend(card, attacker, lines) {
  const icon = ELEMENT_ICONS[card.element] || "";
  const gained = attacker.addShield(mainValue(card, attacker));
  lines.push(`${attacker.label}'s ${icon} ${card.name} raises ${gained} shield.`);
}

function resolveHeal(card, attacker, lines) {
  const icon = ELEMENT_ICONS[card.element] || "";
  const amount = mainValue(card, attacker);
  const healed = attacker.heal(amount);
  lines.push(`${attacker.label}'s ${icon} ${card.name} restores ${healed} HP.`);
  if (card.keyword?.type === "overflow" && amount > healed) {
    const gained = attacker.addShield(amount - healed);
    if (gained) lines.push(`💧 Overflow: ${attacker.label} gains ${gained} shield.`);
  }
}

/** Deals `amount` to a unit; it falls at 0. Returns the damage dealt. */
export function damageUnit(owner, unit, amount, source, lines) {
  const dealt = Math.min(unit.health, Math.max(0, Math.round(amount)));
  unit.health -= dealt;
  emit(owner, { type: "unitHit", uid: unit.uid, amount: dealt });
  if (unit.health <= 0) {
    owner.units = owner.units.filter((u) => u.uid !== unit.uid);
    lines?.push(`💀 ${owner.label}'s ${unit.name} falls.`);
    emit(owner, { type: "unitDie", uid: unit.uid, name: unit.name });
  }
  return dealt;
}

// ---------------------------------------------------------------- board cards

let nextUnitUid = 1;

/** A unit as it stands on the board. */
export function makeUnit(spec, { name, element, id, cardUid } = {}) {
  return {
    uid: `u${nextUnitUid++}`,
    cardUid,
    id,
    name,
    element,
    attack: spec.attack,
    health: spec.health,
    maxHealth: spec.health,
    guard: Boolean(spec.guard),
    swift: Boolean(spec.swift),
    burn: spec.burn ?? 0,
    endHeal: spec.endHeal ?? 0,
    thorns: spec.thorns ?? 0,
    ready: Boolean(spec.swift),
  };
}

function summon(attacker, unit, lines) {
  if ((attacker.units ?? []).length >= MAX_UNITS) {
    lines.push(`${attacker.label}'s side is full: ${unit.name} can't join.`);
    return false;
  }
  attacker.units = [...(attacker.units ?? []), unit];
  emit(attacker, { type: "summon", uid: unit.uid, name: unit.name });
  return true;
}

function resolveBoardCard(card, attacker, defender, lines) {
  const s = card.board;
  const who = attacker.label;
  switch (s.kind) {
    case "unit": {
      const unit = makeUnit(s, { name: card.name, element: card.element, id: card.id, cardUid: card.uid });
      if (!summon(attacker, unit, lines)) return;
      lines.push(`${who} calls ${card.name} (${s.attack}/${s.health})${s.guard ? " — Guard" : ""}${s.swift ? " — Swift" : ""}.`);
      if (s.arriveDamage) {
        const hit = defender.takeDamage(s.arriveDamage, { pierce: true });
        lines.push(`🔥 ${card.name} scorches ${defender.label} for ${hit.dealt}.`);
      }
      if (s.arriveHeal) lines.push(`✨ ${card.name} restores ${attacker.heal(healAmount(s.arriveHeal, attacker))} HP.`);
      if (s.cleanse) cleanse(attacker);
      return;
    }
    case "spell": {
      if (s.root) {
        defender.addEffect({ type: "root", value: s.root });
        lines.push(`❄️ ${defender.label} gets ${s.root} less aura next turn.`);
      }
      if (s.summon) {
        let n = 0;
        for (let i = 0; i < s.summon.count; i++) {
          const wolf = makeUnit({ attack: s.summon.attack, health: s.summon.health }, { name: s.summon.name, element: card.element, id: `${card.id}#token` });
          if (summon(attacker, wolf, lines)) n += 1;
        }
        if (n) lines.push(`🐺 ${n} ${s.summon.name.toLowerCase()}${n > 1 ? "s" : ""} answer${n > 1 ? "" : "s"} ${who}'s call.`);
      }
      if (s.reflect) {
        attacker.addEffect({ type: "reflect", value: s.reflect });
        lines.push(`🪞 ${who}'s mirror waits for the next attack.`);
      }
      if (s.rally) {
        attacker.rally = (attacker.rally ?? 0) + s.rally;
        lines.push(`📯 ${who}'s units will strike +${s.rally} this turn.`);
      }
      if (s.draw) for (let i = 0; i < s.draw; i++) attacker.drawCard();
      return;
    }
    case "equipment": {
      if (attacker.equipment) {
        lines.push(`${who} sets aside ${attacker.equipment.name}.`);
        attacker.unequip();
      }
      attacker.equipment = { id: card.id, name: card.name, element: card.element, ...s, left: s.uses ?? s.turns };
      if (s.maxHp) {
        attacker.maxHP += s.maxHp;
        attacker.HP += s.maxHp;
      }
      if (s.heal) attacker.heal(healAmount(s.heal, attacker));
      lines.push(`🛡️ ${who} equips ${card.name}.`);
      emit(attacker, { type: "equip", name: card.name });
      return;
    }
    case "relic": {
      const relics = [...(attacker.relics ?? [])];
      if (relics.length >= MAX_RELICS) {
        const old = relics.shift();
        lines.push(`${who}'s ${old.name} crumbles to make room.`);
      }
      attacker.relics = [...relics, { id: card.id, name: card.name, element: card.element, ...s, left: s.charges }];
      lines.push(`🔮 ${who} sets down ${card.name}.`);
      emit(attacker, { type: "relic", name: card.name });
      return;
    }
    case "field": {
      const ctx = attacker.ctx;
      if (!ctx) return;
      ctx.field = {
        id: card.id,
        name: card.name,
        element: card.element,
        owner: attacker.name,
        rule: s.rule ?? {},
        burnOpponent: s.burnOpponent ?? 0,
        remaining: s.rounds,
        text: s.text,
      };
      lines.push(`🌄 ${who} changes the battlefield: ${card.name}.`);
      emit(attacker, { type: "field", name: card.name, element: card.element });
      return;
    }
    case "trap": {
      const traps = attacker.traps ?? [];
      if (traps.length >= MAX_TRAPS) {
        lines.push(`${who} has no room for another trap.`);
        return;
      }
      attacker.traps = [...traps, { uid: card.uid ?? `t${nextUnitUid++}`, id: card.id, name: card.name, element: card.element, ...s, left: s.charges ?? 1 }];
      lines.push(`🪤 ${who} sets a trap.`);
      emit(attacker, { type: "trapSet" });
      return;
    }
    default:
  }
}

function cleanse(entity) {
  const before = entity.effects.length;
  entity.effects = entity.effects.filter((e) => e.type !== "damage-over-time" && e.type !== "debuff" && e.type !== "root");
  return before !== entity.effects.length;
}

/** The blade loses a use on every attack; it breaks at 0. */
function wearEquipment(entity, lines) {
  entity.equipment.left -= 1;
  if (entity.equipment.left <= 0) {
    lines?.push(`💥 ${entity.label}'s ${entity.equipment.name} breaks.`);
    entity.equipment = null;
  }
}

/**
 * `owner`'s traps whose trigger is in `triggers` spring against `foe`.
 * Simulated sides (the AI planning) have their opponent's traps hidden, so
 * this only runs for real.
 */
export function springTraps(owner, foe, triggers, lines) {
  for (const trap of [...(owner.traps ?? [])]) {
    if (!triggers.includes(trap.trigger)) continue;
    const parts = [];
    if (trap.damage) parts.push(`${foe.label} takes ${foe.loseHP(trap.damage)}`);
    if (trap.weaken) {
      foe.addEffect({ type: "debuff", value: trap.weaken });
      parts.push(`their next attack deals ${trap.weaken} less`);
    }
    if (trap.drain) {
      const lost = Math.min(foe.aura, trap.drain);
      foe.aura -= lost;
      parts.push(`${foe.label} loses ${lost} aura`);
    }
    if (trap.shield) parts.push(`${owner.label} gains ${owner.addShield(trap.shield)} shield`);
    if (trap.cleanse && cleanse(owner)) parts.push(`${owner.label} is cleansed`);
    trap.left -= 1;
    if (trap.left <= 0) owner.traps = owner.traps.filter((t) => t !== trap);
    lines.push(`🪤 ${owner.label}'s ${trap.name} springs! ${parts.join(", ")}.`);
    emit(owner, { type: "trap", name: trap.name, id: trap.id });
  }
}

/** Relics and traps that wake when their owner drops below LOW_HEALTH. */
export function checkLowHealth(entity, lines) {
  if (entity.isDefeated() || entity.HP >= entity.maxHP * LOW_HEALTH) return;
  springTraps(entity, entity.foe ?? entity, ["lowHealth"], lines);
  for (const relic of [...(entity.relics ?? [])]) {
    if (relic.trigger !== "lowHealth") continue;
    lines.push(`🔮 ${entity.label}'s ${relic.name} answers: ${entity.addShield(relic.shield ?? 0)} shield.`);
    spendRelic(entity, relic);
    emit(entity, { type: "relicFire", name: relic.name });
  }
}

export function spendRelic(entity, relic) {
  relic.left -= 1;
  if (relic.left <= 0) entity.relics = entity.relics.filter((r) => r !== relic);
}

/** Relics with this trigger act (start or end of the owner's turn). */
export function fireRelics(entity, trigger, lines) {
  for (const relic of [...(entity.relics ?? [])]) {
    if (relic.trigger !== trigger) continue;
    if (relic.buff) entity.addEffect({ type: "buff", value: relic.buff });
    if (relic.aura) entity.gainAura(relic.aura);
    if (relic.draw) for (let i = 0; i < relic.draw; i++) entity.drawCard();
    lines?.push(`🔮 ${entity.label}'s ${relic.name} stirs.`);
    spendRelic(entity, relic);
  }
}

// ---------------------------------------------------------------- burst

/** Spending `cost` aura on a card of the attuned element charges the burst (other elements don't). */
export function chargeBurst(entity, card, cost) {
  if (!entity.burst || !feedsBurst(entity.burst, card)) return;
  const rules = rulesFor(entity);
  let charge = chargeFor(cost) * (rules.burstRate ?? 1);
  const prism = (entity.relics ?? []).find((r) => r.trigger === "cardPlayed" && r.burstBoost);
  if (prism) {
    charge *= prism.burstBoost;
    spendRelic(entity, prism);
  }
  entity.burst = { ...entity.burst, charge: Math.min(BURST_MAX, Math.round(entity.burst.charge + charge)) };
}

// ---------------------------------------------------------------- units' turn

/**
 * End of `owner`'s turn: each ready unit strikes (the foe's Guard first, then
 * the foe's hero), healers heal. Units that arrived this turn get ready for
 * the next one.
 */
export function unitsStrike(owner, foe, lines) {
  const rally = owner.rally ?? 0;
  owner.rally = 0;
  const rules = rulesFor(owner);
  for (const unit of [...(owner.units ?? [])]) {
    if (owner.isDefeated() || foe.isDefeated()) break;
    if (unit.ready) {
      const guard = guards(foe)[0];
      const stance = guard ? guard.element : foe.stance;
      const mult = rules.noStance ? 1 : elementMultiplier(unit.element, stance);
      const amount = Math.round((unit.attack + rally) * mult * (1 + (rules.attackPct ?? 0) / 100));
      if (guard) {
        const dealt = damageUnit(foe, guard, amount, owner, lines);
        lines.push(`⚔️ ${owner.label}'s ${unit.name} strikes ${guard.name} for ${dealt}.`);
        if (guard.thorns && owner.units.includes(unit)) damageUnit(owner, unit, guard.thorns, foe, lines);
      } else {
        const hit = foe.takeDamage(amount);
        lines.push(`⚔️ ${owner.label}'s ${unit.name} strikes ${foe.label} for ${hit.dealt}${hit.absorbed ? ` (${hit.absorbed} absorbed)` : ""}.`);
        if (unit.burn) foe.addEffect({ type: "damage-over-time", value: unit.burn, remaining: 2 });
        emit(foe, { type: "hit", amount: hit.dealt, absorbed: hit.absorbed, from: unit.uid });
      }
      emit(owner, { type: "unitAttack", uid: unit.uid, target: guard?.uid ?? null });
    }
    if (unit.endHeal) {
      const healed = owner.heal(healAmount(unit.endHeal, owner));
      if (healed) lines.push(`💧 ${unit.name} restores ${healed} HP to ${owner.label}.`);
    }
    unit.ready = true;
  }
  checkLowHealth(foe, lines);
}

// ---------------------------------------------------------------- specials and keywords

function applySpecial(special, attacker, defender) {
  const { type, value } = special;
  switch (type) {
    case "heal": {
      const healed = attacker.heal(healAmount(value, attacker));
      return healed > 0 ? `✨ ${attacker.label} is healed for ${healed} more HP.` : `✨ ${attacker.label} is already at full HP.`;
    }
    case "block":
      attacker.addEffect({ type, value });
      return `✨ ${attacker.label} will block ${value} damage from the next hit.`;
    case "buff":
      attacker.addEffect({ type, value });
      return `✨ ${attacker.label}'s next attack deals +${value} damage.`;
    case "debuff":
      defender.addEffect({ type, value });
      return `✨ ${defender.label}'s next attack deals -${value} damage.`;
    case "damage-over-time": {
      const duration = Math.max(1, special.duration || 1);
      const perTick = Math.ceil(value / duration);
      defender.addEffect({ type, value: perTick, remaining: duration });
      return `✨ ${defender.label} will take ${perTick} damage for ${duration} turn${duration > 1 ? "s" : ""}.`;
    }
    default:
      return `✨ ${special.name} had no effect.`;
  }
}

/** Keywords that act after the main effect (attack keywords resolve during the hit). */
function applyKeyword(card, attacker) {
  const keyword = card.keyword;
  switch (keyword?.type) {
    case "swift":
      return attacker.drawCard() ? `💨 Swift: ${attacker.label} draws a card.` : null;
    case "thorns":
      attacker.addEffect({ type: "thorns", value: keyword.value ?? 5 });
      return `🌵 ${attacker.label} grows thorns (${keyword.value ?? 5}).`;
    case "fortify":
      attacker.addEffect({ type: "fortify", value: 1 });
      return `🏰 ${attacker.label}'s shield is fortified until their next turn.`;
    case "energize":
      attacker.addEffect({ type: "energize", value: 1 });
      return `⚡ ${attacker.label} will gain 1 extra aura next turn.`;
    case "cleanse":
      return cleanse(attacker) ? `🫧 ${attacker.label} is cleansed.` : null;
    default:
      return null;
  }
}
