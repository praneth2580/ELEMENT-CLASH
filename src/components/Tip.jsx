import React from "react";
import Icon from "./Icon";
import { buttonClass } from "./ui";
import { useProfile } from "../state/ProfileContext";

/** A one-time hint for a screen. Once dismissed ("Got it") it never shows again. */
export default function Tip({ id, title, children, className = "" }) {
  const { profile, updateSettings } = useProfile();
  const seen = profile.settings.tipsSeen ?? [];
  if (seen.includes(id)) return null;
  return (
    <aside role="note" aria-label={title} className={`ec-panel flex items-start gap-3 p-3 text-sm sm:p-4 ${className}`}>
      <span className="ec-hex flex h-11 w-12 shrink-0 items-stretch bg-outline p-[3px]">
        <span className="ec-hex flex flex-1 items-center justify-center bg-amber-400 text-xl text-white shadow-[inset_0_-4px_0_#d48a00,inset_0_3px_0_rgba(255,255,255,.4)]">
          <Icon name="sparkle" strokeWidth={2.6} className="drop-shadow-[0_2px_0_#0b1b45]" />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="ec-title pt-1 text-base">{title}</p>
          <button
            type="button"
            className={buttonClass("success", "sm", "shrink-0")}
            onClick={() => updateSettings({ tipsSeen: [...seen, id] })}
          >
            Got it
          </button>
        </div>
        <div className="mt-1 leading-snug text-slate-200">{children}</div>
      </div>
    </aside>
  );
}
