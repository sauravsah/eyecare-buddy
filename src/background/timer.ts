export const minute = 60_000;
export const interval = 20 * minute;
export const actions = ["start", "pause", "resume", "snooze", "stop", "rest", "cancelRest", "refresh"] as const;
export type Action = typeof actions[number];
export interface Timer {
  mode: "off" | "running" | "paused" | "idle";
  remaining: number;
  updated: number;
  failed?: boolean;
  restUntil?: number;
  lastBreak?: number;
  today?: { day: string; activeMs: number; breaks: number; sessions: number };
}

export function advance(previous: Timer | undefined, now: number, active: boolean, action?: Action) {
  const old = previous ?? { mode: "off", remaining: interval, updated: now };
  // Ignore long gaps caused by sleep, shutdown or a clock change.
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const day = midnight.toDateString();
  const today = old.today?.day === day ? { ...old.today } : { day, activeMs: 0, breaks: 0, sessions: 0 };
  const finished = old.restUntil !== undefined && now >= old.restUntil;
  const delta = now - Math.max(old.updated, old.restUntil ?? old.updated);
  const elapsed = old.mode === "running" && delta > 0 && delta <= 2 * minute ? delta : 0;
  const next: Timer = { ...old, updated: now, remaining: Math.max(0, old.remaining - elapsed) };
  today.activeMs += Math.min(elapsed, now - midnight.getTime());
  if (action === "start" && old.mode === "off") today.sessions++;
  next.today = today;
  if (finished) {
    if (old.restUntil! >= midnight.getTime()) today.breaks++;
    next.lastBreak = old.restUntil;
    next.remaining = Math.max(0, interval - elapsed);
    delete next.restUntil;
  }
  if (action === "rest" && !next.restUntil) next.restUntil = now + 20_000;
  if (action === "cancelRest") delete next.restUntil;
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
  const due = !next.restUntil && next.mode === "running" && next.remaining === 0;
  if (due) next.remaining = interval;
  return { next, due };
}
