"use client";

import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import {
  Camera,
  FileText,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
  Loader2,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { useAppConfig } from "@/hooks/useAppConfig";
import { StudentAvatar } from "@/components/StudentAvatar";
import { AttendanceTicket } from "@/components/AttendanceTicket";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";

const SCANNER_CONTAINER_ID = "mbq-html5-qr-reader";

interface ParsedQrResult {
  cne?: string;
  code?: string;
  sessionId?: string;
}

type Html5QrcodeLike = {
  stop: () => Promise<void>;
  getState?: () => number;
  isScanning?: boolean;
};

async function safeStopScanner(instance: Html5QrcodeLike | null): Promise<void> {
  if (!instance) return;
  try {
    const state =
      typeof instance.getState === "function" ? instance.getState() : undefined;
    // Html5QrcodeScannerState: 2 = SCANNING, 3 = PAUSED
    const shouldStop =
      typeof state === "number"
        ? state === 2 || state === 3
        : Boolean(instance.isScanning);
    if (shouldStop) {
      await instance.stop();
    }
  } catch {
    // Safely ignore stop errors if scanner already stopped or unmounted
  }
}

function parseQrPayload(raw: unknown): ParsedQrResult {
  if (typeof raw !== "string") return {};
  const trimmed = raw.trim();
  if (!trimmed) return {};

  // 1. JSON payload: {"cne":"...","code":"...","sessionId":"..."}
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      if (obj && typeof obj === "object") {
        const rawCne =
          typeof obj.cne === "string"
            ? obj.cne
            : typeof obj.identifier === "string"
            ? obj.identifier
            : undefined;
        const rawCode =
          typeof obj.code === "string"
            ? obj.code
            : typeof obj.code === "number"
            ? String(obj.code)
            : undefined;
        const rawSessionId =
          typeof obj.sessionId === "string"
            ? obj.sessionId
            : typeof obj.session === "string"
            ? obj.session
            : undefined;
        return {
          cne: rawCne?.trim() ? rawCne.trim().toUpperCase() : undefined,
          code: rawCode?.trim() || undefined,
          sessionId: rawSessionId?.trim() || undefined,
        };
      }
    } catch {
      // fall through
    }
  }

  // 2. URL payload: https://.../?cne=...&code=...&sessionId=...
  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.includes("?cne=") ||
    trimmed.includes("?code=") ||
    trimmed.includes("?session")
  ) {
    try {
      const url = new URL(
        /^https?:\/\//i.test(trimmed)
          ? trimmed
          : `https://local.invalid/${trimmed.replace(/^\/+/, "")}`
      );
      const cne =
        url.searchParams.get("cne") ||
        url.searchParams.get("identifier") ||
        undefined;
      const code = url.searchParams.get("code") || undefined;
      const sessionId =
        url.searchParams.get("sessionId") ||
        url.searchParams.get("session") ||
        undefined;
      if (cne || code || sessionId) {
        return {
          cne: cne?.trim() ? cne.trim().toUpperCase() : undefined,
          code: code?.trim() || undefined,
          sessionId: sessionId?.trim() || undefined,
        };
      }
    } catch {
      // fall through
    }
  }

  // 3. Pipe format: CNE|SESSION (or CNE|SESSION|CODE)
  if (trimmed.includes("|")) {
    const parts = trimmed.split("|").map((p) => p.trim());
    return {
      cne: parts[0] ? parts[0].toUpperCase() : undefined,
      sessionId: parts[1] || undefined,
      code: parts[2] || undefined,
    };
  }

  // 4. Existing projector QR format: SESSION_ID:6_DIGIT_CODE
  if (trimmed.includes(":")) {
    const lastColon = trimmed.lastIndexOf(":");
    const sessionId = trimmed.slice(0, lastColon).trim();
    const code = trimmed.slice(lastColon + 1).trim();
    if (code && /^\d{6}$/.test(code)) {
      return { sessionId: sessionId || undefined, code };
    }
  }

  // 5. Plain 6-digit rotating code vs plain CNE
  if (/^\d{6}$/.test(trimmed)) {
    return { code: trimmed };
  }

  return { cne: trimmed.toUpperCase() };
}

interface QrScannerErrorBoundaryProps {
  onFallbackToForm: () => void;
  children: ReactNode;
}

interface QrScannerErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

class QrScannerErrorBoundary extends Component<
  QrScannerErrorBoundaryProps,
  QrScannerErrorBoundaryState
> {
  constructor(props: QrScannerErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): QrScannerErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error?.message || "Une erreur est survenue avec le scanner QR.",
    };
  }

  componentDidCatch() {
    // Handled gracefully by inline fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-[22px] bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" strokeWidth={2} />
          </div>
          <p className="text-sm font-bold text-zinc-950 dark:text-white">
            Scanner QR indisponible
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {this.state.errorMessage ||
              "Impossible d'utiliser le scanner sur ce navigateur. Utilisez l'onglet Formulaire."}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: null });
              this.props.onFallbackToForm();
            }}
            className="w-full h-12 rounded-full bg-[#D9F94B] text-zinc-950 font-bold text-sm transition hover:bg-[#cef23a]"
          >
            Passer au Formulaire
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

interface CheckinSuccessState {
  cne: string;
  promo?: "M1" | "M2" | null;
  moduleName?: string;
  sessionTitle?: string;
  firstName: string;
  lastName: string;
  checkedInAt: string;
  method: "QR_SCAN" | "MANUAL_CODE";
  message: string;
}

export function CheckinView() {
  const config = useAppConfig();

  const [activeTab, setActiveTab] = useState<"form" | "scanner">("form");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [cne, setCne] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [scannedSessionId, setScannedSessionId] = useState<string | undefined>(
    undefined
  );

  const [verifiedStudent, setVerifiedStudent] = useState(false);
  const [verifiedPromo, setVerifiedPromo] = useState<"M1" | "M2" | null>(null);
  const lastAutoFilledCneRef = useRef<string>("");

  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [fingerprint, setFingerprint] = useState("");
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [scannerReady, setScannerReady] = useState(false);
  const [scanHint, setScanHint] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<CheckinSuccessState | null>(
    null
  );

  const isProcessingScanRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const cneRef = useRef(cne);
  const firstNameRef = useRef(firstName);
  const lastNameRef = useRef(lastName);

  cneRef.current = cne;
  firstNameRef.current = firstName;
  lastNameRef.current = lastName;

  // Initialize browser detection, saved student profile, and FingerprintJS
  useEffect(() => {
    const ua = navigator.userAgent || "";
    if (/WhatsApp|FBAN|FBAV|Instagram|Line/i.test(ua)) {
      setIsInAppBrowser(true);
    }

    try {
      const saved = localStorage.getItem("master_bq_student_profile");
      if (saved) {
        const parsed = JSON.parse(saved) as {
          identifier?: string;
          firstName?: string;
          lastName?: string;
        };
        if (parsed.identifier) {
          const savedCne = parsed.identifier.toUpperCase();
          setCne(savedCne);
          lastAutoFilledCneRef.current = savedCne;
        }
        if (parsed.firstName) setFirstName(parsed.firstName);
        if (parsed.lastName) setLastName(parsed.lastName);
      }
    } catch {
      // Ignore corrupted or restricted localStorage
    }

    FingerprintJS.load()
      .then((fp) => fp.get())
      .then((res) => setFingerprint(res.visitorId))
      .catch(() => {
        const fallback = btoa(
          `${navigator.userAgent}-${screen.width}x${screen.height}-${Intl.DateTimeFormat().resolvedOptions().timeZone}`
        ).slice(0, 32);
        setFingerprint(fallback);
      });
  }, []);

  // One-time auto-fill on exact CNE match without locking user edits
  useEffect(() => {
    const clean = cne.trim().toUpperCase();
    if (clean.length < 4) {
      setVerifiedStudent(false);
      setVerifiedPromo(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/students/lookup?q=${encodeURIComponent(clean)}`
        );
        if (!res.ok) return;
        const student = (await res.json()) as {
          cne: string;
          promo?: "M1" | "M2";
          firstName: string;
          lastName: string;
        } | null;

        if (student) {
          setVerifiedStudent(true);
          setVerifiedPromo(student.promo ?? null);
          if (lastAutoFilledCneRef.current !== clean) {
            setFirstName(student.firstName);
            setLastName(student.lastName);
            lastAutoFilledCneRef.current = clean;
          }
        } else {
          setVerifiedStudent(false);
          setVerifiedPromo(null);
        }
      } catch {
        // Ignore transient lookup failures
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cne]);

  const submitCheckIn = useCallback(
    async (
      codeToSubmit: string,
      method: "QR_SCAN" | "MANUAL_CODE",
      sessionIdOverride?: string,
      cneOverride?: string,
      firstNameOverride?: string,
      lastNameOverride?: string
    ) => {
      const finalCne = (cneOverride ?? cne ?? "").trim().toUpperCase();
      const finalFirst = (firstNameOverride ?? firstName ?? "").trim();
      const finalLast = (lastNameOverride ?? lastName ?? "").trim();
      if (isSubmittingRef.current) return;
      const finalCode = (codeToSubmit ?? "").replace(/\D/g, "");

      if (!finalCne || !finalFirst || !finalLast) {
        setErrorMsg(
          "Veuillez renseigner votre Prénom, Nom et CNE avant de valider."
        );
        return;
      }
      if (finalCode.length !== 6) {
        setErrorMsg(
          "Veuillez saisir ou scanner le code de séance à 6 chiffres."
        );
        return;
      }

      isSubmittingRef.current = true;
      setSubmitting(true);
      setErrorMsg(null);

      try {
        const screenResolution =
          typeof window !== "undefined"
            ? `${screen.width}x${screen.height}`
            : undefined;

        const res = await fetch("/api/attendance/check-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: finalCne,
            firstName: finalFirst,
            lastName: finalLast,
            code: finalCode,
            method,
            sessionId: sessionIdOverride ?? scannedSessionId,
            deviceFingerprint: fingerprint,
            screenResolution,
          }),
        });

        const data = (await res.json()) as {
          message?: string;
          error?: string;
          identifier?: string;
          promo?: "M1" | "M2";
          moduleName?: string;
          sessionTitle?: string;
          studentName?: string;
          checkedInAt?: string;
        };

        if (res.ok) {
          try {
            localStorage.setItem(
              "master_bq_student_profile",
              JSON.stringify({
                identifier: finalCne,
                firstName: finalFirst,
                lastName: finalLast,
              })
            );
          } catch {
            // Ignore storage errors in private browsing mode
          }
          try {
            if (typeof navigator !== "undefined" && "vibrate" in navigator) {
              navigator.vibrate([100, 50, 100]);
            }
          } catch {
            // Ignore vibrate errors
          }
          setSuccessData({
            cne: (data.identifier || finalCne).toUpperCase(),
            promo: data.promo ?? verifiedPromo,
            moduleName: data.moduleName,
            sessionTitle: data.sessionTitle,
            firstName: finalFirst,
            lastName: finalLast,
            checkedInAt: data.checkedInAt || new Date().toISOString(),
            method,
            message: data.message || "Présence enregistrée avec succès !",
          });
        } else {
          setErrorMsg(
            data.error || "Validation refusée. Vérifiez vos informations."
          );
        }
      } catch {
        setErrorMsg("Erreur de connexion au serveur. Veuillez réessayer.");
      } finally {
        isSubmittingRef.current = false;
        setSubmitting(false);
        isProcessingScanRef.current = false;
      }
    },
    [cne, firstName, lastName, fingerprint, scannedSessionId]
  );

  const submitCheckInRef = useRef(submitCheckIn);
  submitCheckInRef.current = submitCheckIn;

  // Dynamically import html5-qrcode inside useEffect for SSR safety
  useEffect(() => {
    if (activeTab !== "scanner" || successData) return;

    let cancelled = false;
    let html5Qr: Html5QrcodeLike | null = null;
    isProcessingScanRef.current = false;
    setScannerError(null);
    setScannerReady(false);

    async function startScanner() {
      try {
        if (
          typeof window === "undefined" ||
          !window.isSecureContext ||
          !navigator.mediaDevices?.getUserMedia
        ) {
          throw new Error(
            "Caméra indisponible sur ce navigateur ou connexion non HTTPS."
          );
        }

        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const containerEl = document.getElementById(SCANNER_CONTAINER_ID);
        if (!containerEl) return;

        const instance = new Html5Qrcode(SCANNER_CONTAINER_ID);
        html5Qr = instance;

        await instance.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          async (decodedText) => {
            if (isProcessingScanRef.current || cancelled) return;
            isProcessingScanRef.current = true;

            try {
              const parsed = parseQrPayload(decodedText);

              // Stop camera cleanly before updating React state or unmounting container
              await safeStopScanner(instance);
              if (cancelled) return;

              const currentCne = (cneRef.current || "").trim();
              const currentFirst = (firstNameRef.current || "").trim();
              const currentLast = (lastNameRef.current || "").trim();

              if (parsed.sessionId) setScannedSessionId(parsed.sessionId);
              if (parsed.cne) setCne(parsed.cne);
              if (parsed.code) setManualCode(parsed.code);

              const effectiveCne = (parsed.cne || currentCne).trim();

              setActiveTab("form");

              if (parsed.code && effectiveCne && currentFirst && currentLast) {
                await submitCheckInRef.current(
                  parsed.code,
                  "QR_SCAN",
                  parsed.sessionId,
                  effectiveCne,
                  currentFirst,
                  currentLast
                );
              } else {
                setScanHint(
                  parsed.code
                    ? `Code QR scanné (${parsed.code}). Complétez vos informations puis validez.`
                    : parsed.cne
                    ? `CNE scanné (${parsed.cne}). Saisissez le code de séance à 6 chiffres.`
                    : "QR scanné. Vérifiez le formulaire pour valider."
                );
                isProcessingScanRef.current = false;
              }
            } catch (err) {
              if (!cancelled) {
                setScannerError(
                  err instanceof Error
                    ? err.message
                    : "Erreur lors de la lecture du QR Code. Utilisez l'onglet Formulaire."
                );
              }
              isProcessingScanRef.current = false;
            }
          },
          () => {
            // Frame without QR code: ignore quietly
          }
        );

        if (cancelled) {
          await safeStopScanner(instance);
          return;
        }

        setScannerReady(true);
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Impossible d'accéder à la caméra. Utilisez l'onglet Formulaire.";
          setScannerError(message);
        }
      }
    }

    startScanner();

    return () => {
      cancelled = true;
      void safeStopScanner(html5Qr);
    };
  }, [activeTab, successData]);

  // Show editorial AttendanceTicket immediately after successful check-in
  if (successData) {
    return (
      <main className="min-h-screen bg-[#F4F6FA] dark:bg-[#09090D] px-4 py-8 flex flex-col items-center justify-center">
        <div className="fixed top-4 right-4 z-20 no-print">
          <ThemeToggle compact />
        </div>

        <AttendanceTicket
          cne={successData.cne}
          promo={successData.promo}
          firstName={successData.firstName}
          lastName={successData.lastName}
          status="PRESENT"
          checkedInAt={successData.checkedInAt}
          moduleName={successData.moduleName || config.masterTitle}
          sessionTitle={successData.sessionTitle}
          method={successData.method}
        />

        <p className="mt-5 text-xs text-zinc-500 dark:text-zinc-400 text-center max-w-xs no-print">
          Votre présence est enregistrée en toute sécurité. Vous pouvez télécharger votre pass PNG ou fermer cette page.
        </p>
      </main>
    );
  }

  const cleanCne = cne.trim().toUpperCase();
  const showAvatarPreview = cleanCne.length >= 4;

  return (
    <main className="min-h-screen bg-[#F4F6FA] dark:bg-[#09090D] pb-12">
      {/* Cobalt Blue Editorial Gradient Header */}
      <header className="relative bg-gradient-to-b from-[#1652F0] via-[#1245D6] to-[#0B2C94] text-white rounded-b-[32px] px-5 pt-6 pb-16 shadow-xl overflow-hidden">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Image
                src="/logos/master-bq-white.png"
                alt="Master B&Q"
                width={38}
                height={36}
                className="h-9 w-auto object-contain"
                priority
              />
              <Image
                src="/logos/fsbm-white.png"
                alt="FSBM"
                width={64}
                height={32}
                className="h-7 w-auto object-contain opacity-90"
                priority
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9F94B] text-zinc-950 text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-950 animate-pulse" />
                Live
              </span>
              <ThemeToggle compact />
            </div>
          </div>

          <div className="mt-5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Feuille de Présence
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
              {config.masterTitle}
            </p>
          </div>
        </div>
      </header>

      {/* Overlapping Editorial White Card */}
      <div className="max-w-md mx-auto px-4 -mt-10 relative z-10 space-y-4">
        <div className="bg-white dark:bg-[#111118] rounded-[28px] p-5 sm:p-6 shadow-xl border border-zinc-200/70 dark:border-white/[0.08] space-y-5">
          {isInAppBrowser && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-2xl p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ExternalLink className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" strokeWidth={1.8} />
              <span>
                Ouvert depuis WhatsApp/réseau social. Pour la caméra QR, ouvrez ce lien dans{" "}
                <strong>Chrome</strong> ou <strong>Safari</strong>, ou utilisez l&apos;onglet{" "}
                <strong>Formulaire</strong>.
              </span>
            </div>
          )}

          {/* 2-Tab Pill Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200/70 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("form");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 h-11 rounded-full text-xs sm:text-sm font-bold transition ${
                activeTab === "form"
                  ? "bg-[#1245D6] text-white shadow-md"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              <FileText className="w-4 h-4" strokeWidth={2} />
              Formulaire
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("scanner");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 h-11 rounded-full text-xs sm:text-sm font-bold transition ${
                activeTab === "scanner"
                  ? "bg-[#1245D6] text-white shadow-md"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              <Camera className="w-4 h-4" strokeWidth={2} />
              Scanner QR
            </button>
          </div>

          {scanHint && (
            <div className="flex items-start gap-2 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 text-[#1245D6] dark:text-blue-300 px-3.5 py-2.5 rounded-2xl text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
              <span>{scanHint}</span>
            </div>
          )}

          {activeTab === "form" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCheckIn(manualCode, "MANUAL_CODE");
              }}
              className="space-y-4"
            >
              {/* Live Compact Avatar Preview when CNE >= 4 chars */}
              {showAvatarPreview && (
                <div className="flex items-center gap-3 p-3 rounded-[22px] bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200/80 dark:border-white/[0.08]">
                  <StudentAvatar
                    cne={cleanCne}
                    firstName={firstName}
                    lastName={lastName}
                    size="md"
                    shape="circle"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                      {firstName || lastName
                        ? `${firstName} ${lastName.toUpperCase()}`.trim()
                        : "Aperçu Étudiant"}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-xs font-semibold text-[#1245D6] dark:text-blue-400">
                        {cleanCne}
                      </span>
                      {verifiedStudent && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D9F94B] text-zinc-950 text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" strokeWidth={2.2} />
                          {verifiedPromo ? (verifiedPromo === "M1" ? "M1 • Promo 21" : "M2 • Promo 20") : "Promo B&Q"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* CNE Input */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  CNE (ou Apogée)
                </label>
                <input
                  type="text"
                  placeholder="Ex: R130137208"
                  value={cne}
                  onChange={(e) => setCne(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] rounded-2xl font-mono text-sm font-semibold uppercase text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-[#1245D6] focus:ring-2 focus:ring-[#1245D6]/20 outline-none transition"
                  required
                />
              </div>

              {/* Separate Prénom & Nom Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Prénom
                  </label>
                  <input
                    type="text"
                    placeholder="Prénom"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3.5 py-3 bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] rounded-2xl text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-[#1245D6] focus:ring-2 focus:ring-[#1245D6]/20 outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Nom
                  </label>
                  <input
                    type="text"
                    placeholder="NOM"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3.5 py-3 bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] rounded-2xl text-sm uppercase text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-[#1245D6] focus:ring-2 focus:ring-[#1245D6]/20 outline-none transition"
                    required
                  />
                </div>
              </div>

              {/* 6-digit Rotating Session Code */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#1245D6]" strokeWidth={2} />
                  Code de séance (6 chiffres)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="• • • • • •"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-4 py-3.5 text-center text-2xl font-bold tracking-[0.28em] font-mono bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] text-zinc-950 dark:text-white rounded-2xl focus:border-[#1245D6] focus:ring-2 focus:ring-[#1245D6]/20 outline-none transition"
                  required
                />
              </div>

              {/* Full-Width Lime Pill CTA */}
              <button
                type="submit"
                disabled={submitting || !fingerprint || manualCode.length < 6}
                className="w-full h-14 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] active:scale-[0.99] text-zinc-950 font-bold text-sm sm:text-base shadow-lg shadow-[#D9F94B]/30 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Validation en cours...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" strokeWidth={2.3} />
                    <span>Valider ma présence</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Scanner QR Tab wrapped in Error Boundary */
            <QrScannerErrorBoundary
              onFallbackToForm={() => {
                setScannerError(null);
                setActiveTab("form");
              }}
            >
              <div className="space-y-4">
                {scannerError ? (
                  <div className="rounded-[22px] bg-[#F4F6FA] dark:bg-[#171722] border border-zinc-200 dark:border-white/[0.08] p-5 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                      <AlertCircle className="w-6 h-6" strokeWidth={2} />
                    </div>
                    <p className="text-sm font-bold text-zinc-950 dark:text-white">
                      Caméra indisponible
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {scannerError}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("form")}
                      className="w-full h-12 rounded-full bg-[#D9F94B] text-zinc-950 font-bold text-sm transition hover:bg-[#cef23a]"
                    >
                      Passer au Formulaire
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative overflow-hidden rounded-[22px] bg-zinc-950 border border-zinc-200 dark:border-white/[0.1] min-h-[260px] flex items-center justify-center">
                      <div id={SCANNER_CONTAINER_ID} className="w-full" />
                      {!scannerReady && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80 text-xs bg-zinc-950/80">
                          <RefreshCw className="w-5 h-5 animate-spin text-[#D9F94B]" />
                          <span>Initialisation de la caméra...</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-center text-zinc-500 dark:text-zinc-400">
                      Placez le QR Code affiché au projecteur (ou votre badge CNE) dans le cadre.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("form")}
                      className="w-full h-11 rounded-full bg-[#F4F6FA] dark:bg-[#171722] text-zinc-700 dark:text-zinc-200 font-semibold text-xs border border-zinc-200 dark:border-white/[0.08] transition hover:bg-zinc-100"
                    >
                      Saisir le code manuellement
                    </button>
                  </div>
                )}
              </div>
            </QrScannerErrorBoundary>
          )}

          {/* Clear Inline Error Banner */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300 p-3.5 rounded-2xl text-xs sm:text-sm font-medium">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={2} />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
        <PwaInstallPrompt />
      </div>
    </main>
  );
}
