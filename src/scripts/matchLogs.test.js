import { MAX_LOGS, buildMatchLog, clearLogs, deleteLog, loadLogs, saveLog, summarize } from "./matchLogs";

const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) };
};
const point = (round, playerHP, aiHP) => ({ round, turn: "player", playerHP, aiHP, playerShield: 0, aiShield: 0, playerAura: 2, aiAura: 2 });
const log = (id) =>
  buildMatchLog({ id, opponent: { id: "pip", name: "Pip" }, deckName: "A", result: "win", entries: [{ id: 0, round: 1, actor: "system", text: "Go" }], timeline: [point(1, 100, 100), point(1, 100, 80), point(2, 90, 85)], played: ["x"], skips: 1 });

test("summarises damage and healing from the timeline", () => {
  expect(summarize([point(1, 100, 100), point(1, 100, 80), point(2, 90, 85), point(2, 95, 85)])).toEqual({ damageDealt: 20, damageTaken: 10, healed: 5, foeHealed: 5, rounds: 2 });
  expect(log("a").summary).toMatchObject({ cardsPlayed: 1, skips: 1, rounds: 2 });
  expect(log("a").entries[0]).toEqual({ round: 1, actor: "system", text: "Go" });
});

test("stores newest first, caps the list and deletes", () => {
  const s = memory();
  for (let i = 0; i < MAX_LOGS + 5; i++) saveLog(log(`l${i}`), s);
  const logs = loadLogs(s);
  expect(logs).toHaveLength(MAX_LOGS);
  expect(logs[0].id).toBe(`l${MAX_LOGS + 4}`);
  expect(deleteLog(logs[0].id, s)).toHaveLength(MAX_LOGS - 1);
  expect(clearLogs(s)).toEqual([]);
  expect(loadLogs(s)).toEqual([]);
});

test("broken or unavailable storage never throws", () => {
  const broken = { getItem: () => "{not json", setItem: () => { throw new Error("quota"); } };
  expect(loadLogs(broken)).toEqual([]);
  expect(() => saveLog(log("x"), broken)).not.toThrow();
  expect(loadLogs(undefined)).toEqual([]);
});
