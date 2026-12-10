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

  const wheelLockRef = useRef(0);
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

  const total = profiles.length;
  const activeProfile = total > 0 ? profiles[activeIndex % total] : null;

  const stepWheel = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setActiveIndex((prev) => (prev + delta + total) % total);
    },
    [total]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (adminModalOpen || securityModalOpen) return;
      if (step === "wheel") {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stepWheel(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepWheel(-1);
        } else if (e.key === "Enter" && activeProfile) {
          e.preventDefault();
          setLoginError(null);
          setPassword("");
          setStep("password");
        }
      } else if (step === "password" && e.key === "Escape") {
        e.preventDefault();
        setStep("wheel");
        setLoginError(null);
        setPassword("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, adminModalOpen, securityModalOpen, stepWheel, activeProfile]);

  useEffect(() => {
    if (step === "password") {
      const t = setTimeout(() => pwdInputRef.current?.focus(), 180);
      return () => clearTimeout(t);
    }
  }, [step]);

  const handleWheel = (e: React.WheelEvent) => {
    if (step !== "wheel" || adminModalOpen || securityModalOpen) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 260) return;
    const delta =
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 12) return;
    wheelLockRef.current = now;
    stepWheel(delta > 0 ? 1 : -1);
  };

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
  const orbitRadius = isMobile
    ? Math.min(viewport.width * 0.62, 245)
    : Math.min(viewport.width * 0.36, 470);
  const apexTopPx = isMobile
    ? Math.round(viewport.height * 0.4)
    : Math.round(viewport.height * 0.44) - 18;
  const angleStepDeg = isMobile ? 39 : 36;

  const modulesText = activeProfile?.modules.length
    ? activeProfile.modules.map((m) => `${m.code} (${m.promo})`).join("  –  ")
    : "Master Biotechnologie & Qualité";

  return (
    <div
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#050811] text-white select-none"
    >
      {/* Responsive Full-Color Portrait Background (Full-Bleed Mobile / Editorial Framed Desktop) */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <AnimatePresence mode="sync">
          {activeProfile && (
            <motion.div
              key={activeProfile.avatarSlug}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {/* Mobile (< md): full-bleed portrait */}
              <img
                src={`/professors/full/${activeProfile.avatarSlug}.jpg`}
                alt={activeProfile.displayName}
                className="md:hidden absolute inset-0 h-full w-full object-cover object-[50%_20%]"
              />

              {/* Desktop (md+): blurred ambient fill + feathered natural-aspect portrait */}
              <img
                src={`/professors/full/${activeProfile.avatarSlug}.jpg`}
                alt=""
                aria-hidden="true"
                className="hidden md:block absolute inset-0 h-full w-full object-cover scale-110 blur-3xl brightness-[0.42] saturate-110"
              />
              <div className="hidden md:flex absolute inset-0 items-center justify-center pointer-events-none">
                <img
                  src={`/professors/full/${activeProfile.avatarSlug}.jpg`}
                  alt={activeProfile.displayName}
                  className="h-full w-auto max-w-none object-contain mx-auto [mask-image:linear-gradient(to_right,transparent_0%,black_18%,black_82%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_18%,black_82%,transparent_100%)]"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050811]/90 via-[#050811]/30 to-[#050811]/35" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 38%, rgba(5,8,17,0.05) 0%, rgba(5,8,17,0.68) 100%)",
          }}
        />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-30 flex items-center justify-between px-5 sm:px-8 pt-5 sm:pt-7">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#D9F94B] shadow-[0_0_12px_rgba(217,249,75,0.8)]" />
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-white/85">
            Master B&amp;Q • FSBM
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setAdminError(null);
            setAdminPassword("");
            setAdminModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-white/[0.1] hover:bg-white/[0.18] backdrop-blur-md border border-white/20 px-3.5 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold tracking-wide text-white/95 shadow-lg transition"
        >
          <Shield className="w-3.5 h-3.5 text-[#D9F94B]" strokeWidth={2} />
          <span>Accès Coordination</span>
        </button>
      </header>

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

          const avatarSize = isCenter
            ? isMobile
              ? 118
              : 156
            : isAdjacent
            ? isMobile
              ? 80
              : 112
            : isMobile
            ? 64
            : 88;

          const ringPad = isCenter
            ? isMobile
              ? 14
              : 22
            : isAdjacent
            ? isMobile
              ? 8
              : 12
            : isMobile
            ? 6
            : 10;

          const outerSize = avatarSize + ringPad * 2;
          const hiddenInPasswordStep = step === "password" && !isCenter;
          const targetOpacity = hiddenInPasswordStep
            ? 0
            : absOffset > 2
            ? 0
            : isCenter
            ? 1
            : isAdjacent
            ? 0.92
            : 0.72;

          const targetScale = hiddenInPasswordStep
            ? 0.72
            : absOffset > 2
            ? 0.6
            : 1;

          const verticalShift =
            step === "password" && isCenter ? (isMobile ? -44 : -56) : 0;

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
                stiffness: 170,
                damping: 24,
                mass: 0.9,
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
              className={`absolute rounded-full flex items-center justify-center cursor-pointer transition-shadow duration-300 ${
                isCenter
                  ? "bg-white/[0.13] backdrop-blur-md border border-white/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.58),inset_0_-2px_8px_rgba(0,0,0,0.38),0_20px_52px_rgba(0,0,0,0.55)]"
                  : isOuter
                  ? "bg-black/30 backdrop-blur-sm border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.45)]"
                  : "bg-black/25 backdrop-blur-sm border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_14px_34px_rgba(0,0,0,0.48)] hover:border-white/45"
              }`}
            >
              <div
                style={{ width: avatarSize, height: avatarSize }}
                className={`rounded-full overflow-hidden shrink-0 ${
                  isCenter
                    ? "ring-1 ring-white/30 shadow-inner"
                    : "ring-1 ring-white/15"
                }`}
              >
                <img
                  src={`/professors/bw/${prof.avatarSlug}.jpg`}
                  alt={prof.displayName}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Two-Beat Staggered Editorial Name, Modules & CTA / Password Card */}
      <div
        className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end px-5 pb-8 md:pb-10 pointer-events-none"
        style={{ minHeight: isMobile ? "44dvh" : "40dvh" }}
      >
        {activeProfile && (
          <div className="w-full max-w-md flex flex-col items-center text-center pointer-events-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProfile.avatarSlug}
                className="flex flex-col items-center"
              >
                <h1
                  className={`${serifClassName} text-4xl sm:text-5xl md:text-[54px] leading-[1.08] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] flex flex-wrap items-baseline justify-center gap-x-2.5`}
                >
                  <span className="overflow-hidden inline-block py-0.5">
                    <motion.span
                      className="inline-block font-normal not-italic"
                      initial={{ y: 24, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{
                        y: -14,
                        opacity: 0,
                        transition: { duration: 0.2, delay: 0.05 },
                      }}
                      transition={{
                        duration: 0.38,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {activeProfile.firstName}
                    </motion.span>
                  </span>
                  <span className="overflow-hidden inline-block py-0.5">
                    <motion.span
                      className="inline-block italic font-normal"
                      initial={{ y: 24, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{
                        y: -14,
                        opacity: 0,
                        transition: { duration: 0.18, delay: 0 },
                      }}
                      transition={{
                        duration: 0.42,
                        delay: 0.12,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {activeProfile.lastName}
                    </motion.span>
                  </span>
                </h1>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, delay: 0.16 }}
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
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                  className="mt-6 flex flex-col items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setLoginError(null);
                      setPassword("");
                      setStep("password");
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white/[0.12] hover:bg-white/[0.18] backdrop-blur-md border border-white/30 hover:border-[#D9F94B]/75 px-8 h-11 sm:h-12 text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-white shadow-[0_10px_30px_rgba(0,0,0,0.4)] hover:shadow-[0_0_26px_rgba(217,249,75,0.3)] transition-all duration-300"
                  >
                    <span>Accéder</span>
                  </button>
                  <p className="text-[10px] tracking-[0.18em] uppercase text-white/40">
                    Faites défiler ou cliquez sur un profil ({activeIndex + 1}/{total})
                  </p>
                </motion.div>
              ) : (
                <motion.form
                  key="step-password-card"
                  onSubmit={handleProfLogin}
                  initial={{ opacity: 0, y: 20, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 14, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-5 w-full max-w-sm rounded-[26px] bg-[#0B1221]/80 backdrop-blur-xl border border-white/20 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-3.5 text-left"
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

      {/* Admin Coordination Modal */}
      <AnimatePresence>
        {adminModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="w-full max-w-sm rounded-[28px] bg-[#0B1221]/95 border border-white/15 p-6 shadow-2xl space-y-5"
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="w-full max-w-md rounded-[28px] bg-[#0B1221]/95 border border-white/20 p-6 shadow-2xl space-y-5"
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
