import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const [sessions, totalRoster] = await Promise.all([
    prisma.session.findMany({
      orderBy: { date: "desc" },
      include: {
        module: true,
        _count: { select: { attendances: true } },
      },
    }),
    prisma.student.count(),
  ]);
  return NextResponse.json({ sessions, totalRoster });
}

export async function POST(req: Request) {
  const { moduleId, title, date, rotationSeconds = 15 } = await req.json();

  if (!moduleId || !title?.trim()) {
    return NextResponse.json(
      { error: "Veuillez choisir un module et saisir un titre de séance." },
      { status: 400 }
    );
  }

  const session = await prisma.session.create({
    data: {
      moduleId,
      title: title.trim(),
      date: date ? new Date(date) : new Date(),
      rotationSeconds: Number(rotationSeconds) || 15,
      secretKey: crypto.randomBytes(32).toString("hex"),
      isActive: true,
    },
    include: { module: true },
  });

  return NextResponse.json(session, { status: 201 });
}
