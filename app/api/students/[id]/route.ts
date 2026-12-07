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
    const updated = await prisma.student.update({
      where: { id: params.id },
      data: {
        ...(body.cne ? { cne: String(body.cne).trim().toUpperCase() } : {}),
        ...(body.apogee !== undefined
          ? { apogee: body.apogee ? String(body.apogee).trim().toUpperCase() : null }
          : {}),
        ...(body.promo ? { promo: normalizePromo(body.promo) as PromoLevel } : {}),
        ...(body.firstName ? { firstName: String(body.firstName).trim() } : {}),
        ...(body.lastName ? { lastName: String(body.lastName).trim().toUpperCase() } : {}),
        ...(body.email !== undefined ? { email: body.email || null } : {}),
        ...(body.phone !== undefined ? { phone: body.phone || null } : {}),
        ...(body.institution !== undefined ? { institution: body.institution || null } : {}),
      },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour (CNE/Apogée déjà utilisé)." },
      { status: 409 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!isCoordinator(admin)) {
    return NextResponse.json(
      { error: "Action réservée au coordinateur (ADMIN)." },
      { status: 403 }
    );
  }

  await prisma.student.delete({ where: { id: params.id } });
  return NextResponse.json({ deleted: true });
}
