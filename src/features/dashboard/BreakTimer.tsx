import { useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { interval, type Action, type Timer } from "../../background/timer";

export function BreakTimer({ enabled }: { enabled: boolean }) {
  const [timer, setTimer] = useState<Timer>();
  const [now, setNow] = useState(Date.now);
  const [testStatus, setTestStatus] = useState("");
  async function testReminder() {
    setTestStatus("Sending…");
    try {
      if (await chrome.runtime.sendMessage({ type: "testReminder" })) {
        setTestStatus("Test sent. If no alert appears, check OS notifications and Do Not Disturb.");
        return;
      }
    } catch {
      // The worker may have been unloaded during an extension update.
    }
    setTestStatus("Test failed. Reload the extension and check notification permissions.");
  }
  const [error, setError] = useState(false);
  const available = typeof chrome !== "undefined" && Boolean(chrome.storage?.local && chrome.runtime?.id);
  useEffect(() => {
    if (!available) return;
    function receive(changes: { [key: string]: chrome.storage.StorageChange }, area: string) {
      if (area === "local" && changes.breakTimer) {
        setTimer(changes.breakTimer.newValue as Timer);
        setNow(Date.now());
      }
    }
    chrome.storage.onChanged.addListener(receive);
    void chrome.storage.local.get("breakTimer").then(data => setTimer(data.breakTimer as Timer), () => setError(true));
    return () => chrome.storage.onChanged.removeListener(receive);
  }, [available]);

  const mode = timer?.mode ?? "off";
  useEffect(() => {
    if (mode !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  async function send(action: Action) {
    try {
      setError(!await chrome.runtime.sendMessage({ type: "breakTimer", action }));
    } catch {
      setError(true);
    }
  }

  const elapsed = timer && !timer.restUntil && mode === "running" ? Math.max(0, now - timer.updated) : 0;
  const seconds = Math.max(0, Math.ceil(((timer?.remaining ?? interval) - elapsed) / 1000));
  const label = timer?.restUntil ? "Taking a break" : { off: "Break timer", paused: "Paused", idle: "Paused while away", running: "Next break" }[mode];
  return (
    <section className="surface-card status-card">
      <div className="card-heading-row">
        <h2>{label}</h2>
        <strong role="timer" style={{ fontSize: 26, fontVariantNumeric: "tabular-nums" }}>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </strong>
      </div>
      <p>Every 20 minutes, look about 20 feet away for 20 seconds. Works with the panel closed and camera off.</p>
      {!available ? <p>Load the extension to use reminders.</p> : !enabled ?
        <p>Turn on Gentle reminders in Settings to start.</p> :
        mode === "off" ? <Button onClick={() => void send("start")}>Start reminders</Button> :
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Button onClick={() => void send(mode === "paused" ? "resume" : "pause")}>
            {mode === "paused" ? "Resume" : "Pause"}
          </Button>
          <Button variant="ghost" onClick={() => void send("stop")}>Stop</Button>
        </div>}
      {available && enabled && <>
        <Button variant="secondary" onClick={() => void testReminder()}>Test notification</Button>
        <span role="status">{testStatus}</span>
      </>}
      {timer?.failed && <p role="alert">Couldn’t show a reminder. Check browser notification permissions.</p>}
      {error && <p role="alert">Timer unavailable. Reload the extension and try again.</p>}
    </section>
  );
}
