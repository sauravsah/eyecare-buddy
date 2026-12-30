export const minute = 60_000;
export const interval = 20 * minute;
export const actions = ["start", "pause", "resume", "snooze", "stop"] as const;
export type Action = typeof actions[number];
export interface Timer {
  mode: "off" | "running" | "paused" | "idle";
  remaining: number;
  updated: number;
  failed?: boolean;
}

export function advance(previous: Timer | undefined, now: number, active: boolean, action?: Action) {
  const old = previous ?? { mode: "off", remaining: interval, updated: now };
  // Ignore long gaps caused by sleep, shutdown or a clock change.
  const delta = now - old.updated;
  const elapsed = old.mode === "running" && delta > 0 && delta <= 2 * minute ? delta : 0;
  const next: Timer = { ...old, updated: now, remaining: Math.max(0, old.remaining - elapsed) };
  if (action === "stop" || action === "start") {
    next.mode = action === "stop" ? "off" : "running";
    next.remaining = interval;
    next.failed = false;
  } else if (next.mode !== "off") {
    if (action === "pause") next.mode = "paused";
    if (action === "resume") next.mode = "running";
    if (action === "snooze") next.remaining = 5 * minute;
  }
  if (next.mode === "running" || next.mode === "idle") next.mode = active ? "running" : "idle";
  const due = next.mode === "running" && next.remaining === 0;
  if (due) next.remaining = interval;
  return { next, due };
}
