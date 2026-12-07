"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Upload, CheckCircle2, AlertCircle } from "lucide-react";

export function RosterUploader({ onImported }: { onImported: () => void }) {
  const [defaultPromo, setDefaultPromo] = useState<"M1" | "M2">("M1");
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "err"; msg?: string }>({
    type: "idle",
  });
  const [loading, setLoading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setStatus({ type: "idle" });

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

      const students = rows.map((r) => ({
        cne: r.CNE || r.cne || r.Apogee || r["Code Apogée"] || "",
        apogee: r.Apogee || r["Code Apogée"] || r.apogee || "",
        promo: r.Promo || r.PROMO || r.promo || defaultPromo,
        lastName: r.Nom || r.NOM || r.lastName || "",
        firstName: r.Prenom || r.Prénom || r.PRENOM || r.firstName || "",
        email: r.Email || r["E-mail"] || r.email || "",
        phone: r.Telephone || r["Téléphone - GSM"] || r.GSM || r.phone || "",
        institution: r.Etablissement || r["Établissements"] || r.institution || "",
      }));

      const res = await fetch("/api/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students, defaultPromo }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatus({
          type: "ok",
          msg: `${data.imported} étudiant(s) importé(s) ou mis à jour (${defaultPromo}).`,
        });
        onImported();
      } else {
        setStatus({ type: "err", msg: data.error || "Échec de l'importation." });
      }
    } catch {
      setStatus({ type: "err", msg: "Impossible de lire ce fichier Excel/CSV." });
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="bg-white dark:bg-[#111118] p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
      <div>
        <h3 className="font-semibold text-slate-950 dark:text-white text-sm">
          Importer / Mettre à jour une promotion (Excel ou CSV)
        </h3>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
          Colonnes reconnues :{" "}
          <span className="font-mono text-slate-700 dark:text-zinc-300">
            CNE, Apogee, Promo, Nom, Prenom, Email, Telephone, Etablissement
          </span>
        </p>
        {status.type === "ok" && (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.7} /> {status.msg}
          </p>
        )}
        {status.type === "err" && (
          <p className="text-xs text-red-600 dark:text-red-400 mt-1.5 flex items-center gap-1 font-medium">
            <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.7} /> {status.msg}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        <select
          value={defaultPromo}
          onChange={(e) => setDefaultPromo(e.target.value as "M1" | "M2")}
          className="px-3 py-2.5 rounded-xl text-xs font-bold bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] text-zinc-900 dark:text-white outline-none"
          aria-label="Promotion par défaut pour l'import"
        >
          <option value="M1">Cible : M1 (Promo 21)</option>
          <option value="M2">Cible : M2 (Promo 20)</option>
        </select>

        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30 text-xs font-semibold transition">
          <Upload className="w-4 h-4" strokeWidth={1.7} />
          {loading ? "Importation..." : "Choisir un fichier .xlsx / .csv"}
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFile}
            className="hidden"
            disabled={loading}
          />
        </label>
      </div>
    </div>
  );
}
