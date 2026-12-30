import { useState } from "react";
import { Button } from "../../components/Button";
import { command, useBreakState } from "./useBreakState";

export function VisualResetView() {
  const { timer, now, end } = useBreakState();
  const [error, setError] = useState(false);
  const seconds = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 20;
  const complete = timer?.lastBreak && now - timer.lastBreak < 60000;
  async function toggle() {
    try {
      setError(!await command(end ? "cancelRest" : "rest"));
    } catch {
      setError(true);
    }
  }
  return (
    <div className="view-stack">
      <section className="reset-intro">
        <p className="eyebrow eyebrow--lavender">Visual reset</p>
        <h1 aria-live="polite">{end ? "Look into the distance." : complete ? "Break complete." : "Take a moment."}</h1>
        <p>Pick a point about 6 metres away. Let your eyes rest there for 20 seconds.</p>
      </section>
      <section className="surface-card status-card">
        <strong role="timer" style={{ fontSize: 54, textAlign: "center" }}>{seconds}s</strong>
        <progress aria-label="Break progress" style={{ width: "100%", accentColor: "#138474" }} value={20-seconds} max={20} />
        <Button onClick={() => void toggle()}>{end ? "Cancel break" : "Start 20-second break"}</Button>
        <p>You can close the panel. A full countdown counts as one break. No camera needed.</p>
        {error && <p role="alert">Open the installed extension and try again.</p>}
      </section>
    </div>
  );
}
