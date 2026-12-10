import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
export const token = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password,salt,64) as Buffer;
  return salt+"."+hash.toString("hex");
}
export async function verifyPassword(password: string, stored?: string) {
  const [salt,expected] = stored?.split(".") ?? ["rms-unknown-user","00".repeat(64)];
  const actual = await derive(password,salt,64) as Buffer;
  return timingSafeEqual(actual,Buffer.from(expected,"hex")) && stored !== undefined;
}
