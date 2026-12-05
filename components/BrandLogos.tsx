"use client";

import Image from "next/image";

interface BrandLogosProps {
  title?: string;
  subtitle?: string;
  /** "auto" adapte selon le thème (blanc en dark, noir en light). "dark" force blanc, "light" force noir. */
  forceMode?: "auto" | "dark" | "light";
  compact?: boolean;
}

export function BrandLogos({
  title = "Master Biotechnologie & Qualité (B&Q)",
  subtitle = "20ème Promotion 2025-2026 • FSBM — Université Hassan II de Casablanca",
  forceMode = "auto",
  compact = false,
}: BrandLogosProps) {
  const fsbmWidth = compact ? 86 : 122;
  const fsbmHeight = compact ? 46 : 65;
  const bqWidth = compact ? 46 : 62;
  const bqHeight = compact ? 43 : 58;

  const isForceDark = forceMode === "dark";
  const isForceLight = forceMode === "light";

  return (
    <div className="flex items-center justify-between gap-3 w-full">
      {/* Logo FSBM — Noir sur fond clair, Blanc sur fond sombre */}
      <div className="flex items-center justify-center shrink-0">
        {isForceDark ? (
          <Image
            src="/logos/fsbm-white.png"
            alt="FSBM — Université Hassan II de Casablanca"
            width={fsbmWidth}
            height={fsbmHeight}
            className="object-contain h-auto"
            priority
          />
        ) : isForceLight ? (
          <Image
            src="/logos/fsbm-black.png"
            alt="FSBM — Université Hassan II de Casablanca"
            width={fsbmWidth}
            height={fsbmHeight}
            className="object-contain h-auto"
            priority
          />
        ) : (
          <>
            <Image
              src="/logos/fsbm-black.png"
              alt="FSBM — Université Hassan II de Casablanca"
              width={fsbmWidth}
              height={fsbmHeight}
              className="object-contain h-auto block dark:hidden"
              priority
            />
            <Image
              src="/logos/fsbm-white.png"
              alt="FSBM — Université Hassan II de Casablanca"
              width={fsbmWidth}
              height={fsbmHeight}
              className="object-contain h-auto hidden dark:block"
              priority
            />
          </>
        )}
      </div>

      {/* Titre central */}
      <div className="text-center flex-1 min-w-0">
        <h1
          className={`font-semibold tracking-tight truncate ${
            compact ? "text-sm md:text-base" : "text-base md:text-xl"
          } ${
            isForceDark
              ? "text-white"
              : isForceLight
              ? "text-[#09090D]"
              : "text-[#09090D] dark:text-white"
          }`}
        >
          {title}
        </h1>
        <p
          className={`truncate ${compact ? "text-[11px]" : "text-xs md:text-sm"} ${
            isForceDark
              ? "text-zinc-400"
              : isForceLight
              ? "text-slate-500"
              : "text-slate-500 dark:text-zinc-400"
          }`}
        >
          {subtitle}
        </p>
      </div>

      {/* Logo Master B&Q — Noir sur fond clair, Blanc sur fond sombre */}
      <div className="flex items-center justify-center shrink-0">
        {isForceDark ? (
          <Image
            src="/logos/master-bq-white.png"
            alt="Master Biotechnologie & Qualité (B&Q)"
            width={bqWidth}
            height={bqHeight}
            className="object-contain h-auto"
            priority
          />
        ) : isForceLight ? (
          <Image
            src="/logos/master-bq-black.png"
            alt="Master Biotechnologie & Qualité (B&Q)"
            width={bqWidth}
            height={bqHeight}
            className="object-contain h-auto"
            priority
          />
        ) : (
          <>
            <Image
              src="/logos/master-bq-black.png"
              alt="Master Biotechnologie & Qualité (B&Q)"
              width={bqWidth}
              height={bqHeight}
              className="object-contain h-auto block dark:hidden"
              priority
            />
            <Image
              src="/logos/master-bq-white.png"
              alt="Master Biotechnologie & Qualité (B&Q)"
              width={bqWidth}
              height={bqHeight}
              className="object-contain h-auto hidden dark:block"
              priority
            />
          </>
        )}
      </div>
    </div>
  );
}
