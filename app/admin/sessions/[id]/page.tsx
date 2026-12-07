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
  Ticket,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StudentAvatar } from "@/components/StudentAvatar";
import { AttendanceTicket } from "@/components/AttendanceTicket";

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
  const [selectedAttendance, setSelectedAttendance] = useState<AttendanceRow | null>(null);
  const [session, setSession] = useState<{
    title: string;
    date: string;
    isActive: boolean;
    module: { id: string; name: string; promo?: "M1" | "M2"; professor?: { name: string } | null };
    attendances: AttendanceRow[];
    absents: StudentRow[];
    totalRoster: number;
  } | null>(null);

  const [identifier, setIdentifier] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [manualStatus, setManualStatus] = useState<"PRESENT" | "JUSTIFIED">("PRESENT");
  const [note, setNote] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/sessions/${id}`, { cache: "no-store" });
    if (res.ok) {
      setLoadError(null);
      setSession(await res.json());
    } else {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      setLoadError(d.error || "Accès refusé ou séance introuvable.");
    }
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
    "px-3.5 py-2.5 rounded-2xl text-sm bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-[#1245D6] outline-none";

  if (loadError) {
    return (
      <AdminShell title="Détails de la séance">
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

  if (!session) {
    return (
      <AdminShell title="Détails de la séance">
        <div className="p-10 text-center text-zinc-500 dark:text-zinc-400">
          Chargement de la séance...
        </div>
      </AdminShell>
    );
  }

  const alerts = session.attendances.filter((a) => a.suspicious);

  return (
    <AdminShell
      title={session.title}
      subtitle={`${session.module.promo ? `[${session.module.promo}] ` : ""}${session.module.name} • ${new Date(session.date).toLocaleDateString("fr-FR")}`}
      livePresentCount={session.attendances.length}
      liveTotalRoster={session.totalRoster}
      headerRight={
        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} /> Retour
          </Link>
          <Link
            href={`/admin/sessions/${id}/print`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition"
          >
            <Printer className="w-4 h-4" strokeWidth={2} /> PDF
          </Link>
          {session.isActive && (
            <Link
              href={`/admin/sessions/${id}/project`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-zinc-950 text-xs font-bold transition shadow-sm"
            >
              <QrCode className="w-4 h-4" strokeWidth={2.2} /> Projecteur
            </Link>
          )}
        </div>
      }
    >
      {alerts.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-[22px] p-4 flex items-center gap-3 text-amber-900 dark:text-amber-200 text-sm">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.8} />
          <span>
            <strong>{alerts.length}</strong> alerte(s) anti-triche détectée(s). Vérifiez l&apos;onglet Alertes pour valider ou supprimer.
          </span>
        </div>
      )}

      <form
        onSubmit={handleManualSubmit}
        className="bg-white dark:bg-[#111118] p-5 sm:p-6 rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm space-y-3"
      >
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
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
          <button
            type="submit"
            className="h-11 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] inline-flex items-center justify-center gap-1.5 text-zinc-950 text-xs sm:text-sm font-bold px-4 transition shadow-sm"
          >
            <UserPlus className="w-4 h-4" strokeWidth={2.2} /> Ajouter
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
          type="button"
          onClick={() => setTab("present")}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition border ${
            tab === "present"
              ? "bg-[#1245D6] text-white border-[#1245D6] shadow-sm"
              : "bg-white dark:bg-[#111118] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/[0.08]"
          }`}
        >
          Présents &amp; Justifiés ({session.attendances.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("absent")}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition border ${
            tab === "absent"
              ? "bg-red-600 text-white border-red-500 shadow-sm"
              : "bg-white dark:bg-[#111118] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/[0.08]"
          }`}
        >
          Absents ({session.absents.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("alerts")}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition border ${
            tab === "alerts"
              ? "bg-amber-600 text-white border-amber-500 shadow-sm"
              : "bg-white dark:bg-[#111118] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/[0.08]"
          }`}
        >
          Alertes ({alerts.length})
        </button>
      </div>

      {tab === "absent" ? (
        <div className="bg-white dark:bg-[#111118] rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F6FA] dark:bg-[#15151E] border-b border-zinc-200/80 dark:border-white/[0.07] text-zinc-500 dark:text-zinc-400 text-xs">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Étudiant</th>
                  <th className="px-5 py-3.5 font-semibold">CNE</th>
                  <th className="px-5 py-3.5 font-semibold">Établissement</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Marquage rapide</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                {session.absents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F4F6FA]/70 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <StudentAvatar
                          cne={s.cne}
                          firstName={s.firstName}
                          lastName={s.lastName}
                          size="sm"
                        />
                        <span className="font-semibold text-zinc-950 dark:text-white">
                          {s.firstName} <span className="uppercase">{s.lastName}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-xs text-zinc-700 dark:text-zinc-300">
                      {s.cne}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {s.institution || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-zinc-950 text-xs font-bold transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} /> Présent
                      </button>
                      <button
                        type="button"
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1245D6] dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-400 border border-blue-200/70 dark:border-blue-500/25 text-xs font-semibold transition"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" strokeWidth={1.8} /> Justifié
                      </button>
                    </td>
                  </tr>
                ))}
                {session.absents.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-[#1245D6] dark:text-blue-400 font-semibold">
                      100% de la promotion est enregistrée pour cette séance !
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111118] rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F6FA] dark:bg-[#15151E] border-b border-zinc-200/80 dark:border-white/[0.07] text-zinc-500 dark:text-zinc-400 text-xs">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Étudiant</th>
                  <th className="px-5 py-3.5 font-semibold">CNE / Apogée</th>
                  <th className="px-5 py-3.5 font-semibold">Statut / Méthode</th>
                  <th className="px-5 py-3.5 font-semibold">Heure</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                {(tab === "alerts" ? alerts : session.attendances).map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => setSelectedAttendance(a)}
                    className={`cursor-pointer transition ${
                      a.suspicious
                        ? "bg-amber-50/70 dark:bg-amber-500/10 hover:bg-amber-100/60"
                        : "hover:bg-[#F4F6FA]/80 dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <StudentAvatar
                          cne={a.identifier}
                          firstName={a.firstName}
                          lastName={a.lastName}
                          size="sm"
                        />
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {a.firstName} <span className="uppercase">{a.lastName}</span>
                          </div>
                          {a.note && (
                            <p className="text-xs text-[#1245D6] dark:text-blue-400 mt-0.5">
                              Note : {a.note}
                            </p>
                          )}
                          {a.suspicious && (
                            <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.8} /> {a.flagReason}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-xs text-[#1245D6] dark:text-blue-400">
                      {a.identifier}
                    </td>
                    <td className="px-5 py-3.5 space-x-1.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          a.status === "JUSTIFIED"
                            ? "bg-zinc-100 text-zinc-700 dark:bg-white/[0.1] dark:text-zinc-200"
                            : "bg-[#D9F94B] text-zinc-950"
                        }`}
                      >
                        {a.status === "JUSTIFIED" ? "Justifié" : "Présent"}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-500">
                        {a.method === "QR_SCAN"
                          ? "QR"
                          : a.method === "MANUAL_CODE"
                          ? "Code"
                          : "Prof"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400 font-mono text-xs">
                      {new Date(a.checkedInAt).toLocaleTimeString("fr-FR")}
                    </td>
                    <td
                      className="px-5 py-3.5 text-right space-x-1 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedAttendance(a)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1245D6] dark:bg-blue-500/15 dark:text-blue-400 text-xs font-semibold transition"
                        title="Ouvrir le pass de présence"
                      >
                        <Ticket className="w-3.5 h-3.5" strokeWidth={2} /> Pass
                      </button>
                      {a.suspicious && (
                        <button
                          type="button"
                          onClick={() => clearSuspicious(a.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#1245D6] text-white text-xs font-semibold"
                          title="Valider et lever l'alerte"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2} /> Valider
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeAttendance(a.id)}
                        className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                      </button>
                    </td>
                  </tr>
                ))}
                {(tab === "alerts" ? alerts : session.attendances).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-zinc-400 dark:text-zinc-500">
                      Aucun enregistrement dans cette catégorie.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attendance Ticket Modal on clicking any present student */}
      {selectedAttendance && (
        <AttendanceTicket
          isModal
          cne={selectedAttendance.identifier}
          firstName={selectedAttendance.firstName}
          lastName={selectedAttendance.lastName}
          status={selectedAttendance.status}
          checkedInAt={selectedAttendance.checkedInAt}
          sessionTitle={session.title}
          moduleName={session.module.name}
          method={selectedAttendance.method}
          onClose={() => setSelectedAttendance(null)}
        />
      )}
    </AdminShell>
  );
}
