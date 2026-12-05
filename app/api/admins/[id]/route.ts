import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";

// Réinitialisation du mot de passe d'un enseignant par l'ADMIN
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const current = await getCurrentAdmin();
  if (current?.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Action réservée au coordinateur (ADMIN)." },
      { status: 403 }
    );
  }

  const { newPassword } = await req.json();
  if (!newPassword || String(newPassword).trim().length < 8) {
    return NextResponse.json(
      { error: "Le nouveau mot de passe doit contenir au moins 8 caractères." },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await bcrypt.hash(String(newPassword), 12);
    await prisma.admin.update({
      where: { id: params.id },
      data: { passwordHash },
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }
}

// Suppression d'un compte enseignant par l'ADMIN (impossible de se supprimer soi-même)
export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const current = await getCurrentAdmin();
  if (current?.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Action réservée au coordinateur (ADMIN)." },
      { status: 403 }
    );
  }

  if (params.id === current.sub) {
    return NextResponse.json(
      { error: "Vous ne pouvez pas supprimer votre propre compte." },
      { status: 400 }
    );
  }

  try {
    await prisma.admin.delete({ where: { id: params.id } });
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }
}
