import crypto from "crypto";

const HASH_PREFIX = "sha256";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto
    .createHmac("sha256", salt)
    .update(password)
    .digest("hex");
  return `${HASH_PREFIX}:${salt}:${digest}`;
}

export function verifyPassword(password: string, storedPassword: string | null): boolean {
  if (!storedPassword) return false;

  const [prefix, salt, digest] = storedPassword.split(":");
  if (prefix !== HASH_PREFIX || !salt || !digest) return false;

  const candidate = crypto
    .createHmac("sha256", salt)
    .update(password)
    .digest("hex");

  const expected = Buffer.from(digest, "hex");
  const actual = Buffer.from(candidate, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
