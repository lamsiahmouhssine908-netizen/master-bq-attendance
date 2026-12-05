"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border transition text-xs font-medium ${
        compact ? "p-2" : "px-3 py-2"
      } border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#14141C] dark:text-zinc-300 dark:hover:bg-[#1B1B26] dark:hover:text-white`}
      title={isDark ? "Passer en mode clair (Blanc & Bleu)" : "Passer en mode sombre (Noir & Bleu)"}
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-blue-400" strokeWidth={1.65} />
          {!compact && <span>Mode Clair</span>}
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-blue-600" strokeWidth={1.65} />
          {!compact && <span>Mode Sombre</span>}
        </>
      )}
    </button>
  );
}
