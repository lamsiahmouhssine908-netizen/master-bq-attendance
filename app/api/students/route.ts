import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const StudentSchema = z.object({
  cne: z.string().trim().min(4).max(25),
  apogee: z.string().trim().optional().nullable(),
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  phone: z.string().trim().optional().nullable(),
  institution: z.string().trim().optional().nullable(),
});

export async function GET() {
  const students = await prisma.student.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  return NextResponse.json(students);
}

export async function POST(req: Request) {
  const parsed = StudentSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données étudiant invalides." }, { status: 400 });
  }

  try {
    const d = parsed.data;
    const created = await prisma.student.create({
      data: {
        cne: d.cne.toUpperCase(),
        apogee: d.apogee ? d.apogee.toUpperCase() : null,
        firstName: d.firstName,
        lastName: d.lastName.toUpperCase(),
        email: d.email || null,
        phone: d.phone || null,
        institution: d.institution || null,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Ce CNE ou Code Apogée existe déjà." }, { status: 409 });
  }
}
