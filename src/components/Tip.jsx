import React from "react";
import Icon from "./Icon";
import { useProfile } from "../state/ProfileContext";

/** A one-time hint for a screen. Once dismissed ("Got it") it never shows again. */
export default function Tip({ id, title, children, className = "" }) {
  const { profile, updateSettings } = useProfile();
  const seen = profile.settings.tipsSeen ?? [];
  if (seen.includes(id)) return null;
  return (
    <aside role="note" aria-label={title} className={`flex items-start gap-3 rounded-2xl bg-slate-800 p-3 text-sm ${className}`}>
      <span className="mt-0.5 text-slate-300">
        <Icon name="sparkle" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-100">{title}</p>
        <div className="mt-0.5 leading-snug text-slate-300">{children}</div>
      </div>
      <button
        type="button"
        className="shrink-0 rounded-full bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-600"
        onClick={() => updateSettings({ tipsSeen: [...seen, id] })}
      >
        Got it
      </button>
    </aside>
  );
}
