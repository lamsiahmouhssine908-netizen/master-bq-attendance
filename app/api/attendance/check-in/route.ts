import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyRotatingCode } from "@/lib/totp";
import { checkRateLimit } from "@/lib/rate-limit";

const CheckInSchema = z.object({
  identifier: z.string().trim().min(4).max(25),
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(60),
  code: z.string().trim().length(6),
  method: z.enum(["QR_SCAN", "MANUAL_CODE"]).default("QR_SCAN"),
  sessionId: z.string().optional(),
  deviceFingerprint: z.string().min(8),
  screenResolution: z.string().max(30).optional(),
});

export async function POST(req: Request) {
  try {
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const allowed = await checkRateLimit(`checkin:${ipAddress}`, 10, 60_000);
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives. Veuillez patienter 1 minute." },
        { status: 429 }
      );
    }

    const parsed = CheckInSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Veuillez vérifier votre CNE/Apogée, Nom, Prénom et le code (6 chiffres)." },
        { status: 400 }
      );
    }

    const {
      firstName,
      lastName,
      code,
      method,
      sessionId,
      deviceFingerprint,
      screenResolution,
    } = parsed.data;
    const rawId = parsed.data.identifier.toUpperCase();

    const activeSessions = sessionId
      ? await prisma.session.findMany({ where: { id: sessionId, isActive: true } })
      : await prisma.session.findMany({ where: { isActive: true } });

    const matchedSession = activeSessions.find((s) =>
      verifyRotatingCode(s.secretKey, code, s.rotationSeconds)
    );

    if (!matchedSession) {
      return NextResponse.json(
        { error: "Code invalide ou expiré. Scannez ou saisissez le nouveau code affiché." },
        { status: 401 }
      );
    }

    const cookieStore = cookies();
    let deviceCookieId = cookieStore.get("__att_dev")?.value;
    if (deviceCookieId) {
      const existingByCookie = await prisma.attendance.findFirst({
        where: { sessionId: matchedSession.id, deviceCookieId },
      });
      if (existingByCookie) {
        return NextResponse.json(
          { error: "Cet appareil a déjà enregistré une présence pour cette séance." },
          { status: 403 }
        );
      }
    } else {
      deviceCookieId = crypto.randomUUID();
    }

    const [config, officialStudent] = await Promise.all([
      prisma.appConfig.findUnique({ where: { id: "default" } }),
      prisma.student.findFirst({
        where: { OR: [{ cne: rawId }, { apogee: rawId }] },
      }),
    ]);

    if (config?.strictRoster && !officialStudent) {
      return NextResponse.json(
        { error: "CNE / Code Apogée introuvable dans la liste officielle du Master B&Q." },
        { status: 403 }
      );
    }

    const canonicalIdentifier = officialStudent ? officialStudent.cne : rawId;

    const recentSameDevice = await prisma.attendance.findFirst({
      where: {
        sessionId: matchedSession.id,
        ipAddress,
        userAgent,
        ...(screenResolution ? { screenResolution } : {}),
        checkedInAt: { gte: new Date(Date.now() - 20_000) },
      },
    });

    const suspicious = Boolean(recentSameDevice);
    const flagReason = suspicious
      ? "2 enregistrements en < 20s depuis la même IP et configuration appareil"
      : null;

    const attendance = await prisma.attendance.create({
      data: {
        sessionId: matchedSession.id,
        studentId: officialStudent?.id ?? null,
        identifier: canonicalIdentifier,
        firstName: officialStudent?.firstName ?? firstName,
        lastName: officialStudent?.lastName ?? lastName.toUpperCase(),
        status: "PRESENT",
        method,
        deviceFingerprint,
        deviceCookieId,
        ipAddress,
        userAgent,
        screenResolution: screenResolution || null,
        suspicious,
        flagReason,
      },
    });

    const res = NextResponse.json({
      success: true,
      message: "Présence enregistrée avec succès !",
      studentName: `${attendance.firstName} ${attendance.lastName}`,
      identifier: attendance.identifier,
      checkedInAt: attendance.checkedInAt,
    });

    res.cookies.set("__att_dev", deviceCookieId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = (error.meta?.target as string[]) || [];
      if (target.includes("deviceFingerprint")) {
        return NextResponse.json(
          { error: "Anti-Triche : cet appareil a déjà validé une présence pour cette séance (même en navigation privée)." },
          { status: 403 }
        );
      }
      if (target.includes("identifier")) {
        return NextResponse.json(
          { error: "Vous êtes déjà enregistré(e) pour cette séance." },
          { status: 409 }
        );
      }
    }
    return NextResponse.json({ error: "Erreur technique, veuillez réessayer." }, { status: 500 });
  }
}
