/** Lines wrapped in *asterisks* are narration (what a beast does), not speech. */
export const isNarration = (text) => /^\*.*\*$/.test(String(text ?? "").trim());
export const lineText = (text) => (isNarration(text) ? text.trim().slice(1, -1) : text);
export const speechClass = (text) => `speech ${isNarration(text) ? "narration" : ""}`;

