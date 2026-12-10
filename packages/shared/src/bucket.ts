import { createHash } from "node:crypto";

/** Length-safe tuple encoding keeps feature and environment boundaries distinct. */
export function bucket(key: string, environment: string, seed: string, userId: string) {
  const digest = createHash("sha256").update(JSON.stringify([key, environment, seed, userId])).digest();
  return digest.readUIntBE(0, 6) / 2 ** 48 * 100;
}
