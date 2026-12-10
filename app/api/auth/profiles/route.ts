import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import professorsManifest from "@/lib/professors-manifest.json";

export const dynamic = "force-dynamic";

interface ManifestItem {
  order: number;
  slug: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
}

export async function GET() {
  try {
    const manifest = [...(professorsManifest as ManifestItem[])].sort(
      (a, b) => a.order - b.order
    );

    const profs = await prisma.admin.findMany({
      where: { role: "PROF" },
      select: {
        id: true,
        name: true,
        email: true,
        avatarSlug: true,
        modules: {
          select: { code: true, promo: true },
          orderBy: { code: "asc" },
        },
      },
    });

    const byEmail = new Map(
      profs.map((p) => [p.email.toLowerCase().trim(), p])
    );

    const ordered = manifest
      .map((item) => {
        const dbProf = byEmail.get(item.email.toLowerCase().trim());
        if (!dbProf) return null;
        return {
          id: dbProf.id,
          firstName: item.firstName,
          lastName: item.lastName,
          displayName: item.displayName,
          email: dbProf.email,
          avatarSlug: dbProf.avatarSlug || item.slug,
          modules: dbProf.modules
            .filter((m) => Boolean(m.code))
            .map((m) => ({
              code: m.code as string,
              promo: m.promo,
            })),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return NextResponse.json(ordered, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json(
      { error: "Impossible de charger les profils." },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
