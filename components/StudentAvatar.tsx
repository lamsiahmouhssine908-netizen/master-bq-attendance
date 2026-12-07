"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

export type StudentAvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "ticket";

interface StudentAvatarProps {
  cne?: string | null;
  apogee?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size?: StudentAvatarSize;
  shape?: "circle" | "rounded";
  className?: string;
}

const SIZE_CLASSES: Record<StudentAvatarSize, string> = {
  xs: "w-8 h-8 text-[11px]",
  sm: "w-10 h-10 text-xs",
  md: "w-12 h-12 text-sm",
  lg: "w-16 h-16 text-base",
  xl: "w-24 h-24 text-xl",
  ticket: "w-36 h-36 text-3xl",
};

const GRADIENT_PALETTES = [
  "from-[#1652F0] to-[#0B2C94]",
  "from-[#2563EB] to-[#1E3A8A]",
  "from-[#4F46E5] to-[#1D4ED8]",
  "from-[#0284C7] to-[#1E40AF]",
  "from-[#1D4ED8] to-[#0F172A]",
];

function computeInitials(firstName?: string | null, lastName?: string | null, cne?: string): string {
  const f = (firstName || "").trim();
  const l = (lastName || "").trim();
  if (f && l) return `${f[0]}${l[0]}`.toUpperCase();
  if (f) return f.slice(0, 2).toUpperCase();
  if (l) return l.slice(0, 2).toUpperCase();
  if (cne) return cne.slice(0, 2).toUpperCase();
  return "BQ";
}

function pickPalette(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GRADIENT_PALETTES[hash % GRADIENT_PALETTES.length];
}

export function StudentAvatar({
  cne,
  apogee,
  firstName,
  lastName,
  size = "md",
  shape = "circle",
  className = "",
}: StudentAvatarProps) {
  const normalizedCne = (cne || "").trim().toUpperCase();
  const normalizedApogee = (apogee || "").trim().toUpperCase();

  const candidates = [normalizedCne, normalizedApogee].filter(
    (v, idx, arr) => v.length >= 4 && arr.indexOf(v) === idx
  );
  const candidateKey = candidates.join("|");

  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidateKey]);

  const shapeClass =
    shape === "rounded"
      ? size === "ticket"
        ? "rounded-2xl"
        : "rounded-xl"
      : "rounded-full";

  const sizeClass = SIZE_CLASSES[size];
  const initials = computeInitials(firstName, lastName, normalizedCne || normalizedApogee);
  const gradient = pickPalette(normalizedCne || normalizedApogee || `${firstName || ""}${lastName || ""}` || "BQ");
  const fullName = `${firstName || ""} ${lastName || ""}`.trim() || normalizedCne || "Étudiant";

  const activeKey = candidates[candidateIdx];

  return (
    <div
      className={`relative shrink-0 overflow-hidden select-none bg-gradient-to-br ${gradient} text-white font-bold flex items-center justify-center ring-2 ring-white/80 dark:ring-white/15 shadow-sm ${sizeClass} ${shapeClass} ${className}`}
      aria-label={fullName}
    >
      {activeKey ? (
        <img
          src={`/avatars/${encodeURIComponent(activeKey)}.jpg`}
          alt={fullName}
          onError={() => setCandidateIdx((i) => i + 1)}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span className="tracking-tight">{initials}</span>
      )}
    </div>
  );
}
