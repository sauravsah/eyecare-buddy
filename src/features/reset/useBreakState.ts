import { useEffect, useState } from "react";
import type { Timer, Action } from "../../background/timer";

export async function command(action: Action) {
  return chrome.runtime.sendMessage({ type: "breakTimer", action });
}

export function useBreakState() {
  const [timer, set] = useState<Timer>();
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) return;
    const read = () => {
      void chrome.storage.local.get("breakTimer").then(data => set(data.breakTimer as Timer));
    };
    chrome.storage.onChanged.addListener(read);
    read();
    const id = window.setInterval(() => tick(Date.now()), 1000);
    return () => {
      window.clearInterval(id);
      chrome.storage.onChanged.removeListener(read);
    };
  }, []);
  const end = timer?.restUntil;
  const expired = Boolean(end && now >= end);
  useEffect(() => {
    if (expired) void command("refresh").catch(() => undefined);
  }, [expired]);
  return { timer, now, end };
}
