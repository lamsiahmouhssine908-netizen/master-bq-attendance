import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "master_auth_token";

function getSecret() {
  const raw = process.env.JWT_SECRET;
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "CRITICAL: La variable d'environnement JWT_SECRET est obligatoire en production."
      );
    }
    return new TextEncoder().encode("dev-only-local-secret-do-not-use-in-prod-2026");
  }
  return new TextEncoder().encode(raw);
}

export interface AuthPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
}

export async function signAuthToken(payload: AuthPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecret());
}

export async function verifyAuthToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as AuthPayload;
  } catch {
    return null;
  }
}

export async function getCurrentAdmin(): Promise<AuthPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}
