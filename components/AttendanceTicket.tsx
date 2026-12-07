"use client";

import { useMemo, useRef, useState, type ReactElement } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircle2,
  Download,
  Share2,
  QrCode,
  X,
  Loader2,
  Check,
  Sparkles,
} from "lucide-react";
import { StudentAvatar } from "@/components/StudentAvatar";

export interface AttendanceTicketProps {
  cne: string;
  apogee?: string | null;
  promo?: "M1" | "M2" | null;
  firstName: string;
  lastName: string;
  status?: "PRESENT" | "JUSTIFIED";
  checkedInAt: string | Date;
  sessionTitle?: string;
  moduleName?: string;
  method?: string;
  onClose?: () => void;
  isModal?: boolean;
}

function buildBarcodeBars(seed: string): number[] {
  const input = seed || "MASTERBQ2026";
  const bars: number[] = [];
  for (let i = 0; i < 42; i += 1) {
    const ch = input.charCodeAt(i % input.length);
    const val = ((ch * (i + 7) + i * 13) % 4) + 1;
    bars.push(val);
  }
  return bars;
}

export function AttendanceTicket({
  cne,
  apogee,
  promo,
  firstName,
  lastName,
  status = "PRESENT",
  checkedInAt,
  sessionTitle,
  moduleName,
  method,
  onClose,
  isModal = false,
}: AttendanceTicketProps) {
  const ticketRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  const normalizedCne = cne.trim().toUpperCase();
  const parsedDate = useMemo(() => new Date(checkedInAt), [checkedInAt]);

  const dateLabel = useMemo(() => {
    if (Number.isNaN(parsedDate.getTime())) return "—";
    return parsedDate.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, [parsedDate]);

  const timeLabel = useMemo(() => {
    if (Number.isNaN(parsedDate.getTime())) return "—";
    return parsedDate.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }, [parsedDate]);

  const barcodeBars = useMemo(
    () => buildBarcodeBars(`${normalizedCne}-${timeLabel}`),
    [normalizedCne, timeLabel]
  );

  const qrPayload = useMemo(
    () =>
      JSON.stringify({
        cne: normalizedCne,
        name: `${firstName} ${lastName}`.trim(),
        status,
        checkedInAt: parsedDate.toISOString(),
        session: sessionTitle || "Master B&Q",
      }),
    [normalizedCne, firstName, lastName, status, parsedDate, sessionTitle]
  );

  async function handleDownloadPng() {
    if (!ticketRef.current || downloading) return;
    setDownloading(true);
    try {
      // Dynamic import ensures SSR safety (never evaluates window during next build)
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(ticketRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#1245D6",
      });
      const link = document.createElement("a");
      link.download = `Pass_Presence_${normalizedCne}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      if (typeof window !== "undefined") {
        window.print();
      }
    } finally {
      setDownloading(false);
    }
  }

  async function handleShare() {
    const shareText = `Pass de Présence — ${firstName} ${lastName.toUpperCase()} (${normalizedCne}) • ${
      status === "JUSTIFIED" ? "Justifié" : "Présent"
    } le ${dateLabel} à ${timeLabel}`;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: `Pass de Présence — ${normalizedCne}`,
          text: shareText,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setSharedFeedback(true);
        setTimeout(() => setSharedFeedback(false), 2000);
      }
    } catch {
      // User cancelled share sheet
    }
  }

  const cardBody = (
    <div className="w-full max-w-[390px] mx-auto space-y-4">
      {/* Capture Wrapper with Cobalt Backdrop */}
      <div
        ref={ticketRef}
        className="rounded-[32px] p-4 bg-gradient-to-b from-[#1652F0] via-[#1245D6] to-[#0B2C94] shadow-2xl"
      >
        {/* Top Pass Header */}
        <div className="flex items-center justify-between px-2 pb-3 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D9F94B] text-zinc-950 text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" strokeWidth={2.2} />
              Pass Vérifié
            </span>
            <span className="text-[11px] font-medium text-blue-100 truncate">
              Master B&amp;Q{promo ? ` • ${promo === "M1" ? "M1 (Promo 21)" : "M2 (Promo 20)"}` : " • FSBM"}
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le pass"
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition no-print"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* White Editorial Ticket Card */}
        <div className="relative bg-white text-zinc-950 rounded-[28px] overflow-visible shadow-xl">
          {/* Upper Section: Portrait + Identity */}
          <div className="px-6 pt-6 pb-5 flex flex-col items-center text-center">
            <StudentAvatar
              cne={normalizedCne}
              apogee={apogee}
              firstName={firstName}
              lastName={lastName}
              size="ticket"
              shape="rounded"
              className="ring-4 ring-[#1245D6]/15 shadow-lg"
            />

            <div className="mt-4 space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-zinc-950 leading-tight">
                {firstName}{" "}
                <span className="uppercase">{lastName}</span>
              </h2>
              {(moduleName || sessionTitle) && (
                <p className="text-xs font-medium text-zinc-500">
                  {moduleName ? `${moduleName}` : ""}
                  {moduleName && sessionTitle ? " • " : ""}
                  {sessionTitle || ""}
                </p>
              )}
            </div>

            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9F94B] text-zinc-950 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.4} />
              <span>{status === "JUSTIFIED" ? "Absence Justifiée" : "Present"}</span>
            </div>
          </div>

          {/* Perforated Divider 1 with Cobalt Side Notches */}
          <div className="relative flex items-center my-1">
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-[#1245D6] -ml-3.5 shrink-0"
            />
            <div className="flex-1 border-t-2 border-dashed border-zinc-200 mx-2" />
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-[#1245D6] -mr-3.5 shrink-0"
            />
          </div>

          {/* Middle Section: 2x2 Editorial Metadata Grid */}
          <div className="px-6 py-4 grid grid-cols-2 gap-x-4 gap-y-3.5 text-left">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                CNE
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-zinc-950">
                {normalizedCne}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Status
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#1245D6]">
                {status === "JUSTIFIED" ? "Justifié" : "Present"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Date
              </p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-900">
                {dateLabel}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Time
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900">
                {timeLabel}
              </p>
            </div>
          </div>

          {/* Perforated Divider 2 with Cobalt Side Notches */}
          <div className="relative flex items-center my-1">
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-[#0F39BA] -ml-3.5 shrink-0"
            />
            <div className="flex-1 border-t-2 border-dashed border-zinc-200 mx-2" />
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-[#0F39BA] -mr-3.5 shrink-0"
            />
          </div>

          {/* Bottom Section: Vector Barcode */}
          <div className="px-6 pt-3 pb-5 flex flex-col items-center">
            <svg
              viewBox="0 0 260 44"
              className="w-full h-11 text-zinc-950"
              role="img"
              aria-label={`Code-barres ${normalizedCne}`}
            >
              {barcodeBars.reduce<{ x: number; els: ReactElement[] }>(
                (acc, width, idx) => {
                  const barW = width === 1 ? 1.8 : width === 2 ? 3.2 : width === 3 ? 4.4 : 2.4;
                  const gap = idx % 3 === 0 ? 3.2 : 2.1;
                  if (acc.x + barW <= 258) {
                    acc.els.push(
                      <rect
                        key={idx}
                        x={acc.x}
                        y={2}
                        width={barW}
                        height={idx % 7 === 0 ? 40 : 34}
                        rx={0.6}
                        fill="currentColor"
                      />
                    );
                  }
                  acc.x += barW + gap;
                  return acc;
                },
                { x: 4, els: [] }
              ).els}
            </svg>
            <p className="mt-1.5 font-mono text-[11px] tracking-[0.22em] text-zinc-500">
              {normalizedCne}
              {method ? ` • ${method === "QR_SCAN" ? "QR" : method === "PROF_OVERRIDE" ? "PROF" : "CODE"}` : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="grid grid-cols-3 gap-2.5 no-print">
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={downloading}
          className="flex items-center justify-center gap-1.5 h-12 rounded-full bg-[#D9F94B] hover:bg-[#cef23a] text-zinc-950 font-bold text-xs shadow-md transition disabled:opacity-60"
        >
          {downloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" strokeWidth={2.2} />
          )}
          <span>PNG</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-1.5 h-12 rounded-full bg-white hover:bg-zinc-50 text-zinc-950 font-semibold text-xs border border-zinc-200 shadow-sm transition"
        >
          {sharedFeedback ? (
            <>
              <Check className="w-4 h-4 text-emerald-600" strokeWidth={2.2} />
              <span>Copié</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4 text-[#1245D6]" strokeWidth={2} />
              <span>Partager</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          className="flex items-center justify-center gap-1.5 h-12 rounded-full bg-white hover:bg-zinc-50 text-zinc-950 font-semibold text-xs border border-zinc-200 shadow-sm transition"
        >
          <QrCode className="w-4 h-4 text-[#1245D6]" strokeWidth={2} />
          <span>QR Code</span>
        </button>
      </div>

      {/* QR Code Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 no-print"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white text-zinc-950 rounded-[28px] p-6 max-w-xs w-full text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1245D6]">
                QR Code de Présence
              </span>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition"
                aria-label="Fermer le QR Code"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4F6FA] inline-flex items-center justify-center">
              <QRCodeSVG value={qrPayload} size={200} level="M" includeMargin />
            </div>

            <div>
              <p className="font-bold text-sm text-zinc-950">
                {firstName} <span className="uppercase">{lastName}</span>
              </p>
              <p className="font-mono text-xs text-zinc-500 mt-0.5">
                {normalizedCne} • {dateLabel} {timeLabel}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-zinc-950/75 backdrop-blur-md p-4 overflow-y-auto"
        onClick={onClose}
      >
        <div className="w-full max-w-[400px] my-auto" onClick={(e) => e.stopPropagation()}>
          {cardBody}
        </div>
      </div>
    );
  }

  return cardBody;
}
