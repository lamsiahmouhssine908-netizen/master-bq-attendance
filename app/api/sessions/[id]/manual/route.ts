import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { identifier, firstName, lastName, status = "PRESENT", note } = await req.json();
  const cleanId = String(identifier || "").trim().toUpperCase();

  if (!cleanId) {
    return NextResponse.json({ error: "CNE ou Code Apogée requis." }, { status: 400 });
  }

  const student = await prisma.student.findFirst({
    where: { OR: [{ cne: cleanId }, { apogee: cleanId }] },
  });

  const canonicalId = student ? student.cne : cleanId;
  const finalFirst = student?.firstName ?? String(firstName || "").trim();
  const finalLast = student?.lastName ?? String(lastName || "").trim().toUpperCase();

  if (!finalFirst || !finalLast) {
    return NextResponse.json({ error: "Nom et Prénom requis." }, { status: 400 });
  }

  const record = await prisma.attendance.upsert({
    where: { sessionId_identifier: { sessionId: params.id, identifier: canonicalId } },
    update: {
      status: status === "JUSTIFIED" ? "JUSTIFIED" : "PRESENT",
      note: note?.trim() || null,
      suspicious: false,
      flagReason: null,
    },
    create: {
      sessionId: params.id,
      studentId: student?.id ?? null,
      identifier: canonicalId,
      firstName: finalFirst,
      lastName: finalLast,
      status: status === "JUSTIFIED" ? "JUSTIFIED" : "PRESENT",
      method: "PROF_OVERRIDE",
      note: note?.trim() || null,
      deviceFingerprint: `manual-${crypto.randomUUID()}`,
    },
  });

  return NextResponse.json(record, { status: 201 });
}
