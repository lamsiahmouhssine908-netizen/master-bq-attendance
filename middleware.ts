import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

function getSecret(): Uint8Array | null {
  const raw = process.env.JWT_SECRET;
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      return null;
    }
    return new TextEncoder().encode("dev-only-local-secret-do-not-use-in-prod-2026");
  }
  return new TextEncoder().encode(raw);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname === "/api/attendance/check-in" ||
    pathname === "/api/students/lookup" ||
    (pathname === "/api/config" && req.method === "GET")
  ) {
    return NextResponse.next();
  }

  const secret = getSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "Configuration serveur incomplète : JWT_SECRET manquant." },
      { status: 500 }
    );
  }

  const token = req.cookies.get("master_auth_token")?.value;
  let isAuthenticated = false;

  if (token) {
    try {
      await jwtVerify(token, secret);
      isAuthenticated = true;
    } catch {
      isAuthenticated = false;
    }
  }

  if (!isAuthenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/admins/:path*",
    "/api/modules/:path*",
    "/api/sessions/:path*",
    "/api/students/:path*",
    "/api/attendance/:path*",
    "/api/config",
  ],
};
