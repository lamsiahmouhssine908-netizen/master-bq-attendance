import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw =
    searchParams.get("q") ||
    searchParams.get("identifier") ||
    searchParams.get("apogee") ||
    searchParams.get("cne");
  const cleanId = raw?.trim().toUpperCase();

  if (!cleanId || cleanId.length < 4) return NextResponse.json(null);

  const student = await prisma.student.findFirst({
    where: { OR: [{ cne: cleanId }, { apogee: cleanId }] },
    select: { cne: true, apogee: true, promo: true, firstName: true, lastName: true },
  });

  return NextResponse.json(student);
}
