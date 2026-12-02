// Match logs: a turn-by-turn record of each finished duel, for the Log Viewer.
// Kept separate from the profile (they're larger and only for review) and
// capped to the most recent MAX_LOGS duels. Storage can fail (private mode,
// quota) — every call degrades to "no logs" instead of throwing.

export const LOG_STORAGE_KEY = "element-clash/match-logs";
export const MAX_LOGS = 30;

/** Snapshot of both sides after an action, for the timeline / HP chart. */
export function snapshot(state) {
  return {
    round: state.round,
    turn: state.turn,
    playerHP: state.player.HP,
    aiHP: state.ai.HP,
    playerShield: state.player.shield,
    aiShield: state.ai.shield,
    playerAura: state.player.aura,
    aiAura: state.ai.aura,
  };
}

/** Totals derived from consecutive snapshots: damage, healing, shield gained. */
export function summarize(timeline) {
  const out = { damageDealt: 0, damageTaken: 0, healed: 0, foeHealed: 0, rounds: 0 };
  for (let i = 1; i < timeline.length; i++) {
    const a = timeline[i - 1];
    const b = timeline[i];
    const dAi = b.aiHP - a.aiHP;
    const dYou = b.playerHP - a.playerHP;
    if (dAi < 0) out.damageDealt -= dAi;
    else out.foeHealed += dAi;
    if (dYou < 0) out.damageTaken -= dYou;
    else out.healed += dYou;
  }
  out.rounds = timeline.length ? timeline[timeline.length - 1].round : 0;
  return out;
}

/**
 * Builds a log record for a finished duel.
 * entries: the engine log ({ round, actor, text }); timeline: snapshots;
 * played: ids of cards the player played; skips: turns the player skipped.
 */
export function buildMatchLog({ id, date = new Date().toISOString(), opponent, deckName, result, forfeit = false, entries, timeline, played = [], skips = 0 }) {
  return {
    id: id ?? `log-${Date.parse(date).toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    date,
    opponentId: opponent.id,
    opponentName: opponent.name,
    deckName,
    result,
    forfeit,
    entries: entries.map(({ round, actor, text }) => ({ round, actor, text })),
    timeline,
    played,
    skips,
    summary: { ...summarize(timeline), cardsPlayed: played.length, skips },
  };
}

/** Browser storage, or undefined when it's unavailable (or throws on access). */
function defaultStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

const isLog = (l) => l && typeof l.id === "string" && Array.isArray(l.entries) && Array.isArray(l.timeline) && l.summary;

export function loadLogs(storage = defaultStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(LOG_STORAGE_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isLog).slice(0, MAX_LOGS) : [];
  } catch {
    return [];
  }
}

function write(logs, storage) {
  try {
    storage?.setItem(LOG_STORAGE_KEY, JSON.stringify(logs.slice(0, MAX_LOGS)));
    return true;
  } catch {
    return false;
  }
}

/** Adds a log (newest first). Returns the stored list. */
export function saveLog(log, storage = defaultStorage()) {
  const logs = [log, ...loadLogs(storage).filter((l) => l.id !== log.id)].slice(0, MAX_LOGS);
  write(logs, storage);
  return logs;
}

export function deleteLog(id, storage = defaultStorage()) {
  const logs = loadLogs(storage).filter((l) => l.id !== id);
  write(logs, storage);
  return logs;
}

export function clearLogs(storage = defaultStorage()) {
  write([], storage);
  return [];
}
