"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Shield,
  X,
} from "lucide-react";

export interface PublicProfProfile {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  avatarSlug: string;
  modules: { code: string; promo: string }[];
}

interface OrbitalLoginViewProps {
  initialProfiles: PublicProfProfile[];
  serifClassName: string;
}

function shortestSignedOffset(index: number, active: number, total: number) {
  if (total <= 0) return 0;
  let diff = (index - active) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export default function OrbitalLoginView({
  initialProfiles,
  serifClassName,
}: OrbitalLoginViewProps) {
  const router = useRouter();
  const [profiles, setProfiles] =
    useState<PublicProfProfile[]>(initialProfiles);
  const [activeIndex, setActiveIndex] = useState(0);
  const [step, setStep] = useState<"wheel" | "password">("wheel");
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const pwdInputRef = useRef<HTMLInputElement | null>(null);

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("admin@master-bq.ma");
  const [adminPassword, setAdminPassword] = useState("");
  const [showAdminPwd, setShowAdminPwd] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [showChangeForm, setShowChangeForm] = useState(false);
  const [loggedInPassword, setLoggedInPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [changeLoading, setChangeLoading] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const wheelAccumRef = useRef(0);
  const wheelCooldownUntilRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialProfiles.length > 0) return;
    fetch("/api/auth/profiles", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PublicProfProfile[]) => {
        if (Array.isArray(data) && data.length > 0) setProfiles(data);
      })
      .catch(() => {});
  }, [initialProfiles.length]);

  useEffect(() => {
    const update = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Preload & decode all 20 portraits on mount so switching profiles stays instant at 60fps
  useEffect(() => {
    if (typeof window === "undefined" || profiles.length === 0) return;
    for (const prof of profiles) {
      for (const variant of ["full", "bw"] as const) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = `/professors/${variant}/${prof.avatarSlug}.jpg`;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      }
    }
  }, [profiles]);

  const total = profiles.length;
  const activeProfile = total > 0 ? profiles[activeIndex % total] : null;

  const stepWheel = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setActiveIndex((prev) => (prev + delta + total) % total);
    },
    [total]
  );

  // Snappy MacBook trackpad & mouse wheel handler with 35px delta accumulator + 220ms cooldown
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (step !== "wheel" || adminModalOpen || securityModalOpen) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelCooldownUntilRef.current) {
        wheelAccumRef.current = 0;
        return;
      }
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      wheelAccumRef.current += delta;
      if (Math.abs(wheelAccumRef.current) >= 35) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelCooldownUntilRef.current = now + 220;
        stepWheel(dir);
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [step, adminModalOpen, securityModalOpen, stepWheel]);

  // Desktop keyboard navigation: ArrowUp/Left (prev), ArrowDown/Right (next), Enter (Step 2), Escape (Step 1)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (adminModalOpen || securityModalOpen) return;

      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (step === "password") {
        if (e.key === "Escape") {
          e.preventDefault();
          setStep("wheel");
          setLoginError(null);
          setPassword("");
        }
        return;
      }

      if (isInputFocused) return;

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        stepWheel(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        stepWheel(-1);
      } else if (e.key === "Enter" && activeProfile) {
        e.preventDefault();
        setLoginError(null);
        setPassword("");
        setStep("password");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, adminModalOpen, securityModalOpen, stepWheel, activeProfile]);

  useEffect(() => {
    if (step === "password") {
      const t = setTimeout(() => pwdInputRef.current?.focus(), 160);
      return () => clearTimeout(t);
    }
  }, [step]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (step !== "wheel" || adminModalOpen || securityModalOpen) return;
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) >= 36) {
      stepWheel(dx < 0 ? 1 : -1);
    }
  };

  const handleProfLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || loginLoading) return;
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: activeProfile.email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        mustChangePassword?: boolean;
      };
      if (!res.ok) {
        setLoginError(
          data.error || "Mot de passe incorrect. Veuillez réessayer."
        );
        return;
      }
      if (data.mustChangePassword) {
        setLoggedInPassword(password);
        setShowChangeForm(false);
        setNewPassword("");
        setConfirmPassword("");
        setChangeError(null);
        setSecurityModalOpen(true);
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setLoginError("Erreur de connexion au serveur.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminLoading) return;
    setAdminLoading(true);
    setAdminError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmail.trim(),
          password: adminPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        mustChangePassword?: boolean;
      };
      if (!res.ok) {
        setAdminError(
          data.error || "Identifiants de coordination invalides."
        );
        return;
      }
      if (data.mustChangePassword) {
        setAdminModalOpen(false);
        setLoggedInPassword(adminPassword);
        setSecurityModalOpen(true);
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setAdminError("Erreur de connexion au serveur.");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changeLoading) return;
    setChangeError(null);

    if (newPassword.length < 8) {
      setChangeError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (newPassword === loggedInPassword) {
      setChangeError(
        "Veuillez choisir un mot de passe différent du mot de passe actuel."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setChangeError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setChangeLoading(true);
    try {
      const res = await fetch("/api/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: loggedInPassword,
          newPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setChangeError(
          data.error || "Impossible de mettre à jour le mot de passe."
        );
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setChangeError("Erreur réseau lors de la mise à jour.");
    } finally {
      setChangeLoading(false);
    }
  };

  const isMobile = viewport.width < 768;
  const rightPanelWidth = viewport.width * 0.56;
  const orbitRadius = isMobile
    ? Math.min(viewport.width * 0.62, 245)
    : Math.min(rightPanelWidth * 0.42, 320);
  const apexTopPx = isMobile
    ? Math.round(viewport.height * 0.4)
    : Math.round(viewport.height * 0.37);
  const desktopInfoTopPx = apexTopPx + 122; // 90px center ring radius + 32px breathing room
  const angleStepDeg = isMobile ? 39 : 35;

  const modulesText = activeProfile?.modules.length
    ? activeProfile.modules.map((m) => `${m.code} (${m.promo})`).join("  –  ")
    : "Master Biotechnologie & Qualité";

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#070A12] text-white select-none"
    >
      {/* Mobile (< md) Full-Bleed Color Portrait Background (Untouched) */}
      <div className="md:hidden absolute inset-0 z-0 overflow-hidden">
        <AnimatePresence mode="sync">
          {activeProfile && (
            <motion.img
              key={activeProfile.avatarSlug}
              src={`/professors/full/${activeProfile.avatarSlug}.jpg`}
              alt={activeProfile.displayName}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="absolute inset-0 h-full w-full object-cover object-[50%_20%] will-change-[opacity]"
            />
          )}
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A12]/90 via-[#070A12]/30 to-[#070A12]/35" />
      </div>

      {/* Desktop (md+) Cinematic FSBM Full-Viewport Background + GPU-Only Step 2 Focus Shift */}
      <div className="hidden md:block absolute inset-0 z-0 overflow-hidden">
        <div
          className={`absolute inset-0 transition-transform duration-300 ease-out will-change-transform ${
            step === "password" ? "scale-[1.025]" : "scale-100"
          }`}
        >
          <img
            src="/images/fsbm-desktop-bg.webp"
            alt="Faculté des Sciences Ben M'Sik — Université Hassan II Casablanca"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-left"
          />
        </div>

        {/* Lightweight static directional dark scrim: clear FSBM facade on left, legible dark studio zone on right */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(7,10,18,0.06) 0%, rgba(7,10,18,0.16) 35%, rgba(7,10,18,0.72) 55%, rgba(7,10,18,0.90) 76%, rgba(7,10,18,0.95) 100%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A12]/80 via-transparent to-[#070A12]/45" />

        {/* Dedicated Step 2 focus-shift darkening layer (GPU opacity only) */}
        <div
          className={`pointer-events-none absolute inset-0 bg-[#070A12]/40 transition-opacity duration-300 ease-out will-change-[opacity] ${
            step === "password" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Minimal Top Bar Overlaid Above Viewport */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 sm:px-8 pt-5 sm:pt-7 pointer-events-none">
        <div className="flex items-center gap-2.5 pointer-events-auto">
          <span className="h-2 w-2 rounded-full bg-[#D9F94B] shadow-[0_0_12px_rgba(217,249,75,0.8)]" />
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-white/95 drop-shadow-sm">
            Master B&amp;Q • FSBM
          </span>
          <span className="hidden sm:inline-block text-[10px] font-medium tracking-[0.18em] text-white/60 border-l border-white/25 pl-2.5">
            2026–2027
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setAdminError(null);
            setAdminPassword("");
            setAdminModalOpen(true);
          }}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/[0.09] hover:bg-white/[0.16] border border-white/20 px-3.5 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold tracking-wide text-white/95 shadow-lg transition"
        >
          <Shield className="w-3.5 h-3.5 text-[#D9F94B]" strokeWidth={2} />
          <span>Accès Coordination</span>
        </button>
      </header>

      {/* Main Viewport Layout: Full-Width on Mobile / Right-Weighted Editorial Stage on Desktop */}
      <div className="relative z-10 flex h-full w-full">
        {/* Desktop Left 44% Open Architectural Frame for FSBM Facade & Moroccan Flag */}
        <div className="hidden md:block w-[44%] h-full shrink-0 pointer-events-none" />

        {/* Right Panel on Desktop (56%) / Full Interactive Column on Mobile */}
        <div className="relative w-full md:w-[56%] h-full overflow-hidden flex flex-col items-center justify-end md:justify-start px-5 pb-8 md:pb-14">
          {/* True Circular Orbital Semi-Arc Avatar Wheel */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {profiles.map((prof, idx) => {
              const offset = shortestSignedOffset(idx, activeIndex, total);
              const absOffset = Math.abs(offset);
              if (absOffset > 3) return null;

              const angleRad = (offset * angleStepDeg * Math.PI) / 180;
              const arcX = Math.sin(angleRad) * orbitRadius;
              const arcY = (1 - Math.cos(angleRad)) * orbitRadius;

              const isCenter = offset === 0;
              const isAdjacent = absOffset === 1;
              const isOuter = absOffset === 2;
              const showDesktopColorPop = !isMobile && isCenter;

              const avatarSize = isCenter
                ? isMobile
                  ? 118
                  : 144
                : isAdjacent
                ? isMobile
                  ? 80
                  : 100
                : isMobile
                ? 64
                : 76;

              const ringPad = isCenter
                ? isMobile
                  ? 14
                  : 18
                : isAdjacent
                ? isMobile
                  ? 8
                  : 11
                : isMobile
                ? 6
                : 9;

              const outerSize = avatarSize + ringPad * 2;
              const hiddenInPasswordStep = step === "password" && !isCenter;
              const targetOpacity = hiddenInPasswordStep
                ? 0
                : absOffset > 2
                ? 0
                : isCenter
                ? 1
                : isAdjacent
                ? 0.9
                : 0.68;

              const targetScale = hiddenInPasswordStep
                ? 0.72
                : absOffset > 2
                ? 0.6
                : 1;

              const verticalShift =
                step === "password" && isCenter ? (isMobile ? -44 : -48) : 0;

              return (
                <motion.button
                  key={prof.avatarSlug}
                  type="button"
                  aria-label={prof.displayName}
                  onClick={() => {
                    if (step !== "wheel") return;
                    if (isCenter) {
                      setLoginError(null);
                      setPassword("");
                      setStep("password");
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  initial={false}
                  animate={{
                    x: arcX - outerSize / 2,
                    y: apexTopPx + arcY + verticalShift - outerSize / 2,
                    opacity: targetOpacity,
                    scale: targetScale,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 280,
                    damping: 30,
                    mass: 0.7,
                  }}
                  style={{
                    width: outerSize,
                    height: outerSize,
                    left: "50%",
                    top: 0,
                    zIndex: isCenter ? 25 : isAdjacent ? 18 : 12,
                    pointerEvents:
                      hiddenInPasswordStep || absOffset > 2 ? "none" : "auto",
                  }}
                  className={`absolute rounded-full flex items-center justify-center cursor-pointer will-change-transform ${
                    isCenter
                      ? "bg-gradient-to-b from-white/[0.16] to-white/[0.06] border border-white/40 md:border-[#D9F94B]/65 md:ring-2 md:ring-[#D9F94B]/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_18px_46px_rgba(0,0,0,0.55)] md:shadow-[0_0_36px_rgba(217,249,75,0.2),inset_0_1px_1px_rgba(255,255,255,0.55),0_18px_46px_rgba(0,0,0,0.55)]"
                      : isOuter
                      ? "bg-white/[0.06] border border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                      : "bg-white/[0.08] border border-white/25 shadow-[0_12px_30px_rgba(0,0,0,0.48)] hover:border-white/45"
                  }`}
                >
                  <div
                    style={{ width: avatarSize, height: avatarSize }}
                    className={`rounded-full overflow-hidden shrink-0 ${
                      isCenter
                        ? "ring-1 ring-white/30 md:ring-[#D9F94B]/45"
                        : "ring-1 ring-white/15"
                    }`}
                  >
                    <img
                      src={
                        showDesktopColorPop
                          ? `/professors/full/${prof.avatarSlug}.jpg`
                          : `/professors/bw/${prof.avatarSlug}.jpg`
                      }
                      alt={prof.displayName}
                      draggable={false}
                      className={`h-full w-full object-cover ${
                        showDesktopColorPop ? "object-[50%_20%]" : ""
                      }`}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Two-Beat Staggered Editorial Name, Modules & CTA / Password Card */}
          <div
            className={`relative z-20 w-full flex flex-col items-center justify-end md:justify-start pointer-events-none ${
              !isMobile
                ? `transition-transform duration-300 ease-out will-change-transform ${
                    step === "password" ? "-translate-y-12" : "translate-y-0"
                  }`
                : ""
            }`}
            style={isMobile ? { minHeight: "44dvh" } : { marginTop: desktopInfoTopPx }}
          >
            {activeProfile && (
              <div className="w-full max-w-md flex flex-col items-center text-center pointer-events-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeProfile.avatarSlug}
                    className="flex flex-col items-center"
                  >
                    <h1
                      className={`${serifClassName} text-4xl sm:text-5xl md:text-[52px] leading-[1.08] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] flex flex-wrap items-baseline justify-center gap-x-2.5`}
                    >
                      <span className="overflow-hidden inline-block py-0.5">
                        <motion.span
                          className="inline-block font-normal not-italic will-change-transform"
                          initial={{ y: 18, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{
                            y: -10,
                            opacity: 0,
                            transition: { duration: 0.14 },
                          }}
                          transition={{
                            duration: 0.26,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          {activeProfile.firstName}
                        </motion.span>
                      </span>
                      <span className="overflow-hidden inline-block py-0.5">
                        <motion.span
                          className="inline-block italic font-normal will-change-transform"
                          initial={{ y: 18, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{
                            y: -10,
                            opacity: 0,
                            transition: { duration: 0.14 },
                          }}
                          transition={{
                            duration: 0.28,
                            delay: 0.06,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          {activeProfile.lastName}
                        </motion.span>
                      </span>
                    </h1>

                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.25, delay: 0.08 }}
                      className="mt-2.5 text-[11px] sm:text-xs font-medium tracking-[0.22em] uppercase text-white/75"
                    >
                      {modulesText}
                    </motion.p>
                  </motion.div>
                </AnimatePresence>

                <AnimatePresence mode="wait">
                  {step === "wheel" ? (
                    <motion.div
                      key="step-wheel-cta"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24 }}
                      className="mt-6 flex flex-col items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setLoginError(null);
                          setPassword("");
                          setStep("password");
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-white/[0.11] hover:bg-white/[0.18] border border-white/30 hover:border-[#D9F94B]/75 px-8 h-11 sm:h-12 text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-white shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:shadow-[0_0_24px_rgba(217,249,75,0.28)] transition-all duration-200"
                      >
                        <span>Accéder</span>
                      </button>
                      <p className="text-[10px] tracking-[0.18em] uppercase text-white/45">
                        Faites défiler ou cliquez sur un profil ({activeIndex + 1}/{total})
                      </p>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="step-password-card"
                      onSubmit={handleProfLogin}
                      initial={{ opacity: 0, y: 16, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 12, scale: 0.97 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-5 w-full max-w-sm rounded-[26px] bg-[#0B1221]/92 border border-white/20 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-3.5 text-left"
                    >
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-white/60 mb-1.5">
                          Mot de passe
                        </label>
                        <div className="relative">
                          <input
                            ref={pwdInputRef}
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Entrez votre mot de passe"
                            required
                            className="w-full h-11 rounded-2xl bg-white/[0.08] border border-white/15 focus:border-[#D9F94B]/70 focus:ring-2 focus:ring-[#D9F94B]/20 pl-4 pr-11 text-sm text-white placeholder:text-white/35 outline-none transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label="Afficher ou masquer le mot de passe"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {loginError && (
                        <p className="text-xs font-medium text-red-300 bg-red-500/15 border border-red-400/30 rounded-xl px-3 py-2">
                          {loginError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={loginLoading || !password}
                        className="w-full h-11 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-[#050811] font-bold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-[#D9F94B]/20 disabled:opacity-50 transition"
                      >
                        {loginLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Connexion...</span>
                          </>
                        ) : (
                          <span>Se connecter</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setStep("wheel");
                          setLoginError(null);
                          setPassword("");
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white/65 hover:text-white pt-1 transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Changer de profil</span>
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Admin Coordination Modal */}
      <AnimatePresence>
        {adminModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="w-full max-w-sm rounded-[28px] bg-[#0B1221] border border-white/15 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#1D4ED8]/25 border border-[#1D4ED8]/40 text-[#93C5FD] flex items-center justify-center">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Accès Coordination
                    </h2>
                    <p className="text-[11px] text-white/50">
                      Administration Master B&amp;Q
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-white/55 mb-1.5">
                    E-mail Coordination
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@master-bq.ma"
                    required
                    className="w-full h-11 rounded-2xl bg-white/[0.07] border border-white/15 focus:border-[#D9F94B]/70 px-4 text-sm text-white placeholder:text-white/35 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-white/55 mb-1.5">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminPwd ? "text" : "password"}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      autoFocus
                      className="w-full h-11 rounded-2xl bg-white/[0.07] border border-white/15 focus:border-[#D9F94B]/70 pl-4 pr-11 text-sm text-white placeholder:text-white/35 outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                    >
                      {showAdminPwd ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {adminError && (
                  <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-xl px-3 py-2">
                    {adminError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={adminLoading || !adminPassword}
                  className="w-full h-11 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-[#050811] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition"
                >
                  {adminLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Connexion...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Se connecter</span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Post-Login mustChangePassword Modal */}
      <AnimatePresence>
        {securityModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="w-full max-w-md rounded-[28px] bg-[#0B1221] border border-white/20 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#D9F94B]/15 border border-[#D9F94B]/35 text-[#D9F94B] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Sécurisez votre accès
                  </h2>
                  <p className="text-xs text-white/65 mt-1 leading-relaxed">
                    Vous utilisez encore le mot de passe initial. Créez un mot
                    de passe personnel (8 caractères minimum) pour protéger
                    votre espace enseignant.
                  </p>
                </div>
              </div>

              {!showChangeForm ? (
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowChangeForm(true)}
                    className="flex-1 h-11 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-[#050811] font-bold text-xs sm:text-sm transition"
                  >
                    Modifier maintenant
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      router.push("/admin");
                      router.refresh();
                    }}
                    className="h-11 px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white/85 font-semibold text-xs sm:text-sm transition"
                  >
                    Ignorer
                  </button>
                </div>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/55 mb-1.5">
                      Nouveau mot de passe
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPwd ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="8 caractères minimum"
                        minLength={8}
                        required
                        autoFocus
                        className="w-full h-11 rounded-2xl bg-white/[0.07] border border-white/15 focus:border-[#D9F94B]/70 pl-4 pr-11 text-sm text-white placeholder:text-white/35 outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                      >
                        {showNewPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/55 mb-1.5">
                      Confirmer le mot de passe
                    </label>
                    <input
                      type={showNewPwd ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirmez le nouveau mot de passe"
                      minLength={8}
                      required
                      className="w-full h-11 rounded-2xl bg-white/[0.07] border border-white/15 focus:border-[#D9F94B]/70 px-4 text-sm text-white placeholder:text-white/35 outline-none transition"
                    />
                  </div>

                  {changeError && (
                    <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-xl px-3 py-2">
                      {changeError}
                    </p>
                  )}

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={changeLoading}
                      className="flex-1 h-11 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-[#050811] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition"
                    >
                      {changeLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Enregistrement...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Enregistrer</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        router.push("/admin");
                        router.refresh();
                      }}
                      disabled={changeLoading}
                      className="h-11 px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white/80 font-semibold text-xs transition"
                    >
                      Ignorer
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
                    }
