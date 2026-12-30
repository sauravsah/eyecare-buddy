import { describe, expect, it } from "vitest";
import { advance, interval, minute } from "./timer";

describe("camera-free reminders", () => {
  const start = advance(undefined, 0, true, "start").next;
  it("requires explicit opt-in", () => {
    expect(advance(undefined, minute, true).next.mode).toBe("off");
  });
  it("fires once at 20 minutes and resets", () => {
    let state = start;
    for (let i = 1; i <= 20; i++) {
      const { next, due } = advance(state, i * minute, true);
      expect(due).toBe(i === 20);
      state = next;
    }
    expect(state.remaining).toBe(interval);
    expect(advance(state, interval, true).due).toBe(false);
  });
  it("excludes sleep and backward clock changes", () => {
    for (const time of [-minute, 9 * interval]) expect(advance(start, time, true).next.remaining).toBe(interval);
  });
  it("freezes on idle and resumes on activity", () => {
    const idle = advance(start, minute, false).next;
    expect(idle.mode).toBe("idle");
    expect(advance(idle, 2 * minute, true).next).toMatchObject({ mode: "running", remaining: interval - minute });
  });
  it("keeps manual pause until resumed", () => {
    const paused = advance(start, minute, true, "pause").next;
    expect(advance(paused, 2 * minute, true).next.mode).toBe("paused");
    expect(advance(paused, 2 * minute, true, "resume").next.remaining).toBe(interval - minute);
  });
  it("supports five-minute snooze and stop", () => {
    const later = advance(start, minute, true, "snooze").next;
    expect(later.remaining).toBe(5 * minute);
    expect(advance(later, minute, true, "stop").next.mode).toBe("off");
  });
});

describe("daily totals", () => {
  const t = new Date(2026, 11, 30, 10).getTime();
  const start = advance(undefined, t, true, "start").next;
  const rest = advance(start, t + minute, true, "rest").next;
  it("logs one finished break even with a late alarm and duplicate refresh", () => {
    const late = advance(rest, t + 90000, true).next;
    expect(advance(late, t + 90000, true, "refresh").next.today).toMatchObject({
      sessions: 1, breaks: 1, activeMs: 70000
    });
  });
  it("excludes cancelled breaks and idle time", () => {
    const cancelled = advance(rest, t + 70000, false, "cancelRest").next;
    expect(advance(cancelled, t + 95000, true).next.today).toMatchObject({ breaks: 0, activeMs: minute });
  });
  it("splits a running minute at midnight", () => {
    const midnight = new Date(2026, 11, 31).getTime();
    const old = advance(undefined, midnight - 20000, true, "start").next;
    expect(advance(old, midnight + 40000, true).next.today).toMatchObject({ sessions: 0, activeMs: 40000 });
  });
  it("allows standalone breaks without enabling reminders", () => {
    const standalone = advance(undefined, t, true, "rest").next;
    expect(advance(standalone, t + 20000, true).next).toMatchObject({ mode: "off", today: { breaks: 1, activeMs: 0 } });
  });
});
