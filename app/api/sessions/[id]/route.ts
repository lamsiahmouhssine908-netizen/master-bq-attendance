import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule } from "@/lib/access";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const session = await prisma.session.findUnique({
    where: { id: params.id },
    include: {
      module: {
        include: {
          professor: { select: { id: true, name: true, email: true } },
        },
      },
      attendances: { orderBy: { checkedInAt: "asc" } },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Séance introuvable" }, { status: 404 });
  }

  if (!canAccessModule(admin, session.module)) {
    return NextResponse.json(
      { error: "Accès refusé à cette séance." },
      { status: 403 }
    );
  }

  const [promoStudents, config] = await Promise.all([
    prisma.student.findMany({
      where: { promo: session.module.promo },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.appConfig.findUnique({ where: { id: "default" } }),
  ]);

  const recordedIdentifiers = new Set(session.attendances.map((a) => a.identifier));
  const absents = promoStudents.filter(
    (s) =>
      !recordedIdentifiers.has(s.cne) &&
      !(s.apogee && recordedIdentifiers.has(s.apogee))
  );

  return NextResponse.json({
    ...session,
    absents,
    allStudents: promoStudents,
    totalRoster: promoStudents.length,
    masterTitle:
      config?.masterTitle || "Master Biotechnologie & Qualité (B&Q) — FSBM Casablanca",
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const existing = await prisma.session.findUnique({
    where: { id: params.id },
    include: { module: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Séance introuvable" }, { status: 404 });
  }
  if (!canAccessModule(admin, existing.module)) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { isActive } = await req.json();
  const updated = await prisma.session.update({
    where: { id: params.id },
    data: { isActive: Boolean(isActive) },
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const existing = await prisma.session.findUnique({
    where: { id: params.id },
    include: { module: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Séance introuvable" }, { status: 404 });
  }
  if (!canAccessModule(admin, existing.module)) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  await prisma.session.delete({ where: { id: params.id } });
  return NextResponse.json({ deleted: true });
}
