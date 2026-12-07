import { NextResponse } from "next/server";
import { PromoLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { isCoordinator } from "@/lib/access";
import { normalizePromo } from "@/lib/promo";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!isCoordinator(admin)) {
    return NextResponse.json(
      { error: "Action réservée au coordinateur (ADMIN)." },
      { status: 403 }
    );
  }

  const body = await req.json();
  try {
    const updated = await prisma.module.update({
      where: { id: params.id },
      data: {
        ...(body.name ? { name: String(body.name).trim() } : {}),
        ...(body.code !== undefined ? { code: body.code ? String(body.code).trim() : null } : {}),
        ...(body.semester !== undefined ? { semester: body.semester ? String(body.semester).trim() : null } : {}),
        ...(body.promo ? { promo: normalizePromo(body.promo) as PromoLevel } : {}),
        ...(body.professorId !== undefined
          ? { professorId: body.professorId ? String(body.professorId).trim() : null }
          : {}),
      },
      include: {
        professor: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Module introuvable." }, { status: 404 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!isCoordinator(admin)) {
    return NextResponse.json(
      { error: "Seul le coordinateur (ADMIN) peut supprimer un module." },
      { status: 403 }
    );
  }

  await prisma.module.delete({ where: { id: params.id } });
  return NextResponse.json({ deleted: true });
}
