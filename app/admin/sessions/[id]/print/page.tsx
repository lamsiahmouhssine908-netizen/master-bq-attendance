"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";
import { BrandLogos } from "@/components/BrandLogos";

interface PrintSessionData {
  title: string;
  date: string;
  masterTitle: string;
  module: { name: string; code: string | null; promo?: "M1" | "M2"; professor?: { name: string } | null };
  attendances: {
    identifier: string;
    status: "PRESENT" | "JUSTIFIED";
    checkedInAt: string;
    note: string | null;
  }[];
  allStudents: {
    id: string;
    cne: string;
    lastName: string;
    firstName: string;
  }[];
}

export default function PrintAttendanceSheetPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<PrintSessionData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/sessions/${id}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          setLoadError(d.error || "Accès refusé ou séance introuvable.");
          return;
        }
        setData(d);
      })
      .catch(() => setLoadError("Erreur de connexion au serveur."));
  }, [id]);

  if (loadError) {
    return (
      <div className="p-10 text-center space-y-4">
        <p className="text-sm font-semibold text-red-600">{loadError}</p>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1245D6] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Retour au tableau de bord
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-10 text-center text-slate-500 dark:text-zinc-400">
        Préparation de la feuille officielle...
      </div>
    );
  }

  const attendanceMap = new Map(data.attendances.map((a) => [a.identifier, a]));
  const presentCount = data.attendances.filter((a) => a.status === "PRESENT").length;
  const justifiedCount = data.attendances.filter((a) => a.status === "JUSTIFIED").length;
  const absentCount = Math.max(0, data.allStudents.length - presentCount - justifiedCount);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#09090D] py-6 px-4 print:bg-white print:p-0">
      <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between no-print">
        <Link
          href={`/admin/sessions/${id}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#14141D] border border-slate-300 dark:border-white/[0.1] text-slate-800 dark:text-zinc-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/[0.08]"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.65} /> Retour à la séance
        </Link>
        <button
          onClick={() => window.print()}
          className="btn-electric inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
        >
          <Printer className="w-4 h-4" strokeWidth={1.7} /> Imprimer / Enregistrer en PDF
        </button>
      </div>

      {/* Feuille papier toujours en fond blanc pur avec logos PNG noirs */}
      <article className="max-w-4xl mx-auto bg-white text-[#09090D] p-8 rounded-2xl shadow-xl print:shadow-none print:p-0 space-y-6">
        <header className="border-b-2 border-[#09090D] pb-4">
          <BrandLogos
            forceMode="light"
            title={data.masterTitle}
            subtitle="Faculté des Sciences Ben M'Sick — Université Hassan II de Casablanca"
          />
        </header>

        <section className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm">
          <div>
            <p className="text-xs uppercase text-slate-500 font-semibold">
              Feuille de Présence Officielle
            </p>
            <p className="text-base font-bold text-[#09090D]">
              {data.module.promo ? `[${data.module.promo}] ` : ""}{data.module.name} {data.module.code ? `(${data.module.code})` : ""} — {data.title}
            </p>
          </div>
          <div className="text-right text-xs space-y-0.5 text-slate-700">
            <p>
              <strong>Date :</strong> {new Date(data.date).toLocaleDateString("fr-FR")}
            </p>
            <p>
              <strong>Présents :</strong> {presentCount} • <strong>Justifiés :</strong> {justifiedCount} •{" "}
              <strong>Absents :</strong> {absentCount} / {data.allStudents.length}
            </p>
          </div>
        </section>

        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-[#09090D] text-white">
              <th className="border border-slate-300 px-2.5 py-2 text-center w-10">N°</th>
              <th className="border border-slate-300 px-3 py-2 text-left">CNE</th>
              <th className="border border-slate-300 px-3 py-2 text-left">Nom &amp; Prénom</th>
              <th className="border border-slate-300 px-3 py-2 text-center w-28">Statut</th>
              <th className="border border-slate-300 px-3 py-2 text-center w-24">Heure</th>
              <th className="border border-slate-300 px-3 py-2 text-left w-36">Observation</th>
            </tr>
          </thead>
          <tbody>
            {data.allStudents.map((s, idx) => {
              const rec = attendanceMap.get(s.cne);
              const label = !rec
                ? "Absent"
                : rec.status === "JUSTIFIED"
                ? "Justifié"
                : "Présent";
              const badgeCls = !rec
                ? "text-red-700 font-bold"
                : rec.status === "JUSTIFIED"
                ? "text-blue-700 font-bold"
                : "text-emerald-700 font-bold";

              return (
                <tr key={s.id} className={idx % 2 === 1 ? "bg-slate-50/70" : ""}>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-center">{idx + 1}</td>
                  <td className="border border-slate-300 px-3 py-1.5 font-mono">{s.cne}</td>
                  <td className="border border-slate-300 px-3 py-1.5 font-medium">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className={`border border-slate-300 px-3 py-1.5 text-center ${badgeCls}`}>
                    {label}
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5 text-center font-mono">
                    {rec
                      ? new Date(rec.checkedInAt).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5 text-slate-600">
                    {rec?.note || ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <footer className="grid grid-cols-2 gap-8 pt-6 text-xs text-slate-700">
          <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24">
            <p className="font-semibold">Signature de l&apos;enseignant(e) :</p>
          </div>
          <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24">
            <p className="font-semibold">Visa de la Coordination Master B&amp;Q :</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
