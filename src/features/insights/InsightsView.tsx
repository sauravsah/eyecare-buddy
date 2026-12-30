import { useBreakState } from "../reset/useBreakState";

export function InsightsView() {
  const { timer, now } = useBreakState();
  const today = timer?.today?.day === new Date(now).toDateString() ? timer.today : undefined;
  const minutes = Math.floor((today?.activeMs ?? 0) / 60000);
  return (
    <section className="surface-card status-card">
      <p className="eyebrow">Today · On this device</p>
      <div className="card-heading-row"><span>Active timer time</span><h2>{Math.floor(minutes / 60)}h {minutes % 60}m</h2></div>
      <div className="card-heading-row"><span>Timer sessions started</span><strong>{today?.sessions ?? 0}</strong></div>
      <div className="card-heading-row"><span>Guided breaks finished</span><strong>{today?.breaks ?? 0}</strong></div>
      <p>Updates about once a minute. Pauses, idle periods and guided breaks are excluded. Totals reset at local midnight.</p>
    </section>
  );
}
