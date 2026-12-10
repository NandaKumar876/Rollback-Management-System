const transitions = {
  DRAFT: ["SCHEDULED", "RUNNING", "FAILED"],
  SCHEDULED: ["RUNNING", "FAILED"],
  RUNNING: ["PAUSED", "HEALTHY", "FAILED", "ROLLED_BACK"],
  PAUSED: ["RUNNING", "FAILED", "ROLLED_BACK"],
  HEALTHY: ["RUNNING", "COMPLETED", "PAUSED", "FAILED", "ROLLED_BACK"],
  COMPLETED: [], FAILED: [], ROLLED_BACK: []
} as const;

export type State = keyof typeof transitions;

export function canTransition(from: string, to: State) {
  if (!Object.hasOwn(transitions, from)) return false;
  const next: readonly string[] = transitions[from as State];
  return next.includes(to);
}
