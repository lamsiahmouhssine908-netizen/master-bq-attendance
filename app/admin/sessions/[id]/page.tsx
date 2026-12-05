"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  UserPlus,
  Trash2,
  ArrowLeft,
  QrCode,
  ShieldAlert,
  Printer,
  CheckCircle2,
  FileCheck2,
  Check,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface AttendanceRow {
  id: string;
  identifier: string;
  firstName: string;
  lastName: string;
  status: "PRESENT" | "JUSTIFIED";
  method: "QR_SCAN" | "MANUAL_CODE" | "PROF_OVERRIDE";
  note: string | null;
  suspicious: boolean;
  flagReason: string | null;
  checkedInAt: string;
}

interface StudentRow {
  id: string;
  cne: string;
  apogee: string | null;
  firstName: string;
  lastName: string;
  institution: string | null;
}

export default function SessionDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<"present" | "absent" | "alerts">("present");
  const [session, setSession] = useState<{
    title: string;
    date: string;
    isActive: boolean;
    module: { id: string; name: string };
    attendances: AttendanceRow[];
    absents: StudentRow[];
    totalRoster: number;
  } | null>(null);

  const [identifier, setIdentifier] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [manualStatus, setManualStatus] = useState<"PRESENT" | "JUSTIFIED">("PRESENT");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/sessions/${id}`, { cache: "no-store" });
    if (res.ok) setSession(await res.json());
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function markStudent(
    student: { identifier: string; firstName: string; lastName: string },
    status: "PRESENT" | "JUSTIFIED",
    customNote?: string
  ) {
    await fetch(`/api/sessions/${id}/manual`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: student.identifier,
        firstName: student.firstName,
        lastName: student.lastName,
        status,
        note: customNote,
      }),
    });
    load();
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    await markStudent({ identifier, firstName, lastName }, manualStatus, note);
    setIdentifier("");
    setFirstName("");
    setLastName("");
    setNote("");
  }

  async function clearSuspicious(attendanceId: string) {
    await fetch(`/api/attendance/${attendanceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suspicious: false }),
    });
    load();
  }

  async function removeAttendance(attendanceId: string) {
    if (!confirm("Supprimer cet enregistrement ?")) return;
    await fetch(`/api/attendance/${attendanceId}`, { method: "DELETE" });
    load();
  }

  const inputCls =
    "px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 outline-none";

  if (!session) {
    return (
      <AdminShell title="Détails de la séance">
        <div className="p-10 text-center text-slate-500 dark:text-zinc-400">
          Chargement de la séance...
        </div>
      </AdminShell>
    );
  }

  const alerts = session.attendances.filter((a) => a.suspicious);

  return (
    <AdminShell
      title={session.title}
      subtitle={`${session.module.name} • ${new Date(session.date).toLocaleDateString("fr-FR")}`}
      headerRight={
        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#14141D] text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/[0.06]"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.65} /> Retour
          </Link>
          <Link
            href={`/admin/sessions/${id}/print`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#14141D] text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/[0.06]"
          >
            <Printer className="w-4 h-4" strokeWidth={1.65} /> PDF
          </Link>
          {session.isActive && (
            <Link
              href={`/admin/sessions/${id}/project`}
              className="btn-electric inline-flex items-center gap-1.5 px-3.5 py-2 text-white rounded-xl text-xs font-semibold"
            >
              <QrCode className="w-4 h-4" strokeWidth={1.7} /> Projecteur
            </Link>
          )}
        </div>
      }
    >
      {alerts.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-2xl p-4 flex items-center gap-3 text-amber-900 dark:text-amber-200 text-sm">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.7} />
          <span>
            <strong>{alerts.length}</strong> alerte(s) anti-triche détectée(s). Vérifiez l&apos;onglet Alertes pour valider ou supprimer.
          </span>
        </div>
      )}

      <form
        onSubmit={handleManualSubmit}
        className="bg-white dark:bg-[#111118] p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] space-y-3"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-zinc-400">
          Ajout manuel (batterie vide / absence justifiée)
        </p>
        <div className="grid sm:grid-cols-5 gap-2.5">
          <input
            placeholder="CNE ou Apogée"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className={`${inputCls} font-mono uppercase`}
            required
          />
          <input
            placeholder="Nom"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className={inputCls}
            required
          />
          <input
            placeholder="Prénom"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className={inputCls}
            required
          />
          <select
            value={manualStatus}
            onChange={(e) => setManualStatus(e.target.value as "PRESENT" | "JUSTIFIED")}
            className={inputCls}
          >
            <option value="PRESENT">Présent</option>
            <option value="JUSTIFIED">Absence Justifiée</option>
          </select>
          <button className="btn-electric inline-flex items-center justify-center gap-1.5 text-white rounded-xl text-xs sm:text-sm font-semibold px-4 py-2">
            <UserPlus className="w-4 h-4" strokeWidth={1.75} /> Ajouter
          </button>
        </div>
        {manualStatus === "JUSTIFIED" && (
          <input
            placeholder="Motif / Note (ex: Certificat médical déposé)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={`w-full ${inputCls}`}
          />
        )}
      </form>

      {/* Onglets */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab("present")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition border ${
            tab === "present"
              ? "btn-electric text-white border-blue-500"
              : "bg-white dark:bg-[#111118] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.08]"
          }`}
        >
          Présents &amp; Justifiés ({session.attendances.length})
        </button>
        <button
          onClick={() => setTab("absent")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition border ${
            tab === "absent"
              ? "bg-red-600 text-white border-red-500"
              : "bg-white dark:bg-[#111118] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.08]"
          }`}
        >
          Absents ({session.absents.length})
        </button>
        <button
          onClick={() => setTab("alerts")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition border ${
            tab === "alerts"
              ? "bg-amber-600 text-white border-amber-500"
              : "bg-white dark:bg-[#111118] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.08]"
          }`}
        >
          Alertes ({alerts.length})
        </button>
      </div>

      {tab === "absent" ? (
        <div className="bg-white dark:bg-[#111118] rounded-2xl border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 dark:bg-[#15151E] border-b border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-zinc-400 text-xs">
                <tr>
                  <th className="px-5 py-3 font-medium">CNE</th>
                  <th className="px-5 py-3 font-medium">Étudiant</th>
                  <th className="px-5 py-3 font-medium">Établissement</th>
                  <th className="px-5 py-3 font-medium text-right">Marquage rapide</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {session.absents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-mono font-semibold text-xs text-slate-700 dark:text-zinc-300">
                      {s.cne}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                      {s.lastName} {s.firstName}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-zinc-400">
                      {s.institution || "—"}
                    </td>
                    <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() =>
                          markStudent(
                            {
                              identifier: s.cne,
                              firstName: s.firstName,
                              lastName: s.lastName,
                            },
                            "PRESENT"
                          )
                        }
                        className="btn-electric inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white text-xs font-medium"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.7} /> Présent
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt(
                            "Motif de justification (ex: Certificat médical) :",
                            "Certificat médical"
                          );
                          if (reason === null) return;
                          markStudent(
                            {
                              identifier: s.cne,
                              firstName: s.firstName,
                              lastName: s.lastName,
                            },
                            "JUSTIFIED",
                            reason
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-400 border border-blue-200/70 dark:border-blue-500/25 text-xs font-medium"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" strokeWidth={1.7} /> Justifié
                      </button>
                    </td>
                  </tr>
                ))}
                {session.absents.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-blue-600 dark:text-blue-400 font-medium">
                      100% de la promotion est enregistrée pour cette séance !
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111118] rounded-2xl border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 dark:bg-[#15151E] border-b border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-zinc-400 text-xs">
                <tr>
                  <th className="px-5 py-3 font-medium">CNE / Apogée</th>
                  <th className="px-5 py-3 font-medium">Étudiant</th>
                  <th className="px-5 py-3 font-medium">Statut / Méthode</th>
                  <th className="px-5 py-3 font-medium">Heure</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {(tab === "alerts" ? alerts : session.attendances).map((a) => (
                  <tr
                    key={a.id}
                    className={a.suspicious ? "bg-amber-50/70 dark:bg-amber-500/10" : ""}
                  >
                    <td className="px-5 py-3 font-mono font-semibold text-xs text-slate-800 dark:text-zinc-200">
                      {a.identifier}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {a.lastName} {a.firstName}
                      </div>
                      {a.note && (
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                          Note : {a.note}
                        </p>
                      )}
                      {a.suspicious && (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.7} /> {a.flagReason}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 space-x-1.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          a.status === "JUSTIFIED"
                            ? "bg-slate-100 text-slate-700 dark:bg-white/[0.1] dark:text-zinc-200"
                            : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                        }`}
                      >
                        {a.status === "JUSTIFIED" ? "Justifié" : "Présent"}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-500">
                        {a.method === "QR_SCAN"
                          ? "QR"
                          : a.method === "MANUAL_CODE"
                          ? "Code"
                          : "Prof"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500 dark:text-zinc-400 font-mono text-xs">
                      {new Date(a.checkedInAt).toLocaleTimeString("fr-FR")}
                    </td>
                    <td className="px-5 py-3 text-right space-x-1 whitespace-nowrap">
                      {a.suspicious && (
                        <button
                          onClick={() => clearSuspicious(a.id)}
                          className="btn-electric inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-white text-xs"
                          title="Valider et lever l'alerte"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={1.75} /> Valider
                        </button>
                      )}
                      <button
                        onClick={() => removeAttendance(a.id)}
                        className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                      </button>
                    </td>
                  </tr>
                ))}
                {(tab === "alerts" ? alerts : session.attendances).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400 dark:text-zinc-500">
                      Aucun enregistrement dans cette catégorie.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
