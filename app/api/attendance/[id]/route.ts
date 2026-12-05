import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { status, note, suspicious } = await req.json();

  const updated = await prisma.attendance.update({
    where: { id: params.id },
    data: {
      ...(status ? { status } : {}),
      ...(note !== undefined ? { note: note || null } : {}),
      ...(suspicious !== undefined
        ? { suspicious: Boolean(suspicious), flagReason: suspicious ? undefined : null }
        : {}),
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  await prisma.attendance.delete({ where: { id: params.id } });
  return NextResponse.json({ deleted: true });
}
