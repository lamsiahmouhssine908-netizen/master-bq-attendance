"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

interface ProjectorStudent {
  cne: string;
  apogee?: string | null;
  promo?: "M1" | "M2";
  firstName: string;
  lastName: string;
  present: boolean;
  checkedInAt?: string | null;
}

interface ActiveSession {
  id: string;
  title: string;
  moduleCode?: string | null;
  promo?: "M1" | "M2";
  professorName?: string | null;
  code: string;
  qrPayload: string;
  startedAt?: string;
}

interface ProjectorData {
  activeSession: ActiveSession | null;
  students: ProjectorStudent[];
}

function playSoftChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.14); // A5

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    // Ignore autoplay restrictions cleanly
  }
}

function getInitials(firstName: string, lastName: string) {
  return (
    `${(firstName || "")[0] || ""}${(lastName || "")[0] || ""}`.toUpperCase() ||
    "?"
  );
}

export default function ProjectorView({
  sessionId: initialSessionId,
}: { sessionId?: string } = {}) {
  const [data, setData] = useState<ProjectorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>(
    {}
  );

  // Arrival animation state (strictly scoped to the Right Column)
  const [arrivalQueue, setArrivalQueue] = useState<ProjectorStudent[]>([]);
  const [activeToast, setActiveToast] = useState<ProjectorStudent | null>(null);
  const [justArrived, setJustArrived] = useState<Record<string, number>>({});

  const seenPresentRef = useRef<Set<string> | null>(null);
  const lastSessionIdRef = useRef<string | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Fetch projector state
  const fetchState = useCallback(async () => {
    try {
      const url = initialSessionId
        ? `/api/admin/projector?sessionId=${encodeURIComponent(initialSessionId)}`
        : "/api/admin/projector";
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        window.location.href = "/admin";
        return;
      }
      if (!res.ok) throw new Error("Impossible de charger la séance.");
      const json: ProjectorData = await res.json();
      setData(json);
      setError(null);

      const sessionId = json.activeSession?.id ?? null;
      if (sessionId !== lastSessionIdRef.current) {
        lastSessionIdRef.current = sessionId;
        seenPresentRef.current = null;
        setArrivalQueue([]);
        setActiveToast(null);
        setJustArrived({});
      }

      const presentStudents = json.students.filter((s) => s.present);

      if (seenPresentRef.current === null) {
        // First load: record already-present students without firing animations
        seenPresentRef.current = new Set(
          presentStudents.map((s) => s.cne.toUpperCase())
        );
      } else {
        const newlyArrived: ProjectorStudent[] = [];
        for (const student of presentStudents) {
          const key = student.cne.toUpperCase();
          if (!seenPresentRef.current.has(key)) {
            seenPresentRef.current.add(key);
            newlyArrived.push(student);
          }
        }

        if (newlyArrived.length > 0) {
          setArrivalQueue((prev) => [...prev, ...newlyArrived]);
          const now = Date.now();
          setJustArrived((prev) => {
            const next = { ...prev };
            for (const s of newlyArrived) {
              next[s.cne.toUpperCase()] = now;
            }
            return next;
          });
          setTimeout(() => {
            setJustArrived((prev) => {
              const next = { ...prev };
              for (const s of newlyArrived) {
                const k = s.cne.toUpperCase();
                if (next[k] === now) delete next[k];
              }
              return next;
            });
          }, 1800);
          if (soundEnabledRef.current) {
            playSoftChime();
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  }, [initialSessionId]);

  // Poll every 2.5s only while tab is visible
  useEffect(() => {
    fetchState();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchState();
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [fetchState]);

  // Process floating top-right toast queue one by one (~3.2s each)
  useEffect(() => {
    if (activeToast || arrivalQueue.length === 0) return;
    const [next, ...rest] = arrivalQueue;
    setActiveToast(next);
    setArrivalQueue(rest);

    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 3200);

    return () => clearTimeout(timer);
  }, [arrivalQueue, activeToast]);

  // Generate crisp high-contrast QR code client-side
  useEffect(() => {
    const payload =
      data?.activeSession?.qrPayload || data?.activeSession?.code;
    if (!payload) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const QRCode = (await import("qrcode")).default;
        const url = await QRCode.toDataURL(payload, {
          width: 420,
          margin: 2,
          errorCorrectionLevel: "M",
          color: {
            dark: "#070B14",
            light: "#FFFFFF",
          },
        });
        if (!cancelled) setQrDataUrl(url);
      } catch {
        // Fallback handled gracefully
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [data?.activeSession?.qrPayload, data?.activeSession?.code]);

  // Track fullscreen status
  useEffect(() => {
    const onFsChange = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if unsupported
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070B14] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm tracking-widest uppercase text-white/60">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D9F94B] animate-pulse" />
          Initialisation du Mode Projecteur...
        </div>
      </div>
    );
  }

  if (!data?.activeSession) {
    return (
      <div className="min-h-screen bg-[#070B14] text-white flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md border border-white/10 bg-white/[0.03] rounded-3xl p-8 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1D4ED8]/20 text-[#93C5FD] text-xs font-semibold tracking-wider uppercase">
            Master B&amp;Q — Projecteur
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Aucune séance active
          </h1>
          <p className="text-sm text-white/60">
            Démarrez d&apos;abord une séance depuis le tableau de bord
            administrateur pour afficher le QR Code et le mur de présence en
            direct.
          </p>
          <Link
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#D9F94B] text-[#070B14] font-bold text-sm hover:opacity-90 transition"
            href="/admin"
          >
            Retour à l&apos;Admin
          </Link>
        </div>
      </div>
    );
  }

  const totalCount = data.students.length;
  const presentCount = data.students.filter((s) => s.present).length;
  const progressPct =
    totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#070B14] text-white flex flex-col lg:flex-row select-none">
      <style>{`
        @keyframes projectorPop {
          0% {
            transform: scale(0.92);
            box-shadow: 0 0 0 0 rgba(217, 249, 75, 0.75);
          }
          45% {
            transform: scale(1.05);
            box-shadow: 0 0 28px 6px rgba(217, 249, 75, 0.35);
          }
          100% {
            transform: scale(1);
            box-shadow: 0 0 24px 0 rgba(217, 249, 75, 0.22);
          }
        }
        @keyframes toastSlideIn {
          0% {
            opacity: 0;
            transform: translateY(-12px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-projector-pop {
          animation: projectorPop 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-toast-in {
          animation: toastSlideIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* LEFT COLUMN (~38%): STRICTLY ISOLATED, UNTOUCHABLE QR CODE ZONE */}
      <aside className="w-full lg:w-[38%] xl:w-[36%] shrink-0 h-auto lg:h-full bg-[#0B1221] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between p-6 xl:p-8 z-20">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1D4ED8] text-white text-xs font-bold tracking-wider uppercase">
                Master B&amp;Q
              </span>
              {data.activeSession.promo && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 text-[#93C5FD] text-xs font-bold tracking-wider uppercase border border-white/10">
                  {data.activeSession.promo === "M1"
                    ? "M1 • Promo 21"
                    : "M2 • Promo 20"}
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D9F94B]/15 text-[#D9F94B] text-xs font-bold tracking-wider uppercase">
              <span className="h-2 w-2 rounded-full bg-[#D9F94B] animate-pulse" />
              Live
            </span>
          </div>
          <h1 className="text-xl xl:text-2xl font-bold tracking-tight leading-snug line-clamp-2">
            {data.activeSession.title}
          </h1>
          {data.activeSession.professorName && (
            <p className="text-xs font-medium text-[#93C5FD]/90">
              Coordinateur : {data.activeSession.professorName}
            </p>
          )}
        </div>

        <div className="my-4 flex flex-col items-center justify-center">
          <div className="bg-white p-4 xl:p-5 rounded-3xl shadow-2xl shadow-black/50 border-4 border-white">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR Code de présence"
                className="w-56 h-56 xl:w-64 xl:h-64 object-contain block"
              />
            ) : (
              <div className="w-56 h-56 xl:w-64 xl:h-64 flex items-center justify-center text-slate-400 text-xs font-mono">
                Génération QR...
              </div>
            )}
          </div>

          <div className="mt-5 text-center">
            <p className="text-[11px] uppercase tracking-[0.22em] text-white/50 font-semibold">
              Code Manuel
            </p>
            <p className="mt-1 font-mono text-3xl xl:text-4xl font-extrabold tracking-[0.28em] text-[#D9F94B] tabular-nums">
              {data.activeSession.code}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-widest text-white/50 font-semibold">
                Présents
              </span>
              <span className="font-mono text-2xl font-extrabold tabular-nums">
                <span className="text-[#D9F94B]">{presentCount}</span>
                <span className="text-white/40 text-lg"> / {totalCount}</span>
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D9F94B] transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-amber-300/90 text-center">{error}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white/80 transition"
              href="/admin"
            >
              ← Admin
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white/80 transition"
              >
                {soundEnabled ? "Son : ON" : "Son : OFF"}
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-3.5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1D4ED8]/90 text-xs font-semibold text-white transition"
              >
                {isFullscreen ? "Quitter Plein Écran" : "Plein Écran"}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* RIGHT COLUMN (~62%): LIVE AVATAR WALL + FLOATING TOP-RIGHT TOAST */}
      <main className="flex-1 h-full flex flex-col p-5 xl:p-7 overflow-hidden relative">
        {/* Floating Top-Right Check-in Toast (never replaces header or touches QR) */}
        {activeToast && (
          <div
            key={activeToast.cne}
            className="animate-toast-in absolute top-4 right-5 xl:top-6 xl:right-7 z-30 flex items-center gap-3 rounded-full bg-[#0B1221]/95 backdrop-blur-md border border-[#D9F94B]/60 pl-2 pr-4 py-1.5 shadow-[0_10px_32px_rgba(0,0,0,0.55),0_0_24px_rgba(217,249,75,0.2)] max-w-[90%]"
          >
            <div className="h-10 w-10 rounded-full overflow-hidden ring-2 ring-[#D9F94B] shrink-0 bg-[#1D4ED8]/40 flex items-center justify-center font-bold text-xs">
              {!failedAvatars[activeToast.cne.toUpperCase()] ? (
                <img
                  src={`/avatars/${activeToast.cne.toUpperCase()}.jpg`}
                  alt={activeToast.firstName}
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedAvatars((prev) => ({
                      ...prev,
                      [activeToast.cne.toUpperCase()]: true,
                    }))
                  }
                />
              ) : (
                getInitials(activeToast.firstName, activeToast.lastName)
              )}
            </div>
            <div className="min-w-0 pr-1">
              <p className="text-sm font-bold text-white truncate leading-tight">
                {activeToast.firstName} {activeToast.lastName}
              </p>
              <p className="text-[11px] font-bold text-[#D9F94B] tracking-wide flex items-center gap-1 mt-0.5">
                <span>✓</span>
                <span>Présence validée</span>
              </p>
            </div>
          </div>
        )}

        {/* Permanent Clean Header Bar */}
        <div className="h-[64px] shrink-0 mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-white/80">
              Mur de Présence en Direct
            </h2>
            <p className="text-xs text-white/45 mt-0.5">
              Scannez le QR code à gauche — votre portrait s&apos;illumine
              instantanément.
            </p>
          </div>
          <span className="text-xs font-mono text-white/40 tabular-nums">
            {progressPct}% de présence
          </span>
        </div>

        {/* Live Student Avatar Wall */}
        <div className="flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-3 xl:gap-4">
            {data.students.map((student) => {
              const cneKey = student.cne.toUpperCase();
              const isJustArrived = Boolean(justArrived[cneKey]);
              const showFallback = Boolean(failedAvatars[cneKey]);

              return (
                <div
                  key={cneKey}
                  className={`rounded-2xl p-2.5 flex flex-col items-center text-center border transition-all duration-500 ${
                    student.present
                      ? "bg-[#0F172A]/90 border-[#D9F94B]/60 opacity-100 grayscale-0 shadow-[0_0_24px_rgba(217,249,75,0.22)]"
                      : "bg-white/[0.015] border-white/[0.06] opacity-35 grayscale"
                  } ${isJustArrived ? "animate-projector-pop" : ""}`}
                >
                  <div className="relative">
                    <div
                      className={`h-14 w-14 xl:h-16 xl:w-16 rounded-full overflow-hidden flex items-center justify-center font-bold text-sm transition-all duration-500 ${
                        student.present
                          ? "ring-2 ring-[#D9F94B]/80 shadow-[0_0_24px_rgba(217,249,75,0.22)] bg-[#1D4ED8]/40"
                          : "ring-1 ring-white/15 bg-white/5"
                      }`}
                    >
                      {!showFallback ? (
                        <img
                          src={`/avatars/${cneKey}.jpg`}
                          alt={`${student.firstName} ${student.lastName}`}
                          className="h-full w-full object-cover"
                          onError={() =>
                            setFailedAvatars((prev) => ({
                              ...prev,
                              [cneKey]: true,
                            }))
                          }
                        />
                      ) : (
                        <span className="text-white/80">
                          {getInitials(student.firstName, student.lastName)}
                        </span>
                      )}
                    </div>

                    {student.present && (
                      <span
                        aria-label="Présent"
                        className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-[#D9F94B] text-[#070B14] text-[10px] font-black flex items-center justify-center ring-2 ring-[#070B14] shadow-sm"
                      >
                        ✓
                      </span>
                    )}
                  </div>

                  <p
                    className={`mt-2 text-xs font-semibold leading-tight truncate w-full ${
                      student.present ? "text-white" : "text-white/60"
                    }`}
                  >
                    {student.firstName}
                  </p>
                  <p className="text-[10px] text-white/45 truncate w-full uppercase tracking-wide">
                    {student.lastName}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
