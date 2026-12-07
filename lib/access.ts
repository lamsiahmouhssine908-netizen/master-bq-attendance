import type { AuthPayload } from "@/lib/auth";
import type { PromoLevel } from "@/lib/promo";
import { prisma } from "@/lib/prisma";

export function isCoordinator(admin: AuthPayload | null | undefined): boolean {
  return admin?.role === "ADMIN";
}

export function canAccessModule(
  admin: AuthPayload | null | undefined,
  mod: { professorId?: string | null } | null | undefined
): boolean {
  if (!admin || !mod) return false;
  if (admin.role === "ADMIN") return true;
  return mod.professorId === admin.sub;
}

export async function getAllowedPromosForAdmin(
  admin: AuthPayload
): Promise<PromoLevel[]> {
  if (admin.role === "ADMIN") return ["M1", "M2"];
  const mods = await prisma.module.findMany({
    where: { professorId: admin.sub },
    select: { promo: true },
    distinct: ["promo"],
  });
  return mods.map((m) => m.promo as PromoLevel);
}
