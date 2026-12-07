"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  Plus,
  QrCode,
  Download,
  Lock,
  Unlock,
  Calendar,
  BookOpen,
  Users,
  Eye,
  Printer,
  BarChart3,
  Trash2,
  Loader2,
  AlertCircle,
  GraduationCap,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface ProfessorOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface ModuleItem {
  id: string;
  name: string;
  code: string | null;
  semester: string | null;
  promo: "M1" | "M2";
  professorId?: string | null;
  professor?: { id: string; name: string; email: string } | null;
  _count?: { sessions: number };
}

interface SessionItem {
  id: string;
  title: string;
  date: string;
  isActive: boolean;
  rotationSeconds: number;
  module: ModuleItem;
  _count: { attendances: number };
}

export default function AdminDashboard() {
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [professors, setProfessors] = useState<ProfessorOption[]>([]);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
  } | null>(null);
  const [rosterCounts, setRosterCounts] = useState({ M1: 30, M2: 30, total: 60 });

  const [promoFilter, setPromoFilter] = useState<"ALL" | "M1" | "M2">("ALL");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "closed">("all");

  // New module form (ADMIN only)
  const [moduleName, setModuleName] = useState("");
  const [moduleCode, setModuleCode] = useState("");
  const [modulePromo, setModulePromo] = useState<"M1" | "M2">("M1");
  const [moduleSemester, setModuleSemester] = useState("S1");
  const [moduleProfessorId, setModuleProfessorId] = useState("");

  // New session form (ADMIN & PROF)
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionDate, setSessionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [rotationSeconds, setRotationSeconds] = useState(15);

  const [creatingModule, setCreatingModule] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<SessionItem | null>(null);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const [mRes, sRes, aRes] = await Promise.all([
        fetch("/api/modules", { cache: "no-store" }),
        fetch("/api/sessions", { cache: "no-store" }),
        fetch("/api/admins", { cache: "no-store" }),
      ]);
      if (mRes.ok) {
        const mData: ModuleItem[] = await mRes.json();
        setModules(mData);
        setSelectedModuleId((prev) => {
          if (prev && mData.some((m) => m.id === prev)) return prev;
          return mData[0]?.id || "";
        });
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setSessions(sData.sessions || []);
        if (sData.rosterCounts) setRosterCounts(sData.rosterCounts);
        if (sData.currentUser) setCurrentUser(sData.currentUser);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setProfessors(aData.admins || []);
      }
    } catch {
      setError("Erreur lors du chargement des données.");
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const scoped = modules.filter(
      (m) => promoFilter === "ALL" || m.promo === promoFilter
    );
    setSelectedModuleId((prev) => {
      if (prev && scoped.some((m) => m.id === prev)) return prev;
      return scoped[0]?.id || "";
    });
  }, [promoFilter, modules]);

  const isAdmin = currentUser?.role === "ADMIN";

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    if (!moduleName.trim() || creatingModule) return;
    setCreatingModule(true);
    setError("");

    try {
      const res = await fetch("/api/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: moduleName,
          code: moduleCode,
          promo: modulePromo,
          semester: moduleSemester,
          professorId: moduleProfessorId || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Impossible d'ajouter le module.");
      } else {
        setModuleName("");
        setModuleCode("");
        await loadData();
      }
    } finally {
      setCreatingModule(false);
    }
  }

  async function handleDeleteModule(mod: ModuleItem) {
    const sessionsCount = mod._count?.sessions ?? 0;
    const msg =
      sessionsCount > 0
        ? `Supprimer le module "${mod.name}" ainsi que ses ${sessionsCount} séance(s) et présences associées ?`
        : `Supprimer le module "${mod.name}" ?`;
    if (!confirm(msg)) return;

    setBusyId(mod.id);
    setError("");
    try {
      const res = await fetch(`/api/modules/${mod.id}`, { method: "DELETE" });
      if (!res.ok) setError("Impossible de supprimer ce module.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedModuleId || !sessionTitle.trim() || creatingSession) return;
    setCreatingSession(true);
    setError("");

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleId: selectedModuleId,
          title: sessionTitle,
          date: sessionDate,
          rotationSeconds,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Impossible de créer la séance.");
      } else {
        setSessionTitle("");
        await loadData();
      }
    } finally {
      setCreatingSession(false);
    }
  }

  async function toggleSessionStatus(session: SessionItem) {
    if (busyId) return;
    setBusyId(session.id);
    try {
      await fetch(`/api/sessions/${session.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !session.isActive }),
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  function handleDeleteSession(session: SessionItem) {
    if (busyId) return;
    setError("");
    setSessionToDelete(session);
  }

  async function confirmDeleteSession() {
    if (!sessionToDelete || busyId) return;
    const targetId = sessionToDelete.id;
    setBusyId(targetId);
    setError("");
    try {
      const res = await fetch(`/api/admin/sessions/${targetId}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Impossible de supprimer cette séance.");
      } else {
        setSessions((prev) => prev.filter((item) => item.id !== targetId));
        setSessionToDelete(null);
        await loadData();
      }
    } catch {
      setError("Erreur réseau lors de la suppression de cette séance.");
    } finally {
      setBusyId(null);
    }
  }

  async function exportExcel(sessionId: string) {
    const res = await fetch(`/api/sessions/${sessionId}`);
    if (!res.ok) return;
    const data = await res.json();

    const rows = data.attendances.map(
      (
        a: {
          identifier: string;
          lastName: string;
          firstName: string;
          status: string;
          method: string;
          checkedInAt: string;
        },
        index: number
      ) => ({
        "#": index + 1,
        Promo: data.module?.promo || "M2",
        "CNE / Apogée": a.identifier,
        Nom: a.lastName,
        Prénom: a.firstName,
        Statut: a.status === "JUSTIFIED" ? "Justifié" : "Présent",
        Méthode: a.method,
        Heure: new Date(a.checkedInAt).toLocaleTimeString("fr-FR"),
      })
    );

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Présences");
    const safeBase = `Presence_${data.module?.promo || "BQ"}_${data.module.name}_${data.title}`
      .replace(/[^a-zA-Z0-9À-ÿ_-]+/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 120);
    const fileName = `${safeBase}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }

  const hasM1 = modules.some((m) => m.promo === "M1");
  const hasM2 = modules.some((m) => m.promo === "M2");
  const showPromoSwitcher = isAdmin || (hasM1 && hasM2);

  const visibleModules = modules.filter(
    (m) => promoFilter === "ALL" || m.promo === promoFilter
  );
  const promoSessions = sessions.filter(
    (s) => promoFilter === "ALL" || s.module.promo === promoFilter
  );

  const activeCount = promoSessions.filter((s) => s.isActive).length;
  const latestActive = promoSessions.find((s) => s.isActive) || promoSessions[0];
  const latestPromoTotal = latestActive
    ? rosterCounts[latestActive.module.promo] || 30
    : promoFilter === "M1"
    ? rosterCounts.M1
    : promoFilter === "M2"
    ? rosterCounts.M2
    : rosterCounts.total;

  const avgPresence =
    promoSessions.length > 0
      ? Math.round(
          (promoSessions.reduce((acc, s) => {
            const denom = rosterCounts[s.module.promo] || 30;
            return acc + s._count.attendances / denom;
          }, 0) /
            promoSessions.length) *
            100
        )
      : 0;

  const filteredSessions = promoSessions.filter((s) => {
    if (statusFilter === "active") return s.isActive;
    if (statusFilter === "closed") return !s.isActive;
    return true;
  });

  const displayedRosterKpi =
    promoFilter === "M1"
      ? rosterCounts.M1
      : promoFilter === "M2"
      ? rosterCounts.M2
      : isAdmin || (hasM1 && hasM2)
      ? rosterCounts.total
      : hasM1
      ? rosterCounts.M1
      : rosterCounts.M2;

  const inputCls =
    "px-3.5 py-2.5 rounded-2xl text-sm bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-[#1245D6] focus:ring-2 focus:ring-[#1245D6]/20 outline-none transition";

  return (
    <AdminShell
      title={isAdmin ? "Séances & Modules" : `Espace Enseignant — ${currentUser?.name || ""}`}
      subtitle={
        isAdmin
          ? "Coordination Master B&Q • M1 (Promo 21) & M2 (Promo 20)"
          : "Vos modules assignés et feuilles de présence en direct"
      }
      livePresentCount={latestActive?._count.attendances ?? 0}
      liveTotalRoster={latestPromoTotal}
      headerControls={
        showPromoSwitcher ? (
          <div className="inline-flex items-center gap-1 bg-white/15 p-1 rounded-full border border-white/20 text-xs">
            {(
              [
                { id: "ALL", label: "Toutes les promos" },
                { id: "M1", label: `M1 • Promo 21 (${rosterCounts.M1})` },
                { id: "M2", label: `M2 • Promo 20 (${rosterCounts.M2})` },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPromoFilter(p.id)}
                className={`px-3.5 py-1.5 rounded-full font-bold transition ${
                  promoFilter === p.id
                    ? "bg-[#D9F94B] text-zinc-950 shadow-sm"
                    : "text-white/85 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : undefined
      }
    >
      {error && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 px-4 py-3 rounded-[22px] text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.8} /> {error}
        </div>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label:
              promoFilter === "M1"
                ? "Effectif M1 (Promo 21)"
                : promoFilter === "M2"
                ? "Effectif M2 (Promo 20)"
                : "Effectif Total B&Q",
            value: displayedRosterKpi,
            accent: "text-zinc-950 dark:text-white",
          },
          {
            label: isAdmin ? "Modules actifs" : "Mes modules",
            value: visibleModules.length,
            accent: "text-zinc-950 dark:text-white",
          },
          {
            label: "Séances ouvertes",
            value: activeCount,
            accent: "text-[#1245D6] dark:text-blue-400",
          },
          {
            label: "Assiduité moyenne",
            value: `${avgPresence}%`,
            accent: "text-[#1245D6] dark:text-blue-400",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-[#111118] p-5 rounded-[22px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm"
          >
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{kpi.label}</p>
            <p className={`text-2xl font-bold mt-1.5 tracking-tight ${kpi.accent}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </section>

      {/* Formulaires Module (ADMIN only) + Séance (ADMIN & PROF) */}
      <div className={`grid gap-5 ${isAdmin ? "lg:grid-cols-2" : "lg:grid-cols-1"}`}>
        {isAdmin && (
          <form
            onSubmit={handleCreateModule}
            className="bg-white dark:bg-[#111118] p-5 sm:p-6 rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm space-y-4"
          >
            <h2 className="font-bold text-zinc-950 dark:text-white flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4 text-[#1245D6] dark:text-blue-400" strokeWidth={2} />
              Ajouter un Module
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Nom du module"
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
                className={`sm:col-span-2 ${inputCls}`}
                required
              />
              <input
                type="text"
                placeholder="Code (ex: S2-M1)"
                value={moduleCode}
                onChange={(e) => setModuleCode(e.target.value)}
                className={inputCls}
              />
              <select
                value={modulePromo}
                onChange={(e) => {
                  const p = e.target.value as "M1" | "M2";
                  setModulePromo(p);
                  setModuleSemester(p === "M1" ? "S1" : "S3");
                }}
                className={inputCls}
              >
                <option value="M1">M1 — Promo 21</option>
                <option value="M2">M2 — Promo 20</option>
              </select>
              <select
                value={moduleSemester}
                onChange={(e) => setModuleSemester(e.target.value)}
                className={inputCls}
              >
                <option value="S1">Semestre S1 (M1)</option>
                <option value="S2">Semestre S2 (M1)</option>
                <option value="S3">Semestre S3 (M2)</option>
                <option value="S4">Semestre S4 (M2)</option>
              </select>
              <select
                value={moduleProfessorId}
                onChange={(e) => setModuleProfessorId(e.target.value)}
                className={inputCls}
              >
                <option value="">Enseignant (optionnel)</option>
                {professors.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={creatingModule}
              className="inline-flex items-center gap-2 bg-zinc-950 hover:bg-zinc-800 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full transition disabled:opacity-50"
            >
              {creatingModule ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" strokeWidth={2} />
              )}
              {creatingModule ? "Enregistrement..." : "Enregistrer le module"}
            </button>
          </form>
        )}

        <form
          onSubmit={handleCreateSession}
          className="bg-white dark:bg-[#111118] p-5 sm:p-6 rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm space-y-4"
        >
          <h2 className="font-bold text-zinc-950 dark:text-white flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-[#1245D6] dark:text-blue-400" strokeWidth={2} />
            Lancer une nouvelle Séance
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={selectedModuleId}
              onChange={(e) => setSelectedModuleId(e.target.value)}
              className={inputCls}
              required
            >
              <option value="" disabled>
                Choisir le module...
              </option>
              {visibleModules.map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.promo}] {m.code ? `${m.code} — ` : ""}
                  {m.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Titre (ex: Séance 1 - Cours)"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              className={inputCls}
              required
            />

            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className={inputCls}
            />

            <select
              value={rotationSeconds}
              onChange={(e) => setRotationSeconds(Number(e.target.value))}
              className={inputCls}
            >
              <option value={10}>Rotation QR : 10 secondes</option>
              <option value={15}>Rotation QR : 15 secondes</option>
              <option value={30}>Rotation QR : 30 secondes</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={creatingSession || !selectedModuleId}
            className="inline-flex items-center gap-2 bg-[#D9F94B] hover:bg-[#cef23a] text-zinc-950 text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow-sm transition disabled:opacity-50"
          >
            {creatingSession ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" strokeWidth={2.2} />
            )}
            {creatingSession ? "Création..." : "Créer et ouvrir la séance"}
          </button>
        </form>
      </div>

      {/* Modules & Matrices */}
      {visibleModules.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-zinc-500 dark:text-zinc-400 text-xs uppercase tracking-[0.12em] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#1245D6] dark:text-blue-400" strokeWidth={2} />
            Modules &amp; Matrices d&apos;assiduité
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleModules.map((m) => (
              <div
                key={m.id}
                className="bg-white dark:bg-[#111118] p-4 rounded-[22px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm hover:border-[#1245D6]/50 transition flex items-center justify-between gap-2"
              >
                <Link href={`/admin/modules/${m.id}`} className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        m.promo === "M1"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : "bg-blue-100 text-[#1245D6] dark:bg-blue-500/20 dark:text-blue-300"
                      }`}
                    >
                      {m.promo} {m.semester ? `• ${m.semester}` : ""}
                    </span>
                    {m.code && (
                      <span className="font-mono text-[10px] font-semibold text-zinc-400">
                        {m.code}
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-sm text-zinc-950 dark:text-white truncate hover:text-[#1245D6] dark:hover:text-blue-400 transition">
                    {m.name}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1.5 truncate">
                    <GraduationCap className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                    <span className="truncate">
                      {m.professor?.name || "Non assigné"} • {m._count?.sessions ?? 0} séance(s)
                    </span>
                  </p>
                </Link>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/admin/modules/${m.id}`}
                    className="text-xs font-bold text-[#1245D6] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 px-3 py-1.5 rounded-full transition"
                  >
                    Matrice →
                  </Link>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDeleteModule(m)}
                      disabled={busyId === m.id}
                      className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition disabled:opacity-50"
                      title="Supprimer le module"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tableau des Séances */}
      <section className="bg-white dark:bg-[#111118] rounded-[28px] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-zinc-950 dark:text-white text-sm">
            Historique des Séances
          </h2>

          <div className="flex items-center gap-1 bg-[#F4F6FA] dark:bg-[#171722] p-1 rounded-full border border-zinc-200/70 dark:border-white/[0.06] text-xs">
            {[
              { id: "all", label: `Toutes (${promoSessions.length})` },
              { id: "active", label: `Ouvertes (${activeCount})` },
              { id: "closed", label: `Clôturées (${promoSessions.length - activeCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id as "all" | "active" | "closed")}
                className={`px-3.5 py-1 rounded-full font-bold transition ${
                  statusFilter === f.id
                    ? "bg-[#1245D6] text-white shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F6FA] dark:bg-[#15151E] text-zinc-500 dark:text-zinc-400 text-xs border-b border-zinc-200/80 dark:border-white/[0.07]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Module / Séance</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
                <th className="px-5 py-3.5 font-semibold">Statut</th>
                <th className="px-5 py-3.5 font-semibold">Présents</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
              {filteredSessions.map((s) => {
                const promoTotal = rosterCounts[s.module.promo] || 30;
                return (
                  <tr
                    key={s.id}
                    className="hover:bg-[#F4F6FA]/70 dark:hover:bg-white/[0.02] transition"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.module.promo === "M1"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                              : "bg-blue-100 text-[#1245D6] dark:bg-blue-500/20 dark:text-blue-300"
                          }`}
                        >
                          {s.module.promo}
                        </span>
                        <p className="font-bold text-zinc-950 dark:text-white">{s.module.name}</p>
                      </div>
                      <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-0.5">
                        {s.title}
                        {s.module.professor?.name ? ` • ${s.module.professor.name}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-zinc-600 dark:text-zinc-400 text-xs whitespace-nowrap font-mono">
                      {new Date(s.date).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          s.isActive
                            ? "bg-[#D9F94B] text-zinc-950"
                            : "bg-zinc-100 text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-400"
                        }`}
                      >
                        {s.isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-950 animate-pulse" />
                        )}
                        {s.isActive ? "Ouverte" : "Clôturée"}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-white text-xs">
                        <Users className="w-4 h-4 text-[#1245D6] dark:text-blue-400" strokeWidth={1.9} />
                        {s._count.attendances} / {promoTotal}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {s.isActive && (
                          <>
                            <Link
                              href={`/admin/sessions/${s.id}/project`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1245D6] hover:bg-[#0B2C94] text-white text-xs font-bold transition"
                            >
                              <QrCode className="w-3.5 h-3.5" strokeWidth={2} /> QR Live
                            </Link>
                            <Link
                              href={`/admin/projector?sessionId=${s.id}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] hover:bg-[#1652F0] text-white text-xs font-bold px-3.5 py-1.5 shadow-sm transition"
                            >
                              <span className="h-2 w-2 rounded-full bg-[#D9F94B] animate-pulse" />
                              Mode Projecteur
                            </Link>
                          </>
                        )}
                        <Link
                          href={`/admin/sessions/${s.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#171722] hover:bg-[#F4F6FA] dark:hover:bg-white/[0.08] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.8} /> Détails
                        </Link>
                        <Link
                          href={`/admin/sessions/${s.id}/print`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#171722] hover:bg-[#F4F6FA] dark:hover:bg-white/[0.08] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition"
                          title="Feuille officielle PDF"
                        >
                          <Printer className="w-3.5 h-3.5" strokeWidth={1.8} /> PDF
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleSessionStatus(s)}
                          disabled={busyId === s.id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#171722] hover:bg-[#F4F6FA] dark:hover:bg-white/[0.08] text-xs font-medium text-zinc-700 dark:text-zinc-300 disabled:opacity-50 transition"
                        >
                          {s.isActive ? (
                            <>
                              <Lock className="w-3.5 h-3.5" strokeWidth={1.8} /> Fermer
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5" strokeWidth={1.8} /> Rouvrir
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => exportExcel(s.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1245D6] dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-400 text-xs font-bold transition"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={1.9} /> Excel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(s)}
                          disabled={busyId === s.id}
                          className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition disabled:opacity-50"
                          title="Supprimer la séance"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredSessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-400 dark:text-zinc-500 text-sm">
                    Aucune séance dans cette vue.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {sessionToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-session-modal-title"
        >
          <div className="w-full max-w-md rounded-[28px] bg-white dark:bg-[#111118] border border-zinc-200 dark:border-white/[0.1] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="delete-session-modal-title"
                  className="text-base font-bold text-zinc-950 dark:text-white"
                >
                  Supprimer la séance ?
                </h3>
                <p className="text-xs font-medium text-[#1245D6] dark:text-[#D9F94B] mt-0.5 truncate">
                  [{sessionToDelete.module.promo}] {sessionToDelete.title} (
                  {sessionToDelete._count.attendances} présence(s))
                </p>
              </div>
            </div>

            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Supprimer cette séance et toutes ses présences ? Cette action est irréversible.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSessionToDelete(null)}
                disabled={busyId === sessionToDelete.id}
                className="px-4 py-2.5 rounded-full border border-zinc-200 dark:border-white/[0.1] bg-[#F4F6FA] dark:bg-[#171722] text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] disabled:opacity-50 transition"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDeleteSession}
                disabled={busyId === sessionToDelete.id}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm disabled:opacity-60 transition"
              >
                {busyId === sessionToDelete.id ? "Suppression..." : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
