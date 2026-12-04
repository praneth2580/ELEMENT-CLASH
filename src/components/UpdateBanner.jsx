import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import useAppUpdate from "../hooks/useAppUpdate";
import Icon from "./Icon";
import { Button } from "./ui";

/**
 * "A new version is ready": a floating bar with an Update button, shown when
 * a newer deploy is out. Hidden during a duel (reloading would end it) —
 * it comes back on the next screen; Settings also has the button.
 */
export default function UpdateBanner() {
  const { available, latest, update } = useAppUpdate();
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(null);
  if (!available || pathname === "/battle" || dismissed === (latest ?? "waiting")) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div
        role="status"
        className="reward-pop pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[1.25rem] border-[3px] border-outline bg-slate-900 p-2.5 pl-3 shadow-[inset_0_3px_0_rgba(255,255,255,.09),0_4px_0_#0b1b45]"
      >
        <span className="ec-hex flex h-11 w-12 shrink-0 items-center justify-center bg-emerald-500 text-[1.35rem] text-white">
          <Icon name="sparkle" className="drop-shadow-[0_2px_0_#0b1b45]" />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="ec-title block truncate text-[0.95rem] sm:text-base">Update ready</span>
          <span className="block truncate text-xs text-slate-300">{latest ? `Version ${latest}` : "Tap Update to switch"}</span>
        </span>
        <Button variant="success" size="sm" onClick={update}>
          <Icon name="refresh" strokeWidth={3} /> Update
        </Button>
        <button
          type="button"
          aria-label="Later"
          onClick={() => setDismissed(latest ?? "waiting")}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:text-white"
        >
          <Icon name="close" />
        </button>
      </div>
    </div>
  );
}
