export class Fault extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export function requireValue<T>(value: T | null | undefined, label: string): T {
  if (value == null) throw new Fault(404, "NOT_FOUND", label + " was not found");
  return value;
}
export function conflict(message: string): never { throw new Fault(409, "CONFLICT", message); }
