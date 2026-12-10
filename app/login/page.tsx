import { Cormorant_Garamond } from "next/font/google";
import { prisma } from "@/lib/prisma";
import professorsManifest from "@/lib/professors-manifest.json";
import OrbitalLoginView, {
  type PublicProfProfile,
} from "@/components/OrbitalLoginView";

export const dynamic = "force-dynamic";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

interface ManifestItem {
  order: number;
  slug: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
}

async function getPublicProfiles(): Promise<PublicProfProfile[]> {
  const manifest = [...(professorsManifest as ManifestItem[])].sort(
    (a, b) => a.order - b.order
  );
  try {
    const profs = await prisma.admin.findMany({
      where: { role: "PROF" },
      select: {
        id: true,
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

    return manifest.map((item) => {
      const dbProf = byEmail.get(item.email.toLowerCase().trim());
      return {
        id: dbProf?.id || item.slug,
        firstName: item.firstName,
        lastName: item.lastName,
        displayName: item.displayName,
        email: dbProf?.email || item.email,
        avatarSlug: dbProf?.avatarSlug || item.slug,
        modules: (dbProf?.modules || [])
          .filter((m) => Boolean(m.code))
          .map((m) => ({
            code: m.code as string,
            promo: m.promo,
          })),
      };
    });
  } catch {
    return manifest.map((item) => ({
      id: item.slug,
      firstName: item.firstName,
      lastName: item.lastName,
      displayName: item.displayName,
      email: item.email,
      avatarSlug: item.slug,
      modules: [],
    }));
  }
}

export default async function LoginPage() {
  const profiles = await getPublicProfiles();
  return (
    <OrbitalLoginView
      initialProfiles={profiles}
      serifClassName={cormorant.className}
    />
  );
}
