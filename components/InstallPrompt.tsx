"use client";

import { useEffect, useState } from "react";
import { IconDownload, IconX } from "./Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsStandalone(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (isStandalone || dismissed || !deferredPrompt) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="install-banner">
      <IconDownload size={28} />
      <div className="install-banner-text">
        <div className="install-banner-title">התקינו את Recipe OS</div>
        <div className="install-banner-desc">גישה מהירה מהמסך הראשי</div>
      </div>
      <button className="install-btn" onClick={handleInstall}>התקנה</button>
      <button className="install-dismiss" onClick={() => setDismissed(true)}>
        <IconX size={18} />
      </button>
    </div>
  );
}
