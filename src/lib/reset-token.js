import { createHash, randomBytes } from "crypto";

// Token reset password: token mentah hanya ada di link, DB menyimpan hash SHA-256.
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 jam
const RAW_TOKEN_RE = /^[0-9a-f]{64}$/;

/** Hash SHA-256 (hex) dari token mentah. */
export function hashResetToken(rawToken) {
  return createHash("sha256").update(String(rawToken)).digest("hex");
}

/** true kalau bentuk token mentah valid (64 karakter hex). */
export function isRawResetToken(value) {
  return typeof value === "string" && RAW_TOKEN_RE.test(value);
}

/** Token baru: { token (mentah, untuk link), tokenHash (untuk DB), expires }. */
export function createResetToken(now = new Date()) {
  const token = randomBytes(32).toString("hex");
  return {
    token,
    tokenHash: hashResetToken(token),
    expires: new Date(now.getTime() + RESET_TOKEN_TTL_MS),
  };
}
