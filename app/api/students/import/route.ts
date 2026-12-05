import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const { students } = await req.json();
  if (!Array.isArray(students) || students.length === 0) {
    return NextResponse.json({ error: "Liste vide" }, { status: 400 });
  }

  let count = 0;
  for (const s of students) {
    const cne = String(s.cne || s.apogee || "").trim().toUpperCase();
    const apogee = s.apogee && s.cne ? String(s.apogee).trim().toUpperCase() : undefined;
    const firstName = String(s.firstName || "").trim();
    const lastName = String(s.lastName || "").trim().toUpperCase();
    if (!cne || !firstName || !lastName) continue;

    await prisma.student.upsert({
      where: { cne },
      update: {
        firstName,
        lastName,
        ...(apogee ? { apogee } : {}),
        ...(s.email ? { email: String(s.email).trim() } : {}),
        ...(s.phone ? { phone: String(s.phone).trim() } : {}),
        ...(s.institution ? { institution: String(s.institution).trim() } : {}),
      },
      create: {
        cne,
        apogee: apogee || null,
        firstName,
        lastName,
        email: s.email ? String(s.email).trim() : null,
        phone: s.phone ? String(s.phone).trim() : null,
        institution: s.institution ? String(s.institution).trim() : null,
      },
    });
    count++;
  }

  return NextResponse.json({ imported: count });
}
