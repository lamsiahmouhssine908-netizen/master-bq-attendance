"use client";

import { useEffect, useState } from "react";
import {
  Shield,
  KeyRound,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RotateCcw,
  Loader2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function SettingsPage() {
  const [config, setConfig] = useState({
    masterTitle: "Master Biotechnologie & Qualité (B&Q) — FSBM Casablanca",
    strictRoster: true,
    maxAbsences: 3,
  });
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [currentUser, setCurrentUser] = useState<{ sub: string; role: string } | null>(null);

  const [newProf, setNewProf] = useState({ name: "", email: "", password: "", role: "PROF" });
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });

  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const [savingConfig, setSavingConfig] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [creatingProf, setCreatingProf] = useState(false);
  const [busyAdminId, setBusyAdminId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  async function loadAll() {
    const [cRes, aRes] = await Promise.all([
      fetch("/api/config", { cache: "no-store" }),
      fetch("/api/admins", { cache: "no-store" }),
    ]);
    if (cRes.ok) {
      const c = await cRes.json();
      setConfig({
        masterTitle: c.masterTitle,
        strictRoster: c.strictRoster,
        maxAbsences: c.maxAbsences,
      });
    }
    if (aRes.ok) {
      const a = await aRes.json();
      setAdmins(a.admins || []);
      setCurrentUser(a.current || null);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (savingConfig) return;
    setSavingConfig(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        window.dispatchEvent(new Event("app-config-updated"));
        setFeedback({ type: "ok", msg: "Paramètres enregistrés et appliqués sur toute la plateforme." });
      } else {
        const d = await res.json();
        setFeedback({ type: "err", msg: d.error || "Erreur d'enregistrement." });
      }
    } finally {
      setSavingConfig(false);
    }
  }

  async function addProf(e: React.FormEvent) {
    e.preventDefault();
    if (creatingProf) return;
    setCreatingProf(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProf),
      });
      const data = await res.json();
      if (res.ok) {
        setNewProf({ name: "", email: "", password: "", role: "PROF" });
        setFeedback({ type: "ok", msg: "Compte enseignant créé avec succès." });
        await loadAll();
      } else {
        setFeedback({ type: "err", msg: data.error || "Erreur lors de la création." });
      }
    } finally {
      setCreatingProf(false);
    }
  }

  async function handleResetProfPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget || busyAdminId) return;
    setBusyAdminId(resetTarget.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admins/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: "ok", msg: `Mot de passe réinitialisé pour ${resetTarget.name}.` });
        setResetTarget(null);
        setResetPassword("");
      } else {
        setFeedback({ type: "err", msg: data.error || "Erreur de réinitialisation." });
      }
    } finally {
      setBusyAdminId(null);
    }
  }

  async function handleDeleteAdmin(target: AdminUser) {
    if (busyAdminId) return;
    if (!confirm(`Supprimer définitivement le compte de ${target.name} (${target.email}) ?`)) {
      return;
    }

    setBusyAdminId(target.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admins/${target.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: "ok", msg: `Compte de ${target.name} supprimé.` });
        await loadAll();
      } else {
        setFeedback({ type: "err", msg: data.error || "Suppression impossible." });
      }
    } finally {
      setBusyAdminId(null);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (savingPwd) return;
    setSavingPwd(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pwdForm),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdForm({ currentPassword: "", newPassword: "" });
        setFeedback({ type: "ok", msg: "Votre mot de passe a été mis à jour." });
      } else {
        setFeedback({ type: "err", msg: data.error || "Erreur lors de la mise à jour." });
      }
    } finally {
      setSavingPwd(false);
    }
  }

  const isAdmin = currentUser?.role === "ADMIN";
  const inputCls =
    "px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 outline-none";

  return (
    <AdminShell
      title="Paramètres"
      subtitle="Identité, sécurité, thème et comptes enseignants"
      headerRight={<ThemeToggle />}
    >
      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl text-sm flex items-center gap-2 border ${
            feedback.type === "ok"
              ? "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 text-blue-800 dark:text-blue-300"
              : "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.7} />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.7} />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {isAdmin && (
      <form
        onSubmit={saveConfig}
        className="bg-white dark:bg-[#111118] p-6 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] space-y-4"
      >
        <h2 className="font-semibold text-slate-950 dark:text-white flex items-center gap-2 text-sm">
          <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" strokeWidth={1.7} />
          Règles de Présence &amp; Identité
        </h2>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1.5">
              Intitulé du Master (appliqué partout : Sidebar, Étudiant, Projecteur, PDF)
            </label>
            <input
              value={config.masterTitle}
              onChange={(e) => setConfig({ ...config, masterTitle: e.target.value })}
              className={`w-full ${inputCls}`}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] cursor-pointer">
              <input
                type="checkbox"
                checked={config.strictRoster}
                onChange={(e) => setConfig({ ...config, strictRoster: e.target.checked })}
                className="w-4 h-4 accent-blue-600"
              />
              <div className="text-xs">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Mode Liste Officielle Stricte
                </p>
                <p className="text-slate-500 dark:text-zinc-400">
                  Autoriser uniquement les CNE/Apogée inscrits dans la promotion
                </p>
              </div>
            </label>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08]">
              <label className="block text-xs font-semibold text-slate-900 dark:text-white mb-1.5">
                Seuil d&apos;alerte d&apos;exclusion (absences non justifiées)
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={config.maxAbsences}
                onChange={(e) =>
                  setConfig({ ...config, maxAbsences: Number(e.target.value) || 3 })
                }
                className="w-24 px-3 py-1.5 bg-white dark:bg-[#111118] border border-slate-200 dark:border-white/[0.1] rounded-lg text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        <button
          disabled={savingConfig}
          className="btn-electric inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
        >
          {savingConfig && <Loader2 className="w-4 h-4 animate-spin" />}
          Enregistrer les paramètres
        </button>
      </form>
      )}

      <form
        onSubmit={changePassword}
        className="bg-white dark:bg-[#111118] p-6 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] space-y-4"
      >
        <h2 className="font-semibold text-slate-950 dark:text-white flex items-center gap-2 text-sm">
          <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" strokeWidth={1.7} />
          Changer mon mot de passe
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="password"
            placeholder="Mot de passe actuel"
            value={pwdForm.currentPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
            className={inputCls}
            required
          />
          <input
            type="password"
            placeholder="Nouveau mot de passe (8 car. min)"
            value={pwdForm.newPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
            className={inputCls}
            minLength={8}
            required
          />
        </div>
        <button
          disabled={savingPwd}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-950 hover:bg-slate-800 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-transparent dark:border-white/[0.1] text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition"
        >
          {savingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
          Mettre à jour
        </button>
      </form>

      {isAdmin && (
      <section className="bg-white dark:bg-[#111118] p-6 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] space-y-4">
        <h2 className="font-semibold text-slate-950 dark:text-white flex items-center gap-2 text-sm">
          <UserPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" strokeWidth={1.7} />
          Comptes Enseignants ({admins.length})
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-white/[0.06] border border-slate-200/80 dark:border-white/[0.07] rounded-xl overflow-hidden">
          {admins.map((a) => {
            const isSelf = a.id === currentUser?.sub;
            return (
              <div
                key={a.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm bg-white dark:bg-[#14141D]"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {a.name}{" "}
                    {isSelf && (
                      <span className="text-[11px] font-normal text-slate-400 dark:text-zinc-500">
                        (Vous)
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">{a.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-200/70 dark:border-blue-500/25">
                    {a.role}
                  </span>

                  {isAdmin && !isSelf && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(a);
                          setResetPassword("");
                        }}
                        disabled={busyAdminId === a.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-xs font-medium text-slate-700 dark:text-zinc-300"
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.65} /> Réinitialiser MDP
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAdmin(a)}
                        disabled={busyAdminId === a.id}
                        className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition"
                        title="Supprimer le compte"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {resetTarget && isAdmin && (
          <form
            onSubmit={handleResetProfPassword}
            className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-blue-950 dark:text-blue-200">
                Nouveau mot de passe pour {resetTarget.name} ({resetTarget.email})
              </p>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                placeholder="Nouveau mot de passe (8 caractères min)"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                className={`flex-1 min-w-[220px] ${inputCls}`}
                minLength={8}
                required
              />
              <button
                disabled={busyAdminId === resetTarget.id}
                className="btn-electric inline-flex items-center gap-1.5 px-4 py-2 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {busyAdminId === resetTarget.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirmer réinitialisation
              </button>
            </div>
          </form>
        )}

        {isAdmin && (
          <form onSubmit={addProf} className="grid sm:grid-cols-4 gap-2.5 pt-2">
            <input
              placeholder="Nom du professeur"
              value={newProf.name}
              onChange={(e) => setNewProf({ ...newProf, name: e.target.value })}
              className={inputCls}
              required
            />
            <input
              type="email"
              placeholder="E-mail"
              value={newProf.email}
              onChange={(e) => setNewProf({ ...newProf, email: e.target.value })}
              className={inputCls}
              required
            />
            <input
              type="password"
              placeholder="Mot de passe (8+)"
              value={newProf.password}
              onChange={(e) => setNewProf({ ...newProf, password: e.target.value })}
              className={inputCls}
              minLength={8}
              required
            />
            <button
              disabled={creatingProf}
              className="btn-electric inline-flex items-center justify-center gap-1.5 text-white rounded-xl text-sm font-semibold px-4 py-2 disabled:opacity-50"
            >
              {creatingProf && <Loader2 className="w-4 h-4 animate-spin" />}
              Créer compte
            </button>
          </form>
        )}
      </section>
      )}
    </AdminShell>
  );
}
