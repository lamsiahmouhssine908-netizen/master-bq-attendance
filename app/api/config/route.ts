import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { isCoordinator } from "@/lib/access";

export const dynamic = "force-dynamic";

const ConfigSchema = z.object({
  masterTitle: z.string().trim().min(3).max(120).optional(),
  masterLogoUrl: z.string().trim().min(1).optional(),
  facultyLogoUrl: z.string().trim().min(1).optional(),
  strictRoster: z.boolean().optional(),
  maxAbsences: z.number().int().min(1).max(20).optional(),
});

export async function GET() {
  const config = await prisma.appConfig.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
  return NextResponse.json(config);
}

export async function PATCH(req: Request) {
  const admin = await getCurrentAdmin();
  if (!isCoordinator(admin)) {
    return NextResponse.json(
      { error: "Seul le coordinateur (ADMIN) peut modifier la configuration globale." },
      { status: 403 }
    );
  }

  const parsed = ConfigSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  }

  const updated = await prisma.appConfig.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: { id: "default", ...parsed.data },
  });
  return NextResponse.json(updated);
}
