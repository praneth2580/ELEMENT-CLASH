import { useEffect, useState } from "react";
import { canInstall, isIOS, isStandalone, promptInstall, subscribe } from "../pwa";

/** { installable, installed, ios, install } for an "Install app" button. */
export default function useInstallPrompt() {
  const [installable, setInstallable] = useState(canInstall);
  useEffect(() => subscribe(() => setInstallable(canInstall())), []);
  return {
    installable,
    installed: isStandalone(),
    ios: isIOS(),
    install: promptInstall,
  };
}
