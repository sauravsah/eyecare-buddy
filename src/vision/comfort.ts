import type { TrackingSnapshot } from "./types";

export interface Pose { scale: number; pitch: number; roll: number; yaw: number }

export function pose(frame: TrackingSnapshot): Pose | null {
  const { pitch, roll, yaw } = frame.headOrientation;
  const scale = frame.relativeFaceScale;
  if (frame.status !== "tracking" || frame.faceCount !== 1 || frame.quality !== "good" ||
      scale === null || scale <= 0 || pitch === null || roll === null || yaw === null ||
      ![scale, pitch, roll, yaw].every(Number.isFinite)) return null;
  return { scale, pitch, roll, yaw };
}

// One instance per live session. No camera measurements are written to storage.
export class Comfort {
  baseline?: Pose;
  collecting = false;
  private samples: Pose[] = [];
  private since = 0;
  private last = -Infinity;
  private issue = "";
  private issueStart = 0;
  private nextHint = 0;
  private visibleUntil = 0;
  private shown = "";

  begin() {
    this.baseline = undefined;
    this.samples = [];
    this.collecting = true;
    this.issue = this.shown = "";
    this.nextHint = 0;
  }

  update(p: Pose | null, now: number) {
    if (!p || now - this.last > 1000) {
      this.samples = [];
      this.issue = this.shown = "";
    }
    this.last = now;
    if (!p) return "Waiting for one clear face";
    if (this.collecting) {
      const first = this.samples[0];
      if (first && (Math.abs(p.scale / first.scale - 1) > .08 ||
          Math.max(Math.abs(p.pitch-first.pitch), Math.abs(p.roll-first.roll), Math.abs(p.yaw-first.yaw)) > 6)) {
        this.samples = [];
      }
      if (!this.samples.length) this.since = now;
      this.samples.push(p);
      if (now - this.since < 3000 || this.samples.length < 10) return "Hold still for 3 seconds";
      const median = (key: keyof Pose) => this.samples.map(s => s[key]).sort((a,b) => a-b)[Math.floor(this.samples.length/2)];
      this.baseline = { scale: median("scale"), pitch: median("pitch"), roll: median("roll"), yaw: median("yaw") };
      this.samples = [];
      this.collecting = false;
    }
    const b = this.baseline;
    if (!b) return "Sit comfortably and face the camera";
    const issue = Math.abs(p.yaw-b.yaw) > 20 ? "" :
      Math.abs(p.roll-b.roll) > 14 || Math.abs(p.pitch-b.pitch) > 16 ? "Check your head tilt" :
      p.scale > b.scale * 1.22 ? "You seem closer than usual. Try sitting back." : "";
    if (this.issue !== issue) {
      this.issue = issue;
      this.issueStart = now;
      this.shown = "";
    }
    if (issue && now - this.issueStart >= 8000 && now >= this.nextHint) {
      this.shown = issue;
      this.visibleUntil = now + 8000;
      this.nextHint = now + 90000;
    }
    return this.shown && now < this.visibleUntil ? this.shown : "Reference set for this session";
  }
}
