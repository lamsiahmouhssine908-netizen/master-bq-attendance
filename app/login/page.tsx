"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, Loader2 } from "lucide-react";
import { BrandLogos } from "@/components/BrandLogos";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppConfig } from "@/hooks/useAppConfig";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const config = useAppConfig();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        router.push(params.get("redirect") || "/admin");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || "Échec de la connexion.");
        setLoading(false);
      }
    } catch {
      setError("Erreur réseau. Réessayez.");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative bg-white dark:bg-[#111118] border border-slate-200 dark:border-white/[0.08] rounded-3xl shadow-2xl dark:shadow-[0_0_60px_-15px_rgba(37,99,235,0.25)] p-6 sm:p-8 w-full max-w-md space-y-6"
    >
      <BrandLogos
        compact
        title="Espace Professeur"
        subtitle={config.masterTitle}
      />

      <div className="space-y-3 pt-2">
        <div className="relative">
          <Mail className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-3.5" strokeWidth={1.65} />
          <input
            type="email"
            placeholder="admin@master-bq.ma"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
            required
          />
        </div>
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-3.5" strokeWidth={1.65} />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-[#171722] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
            required
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-3 rounded-xl text-center">
          {error}
        </p>
      )}

      <button
        disabled={loading}
        className="btn-electric w-full text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-50"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        Se connecter
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="relative min-h-screen bg-[#F8FAFC] dark:bg-[#09090D] flex items-center justify-center p-4 overflow-hidden">
      {/* Subtle ambient electric blue glow in Dark Mode */}
      <div className="pointer-events-none fixed top-[-15%] left-1/2 -translate-x-1/2 w-[560px] h-[300px] rounded-full bg-blue-600/10 dark:bg-blue-600/20 blur-[120px]" />

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <Suspense fallback={<div className="text-slate-500 dark:text-zinc-400 text-sm">Chargement...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
