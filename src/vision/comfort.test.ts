import { expect, it } from "vitest";
import { Comfort, pose } from "./comfort";
import { createInitialMonitoringState } from "./tracking";

const normal = { scale: .3, pitch: 0, yaw: 0, roll: 0 };
const close = { ...normal, scale: .4 };
function calibrated() {
  const c = new Comfort();
  c.begin();
  for (let i=0; i<=3000; i+=250) c.update(normal,i);
  expect(c.baseline).toEqual(normal);
  return c;
}

it("rejects missing and multiple faces", () => {
  const frame = createInitialMonitoringState();
  expect(pose(frame)).toBeNull();
  expect(pose({ ...frame, faceCount: 2, quality: "good", status: "tracking", headOrientation: normal, relativeFaceScale: .3 })).toBeNull();
});
it("restarts calibration after movement", () => {
  const c = new Comfort();
  c.begin();
  for (let i=0;i<3000;i+=200) c.update(normal,i);
  c.update(close,3000);
  expect(c.baseline).toBeUndefined();
});
it("requires sustained proximity and respects cooldown", () => {
  const c = calibrated();
  for(let i=4000;i<12000;i+=500) expect(c.update(close,i)).not.toContain("closer");
  expect(c.update(close,12000)).toContain("closer");
  c.update(normal,12500);
  for(let i=13000;i<=23000;i+=500) expect(c.update(close,i)).not.toContain("closer");
});
it("clears pending hints on lost tracking or a gap", () => {
  const c = calibrated();
  for(let i=4000;i<12000;i+=500) c.update(close,i);
  c.update(null,11900);
  expect(c.update(close,12000)).not.toContain("closer");
  expect(c.update(close,22000)).not.toContain("closer");
});
it("suppresses side turns and identifies persistent tilt", () => {
  const c = calibrated();
  for(let i=4000;i<=14000;i+=500) expect(c.update({...close,yaw:35},i)).not.toContain("closer");
  for(let i=14500;i<22500;i+=500) c.update({...normal,roll:18},i);
  expect(c.update({...normal,roll:18},22500)).toContain("tilt");
});
