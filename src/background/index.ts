async function configureSidePanel(): Promise<void> {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (error) {
    console.error("EyeCare Buddy could not configure the side panel.", error);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  void configureSidePanel();
});

chrome.runtime.onStartup.addListener(() => {
  void configureSidePanel();
});

void configureSidePanel();

import { actions, advance, minute, type Action, type Timer } from "./timer";

const iconUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABFklEQVR4nO3ZyxHCQAyD4VRBQwx1UhTFcAxDA8tubOkPEx10jeWPvCZst8d9v3I2ugCdANAF6ASALkAnAHQBOgGgC9AJAF2ATgDoAnQCQBegEwC6AB0c4Pl+XQPgu+hq/h7gyNJuDAlA5+JqiFYA5eIqiDYA5/KdCGWArgUoiBKAqqwT4TCAuqQLYRnAeZo6Zi0BENeoeuY0AHWTUs+dAqiUIAFmZv8EIJd3dBgCVAefBWDUI2cAXYCenaeAowwBMHv8vAk6f5kzHb8MoCzpvMzyPaAK0LEAsXg7gBuhq3O+CisAFBCqjvlnyAUwgiHn4wB0AkAXoBMAugCdANAF6ASALkAnAHQBOgGgC9AJAF2ATgDoAnQ+i+fgSYz+WjYAAAAASUVORK5CYII=";
const key = "breakTimer";
const reminder = "eyeBreak";
chrome.idle.setDetectionInterval(60);

async function sync(action?: Action, activity?: string) {
  const data = await chrome.storage.local.get([key, "settings"]);
  const previous = data[key] as Timer | undefined;
  if (activity && previous?.mode !== "running" && previous?.mode !== "idle") return;
  const enabled = data.settings?.notificationsEnabled !== false;
  if (!enabled && action !== "rest" && action !== "cancelRest") action = "stop";
  const active = (activity ?? await chrome.idle.queryState(60)) === "active";
  const { next, due } = advance(previous, Date.now(), active, action);
  if (next.restUntil) {
    await chrome.alarms.create(key, { when: next.restUntil });
  } else if (next.mode === "running") {
    const when = next.updated + Math.min(minute, next.remaining);
    await chrome.alarms.create(key, { when });
  } else {
    await chrome.alarms.clear(key);
  }
  if ((action && action !== "refresh") || next.mode !== "running") await chrome.notifications.clear(reminder);
  if (due) {
    try {
      await chrome.notifications.create(reminder, {
        type: "basic",
        iconUrl,
        title: "Time for a 20-second break",
        message: "Look at something about 20 feet (6 metres) away.",
        buttons: [{ title: "Remind me in 5 min" }, { title: "Pause reminders" }]
      });
      next.failed = false;
    } catch {
      next.failed = true;
    }
  }
  await chrome.storage.local.set({ [key]: next });
}

// Alarm, idle and panel events can arrive together. Only this worker writes the timer.
let pending = Promise.resolve();
function enqueue(action?: Action, activity?: string) {
  const result = pending.then(() => sync(action, activity));
  pending = result.catch(error => console.error("Break timer unavailable", error));
  return result;
}

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === key) void enqueue();
});
chrome.idle.onStateChanged.addListener(state => { void enqueue(undefined, state); });
chrome.notifications.onButtonClicked.addListener((id, index) => {
  if (id === reminder) void enqueue(index === 0 ? "snooze" : "pause");
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.settings?.newValue?.notificationsEnabled === false) void enqueue("stop");
});
chrome.runtime.onStartup.addListener(() => { void enqueue(); });
chrome.runtime.onInstalled.addListener(() => { void enqueue(); });
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message?.type === "testReminder") {
    void chrome.notifications.create("testBreak", {
      type: "basic", iconUrl, title: "EyeCare Buddy test",
      message: "Your break reminders will appear here. Your timer has not changed."
    }, () => respond(!chrome.runtime.lastError));
    return true;
  }
  if (message?.type !== key || !actions.includes(message.action)) return;
  void enqueue(message.action).then(() => respond(true), () => respond(false));
  return true;
});
