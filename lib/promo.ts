export type PromoLevel = "M1" | "M2";

export const PROMO_LABELS: Record<PromoLevel, string> = {
  M1: "M1 — Promo 21",
  M2: "M2 — Promo 20",
};

export const PROMO_SHORT: Record<PromoLevel, string> = {
  M1: "M1 • Promo 21",
  M2: "M2 • Promo 20",
};

export function normalizePromo(value: unknown, fallback: PromoLevel = "M2"): PromoLevel {
  const s = String(value || "").trim().toUpperCase();
  if (s === "M1" || s === "PROMO 21" || s === "21") return "M1";
  if (s === "M2" || s === "PROMO 20" || s === "20") return "M2";
  return fallback;
}
