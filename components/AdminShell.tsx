"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Users,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  QrCode,
  Sun,
  Moon,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Radio,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useAppConfig } from "@/hooks/useAppConfig";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({
  title,
  subtitle,
  headerRight,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const config = useAppConfig();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [profile, setProfile] = useState<{ name: string; email: string; role: string } | null>(null);
  const [liveSession, setLiveSession] = useState<{ id: string; title: string } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/admins", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.current) {
          setProfile({
            name: d.current.name,
            email: d.current.email,
            role: d.current.role,
          });
        }
      })
      .catch(() => {});

    fetch("/api/sessions", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const active = (d?.sessions || []).find((s: { isActive: boolean }) => s.isActive);
        if (active) setLiveSession({ id: active.id, title: active.title });
      })
      .catch(() => {});
  }, [pathname]);

  // Raccourci clavier Cmd+K / Ctrl+K pour focus la recherche sidebar (comme Workly)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCollapsed(false);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const primaryNav = [
    {
      href: "/admin",
      label: "Séances & Modules",
      keywords: "seances modules cours dashboard accueil",
      icon: LayoutGrid,
      isActive:
        pathname === "/admin" ||
        pathname.startsWith("/admin/sessions") ||
        pathname.startsWith("/admin/modules"),
    },
    {
      href: "/admin/students",
      label: "Promotion (30)",
      keywords: "etudiants liste cne apogee promo",
      icon: Users,
      isActive: pathname.startsWith("/admin/students"),
    },
    {
      href: "/admin/settings",
      label: "Paramètres",
      keywords: "reglages securite comptes professeurs mot de passe",
      icon: SlidersHorizontal,
      isActive: pathname.startsWith("/admin/settings"),
    },
  ];

  const q = quickQuery.trim().toLowerCase();
  const visiblePrimary = q
    ? primaryNav.filter(
        (i) =>
          i.label.toLowerCase().includes(q) || i.keywords.toLowerCase().includes(q)
      )
    : primaryNav;

  const initials = (profile?.name || "MB")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0D0D12] border-r border-slate-200/80 dark:border-white/[0.08] select-none">
      {/* 1. Header Brand + Collapse */}
      <div className="px-4 pt-5 pb-4 flex items-center justify-between gap-2">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="shrink-0 flex items-center justify-center">
            <Image
              src="/logos/master-bq-black.png"
              alt="Master B&Q"
              width={36}
              height={34}
              className="object-contain h-8 w-auto block dark:hidden"
              priority
            />
            <Image
              src="/logos/master-bq-white.png"
              alt="Master B&Q"
              width={36}
              height={34}
              className="object-contain h-8 w-auto hidden dark:block"
              priority
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-slate-950 dark:text-white truncate">
                Master B&amp;Q
              </p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-500 truncate">
                FSBM • Promo 20
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-white/[0.06] transition"
          title={collapsed ? "Déplier le menu" : "Réduire le menu"}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" strokeWidth={1.6} />
          ) : (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.6} />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-zinc-400"
        >
          <X className="w-5 h-5" strokeWidth={1.6} />
        </button>
      </div>

      {/* 2. Search bar avec raccourci ⌘ K (style Workly) */}
      {!collapsed && (
        <div className="px-4 pb-4">
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 pointer-events-none"
              strokeWidth={1.7}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Rechercher..."
              className="w-full pl-8 pr-12 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#13131B] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/60 transition"
            />
            <span className="absolute right-2 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-white dark:bg-[#1B1B26] border border-slate-200 dark:border-white/[0.08] text-slate-400 dark:text-zinc-500">
              ⌘ K
            </span>
          </div>
        </div>
      )}

      {/* 3. Navigation Principale */}
      <nav className="px-3 space-y-1 flex-1 overflow-y-auto">
        {visiblePrimary.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                collapsed ? "justify-center" : ""
              } ${
                item.isActive
                  ? "nav-pill-active text-blue-950 dark:text-white"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-100/80 dark:hover:bg-white/[0.04]"
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 transition ${
                  item.isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-200"
                }`}
                strokeWidth={1.65}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}

        {/* Séparateur & Section AUTRES (style Workly "OTHER") */}
        <div className="pt-5 pb-1">
          {!collapsed ? (
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-zinc-600">
              Accès rapide
            </p>
          ) : (
            <div className="mx-2 border-t border-slate-200 dark:border-white/[0.07]" />
          )}
        </div>

        <Link
          href="/checkin"
          target="_blank"
          onClick={() => setMobileOpen(false)}
          title={collapsed ? "Espace Étudiant (/checkin)" : undefined}
          className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] transition ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <QrCode
              className="w-[18px] h-[18px] shrink-0 text-slate-400 dark:text-zinc-500 group-hover:text-blue-600 dark:group-hover:text-blue-400"
              strokeWidth={1.65}
            />
            {!collapsed && <span className="truncate">Espace Étudiant</span>}
          </span>
          {!collapsed && (
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-600" strokeWidth={1.6} />
          )}
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          title={collapsed ? "Changer de thème" : undefined}
          className={`w-full group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] transition ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            {theme === "dark" ? (
              <Sun className="w-[18px] h-[18px] shrink-0 text-blue-400" strokeWidth={1.65} />
            ) : (
              <Moon className="w-[18px] h-[18px] shrink-0 text-blue-600" strokeWidth={1.65} />
            )}
            {!collapsed && (
              <span className="truncate">
                {theme === "dark" ? "Mode Clair" : "Mode Sombre"}
              </span>
            )}
          </span>
          {!collapsed && (
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-zinc-400">
              {theme === "dark" ? "Noir" : "Blanc"}
            </span>
          )}
        </button>
      </nav>

      {/* 4. Carte Projecteur Live (équivalent Workly "Boost with AI" card) */}
      {!collapsed && (
        <div className="px-3 pb-3 pt-2">
          <div className="rounded-2xl p-3.5 bg-slate-50 dark:bg-[#12121A] border border-slate-200 dark:border-white/[0.08] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Radio
                  className={`w-3.5 h-3.5 ${
                    liveSession ? "text-blue-500 animate-pulse" : "text-slate-400 dark:text-zinc-500"
                  }`}
                  strokeWidth={1.8}
                />
                <span>{liveSession ? "Séance en direct" : "Mode Projecteur"}</span>
              </div>
              <Image
                src="/logos/fsbm-black.png"
                alt="FSBM"
                width={44}
                height={24}
                className="object-contain h-5 w-auto block dark:hidden opacity-85"
              />
              <Image
                src="/logos/fsbm-white.png"
                alt="FSBM"
                width={44}
                height={24}
                className="object-contain h-5 w-auto hidden dark:block opacity-90"
              />
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400 line-clamp-2">
              {liveSession
                ? `${liveSession.title} est ouverte. Projetez le QR dynamique en salle.`
                : "Créez et projetez un QR dynamique anti-triche pour votre cours."}
            </p>
            <Link
              href={liveSession ? `/admin/sessions/${liveSession.id}/project` : "/admin"}
              onClick={() => setMobileOpen(false)}
              className="btn-electric w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-white transition"
            >
              <QrCode className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>{liveSession ? "Projeter le QR" : "Lancer une séance"}</span>
            </Link>
          </div>
        </div>
      )}

      {/* 5. Carte Profil Professeur (équivalent Workly "Damir S." card) */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.07]">
        <div
          className={`flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-[#12121A] border border-slate-200/80 dark:border-white/[0.07] ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-blue-600/15 dark:bg-blue-500/20 border border-blue-500/30 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {profile?.name || "Coordination B&Q"}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-zinc-500 truncate">
                  {profile?.email || "admin@master-bq.ma"}
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:text-zinc-500 dark:hover:text-red-400 dark:hover:bg-red-500/10 transition shrink-0"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.65} />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#09090D] text-slate-900 dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 no-print ${
          collapsed ? "w-[76px]" : "w-[268px]"
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header (style Workly) */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#09090D]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.07] px-4 sm:px-8 py-4 no-print">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#13131B] text-slate-700 dark:text-zinc-300"
                aria-label="Menu"
              >
                <Menu className="w-5 h-5" strokeWidth={1.65} />
              </button>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white truncate">
                  {title}
                </h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                  {subtitle || config.masterTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {headerRight}
              <div className="hidden sm:flex items-center pl-3 border-l border-slate-200 dark:border-white/[0.08]">
                <Image
                  src="/logos/fsbm-black.png"
                  alt="FSBM"
                  width={76}
                  height={40}
                  className="object-contain h-8 w-auto block dark:hidden"
                />
                <Image
                  src="/logos/fsbm-white.png"
                  alt="FSBM"
                  width={76}
                  height={40}
                  className="object-contain h-8 w-auto hidden dark:block"
                />
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-6xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
