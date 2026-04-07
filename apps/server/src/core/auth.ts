/**
 * Authentication utilities.
 * Password hashing with scrypt. JWT token creation and verification.
 * Tokens use HMAC-SHA256 with a configurable secret.
 */

import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "node:crypto";

const AUTH_SECRET = process.env.AUTH_SECRET ?? "stellar-dev-secret-change-in-production";
const TOKEN_EXPIRY_HOURS = 72;

/* ── Password Hashing ────────────────────────────────── */

/**
 * Hash a password with scrypt and a random salt.
 * @returns Object containing the salt and hash as hex strings.
 */
export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(32).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

/**
 * Verify a password against a stored salt and hash.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const hash = scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, "hex");
  return hash.length === storedBuf.length && timingSafeEqual(hash, storedBuf);
}

/* ── JWT Tokens ──────────────────────────────────────── */

interface TokenPayload {
  userId: string;
  username: string;
  exp: number;
}

/**
 * Create a signed JWT token.
 * Format: base64url(header).base64url(payload).base64url(signature)
 */
export function createToken(userId: string, username: string): string {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = toBase64Url(
    JSON.stringify({
      userId,
      username,
      exp: Date.now() + TOKEN_EXPIRY_HOURS * 3600000,
    })
  );

  const signature = createHmac("sha256", AUTH_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");

  return `${header}.${payload}.${signature}`;
}

/**
 * Verify and decode a JWT token.
 * @returns The decoded payload, or null if invalid/expired.
 */
export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;

  const expectedSig = createHmac("sha256", AUTH_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");

  if (signature !== expectedSig) return null;

  try {
    const decoded = JSON.parse(fromBase64Url(payload!)) as TokenPayload;
    if (decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

/* ── Helpers ─────────────────────────────────────────── */

function toBase64Url(str: string): string {
  return Buffer.from(str).toString("base64url");
}

function fromBase64Url(str: string): string {
  return Buffer.from(str, "base64url").toString("utf8");
}
