import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const [moduleData, allStudents, config] = await Promise.all([
    prisma.module.findUnique({
      where: { id: params.id },
      include: {
        sessions: {
          orderBy: { date: "asc" },
          include: { attendances: true },
        },
      },
    }),
    prisma.student.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
    prisma.appConfig.findUnique({ where: { id: "default" } }),
  ]);

  if (!moduleData) {
    return NextResponse.json({ error: "Module introuvable" }, { status: 404 });
  }

  const maxAbsences = config?.maxAbsences ?? 3;
  const totalSessions = moduleData.sessions.length;

  const matrix = allStudents.map((student) => {
    let presentCount = 0;
    let justifiedCount = 0;
    const sessions: Record<string, "P" | "J" | "A"> = {};

    for (const session of moduleData.sessions) {
      const rec = session.attendances.find(
        (a) => a.identifier === student.cne || (student.apogee && a.identifier === student.apogee)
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
    module: { id: moduleData.id, name: moduleData.name, code: moduleData.code },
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
