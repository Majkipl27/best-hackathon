import "server-only";

import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

import { serverEnv } from "../env";

/**
 * Crypto helpers (Foundation). PROJECT.md §11:
 * - phone numbers are stored as HMAC-SHA256 (lookup without keeping the number),
 * - the number itself is kept AES-256-GCM encrypted and decrypted only when shared.
 */

/** HMAC-SHA256 (hex) of a normalized phone number. Same input → same hash, so it is a lookup key. */
export function hmacPhone(e164: string): string {
  return createHmac("sha256", serverEnv().HMAC_SECRET).update(e164).digest("hex");
}

/** SHA-256 (hex), e.g. to store session tokens without being able to replay them. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Random URL-safe token (default 32 bytes). */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

const ALGO = "aes-256-gcm";
const VERSION = "v1";

function key() {
  return Buffer.from(serverEnv().CONTACT_ENC_KEY, "base64");
}

/** AES-256-GCM. Output: `v1.<iv>.<tag>.<ciphertext>`, all base64url. */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv, tag, ct]
    .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
    .join(".");
}

/** Inverse of encrypt(). Throws if the payload was tampered with or the key is wrong. */
export function decrypt(payload: string): string {
  const [version, iv, tag, ct] = payload.split(".");
  if (version !== VERSION || !iv || !tag || !ct) throw new Error("decrypt: unknown payload format");
  const decipher = createDecipheriv(ALGO, key(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString(
    "utf8",
  );
}
