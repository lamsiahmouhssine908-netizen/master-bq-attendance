"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Users,
  SlidersHorizontal,
  QrCode,
  Sun,
  Moon,
  LogOut,
  Menu,
  Radio,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useAppConfig } from "@/hooks/useAppConfig";
import { AdminRadialMenu, type RadialMenuItem } from "@/components/AdminRadialMenu";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  headerControls?: React.ReactNode;
  livePresentCount?: number;
  liveTotalRoster?: number;
  children: React.ReactNode;
}

export function AdminShell({
  title,
  subtitle,
  headerRight,
  headerControls,
  livePresentCount,
  liveTotalRoster,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const config = useAppConfig();

  const [radialOpen, setRadialOpen] = useState(false);
  const [liveSession, setLiveSession] = useState<{
    id: string;
    title: string;
    presentCount: number;
    promo?: "M1" | "M2";
  } | null>(null);
  const [fetchedTotalRoster, setFetchedTotalRoster] = useState<number>(60);
  const [currentUser, setCurrentUser] = useState<{
    name: string;
    role: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/sessions", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.currentUser) {
          setCurrentUser({ name: d.currentUser.name, role: d.currentUser.role });
        }
        const sessions = (d.sessions || []) as Array<{
          id: string;
          title: string;
          isActive: boolean;
          module?: { promo?: "M1" | "M2" };
          _count?: { attendances: number };
        }>;
        const target = sessions.find((s) => s.isActive) || sessions[0];
        if (target) {
          setLiveSession({
            id: target.id,
            title: target.title,
            presentCount: target._count?.attendances ?? 0,
            promo: target.module?.promo,
          });
        }
        if (target?.module?.promo && d.rosterCounts) {
          setFetchedTotalRoster(d.rosterCounts[target.module.promo] ?? d.totalRoster ?? 30);
        } else if (typeof d.totalRoster === "number") {
          setFetchedTotalRoster(d.totalRoster);
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const radialItems: RadialMenuItem[] = useMemo(
    () => [
      {
        id: "dashboard",
        label: "Séances & Modules",
        sublabel: "Tableau de bord principal",
        icon: LayoutGrid,
        iconColorClass: "text-[#1245D6]",
        pillBgClass: "bg-blue-100",
        isActive:
          pathname === "/admin" ||
          pathname.startsWith("/admin/sessions") ||
          pathname.startsWith("/admin/modules"),
        onSelect: () => router.push("/admin"),
      },
      {
        id: "students",
        label: "Les Étudiants",
        sublabel: `Promotion (${fetchedTotalRoster})`,
        icon: Users,
        iconColorClass: "text-emerald-600",
        pillBgClass: "bg-emerald-100",
        isActive: pathname.startsWith("/admin/students"),
        onSelect: () => router.push("/admin/students"),
      },
      {
        id: "projector",
        label: liveSession ? "Projeter le QR" : "Mode Projecteur",
        sublabel: liveSession ? liveSession.title : "Lancer une séance",
        icon: Radio,
        iconColorClass: "text-amber-600",
        pillBgClass: "bg-amber-100",
        isActive: pathname.includes("/project"),
        onSelect: () =>
          router.push(liveSession ? `/admin/projector?sessionId=${liveSession.id}` : "/admin/projector"),
      },
      {
        id: "checkin",
        label: "Espace Étudiant",
        sublabel: "Ouvrir /checkin",
        icon: QrCode,
        iconColorClass: "text-violet-600",
        pillBgClass: "bg-violet-100",
        isActive: false,
        onSelect: () => {
          if (typeof window !== "undefined") {
            window.open("/checkin", "_blank", "noopener,noreferrer");
          }
        },
      },
      {
        id: "settings",
        label: "Paramètres",
        sublabel: "Sécurité & Comptes",
        icon: SlidersHorizontal,
        iconColorClass: "text-sky-600",
        pillBgClass: "bg-sky-100",
        isActive: pathname.startsWith("/admin/settings"),
        onSelect: () => router.push("/admin/settings"),
      },
      {
        id: "theme",
        label: theme === "dark" ? "Mode Clair" : "Mode Sombre",
        sublabel: "Apparence de l'interface",
        icon: theme === "dark" ? Sun : Moon,
        iconColorClass: "text-indigo-600",
        pillBgClass: "bg-indigo-100",
        isActive: false,
        onSelect: () => toggleTheme(),
      },
      {
        id: "logout",
        label: "Déconnexion",
        sublabel: "Quitter l'espace admin",
        icon: LogOut,
        iconColorClass: "text-rose-600",
        pillBgClass: "bg-rose-100",
        isActive: false,
        onSelect: () => {
          void handleLogout();
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pathname, fetchedTotalRoster, liveSession, theme]
  );

  const displayedPresent = livePresentCount ?? liveSession?.presentCount ?? 0;
  const displayedRoster = liveTotalRoster ?? fetchedTotalRoster;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] dark:bg-[#09090D] text-zinc-900 dark:text-zinc-100">
      {/* Cobalt Blue Rounded-Bottom Editorial Header */}
      <header className="relative bg-gradient-to-b from-[#1652F0] via-[#1245D6] to-[#0B2C94] text-white rounded-b-[32px] shadow-xl no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-5 pb-6 space-y-4">
          {/* Top Bar: Brand + Live Present Pill + 3-Line Hamburger Menu */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/admin" className="shrink-0 flex items-center gap-2">
                <Image
                  src="/logos/master-bq-white.png"
                  alt="Master B&Q"
                  width={38}
                  height={36}
                  className="h-9 w-auto object-contain"
                  priority
                />
              </Link>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white truncate">
                  {title}
                </h1>
                <p className="text-xs text-blue-100/85 truncate mt-0.5">
                  {subtitle || config.masterTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {currentUser && (
                <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/20 text-white text-xs font-semibold">
                  {currentUser.role === "ADMIN" ? "Coordinateur" : currentUser.name}
                </span>
              )}
              {/* Live Present Counter Pill (#D9F94B) */}
              <div
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#D9F94B] text-zinc-950 text-xs font-bold shadow-sm"
                title={liveSession ? `Séance : ${liveSession.title}` : "Présents en direct"}
              >
                <span className="w-2 h-2 rounded-full bg-zinc-950 animate-pulse" />
                <span>
                  {displayedPresent} / {displayedRoster} Présents
                </span>
              </div>

              {/* 3-Line Hamburger Menu Button -> Opens Right-Side Radial Wheel */}
              <button
                type="button"
                onClick={() => setRadialOpen(true)}
                aria-label="Ouvrir le menu de navigation"
                aria-expanded={radialOpen}
                className="w-11 h-11 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition active:scale-95"
              >
                <Menu className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* Optional Header Controls / Actions */}
          {(headerRight || headerControls) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {headerControls && <div className="flex-1 min-w-0">{headerControls}</div>}
              {headerRight && <div className="flex items-center gap-2 flex-wrap">{headerRight}</div>}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-8 py-6 max-w-6xl w-full mx-auto space-y-6">
        {children}
      </main>

      {/* Right-Side Curved Radial Navigation Menu */}
      <AdminRadialMenu
        open={radialOpen}
        onClose={() => setRadialOpen(false)}
        items={radialItems}
      />
    </div>
  );
}
