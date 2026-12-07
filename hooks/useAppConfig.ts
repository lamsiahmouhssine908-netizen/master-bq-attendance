"use client";

import { useEffect, useState } from "react";

export interface PublicAppConfig {
  masterTitle: string;
  masterLogoUrl: string;
  facultyLogoUrl: string;
  strictRoster: boolean;
  maxAbsences: number;
}

const DEFAULT_CONFIG: PublicAppConfig = {
  masterTitle: "Master Biotechnologie & Qualité (B&Q) — FSBM Casablanca",
  masterLogoUrl: "/logos/master-bq.png",
  facultyLogoUrl: "/logos/fsbm.png",
  strictRoster: true,
  maxAbsences: 3,
};

export function useAppConfig() {
  const [config, setConfig] = useState<PublicAppConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    let active = true;

    async function fetchConfig() {
      try {
        const res = await fetch("/api/config", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.masterTitle) {
          setConfig({
            masterTitle: data.masterTitle,
            masterLogoUrl: data.masterLogoUrl || DEFAULT_CONFIG.masterLogoUrl,
            facultyLogoUrl: data.facultyLogoUrl || DEFAULT_CONFIG.facultyLogoUrl,
            strictRoster: Boolean(data.strictRoster),
            maxAbsences: Number(data.maxAbsences) || 3,
          });
        }
      } catch {
        // garde les valeurs par défaut en cas d'erreur réseau
      }
    }

    fetchConfig();

    const handleUpdate = () => fetchConfig();
    window.addEventListener("app-config-updated", handleUpdate);
    return () => {
      active = false;
      window.removeEventListener("app-config-updated", handleUpdate);
    };
  }, []);

  return config;
}
