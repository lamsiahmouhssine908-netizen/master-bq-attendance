import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const manifestPath = path.join(process.cwd(), "lib", "professors-manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));

  const adminRes = await prisma.admin.updateMany({
    where: { role: "ADMIN" },
    data: { mustChangePassword: false },
  });

  let profUpdated = 0;
  for (const prof of manifest) {
    const res = await prisma.admin.updateMany({
      where: { email: prof.email.toLowerCase().trim(), role: "PROF" },
      data: {
        name: prof.displayName,
        avatarSlug: prof.slug,
      },
    });
    profUpdated += res.count;
  }

  console.log(`[sync-professor-profiles] ADMIN synced: ${adminRes.count}, PROF synced: ${profUpdated}`);
}

main()
  .catch((err) => {
    console.error("[sync-professor-profiles] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
