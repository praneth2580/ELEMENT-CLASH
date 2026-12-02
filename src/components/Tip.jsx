import React from "react";
import Icon from "./Icon";
import { useProfile } from "../state/ProfileContext";

/** A one-time hint for a screen. Once dismissed ("Got it") it never shows again. */
export default function Tip({ id, title, children, className = "" }) {
  const { profile, updateSettings } = useProfile();
  const seen = profile.settings.tipsSeen ?? [];
  if (seen.includes(id)) return null;
  return (
    <aside role="note" aria-label={title} className={`flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-400/5 p-3 text-sm ${className}`}>
      <span className="mt-0.5 text-amber-300">
        <Icon name="sparkle" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-amber-100">{title}</p>
        <div className="mt-0.5 leading-snug text-slate-300">{children}</div>
      </div>
      <button
        type="button"
        className="shrink-0 rounded border border-slate-600 px-2 py-1 text-xs text-slate-200 hover:border-amber-400/70"
        onClick={() => updateSettings({ tipsSeen: [...seen, id] })}
      >
        Got it
      </button>
    </aside>
  );
}
