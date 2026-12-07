import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Accès non autorisé." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const sessionId = params.id?.trim();
  if (!sessionId) {
    return NextResponse.json(
      { error: "Identifiant de séance manquant." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const existing = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { module: { select: { professorId: true } } },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Séance introuvable." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (!canAccessModule(admin, existing.module)) {
      return NextResponse.json(
        { error: "Vous ne pouvez supprimer que vos propres séances." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    await prisma.$transaction([
      prisma.attendance.deleteMany({ where: { sessionId } }),
      prisma.session.delete({ where: { id: sessionId } }),
    ]);

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Impossible de supprimer cette séance. Veuillez réessayer." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
