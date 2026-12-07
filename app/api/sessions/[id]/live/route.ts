import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule } from "@/lib/access";
import { generateRotatingCode } from "@/lib/totp";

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
        include: { professor: { select: { id: true, name: true } } },
      },
      attendances: {
        orderBy: { checkedInAt: "desc" },
        take: 5,
        select: { id: true, firstName: true, lastName: true, checkedInAt: true },
      },
      _count: { select: { attendances: true } },
    },
  });

  if (!session || !session.isActive) {
    return NextResponse.json(
      { error: "Séance introuvable ou clôturée." },
      { status: 404 }
    );
  }

  if (!canAccessModule(admin, session.module)) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const [totalRoster, config] = await Promise.all([
    prisma.student.count({ where: { promo: session.module.promo } }),
    prisma.appConfig.findUnique({ where: { id: "default" } }),
  ]);

  const { code, remainingSeconds } = generateRotatingCode(
    session.secretKey,
    session.rotationSeconds
  );

  return NextResponse.json(
    {
      sessionId: session.id,
      masterTitle:
        config?.masterTitle || "Master Biotechnologie & Qualité (B&Q) — FSBM Casablanca",
      moduleName: session.module.name,
      promo: session.module.promo,
      professorName: session.module.professor?.name || null,
      sessionTitle: session.title,
      code,
      qrPayload: `${session.id}:${code}`,
      remainingSeconds,
      rotationSeconds: session.rotationSeconds,
      totalPresent: session._count.attendances,
      totalRoster,
      recentCheckIns: session.attendances,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
