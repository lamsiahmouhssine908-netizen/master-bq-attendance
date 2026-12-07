import { NextResponse } from "next/server";
import crypto from "crypto";
import { PromoLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule, isCoordinator } from "@/lib/access";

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

  const [sessions, countM1, countM2] = await Promise.all([
    prisma.session.findMany({
      where: {
        module: {
          ...(isCoordinator(admin) ? {} : { professorId: admin.sub }),
          ...(promoFilter ? { promo: promoFilter } : {}),
        },
      },
      orderBy: { date: "desc" },
      include: {
        module: {
          include: {
            professor: { select: { id: true, name: true, email: true } },
          },
        },
        _count: { select: { attendances: true } },
      },
    }),
    prisma.student.count({ where: { promo: PromoLevel.M1 } }),
    prisma.student.count({ where: { promo: PromoLevel.M2 } }),
  ]);

  const rosterCounts = {
    M1: countM1,
    M2: countM2,
    total: countM1 + countM2,
  };

  return NextResponse.json({
    sessions,
    totalRoster:
      promoFilter === "M1"
        ? countM1
        : promoFilter === "M2"
        ? countM2
        : rosterCounts.total,
    rosterCounts,
    currentUser: {
      id: admin.sub,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  });
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const { moduleId, title, date, rotationSeconds = 15 } = await req.json();

  if (!moduleId || !title?.trim()) {
    return NextResponse.json(
      { error: "Veuillez choisir un module et saisir un titre de séance." },
      { status: 400 }
    );
  }

  const mod = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!mod) {
    return NextResponse.json({ error: "Module introuvable." }, { status: 404 });
  }
  if (!canAccessModule(admin, mod)) {
    return NextResponse.json(
      { error: "Vous ne pouvez créer une séance que pour vos propres modules." },
      { status: 403 }
    );
  }

  const session = await prisma.session.create({
    data: {
      moduleId,
      title: title.trim(),
      date: date ? new Date(date) : new Date(),
      rotationSeconds: Number(rotationSeconds) || 15,
      secretKey: crypto.randomBytes(32).toString("hex"),
      isActive: true,
    },
    include: {
      module: {
        include: { professor: { select: { id: true, name: true, email: true } } },
      },
    },
  });

  return NextResponse.json(session, { status: 201 });
}
