import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const CreateAdminSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "PROF"]).default("PROF"),
});

export async function GET() {
  const current = await getCurrentAdmin();
  if (!current) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Only Coordinator (ADMIN) sees the full list of professor accounts
  if (current.role !== "ADMIN") {
    return NextResponse.json({ current, admins: [] });
  }

  const admins = await prisma.admin.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { modules: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ current, admins });
}

export async function POST(req: Request) {
  const current = await getCurrentAdmin();
  if (current?.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Seul le coordinateur (ADMIN) peut ajouter un compte." },
      { status: 403 }
    );
  }

  const parsed = CreateAdminSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Données invalides (mot de passe : 8 caractères minimum)." },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await prisma.admin.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        passwordHash,
        role: parsed.data.role,
      },
      select: { id: true, name: true, email: true, role: true },
    });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Cet e-mail existe déjà." }, { status: 409 });
  }
}
export async function PATCH(req: Request) {
  const current = await getCurrentAdmin();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { currentPassword, newPassword } = await req.json();
  const nextPwd = String(newPassword || "");
  if (nextPwd.length < 8) {
    return NextResponse.json(
      { error: "Le nouveau mot de passe doit contenir au moins 8 caractères." },
      { status: 400 }
    );
  }

  const admin = await prisma.admin.findUnique({ where: { id: current.sub } });
  if (
    !admin ||
    !(await bcrypt.compare(String(currentPassword || ""), admin.passwordHash))
  ) {
    return NextResponse.json(
      { error: "Mot de passe actuel incorrect." },
      { status: 400 }
    );
  }

  if (await bcrypt.compare(nextPwd, admin.passwordHash)) {
    return NextResponse.json(
      { error: "Veuillez choisir un mot de passe différent du mot de passe actuel." },
      { status: 400 }
    );
  }

  await prisma.admin.update({
    where: { id: admin.id },
    data: {
      passwordHash: await bcrypt.hash(nextPwd, 12),
      mustChangePassword: false,
    },
  });

  return NextResponse.json({ success: true, mustChangePassword: false });
}
