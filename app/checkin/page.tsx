"use client";

import { useEffect, useState } from "react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { Scanner } from "@yudiel/react-qr-scanner";
import {
  Camera,
  Keyboard,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { BrandLogos } from "@/components/BrandLogos";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppConfig } from "@/hooks/useAppConfig";

export default function StudentCheckInPage() {
  const config = useAppConfig();
  const [identifier, setIdentifier] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [verifiedStudent, setVerifiedStudent] = useState(false);

  const [manualCode, setManualCode] = useState("");
  const [mode, setMode] = useState<"manual" | "scan">("manual");
  const [canUseCamera, setCanUseCamera] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  const [fingerprint, setFingerprint] = useState<string>("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    msg?: string;
    time?: string;
  }>({ type: "idle" });

  useEffect(() => {
    const ua = navigator.userAgent || "";
    if (/WhatsApp|FBAN|FBAV|Instagram|Line/i.test(ua)) {
      setIsInAppBrowser(true);
    }

    const cameraSupported = Boolean(
      typeof window !== "undefined" &&
        window.isSecureContext &&
        navigator.mediaDevices &&
        navigator.mediaDevices.getUserMedia
    );
    setCanUseCamera(cameraSupported);

    const saved = localStorage.getItem("master_bq_student_profile");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setIdentifier(parsed.identifier || "");
        setFirstName(parsed.firstName || "");
        setLastName(parsed.lastName || "");
      } catch {
        // ignore corrupted storage
      }
    }

    FingerprintJS.load()
      .then((fp) => fp.get())
      .then((res) => setFingerprint(res.visitorId))
      .catch(() => {
        const fallback = btoa(
          `${navigator.userAgent}-${screen.width}x${screen.height}-${Intl.DateTimeFormat().resolvedOptions().timeZone}`
        ).slice(0, 32);
        setFingerprint(fallback);
      });
  }, []);

  useEffect(() => {
    const clean = identifier.trim();
    if (clean.length < 5) {
      setVerifiedStudent(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/students/lookup?q=${encodeURIComponent(clean)}`);
        if (!res.ok) return;
        const student = await res.json();
        if (student) {
          setFirstName(student.firstName);
          setLastName(student.lastName);
          setVerifiedStudent(true);
        } else {
          setVerifiedStudent(false);
        }
      } catch {
        // ignore
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [identifier]);

  async function submitCheckIn(
    code: string,
    method: "QR_SCAN" | "MANUAL_CODE",
    sessionId?: string
  ) {
    if (!identifier.trim() || !firstName.trim() || !lastName.trim()) {
      setStatus({
        type: "error",
        msg: "Veuillez renseigner votre CNE (ou Apogée), Nom et Prénom avant de valider.",
      });
      return;
    }

    setStatus({ type: "loading" });

    try {
      const screenResolution =
        typeof window !== "undefined" ? `${screen.width}x${screen.height}` : undefined;

      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          firstName,
          lastName,
          code,
          method,
          sessionId,
          deviceFingerprint: fingerprint,
          screenResolution,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem(
          "master_bq_student_profile",
          JSON.stringify({ identifier, firstName, lastName })
        );
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([100, 50, 100]);
        }
        setStatus({
          type: "success",
          msg: data.message,
          time: new Date(data.checkedInAt).toLocaleTimeString("fr-FR"),
        });
      } else {
        setStatus({ type: "error", msg: data.error || "Validation refusée." });
      }
    } catch {
      setStatus({ type: "error", msg: "Erreur de connexion au serveur. Réessayez." });
    }
  }

  function handleScan(rawValue: string) {
    if (status.type === "loading" || status.type === "success") return;
    const [scannedSessionId, scannedCode] = rawValue.includes(":")
      ? rawValue.split(":")
      : [undefined, rawValue];
    submitCheckIn(scannedCode, "QR_SCAN", scannedSessionId);
  }

  return (
    <main className="relative min-h-screen bg-[#F8FAFC] dark:bg-[#09090D] flex items-center justify-center p-4 overflow-hidden">
      <div className="pointer-events-none fixed top-[-15%] left-1/2 -translate-x-1/2 w-[540px] h-[280px] rounded-full bg-blue-600/10 dark:bg-blue-600/20 blur-[120px]" />

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle compact />
      </div>

      {status.type === "success" ? (
        <div className="relative bg-white dark:bg-[#111118] border border-slate-200 dark:border-white/[0.08] rounded-3xl shadow-2xl p-8 max-w-md w-full text-center space-y-4 border-t-4 border-t-blue-600">
          <BrandLogos compact title={config.masterTitle} subtitle="FSBM — Université Hassan II" />
          <div className="pt-3">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-9 h-9 text-blue-600 dark:text-blue-400" strokeWidth={1.65} />
            </div>
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
              Présence confirmée
            </h2>
            <p className="text-slate-600 dark:text-zinc-300 mt-1">
              {firstName} <span className="uppercase font-semibold">{lastName}</span>
            </p>
            <p className="inline-block mt-3 px-3.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 font-mono text-xs font-semibold">
              {identifier.toUpperCase()} • {status.time}
            </p>
          </div>
          <p className="text-xs text-slate-400 dark:text-zinc-500 pt-2">
            Vous pouvez fermer cette page en toute sécurité.
          </p>
        </div>
      ) : (
        <div className="relative bg-white dark:bg-[#111118] border border-slate-200 dark:border-white/[0.08] rounded-3xl shadow-2xl dark:shadow-[0_0_60px_-18px_rgba(37,99,235,0.28)] p-5 sm:p-6 max-w-md w-full space-y-5">
          <div className="border-b border-slate-100 dark:border-white/[0.07] pb-4">
            <BrandLogos
              compact
              title="Feuille de Présence"
              subtitle={config.masterTitle}
            />
          </div>

          {isInAppBrowser && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ExternalLink className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" strokeWidth={1.65} />
              <span>
                Ouvert depuis WhatsApp/réseau social. Pour la caméra QR, ouvrez ce lien dans{" "}
                <strong>Chrome</strong> ou <strong>Safari</strong>, ou utilisez le{" "}
                <strong>Code Manuel</strong>.
              </span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                CNE ou Code Apogée
              </label>
              <input
                type="text"
                placeholder="Ex: R130137208"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl font-mono text-sm uppercase text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              />
              {verifiedStudent && (
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1.5 flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} /> Étudiant reconnu dans la promotion B&amp;Q
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Nom"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm uppercase text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              />
              <input
                type="text"
                placeholder="Prénom"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-[#171722] border border-slate-200/80 dark:border-white/[0.06] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode("scan")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                mode === "scan"
                  ? "btn-electric text-white"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Camera className="w-4 h-4" strokeWidth={1.65} /> Scanner QR
            </button>
            <button
              type="button"
              onClick={() => setMode("manual")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                mode === "manual"
                  ? "btn-electric text-white"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Keyboard className="w-4 h-4" strokeWidth={1.65} /> Code Manuel
            </button>
          </div>

          {mode === "scan" ? (
            canUseCamera ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/[0.1] bg-black">
                <Scanner
                  onScan={(results) => {
                    if (results?.[0]?.rawValue) handleScan(results[0].rawValue);
                  }}
                  onError={() => {
                    setCanUseCamera(false);
                    setMode("manual");
                    setStatus({
                      type: "error",
                      msg: "Accès caméra refusé ou indisponible. Saisissez le code à 6 chiffres affiché au projecteur.",
                    });
                  }}
                  styles={{ container: { width: "100%" } }}
                />
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                  Caméra non disponible sur cette connexion
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  La caméra nécessite une connexion sécurisée (HTTPS) et une autorisation du navigateur.
                </p>
                <button
                  type="button"
                  onClick={() => setMode("manual")}
                  className="btn-electric mt-2 px-4 py-2 rounded-xl text-white text-xs font-semibold"
                >
                  Utiliser le Code Manuel
                </button>
              </div>
            )
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Code à 6 chiffres"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.replace(/\D/g, ""))}
                className="w-full px-4 py-3 text-center text-2xl tracking-[0.25em] font-mono bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] text-slate-950 dark:text-white rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              />
              <button
                type="button"
                onClick={() => submitCheckIn(manualCode, "MANUAL_CODE")}
                disabled={status.type === "loading" || !fingerprint || manualCode.length < 6}
                className="btn-electric w-full text-white font-semibold py-3 rounded-xl transition disabled:opacity-40"
              >
                {status.type === "loading" ? "Vérification..." : "Valider ma présence"}
              </button>
            </div>
          )}

          {status.type === "error" && (
            <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 p-3 rounded-xl text-xs sm:text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.65} />
              <span>{status.msg}</span>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
