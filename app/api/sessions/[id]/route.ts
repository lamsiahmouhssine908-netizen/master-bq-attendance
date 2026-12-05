import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const [session, allStudents, config] = await Promise.all([
    prisma.session.findUnique({
      where: { id: params.id },
      include: {
        module: true,
        attendances: { orderBy: { checkedInAt: "asc" } },
      },
    }),
    prisma.student.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
    prisma.appConfig.findUnique({ where: { id: "default" } }),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Séance introuvable" }, { status: 404 });
  }

  const recordedIdentifiers = new Set(session.attendances.map((a) => a.identifier));
  const absents = allStudents.filter(
    (s) => !recordedIdentifiers.has(s.cne) && !(s.apogee && recordedIdentifiers.has(s.apogee))
  );

  return NextResponse.json({
    ...session,
    absents,
    allStudents,
    totalRoster: allStudents.length,
    masterTitle: config?.masterTitle || "Master Biotechnologie & Qualité (B&Q) — Promo 20",
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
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
  await prisma.session.delete({ where: { id: params.id } });
  return NextResponse.json({ deleted: true });
}
