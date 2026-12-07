"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

type NavigatorWithStandalone = Navigator & {
  standalone?: boolean;
};

const DISMISS_KEY = "master_bq_pwa_install_dismissed";

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Safely register service worker
    try {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      }
    } catch {
      // Ignore service worker registration errors
    }

    // Hide if already running in standalone/installed mode
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((window.navigator as NavigatorWithStandalone).standalone);
    if (isStandalone) return;

    // Hide if previously dismissed
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // Ignore restricted localStorage
    }

    setDismissed(false);

    const ua = navigator.userAgent || "";
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isSafari =
      /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);

    if (isIos && isSafari) {
      setShowIosGuide(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIosGuide(false);
      setDismissed(true);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt
    );
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore restricted localStorage
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDismissed(true);
      }
    } catch {
      // Ignore prompt errors
    } finally {
      setDeferredPrompt(null);
      setInstalling(false);
    }
  };

  if (dismissed || (!deferredPrompt && !showIosGuide)) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-[#111118] rounded-[22px] px-4 py-3 shadow-lg border border-zinc-200/70 dark:border-white/[0.08] flex items-center justify-between gap-3">
      {deferredPrompt ? (
        <>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#1245D6] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
              B&amp;Q
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                Master B&amp;Q
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Accès rapide depuis l&apos;écran d&apos;accueil
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstall}
              disabled={installing}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-zinc-950 text-xs font-bold transition disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Installer l&apos;application</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Fermer"
              className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 min-w-0 text-xs text-zinc-700 dark:text-zinc-200">
            <Share
              className="w-4 h-4 text-[#1245D6] dark:text-[#D9F94B] shrink-0"
              strokeWidth={2}
            />
            <span className="leading-snug">
              Installer l&apos;app : touchez <strong>Partager</strong> puis{" "}
              <strong>« Sur l&apos;écran d&apos;accueil »</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fermer"
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 shrink-0 transition"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </>
      )}
    </div>
  );
}
