"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Maximize2, Users, StopCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandLogos } from "@/components/BrandLogos";
import { ThemeToggle } from "@/components/ThemeToggle";

interface LiveData {
  sessionId: string;
  masterTitle: string;
  moduleName: string;
  promo?: "M1" | "M2";
  professorName?: string | null;
  sessionTitle: string;
  code: string;
  qrPayload: string;
  remainingSeconds: number;
  rotationSeconds: number;
  totalPresent: number;
  totalRoster: number;
  recentCheckIns: {
    id: string;
    firstName: string;
    lastName: string;
    checkedInAt: string;
  }[];
}

export default function ProjectorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<LiveData | null>(null);
  const [remaining, setRemaining] = useState(15);
  const [error, setError] = useState<string | null>(null);

  const fetchLive = useCallback(async () => {
    try {
      const res = await fetch(`/api/sessions/${id}/live`, { cache: "no-store" });
      if (!res.ok) {
        setError("Cette séance est clôturée ou introuvable.");
        return;
      }
      const json: LiveData = await res.json();
      setData(json);
      setRemaining(json.remainingSeconds);
    } catch {
      // retry on next tick
    }
  }, [id]);

  useEffect(() => {
    fetchLive();
    const syncInterval = setInterval(fetchLive, 3000);
    return () => clearInterval(syncInterval);
  }, [fetchLive]);

  useEffect(() => {
    const tick = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          fetchLive();
          return data?.rotationSeconds ?? 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [fetchLive, data?.rotationSeconds]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  async function closeSession() {
    await fetch(`/api/sessions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: false }),
    });
    router.push(`/admin/sessions/${id}`);
  }

  if (error) {
    return (
      <main className="min-h-screen bg-white dark:bg-[#09090D] text-slate-900 dark:text-white flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-xl font-semibold">{error}</p>
        <button
          onClick={() => router.push("/admin")}
          className="btn-electric px-5 py-2.5 text-white rounded-xl font-medium"
        >
          Retour au tableau de bord
        </button>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-white dark:bg-[#09090D] text-slate-500 dark:text-zinc-400 flex items-center justify-center">
        Chargement du mode projecteur...
      </main>
    );
  }

  const progressPercent = (remaining / data.rotationSeconds) * 100;

  return (
    <main className="relative min-h-screen bg-[#F8FAFC] dark:bg-[#09090D] text-slate-900 dark:text-white p-4 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
      <div className="pointer-events-none fixed top-[-18%] left-1/2 -translate-x-1/2 w-[700px] h-[320px] rounded-full bg-blue-600/10 dark:bg-blue-600/20 blur-[140px]" />

      <div className="relative max-w-6xl w-full mx-auto space-y-4">
        <BrandLogos
          title={data.moduleName}
          subtitle={`${data.promo ? `${data.promo === "M1" ? "M1 (Promo 21)" : "M2 (Promo 20)"} • ` : ""}${data.sessionTitle}${data.professorName ? ` • ${data.professorName}` : ""}`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 bg-white/90 dark:bg-[#111118]/90 backdrop-blur border border-slate-200 dark:border-white/[0.08] px-4 py-2.5 rounded-2xl">
          <button
            onClick={() => router.push("/admin")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-xs font-medium transition"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.65} /> Retour
          </button>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-4 py-1.5 rounded-xl">
              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" strokeWidth={1.7} />
              <span className="text-lg font-bold text-blue-950 dark:text-white">
                {data.totalPresent} / {data.totalRoster}
              </span>
              <span className="text-xs text-blue-700 dark:text-blue-300">présents</span>
            </div>

            <ThemeToggle compact />

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#171722] hover:bg-slate-50 dark:hover:bg-white/[0.1] transition"
              title="Plein écran"
            >
              <Maximize2 className="w-4 h-4" strokeWidth={1.65} />
            </button>

            <button
              onClick={closeSession}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition"
            >
              <StopCircle className="w-4 h-4" strokeWidth={1.7} /> Clôturer la séance
            </button>
          </div>
        </div>
      </div>

      <section className="relative max-w-5xl w-full mx-auto grid lg:grid-cols-3 gap-6 items-center my-auto">
        <div className="lg:col-span-2 bg-white dark:bg-[#111118] border border-slate-200 dark:border-white/[0.09] p-6 sm:p-8 rounded-3xl shadow-2xl dark:shadow-[0_0_70px_-20px_rgba(37,99,235,0.35)] flex flex-col items-center gap-5">
          {/* QR code toujours sur fond blanc pur pour scan caméra instantané */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <QRCodeSVG
              value={data.qrPayload}
              size={300}
              level="M"
              marginSize={0}
              className="w-full max-w-[280px] h-auto"
            />
          </div>

          <div className="w-full max-w-md space-y-1.5">
            <div className="w-full h-2.5 bg-slate-200 dark:bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-1000 ease-linear"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
              Nouveau code dans{" "}
              <strong className="text-slate-900 dark:text-white">{remaining}s</strong> (rotation
              toutes les {data.rotationSeconds}s)
            </p>
          </div>

          <div className="w-full max-w-md bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-2xl py-3.5 text-center">
            <p className="text-[11px] uppercase tracking-widest text-blue-700 dark:text-blue-400 font-bold mb-0.5">
              Code Manuel de secours
            </p>
            <p className="text-4xl sm:text-5xl font-mono font-extrabold tracking-[0.25em] text-blue-950 dark:text-white">
              {data.code}
            </p>
          </div>
        </div>

        <aside className="bg-white dark:bg-[#111118] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-400">
            Derniers enregistrements
          </h2>
          <div className="space-y-2.5">
            {data.recentCheckIns.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#171722] border border-slate-200/70 dark:border-white/[0.06] px-3.5 py-2.5 rounded-xl text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" strokeWidth={1.7} />
                  <span className="font-medium truncate text-slate-900 dark:text-white">
                    {r.lastName} {r.firstName}
                  </span>
                </div>
                <span className="font-mono text-slate-500 dark:text-zinc-400 shrink-0">
                  {new Date(r.checkedInAt).toLocaleTimeString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
            {data.recentCheckIns.length === 0 && (
              <p className="text-xs text-slate-400 dark:text-zinc-500 py-6 text-center">
                En attente des premiers étudiants...
              </p>
            )}
          </div>
        </aside>
      </section>

      <footer className="relative text-center text-slate-500 dark:text-zinc-400 text-xs sm:text-sm">
        Ouvrez <span className="font-mono font-bold text-blue-700 dark:text-blue-400">/checkin</span> sur votre smartphone et scannez le QR ou saisissez le code à 6 chiffres.
      </footer>
    </main>
  );
}
