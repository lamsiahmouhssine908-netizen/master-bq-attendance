"use client";

import { useEffect, useState } from "react";
import { UserPlus, Pencil, Trash2, Search, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { RosterUploader } from "@/components/RosterUploader";

interface Student {
  id: string;
  cne: string;
  apogee: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  institution: string | null;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Student | null>(null);

  const [form, setForm] = useState({
    cne: "",
    apogee: "",
    lastName: "",
    firstName: "",
    email: "",
    phone: "",
    institution: "FSBM Casablanca",
  });
  const [error, setError] = useState("");

  async function loadStudents() {
    const res = await fetch("/api/students", { cache: "no-store" });
    if (res.ok) setStudents(await res.json());
  }

  useEffect(() => {
    loadStudents();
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
        lastName: "",
        firstName: "",
        email: "",
        phone: "",
        institution: "FSBM Casablanca",
      });
      loadStudents();
    } else {
      const d = await res.json();
      setError(d.error || "Erreur d'enregistrement");
    }
  }

  function startEdit(s: Student) {
    setEditing(s);
    setForm({
      cne: s.cne,
      apogee: s.apogee || "",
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
    loadStudents();
  }

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.lastName.toLowerCase().includes(q) ||
      s.firstName.toLowerCase().includes(q) ||
      s.cne.toLowerCase().includes(q) ||
      (s.apogee || "").toLowerCase().includes(q) ||
      (s.institution || "").toLowerCase().includes(q)
    );
  });

  const inputCls =
    "px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 outline-none";

  return (
    <AdminShell title="Promotion (30 Étudiants)" subtitle="Liste officielle Master B&Q — CNE & Apogée">
      <RosterUploader onImported={loadStudents} />

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#111118] p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-950 dark:text-white text-sm flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" strokeWidth={1.7} />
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
                  lastName: "",
                  firstName: "",
                  email: "",
                  phone: "",
                  institution: "FSBM Casablanca",
                });
              }}
              className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Annuler
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
          <button className="btn-electric text-white rounded-xl text-sm font-semibold px-4 py-2">
            {editing ? "Enregistrer" : "Ajouter à la promo"}
          </button>
        </div>
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      </form>

      <section className="bg-white dark:bg-[#111118] rounded-2xl border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-950 dark:text-white text-sm">
            Liste Officielle ({filtered.length} / {students.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-2.5" strokeWidth={1.65} />
            <input
              placeholder="Rechercher CNE, nom, faculté..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 dark:bg-[#15151E] border-b border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-zinc-400 text-xs">
              <tr>
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">CNE / Apogée</th>
                <th className="px-4 py-3 font-medium">Étudiant</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Établissement</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {filtered.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-xs text-slate-400 dark:text-zinc-500">{idx + 1}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <div className="font-semibold text-blue-700 dark:text-blue-400">{s.cne}</div>
                    {s.apogee && (
                      <div className="text-slate-500 dark:text-zinc-500">Apogée: {s.apogee}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-zinc-400">
                    <div>{s.email || "—"}</div>
                    <div className="text-slate-400 dark:text-zinc-500">{s.phone || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-zinc-400">
                    {s.institution || "—"}
                  </td>
                  <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                    <button
                      onClick={() => startEdit(s)}
                      className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition"
                      title="Modifier"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.65} />
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
