"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import * as XLSX from "xlsx";
import { ArrowLeft, Download, AlertTriangle, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface MatrixRow {
  studentId: string;
  cne: string;
  apogee: string;
  lastName: string;
  firstName: string;
  institution: string;
  sessions: Record<string, "P" | "J" | "A">;
  presentCount: number;
  justifiedCount: number;
  unjustifiedAbsences: number;
  attendanceRate: number;
  atRisk: boolean;
}

interface ReportData {
  module: { id: string; name: string; code: string | null; promo?: "M1" | "M2"; professor?: { name: string } | null };
  sessionsList: { id: string; title: string; date: string }[];
  totalSessions: number;
  maxAbsences: number;
  matrix: MatrixRow[];
}

export default function ModuleMatrixPage() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [onlyRisk, setOnlyRisk] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/modules/${id}/report`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!active) return;
        if (!r.ok) {
          setLoadError(d.error || "Accès refusé ou module introuvable.");
          return;
        }
        setReport(d);
      })
      .catch(() => {
        if (active) setLoadError("Erreur de connexion au serveur.");
      });
    return () => {
      active = false;
    };
  }, [id]);

  function exportMatrixExcel() {
    if (!report) return;
    const rows = report.matrix.map((m, idx) => {
      const base: Record<string, string | number> = {
        "#": idx + 1,
        Promo: report.module.promo || "M2",
        CNE: m.cne,
        Apogée: m.apogee || "—",
        Nom: m.lastName,
        Prénom: m.firstName,
      };
      for (const s of report.sessionsList) {
        base[s.title] = m.sessions[s.id] || "A";
      }
      base["Présences"] = m.presentCount;
      base["Justifiées"] = m.justifiedCount;
      base["Absences non justifiées"] = m.unjustifiedAbsences;
      base["Taux (%)"] = `${m.attendanceRate}%`;
      base["Alerte"] = m.atRisk ? "RISQUE EXCLUSION" : "OK";
      return base;
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assiduité");
    const safeName = `Matrice_${report.module.promo || "BQ"}_${report.module.name}`.replace(/[^a-zA-Z0-9À-ÿ_-]+/g, "_").replace(/_+/g, "_").slice(0, 120);
    XLSX.writeFile(wb, `${safeName}.xlsx`);
  }

  if (loadError) {
    return (
      <AdminShell title="Matrice d'assiduité">
        <div className="p-10 text-center space-y-4">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">{loadError}</p>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1245D6] text-white text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Retour au tableau de bord
          </Link>
        </div>
      </AdminShell>
    );
  }

  if (!report) {
    return (
      <AdminShell title="Matrice d'assiduité">
        <div className="p-10 text-center text-slate-500 dark:text-zinc-400">
          Calcul de la matrice...
        </div>
      </AdminShell>
    );
  }

  const filtered = report.matrix.filter((row) => {
    if (onlyRisk && !row.atRisk) return false;
    const q = query.toLowerCase();
    return (
      row.lastName.toLowerCase().includes(q) ||
      row.firstName.toLowerCase().includes(q) ||
      row.cne.toLowerCase().includes(q)
    );
  });

  const riskCount = report.matrix.filter((r) => r.atRisk).length;

  return (
    <AdminShell
      title={report.module.name}
      subtitle={`${report.module.promo === 'M1' ? 'M1 (Promo 21)' : 'M2 (Promo 20)'}${report.module.professor?.name ? ` • ${report.module.professor.name}` : ''} • ${report.totalSessions} séance(s)`}
      headerRight={
        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#14141D] text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/[0.06]"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.65} /> Retour
          </Link>
          <button
            onClick={exportMatrixExcel}
            className="btn-electric inline-flex items-center gap-1.5 px-3.5 py-2 text-white rounded-xl text-xs font-semibold"
          >
            <Download className="w-4 h-4" strokeWidth={1.7} /> Exporter Excel
          </button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111118] p-4 rounded-2xl border border-slate-200/90 dark:border-white/[0.08]">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-2.5" strokeWidth={1.65} />
          <input
            placeholder="Rechercher par nom, prénom ou CNE..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none focus:border-blue-500"
          />
        </div>

        <button
          onClick={() => setOnlyRisk((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
            onlyRisk
              ? "bg-red-600 text-white border-red-500"
              : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/25"
          }`}
        >
          <AlertTriangle className="w-4 h-4" strokeWidth={1.7} />
          Risque d&apos;exclusion ({riskCount}) — Seuil : {report.maxAbsences} abs.
        </button>
      </div>

      <div className="bg-white dark:bg-[#111118] rounded-2xl border border-slate-200/90 dark:border-white/[0.08] overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead className="bg-slate-50/80 dark:bg-[#15151E] border-b border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 sticky left-0 bg-slate-50 dark:bg-[#15151E] font-medium">
                Étudiant
              </th>
              <th className="px-3 py-3 font-medium">CNE</th>
              {report.sessionsList.map((s) => (
                <th key={s.id} className="px-2.5 py-3 text-center whitespace-nowrap font-medium">
                  <div>{s.title}</div>
                  <div className="text-[10px] font-normal text-slate-400 dark:text-zinc-500">
                    {new Date(s.date).toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </div>
                </th>
              ))}
              <th className="px-3 py-3 text-center font-medium">Abs.</th>
              <th className="px-4 py-3 text-right font-medium">Assiduité</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {filtered.map((row) => (
              <tr key={row.studentId} className={row.atRisk ? "bg-red-50/50 dark:bg-red-500/[0.07]" : ""}>
                <td className="px-4 py-3 font-medium whitespace-nowrap sticky left-0 bg-white dark:bg-[#111118] text-slate-900 dark:text-white">
                  {row.lastName} {row.firstName}
                  {row.atRisk && (
                    <span className="ml-2 inline-block px-1.5 py-0.5 text-[10px] font-bold bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 rounded">
                      Risque
                    </span>
                  )}
                </td>
                <td className="px-3 py-3 font-mono text-xs text-slate-500 dark:text-zinc-400">
                  {row.cne}
                </td>
                {report.sessionsList.map((s) => {
                  const val = row.sessions[s.id] || "A";
                  const cls =
                    val === "P"
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                      : val === "J"
                      ? "bg-slate-100 text-slate-700 dark:bg-white/[0.1] dark:text-zinc-200"
                      : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400";
                  return (
                    <td key={s.id} className="px-2.5 py-3 text-center">
                      <span className={`inline-block w-7 py-0.5 rounded-md font-bold text-xs ${cls}`}>
                        {val}
                      </span>
                    </td>
                  );
                })}
                <td className="px-3 py-3 text-center font-bold text-slate-700 dark:text-zinc-300">
                  {row.unjustifiedAbsences}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-blue-700 dark:text-blue-400">
                  {row.attendanceRate}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
