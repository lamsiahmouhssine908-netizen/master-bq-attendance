import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRotatingCode } from "@/lib/totp";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const [session, totalRoster, config] = await Promise.all([
    prisma.session.findUnique({
      where: { id: params.id },
      include: {
        module: true,
        attendances: {
          orderBy: { checkedInAt: "desc" },
          take: 5,
          select: { id: true, firstName: true, lastName: true, checkedInAt: true },
        },
        _count: { select: { attendances: true } },
      },
    }),
    prisma.student.count(),
    prisma.appConfig.findUnique({ where: { id: "default" } }),
  ]);

  if (!session || !session.isActive) {
    return NextResponse.json(
      { error: "Séance introuvable ou clôturée." },
      { status: 404 }
    );
  }

  const { code, remainingSeconds } = generateRotatingCode(
    session.secretKey,
    session.rotationSeconds
  );

  return NextResponse.json(
    {
      sessionId: session.id,
      masterTitle: config?.masterTitle || "Master Biotechnologie & Qualité (B&Q) — Promo 20",
      moduleName: session.module.name,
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
