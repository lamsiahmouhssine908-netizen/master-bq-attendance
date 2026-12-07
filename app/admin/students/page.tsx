"use client";

import { useEffect, useState } from "react";
import { UserPlus, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { RosterUploader } from "@/components/RosterUploader";
import {
  StudentsDirectory,
  type DirectoryAttendance,
  type DirectoryStudent,
} from "@/components/StudentsDirectory";

export default function StudentsPage() {
  const [students, setStudents] = useState<DirectoryStudent[]>([]);
  const [attendances, setAttendances] = useState<DirectoryAttendance[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeSessionInfo, setActiveSessionInfo] = useState<{
    title: string;
    moduleName: string;
    totalRoster: number;
  } | null>(null);
  const [editing, setEditing] = useState<DirectoryStudent | null>(null);

  const [form, setForm] = useState({
    cne: "",
    apogee: "",
    promo: "M1" as "M1" | "M2",
    lastName: "",
    firstName: "",
    email: "",
    phone: "",
    institution: "FSBM Casablanca",
  });
  const [error, setError] = useState("");

  async function loadStudentsAndLiveAttendance() {
    const [stuRes, sessRes] = await Promise.all([
      fetch("/api/students", { cache: "no-store" }),
      fetch("/api/sessions", { cache: "no-store" }),
    ]);

    if (stuRes.ok) {
      setStudents(await stuRes.json());
    }

    if (sessRes.ok) {
      const sessData = (await sessRes.json()) as {
        currentUser?: { role?: string };
        sessions?: Array<{
          id: string;
          title: string;
          isActive: boolean;
          module?: { name: string };
        }>;
      };
      setIsAdmin(sessData.currentUser?.role === "ADMIN");
      const sessions = sessData.sessions || [];
      const target = sessions.find((s) => s.isActive) || sessions[0];
      if (target) {
        const detailRes = await fetch(`/api/sessions/${target.id}`, { cache: "no-store" });
        if (detailRes.ok) {
          const detail = (await detailRes.json()) as {
            attendances?: DirectoryAttendance[];
            totalRoster?: number;
          };
          setAttendances(detail.attendances || []);
          setActiveSessionInfo({
            title: target.title,
            moduleName: target.module?.name || "Master B&Q",
            totalRoster: detail.totalRoster || 30,
          });
        } else {
          setActiveSessionInfo({
            title: target.title,
            moduleName: target.module?.name || "Master B&Q",
            totalRoster: 30,
          });
        }
      } else {
        setAttendances([]);
      }
    }
  }

  useEffect(() => {
    loadStudentsAndLiveAttendance();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const url = editing ? `/api/students/${editing.id}` : "/api/students";
    const method = editing ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      setEditing(null);
      setForm({
        cne: "",
        apogee: "",
        promo: "M1",
        lastName: "",
        firstName: "",
        email: "",
        phone: "",
        institution: "FSBM Casablanca",
      });
      loadStudentsAndLiveAttendance();
    } else {
      const d = (await res.json()) as { error?: string };
      setError(d.error || "Erreur d'enregistrement");
    }
  }

  function startEdit(s: DirectoryStudent) {
    setEditing(s);
    setForm({
      cne: s.cne,
      apogee: s.apogee || "",
      promo: s.promo || "M2",
      lastName: s.lastName,
      firstName: s.firstName,
      email: s.email || "",
      phone: s.phone || "",
      institution: s.institution || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cet étudiant de la liste officielle ?")) return;
    await fetch(`/api/students/${id}`, { method: "DELETE" });
    loadStudentsAndLiveAttendance();
  }

  const inputCls =
    "px-3.5 py-2.5 rounded-2xl text-sm bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-[#1245D6] outline-none transition";

  return (
    <AdminShell
      title="Les Étudiants"
      subtitle={
        activeSessionInfo
          ? `Promotions (${students.length}) • Statuts basés sur : ${activeSessionInfo.title}`
          : "Listes officielles Master B&Q — M1 (Promo 21) & M2 (Promo 20)"
      }
      livePresentCount={attendances.length}
      liveTotalRoster={activeSessionInfo?.totalRoster ?? (students.length || 30)}
    >
      {isAdmin && (
        <>
          <RosterUploader onImported={loadStudentsAndLiveAttendance} />

          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-[#111118] p-5 sm:p-6 rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-zinc-950 dark:text-white text-sm flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#1245D6] dark:text-blue-400" strokeWidth={2} />
                {editing
                  ? `Modifier : ${editing.lastName} ${editing.firstName}`
                  : "Ajouter un étudiant"}
              </h2>
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setForm({
                      cne: "",
                      apogee: "",
                      promo: "M1",
                      lastName: "",
                      firstName: "",
                      email: "",
                      phone: "",
                      institution: "FSBM Casablanca",
                    });
                  }}
                  className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Annuler
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={form.promo}
                onChange={(e) => setForm({ ...form, promo: e.target.value as "M1" | "M2" })}
                className={inputCls}
              >
                <option value="M1">M1 — Promo 21 (2026-2028)</option>
                <option value="M2">M2 — Promo 20 (2025-2026)</option>
              </select>
              <input
                placeholder="CNE *"
                value={form.cne}
                onChange={(e) => setForm({ ...form, cne: e.target.value })}
                className={`${inputCls} font-mono uppercase`}
                required
              />
              <input
                placeholder="Code Apogée (optionnel)"
                value={form.apogee}
                onChange={(e) => setForm({ ...form, apogee: e.target.value })}
                className={`${inputCls} font-mono uppercase`}
              />
              <input
                placeholder="Nom *"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className={`${inputCls} uppercase`}
                required
              />
              <input
                placeholder="Prénom *"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className={inputCls}
                required
              />
              <input
                type="email"
                placeholder="E-mail"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputCls}
              />
              <input
                placeholder="Téléphone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputCls}
              />
              <input
                placeholder="Établissement d'origine"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              className="h-11 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-zinc-950 font-bold text-sm px-6 transition shadow-sm"
            >
              {editing ? "Enregistrer" : "Ajouter à la promo"}
            </button>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </form>
        </>
      )}

      <StudentsDirectory
        students={students}
        attendances={attendances}
        activeSessionTitle={activeSessionInfo?.title}
        activeModuleName={activeSessionInfo?.moduleName}
        canManage={isAdmin}
        onEdit={startEdit}
        onDelete={handleDelete}
      />
    </AdminShell>
  );
}
