import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateRotatingCode } from "@/lib/totp";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const [activeSession, allStudents] = await Promise.all([
    prisma.session.findFirst({
      where: { isActive: true },
      include: {
        module: true,
        attendances: {
          select: {
            studentId: true,
            identifier: true,
            checkedInAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.student.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        cne: true,
        apogee: true,
        firstName: true,
        lastName: true,
      },
    }),
  ]);

  const checkedInByStudentId = new Map<string, string>();
  const checkedInByIdentifier = new Map<string, string>();

  if (activeSession) {
    for (const att of activeSession.attendances) {
      const ts = att.checkedInAt.toISOString();
      if (att.studentId) {
        checkedInByStudentId.set(att.studentId, ts);
      }
      if (att.identifier) {
        checkedInByIdentifier.set(att.identifier.trim().toUpperCase(), ts);
      }
    }
  }

  let sessionPayload = null;
  if (activeSession) {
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
      code,
      qrPayload: `${activeSession.id}:${code}`,
      startedAt: activeSession.createdAt.toISOString(),
    };
  }

  const students = allStudents.map((s) => {
    const upperCne = s.cne.trim().toUpperCase();
    const upperApogee = s.apogee ? s.apogee.trim().toUpperCase() : null;
    const checkedInAt =
      checkedInByStudentId.get(s.id) ??
      checkedInByIdentifier.get(upperCne) ??
      (upperApogee ? checkedInByIdentifier.get(upperApogee) : undefined) ??
      null;

    return {
      cne: upperCne,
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
