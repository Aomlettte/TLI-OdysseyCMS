import "server-only";
import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Passwords for the back office, one per person (`admin_credential`).
 *
 * Stored as `scrypt$N$r$p$<salt>$<hash>` (base64), so the cost can be raised
 * later without breaking the hashes already stored: each one carries its own
 * parameters. Nothing here ever logs, returns or stores a plain password,
 * except `generatePassword`, whose result the admin sees exactly once.
 */
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

function derive(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(
      password,
      salt,
      KEY_LENGTH,
      { N: n, r, p, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    ),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [kind, n, r, p, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !n || !r || !p || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(
    password,
    Buffer.from(salt, "base64"),
    Number(n),
    Number(r),
    Number(p),
  );
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * A stored hash of nothing in particular, verified against when the email is
 * unknown, so a wrong address takes as long as a wrong password.
 */
let decoy: Promise<string> | undefined;
export function decoyHash(): Promise<string> {
  decoy ??= hashPassword(randomBytes(16).toString("hex"));
  return decoy;
}

/**
 * A password an admin reads out or pastes to someone: three groups of four,
 * e.g. `Kx7m-p2Qr-Tn8w`. No characters that look alike (I l 1 O 0 J j), and
 * from `crypto.randomInt`, never Math.random. 12 characters of a 52-letter
 * alphabet is ~68 bits.
 */
const ALPHABET = "ABCDEFGHKMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz23456789";

export function generatePassword(): string {
  const pick = () => ALPHABET[randomInt(ALPHABET.length)];
  const group = () => Array.from({ length: 4 }, pick).join("");
  return `${group()}-${group()}-${group()}`;
}
