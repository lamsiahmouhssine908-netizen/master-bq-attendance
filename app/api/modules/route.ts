import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const modules = await prisma.module.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { sessions: true } } },
  });
  return NextResponse.json(modules);
}

export async function POST(req: Request) {
  const { name, code, semester } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Le nom du module est requis." }, { status: 400 });
  }

  const created = await prisma.module.create({
    data: {
      name: name.trim(),
      code: code?.trim() || null,
      semester: semester?.trim() || null,
    },
  });
  return NextResponse.json(created, { status: 201 });
}
