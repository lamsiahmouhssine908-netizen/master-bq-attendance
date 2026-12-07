import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule, isCoordinator } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { generateRotatingCode } from "@/lib/totp";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const requestedSessionId = searchParams.get("sessionId")?.trim() || null;

  const activeSession = requestedSessionId
    ? await prisma.session.findUnique({
        where: { id: requestedSessionId },
        include: {
          module: {
            include: { professor: { select: { id: true, name: true } } },
          },
          attendances: {
            select: { studentId: true, identifier: true, checkedInAt: true },
          },
        },
      })
    : await prisma.session.findFirst({
        where: {
          isActive: true,
          ...(isCoordinator(admin) ? {} : { module: { professorId: admin.sub } }),
        },
        include: {
          module: {
            include: { professor: { select: { id: true, name: true } } },
          },
          attendances: {
            select: { studentId: true, identifier: true, checkedInAt: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

  if (activeSession && !canAccessModule(admin, activeSession.module)) {
    return NextResponse.json({ error: "Accès refusé à cette séance." }, { status: 403 });
  }

  // Strictly scope student wall to the active session's promo (M1 or M2)
  const promoStudents = activeSession
    ? await prisma.student.findMany({
        where: { promo: activeSession.module.promo },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        select: {
          id: true,
          cne: true,
          apogee: true,
          promo: true,
          firstName: true,
          lastName: true,
        },
      })
    : [];

  const checkedInByStudentId = new Map<string, string>();
  const checkedInByIdentifier = new Map<string, string>();

  if (activeSession) {
    for (const att of activeSession.attendances) {
      const ts = att.checkedInAt.toISOString();
      if (att.studentId) checkedInByStudentId.set(att.studentId, ts);
      if (att.identifier) {
        checkedInByIdentifier.set(att.identifier.trim().toUpperCase(), ts);
      }
    }
  }

  let sessionPayload = null;
  if (activeSession && activeSession.isActive) {
    const { code } = generateRotatingCode(
      activeSession.secretKey,
      activeSession.rotationSeconds
    );
    const title = activeSession.module?.name
      ? `${activeSession.module.name} — ${activeSession.title}`
      : activeSession.title;

    sessionPayload = {
      id: activeSession.id,
      title,
      moduleCode: activeSession.module?.code || null,
      promo: activeSession.module.promo,
      professorName: activeSession.module.professor?.name || null,
      code,
      qrPayload: `${activeSession.id}:${code}`,
      startedAt: activeSession.createdAt.toISOString(),
    };
  }

  const students = promoStudents.map((s) => {
    const upperCne = s.cne.trim().toUpperCase();
    const upperApogee = s.apogee ? s.apogee.trim().toUpperCase() : null;
    const checkedInAt =
      checkedInByStudentId.get(s.id) ??
      checkedInByIdentifier.get(upperCne) ??
      (upperApogee ? checkedInByIdentifier.get(upperApogee) : undefined) ??
      null;

    return {
      cne: upperCne,
      apogee: upperApogee,
      promo: s.promo,
      firstName: s.firstName,
      lastName: s.lastName,
      present: Boolean(checkedInAt),
      checkedInAt,
    };
  });

  return NextResponse.json(
    {
      activeSession: sessionPayload,
      students,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
