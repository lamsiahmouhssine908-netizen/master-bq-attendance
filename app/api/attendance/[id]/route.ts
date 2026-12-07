import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule } from "@/lib/access";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const existing = await prisma.attendance.findUnique({
    where: { id: params.id },
    include: { session: { include: { module: { select: { professorId: true } } } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Présence introuvable" }, { status: 404 });
  }
  if (!canAccessModule(admin, existing.session.module)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { status, note, suspicious } = await req.json();

  const updated = await prisma.attendance.update({
    where: { id: params.id },
    data: {
      ...(status ? { status } : {}),
      ...(note !== undefined ? { note: note || null } : {}),
      ...(suspicious !== undefined
        ? { suspicious: Boolean(suspicious), flagReason: suspicious ? undefined : null }
        : {}),
    },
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

  const existing = await prisma.attendance.findUnique({
    where: { id: params.id },
    include: { session: { include: { module: { select: { professorId: true } } } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Présence introuvable" }, { status: 404 });
  }
  if (!canAccessModule(admin, existing.session.module)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  await prisma.attendance.delete({ where: { id: params.id } });
  return NextResponse.json({ deleted: true });
}
