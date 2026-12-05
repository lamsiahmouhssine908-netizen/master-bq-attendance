import { prisma } from "@/lib/prisma";

export async function checkRateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 60_000
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);

  const count = await prisma.rateLimitLog.count({
    where: { key, createdAt: { gte: since } },
  });

  if (count >= maxRequests) return false;

  await prisma.rateLimitLog.create({ data: { key } });

  if (Math.random() < 0.05) {
    prisma.rateLimitLog
      .deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 3_600_000) } } })
      .catch(() => {});
  }

  return true;
}
