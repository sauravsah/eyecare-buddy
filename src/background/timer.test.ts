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
