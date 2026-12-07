import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { canAccessModule } from "@/lib/access";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const moduleData = await prisma.module.findUnique({
    where: { id: params.id },
    include: {
      professor: { select: { id: true, name: true, email: true } },
      sessions: {
        orderBy: { date: "asc" },
        include: { attendances: true },
      },
    },
  });

  if (!moduleData) {
    return NextResponse.json({ error: "Module introuvable" }, { status: 404 });
  }

  if (!canAccessModule(admin, moduleData)) {
    return NextResponse.json(
      { error: "Vous n'avez pas accès à ce module." },
      { status: 403 }
    );
  }

  const [promoStudents, config] = await Promise.all([
    prisma.student.findMany({
      where: { promo: moduleData.promo },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.appConfig.findUnique({ where: { id: "default" } }),
  ]);

  const maxAbsences = config?.maxAbsences ?? 3;
  const totalSessions = moduleData.sessions.length;

  const matrix = promoStudents.map((student) => {
    let presentCount = 0;
    let justifiedCount = 0;
    const sessions: Record<string, "P" | "J" | "A"> = {};

    for (const session of moduleData.sessions) {
      const rec = session.attendances.find(
        (a) =>
          a.identifier === student.cne ||
          (student.apogee && a.identifier === student.apogee)
      );
      if (!rec) {
        sessions[session.id] = "A";
      } else if (rec.status === "JUSTIFIED") {
        sessions[session.id] = "J";
        justifiedCount++;
      } else {
        sessions[session.id] = "P";
        presentCount++;
      }
    }

    const unjustifiedAbsences = totalSessions - presentCount - justifiedCount;
    const rate =
      totalSessions > 0
        ? Math.round(((presentCount + justifiedCount) / totalSessions) * 100)
        : 100;

    return {
      studentId: student.id,
      cne: student.cne,
      apogee: student.apogee || "",
      promo: student.promo,
      lastName: student.lastName,
      firstName: student.firstName,
      institution: student.institution || "—",
      sessions,
      presentCount,
      justifiedCount,
      unjustifiedAbsences,
      attendanceRate: rate,
      atRisk: unjustifiedAbsences >= maxAbsences,
    };
  });

  return NextResponse.json({
    module: {
      id: moduleData.id,
      name: moduleData.name,
      code: moduleData.code,
      semester: moduleData.semester,
      promo: moduleData.promo,
      professor: moduleData.professor,
    },
    sessionsList: moduleData.sessions.map((s) => ({
      id: s.id,
      title: s.title,
      date: s.date,
    })),
    totalSessions,
    maxAbsences,
    matrix,
  });
}
