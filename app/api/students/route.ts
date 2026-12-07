import { NextResponse } from "next/server";
import { z } from "zod";
import { PromoLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { getAllowedPromosForAdmin, isCoordinator } from "@/lib/access";

export const dynamic = "force-dynamic";

const StudentSchema = z.object({
  cne: z.string().trim().min(4).max(25),
  apogee: z.string().trim().optional().nullable(),
  promo: z.enum(["M1", "M2"]).default("M2"),
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  phone: z.string().trim().optional().nullable(),
  institution: z.string().trim().optional().nullable(),
});

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const promoParam = searchParams.get("promo");
  const allowedPromos = await getAllowedPromosForAdmin(admin);

  let promosToQuery = allowedPromos;
  if (promoParam === "M1" || promoParam === "M2") {
    promosToQuery = allowedPromos.includes(promoParam) ? [promoParam] : [];
  }

  if (promosToQuery.length === 0) {
    return NextResponse.json([]);
  }

  const students = await prisma.student.findMany({
    where: { promo: { in: promosToQuery as PromoLevel[] } },
    orderBy: [{ promo: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
  });

  return NextResponse.json(students);
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!isCoordinator(admin)) {
    return NextResponse.json(
      { error: "Seul le coordinateur (ADMIN) peut ajouter un étudiant." },
      { status: 403 }
    );
  }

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
        promo: d.promo as PromoLevel,
        firstName: d.firstName,
        lastName: d.lastName.toUpperCase(),
        email: d.email || null,
        phone: d.phone || null,
        institution: d.institution || null,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Ce CNE ou Code Apogée existe déjà." },
      { status: 409 }
    );
  }
}
