import { NextResponse } from "next/server";
import { PromoLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { isCoordinator } from "@/lib/access";
import { normalizePromo } from "@/lib/promo";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const promoParam = searchParams.get("promo");
  const promoFilter =
    promoParam === "M1" || promoParam === "M2"
      ? (promoParam as PromoLevel)
      : undefined;

  const modules = await prisma.module.findMany({
    where: {
      ...(isCoordinator(admin) ? {} : { professorId: admin.sub }),
      ...(promoFilter ? { promo: promoFilter } : {}),
    },
    orderBy: [{ promo: "asc" }, { code: "asc" }, { createdAt: "desc" }],
    include: {
      professor: { select: { id: true, name: true, email: true } },
      _count: { select: { sessions: true } },
    },
  });

  return NextResponse.json(modules);
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!isCoordinator(admin)) {
    return NextResponse.json(
      { error: "Seul le coordinateur (ADMIN) peut ajouter un module." },
      { status: 403 }
    );
  }

  const { name, code, semester, promo, professorId } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json(
      { error: "Le nom du module est requis." },
      { status: 400 }
    );
  }

  const normalizedPromo = normalizePromo(promo, "M2") as PromoLevel;

  const created = await prisma.module.create({
    data: {
      name: name.trim(),
      code: code?.trim() || null,
      semester: semester?.trim() || (normalizedPromo === "M1" ? "S1" : "S3"),
      promo: normalizedPromo,
      professorId: professorId?.trim() || null,
    },
    include: {
      professor: { select: { id: true, name: true, email: true } },
      _count: { select: { sessions: true } },
    },
  });

  return NextResponse.json(created, { status: 201 });
}
