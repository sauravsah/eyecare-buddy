import { useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Comfort, pose } from "../../vision/comfort";
import type { MonitoringState } from "../../vision/types";

export function ComfortCard({ state }: { state: MonitoringState }) {
  const [coach] = useState(() => new Comfort());
  const [message, setMessage] = useState("");
  useEffect(() => {
    setMessage(coach.update(pose(state), performance.now()));
    const timeout = window.setTimeout(() => setMessage(coach.update(null, performance.now())), 1500);
    return () => window.clearTimeout(timeout);
  }, [coach, state]);
  const ready = pose(state) !== null;
  return (
    <section className="surface-card status-card">
      <p className="eyebrow">Position and blinks</p>
      <h2 role="status">{message}</h2>
      <div className="card-heading-row">
        <span>Observed blinks</span>
        <strong>{ready && state.blink.state !== "unavailable" ? state.blink.observedBlinkCount : "—"}</strong>
      </div>
      <Button disabled={!ready || coach.collecting} onClick={() => {
        coach.begin();
        setMessage("Hold still for 3 seconds");
      }}>{coach.collecting ? "Calibrating…" : coach.baseline ? "Recalibrate" : "Set my usual position"}</Button>
      <p>Uses relative face size and head angle. Recalibrate if you move your laptop. Blink detection can miss events.</p>
    </section>
  );
}
