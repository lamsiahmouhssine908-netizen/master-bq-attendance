import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyRotatingCode } from "@/lib/totp";
import { checkRateLimit } from "@/lib/rate-limit";

const CheckInSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(4)
    .max(25)
    .transform((v) => v.toUpperCase()),
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(60),
  code: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => /^\d{6}$/.test(v), "Code à 6 chiffres requis"),
  method: z.enum(["QR_SCAN", "MANUAL_CODE"]).default("QR_SCAN"),
  sessionId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  deviceFingerprint: z.string().trim().min(8),
  screenResolution: z.string().max(30).optional(),
});

export async function POST(req: Request) {
  try {
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const ipAllowed = await checkRateLimit(`checkin:ip:${ipAddress}`, 80, 60_000);
    if (!ipAllowed) {
      return NextResponse.json(
        { error: "Trop de tentatives depuis ce réseau. Veuillez patienter quelques secondes." },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Requête invalide. Veuillez vérifier vos informations." },
        { status: 400 }
      );
    }

    const parsed = CheckInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Veuillez vérifier votre CNE/Apogée, Nom, Prénom et le code de séance (6 chiffres).",
        },
        { status: 400 }
      );
    }

    const {
      identifier: rawId,
      firstName,
      lastName,
      code,
      method,
      sessionId,
      deviceFingerprint,
      screenResolution,
    } = parsed.data;

    const deviceAllowed = await checkRateLimit(
      `checkin:dev:${deviceFingerprint}`,
      10,
      60_000
    );
    if (!deviceAllowed) {
      return NextResponse.json(
        { error: "Trop de tentatives sur cet appareil. Veuillez patienter 1 minute." },
        { status: 429 }
      );
    }

    const activeSessions = sessionId
      ? await prisma.session.findMany({
          where: { id: sessionId, isActive: true },
          include: { module: true },
        })
      : await prisma.session.findMany({
          where: { isActive: true },
          include: { module: true },
        });

    const matchedSession = activeSessions.find((s) =>
      verifyRotatingCode(s.secretKey, code, s.rotationSeconds)
    );

    if (!matchedSession) {
      return NextResponse.json(
        {
          error:
            "Code invalide ou expiré. Scannez ou saisissez le nouveau code affiché.",
        },
        { status: 401 }
      );
    }

    const [config, officialStudent] = await Promise.all([
      prisma.appConfig.findUnique({ where: { id: "default" } }),
      prisma.student.findFirst({
        where: { OR: [{ cne: rawId }, { apogee: rawId }] },
      }),
    ]);

    if (config?.strictRoster && !officialStudent) {
      return NextResponse.json(
        {
          error:
            "CNE / Code Apogée introuvable dans la liste officielle du Master B&Q.",
        },
        { status: 403 }
      );
    }

    // Strict promo alignment guard (M1 cannot check into M2 session and vice-versa)
    if (
      config?.strictRoster &&
      officialStudent &&
      officialStudent.promo !== matchedSession.module.promo
    ) {
      const studentPromoLabel =
        officialStudent.promo === "M1" ? "M1 (Promo 21)" : "M2 (Promo 20)";
      const sessionPromoLabel =
        matchedSession.module.promo === "M1" ? "M1 (Promo 21)" : "M2 (Promo 20)";
      return NextResponse.json(
        {
          error: `Vous êtes inscrit(e) en ${studentPromoLabel}, mais cette séance concerne la promotion ${sessionPromoLabel}.`,
        },
        { status: 403 }
      );
    }

    const canonicalIdentifier = (
      officialStudent ? officialStudent.cne : rawId
    )
      .trim()
      .toUpperCase();

    const cookieStore = cookies();
    let deviceCookieId = cookieStore.get("__att_dev")?.value;
    if (deviceCookieId) {
      const existingByCookie = await prisma.attendance.findFirst({
        where: { sessionId: matchedSession.id, deviceCookieId },
      });
      if (existingByCookie) {
        if (existingByCookie.identifier.toUpperCase() === canonicalIdentifier) {
          return NextResponse.json({
            success: true,
            alreadyCheckedIn: true,
            message: "Présence déjà enregistrée !",
            studentName: `${existingByCookie.firstName} ${existingByCookie.lastName}`,
            identifier: existingByCookie.identifier,
            promo: officialStudent?.promo ?? matchedSession.module.promo,
            moduleName: matchedSession.module.name,
            sessionTitle: matchedSession.title,
            checkedInAt: existingByCookie.checkedInAt,
          });
        }
        return NextResponse.json(
          { error: "Cet appareil a déjà enregistré une présence pour cette séance." },
          { status: 403 }
        );
      }
    } else {
      deviceCookieId = crypto.randomUUID();
    }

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

    try {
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
        promo: officialStudent?.promo ?? matchedSession.module.promo,
        moduleName: matchedSession.module.name,
        sessionTitle: matchedSession.title,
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
    } catch (createError) {
      if (
        createError instanceof Prisma.PrismaClientKnownRequestError &&
        createError.code === "P2002"
      ) {
        const rawTarget = createError.meta?.target;
        const targetStr = Array.isArray(rawTarget)
          ? rawTarget.join(",")
          : String(rawTarget || "");

        const existingStudentAttendance = await prisma.attendance.findFirst({
          where: {
            sessionId: matchedSession.id,
            identifier: canonicalIdentifier,
          },
        });

        if (existingStudentAttendance) {
          return NextResponse.json({
            success: true,
            alreadyCheckedIn: true,
            message: "Présence déjà enregistrée !",
            studentName: `${existingStudentAttendance.firstName} ${existingStudentAttendance.lastName}`,
            identifier: existingStudentAttendance.identifier,
            promo: officialStudent?.promo ?? matchedSession.module.promo,
            moduleName: matchedSession.module.name,
            sessionTitle: matchedSession.title,
            checkedInAt: existingStudentAttendance.checkedInAt,
          });
        }

        if (targetStr.includes("deviceFingerprint")) {
          return NextResponse.json(
            {
              error:
                "Anti-Triche : cet appareil a déjà validé une présence pour cette séance (même en navigation privée).",
            },
            { status: 403 }
          );
        }

        return NextResponse.json(
          { error: "Vous êtes déjà enregistré(e) pour cette séance." },
          { status: 409 }
        );
      }
      throw createError;
    }
  } catch {
    return NextResponse.json(
      { error: "Erreur technique, veuillez réessayer." },
      { status: 500 }
    );
  }
}
