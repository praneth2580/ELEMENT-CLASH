// Reusable status-effect registry. Abilities apply these by id; the UI reads
// names, icons and tone from here instead of hard-coding them.
//
// stacking: "stack"   — each application adds strength (up to maxStacks)
//           "refresh" — reapplying resets the duration
//           "none"    — can't be reapplied while active

export const STATUS_EFFECTS = {
  burn: { id: "burn", name: "Burn", icon: "burn", tone: "negative", stacking: "stack", maxStacks: 5, description: "Loses health at the start of each turn." },
  poison: { id: "poison", name: "Poison", icon: "poison", tone: "negative", stacking: "stack", maxStacks: 5, description: "Loses health each turn; ignores shields." },
  freeze: { id: "freeze", name: "Freeze", icon: "freeze", tone: "negative", stacking: "refresh", maxStacks: 1, description: "Cannot act and takes extra damage from Fire." },
  stun: { id: "stun", name: "Stun", icon: "stun", tone: "negative", stacking: "none", maxStacks: 1, description: "Skips their next action." },
  silence: { id: "silence", name: "Silence", icon: "silence", tone: "negative", stacking: "refresh", maxStacks: 1, description: "Cannot cast spells or use active abilities." },
  root: { id: "root", name: "Root", icon: "root", tone: "negative", stacking: "refresh", maxStacks: 1, description: "Cannot move or evade." },
  weakened: { id: "weakened", name: "Weakened", icon: "debuff", tone: "negative", stacking: "stack", maxStacks: 3, description: "Deals less damage with the next attack." },
  empowered: { id: "empowered", name: "Empowered", icon: "buff", tone: "positive", stacking: "stack", maxStacks: 3, description: "Deals more damage with the next attack." },
  shielded: { id: "shielded", name: "Shielded", icon: "shield", tone: "positive", stacking: "stack", maxStacks: 5, description: "Absorbs incoming damage." },
  warded: { id: "warded", name: "Warded", icon: "shield", tone: "positive", stacking: "stack", maxStacks: 3, description: "Blocks part of the next hit." },
  regenerating: { id: "regenerating", name: "Regenerating", icon: "heart", tone: "positive", stacking: "refresh", maxStacks: 1, description: "Restores health at the start of each turn." },
  reflecting: { id: "reflecting", name: "Reflecting", icon: "reflect", tone: "positive", stacking: "refresh", maxStacks: 1, description: "Returns part of the damage taken." },
};

export const STATUS_IDS = Object.keys(STATUS_EFFECTS);

/**
 * The duel engine's effect types mapped onto the registry, so the battle UI
 * can label them consistently (the engine itself is unchanged).
 */
export const ENGINE_EFFECT_STATUS = {
  block: "warded",
  buff: "empowered",
  debuff: "weakened",
  "damage-over-time": "burn",
  thorns: "reflecting",
  root: "root",
  fortify: "shielded",
};

/**
 * Adds an application of a status to a list of active statuses, following
 * its stacking rule. Pure: returns a new list.
 * status = { id, value, duration }
 */
export function applyStatus(active, status) {
  const def = STATUS_EFFECTS[status.id];
  if (!def) return active;
  const existing = active.find((s) => s.id === status.id);
  if (!existing) return [...active, { ...status, stacks: 1 }];
  if (def.stacking === "none") return active;
  if (def.stacking === "refresh") {
    return active.map((s) => (s.id === status.id ? { ...s, duration: Math.max(s.duration ?? 0, status.duration ?? 0) } : s));
  }
  return active.map((s) =>
    s.id === status.id && s.stacks < def.maxStacks
      ? { ...s, stacks: s.stacks + 1, value: (s.value ?? 0) + (status.value ?? 0), duration: Math.max(s.duration ?? 0, status.duration ?? 0) }
      : s
  );
}
