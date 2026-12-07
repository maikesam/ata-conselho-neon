import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Usuario } from "@/types";
import { getUsuarioById } from "@/lib/ata-db";

if (typeof window !== "undefined") {
  throw new Error("src/lib/session.ts só pode ser executado no servidor.");
}

export const SESSION_COOKIE_NAME = "ata_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

interface SessionPayload {
  userId: string;
  perfil: "ADMIN" | "PROFESSOR";
  exp: number;
}

function getSessionSecret(): string {
  const explicit = String(process.env.SESSION_SECRET || "").trim();
  if (explicit) return explicit;

  const dbUrl = String(process.env.DATABASE_URL || "").trim();
  if (!dbUrl) {
    throw new Error("Configuração de sessão indisponível no servidor.");
  }
  return crypto
    .createHmac("sha256", "ata-conselho-session-key-v1")
    .update(dbUrl)
    .digest("hex");
}

export function signSessionToken(user: Pick<Usuario, "id" | "perfil">): string {
  const payload: SessionPayload = {
    userId: String(user.id),
    perfil: user.perfil === "ADMIN" ? "ADMIN" : "PROFESSOR",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;

    if (
      !parsed ||
      !parsed.userId ||
      (parsed.perfil !== "ADMIN" && parsed.perfil !== "PROFESSOR") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, user: Usuario): void {
  const token = signSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Valida o cookie HttpOnly de sessão e confirma no PostgreSQL que o usuário
 * continua existente e ativo (`ativo = true`).
 */
export async function getVerifiedSession(req: NextRequest): Promise<Usuario | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = verifySessionToken(token);
  if (!decoded) return null;

  const dbUser = await getUsuarioById(decoded.userId);
  if (!dbUser || !dbUser.ativo) return null;

  return dbUser;
}
