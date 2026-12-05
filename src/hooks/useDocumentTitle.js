import { useEffect } from "react";

export const SITE_TITLE = "Elementide";

/**
 * Sets the browser tab's title for a screen ("Collection · Elementide"),
 * and puts the plain game title back when the screen closes.
 */
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    document.title = title ? `${title} · ${SITE_TITLE}` : SITE_TITLE;
    return () => {
      document.title = SITE_TITLE;
    };
  }, [title]);
}
