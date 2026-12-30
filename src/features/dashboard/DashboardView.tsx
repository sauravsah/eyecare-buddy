import { BreakTimer } from "./BreakTimer";
import { Button } from "../../components/Button";
import type { AppRoute } from "../../domain/types";
import { InsightsView } from "../insights/InsightsView";

interface DashboardViewProps {
  enabled: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function DashboardView({ onNavigate, enabled }: DashboardViewProps) {
  return (
    <div className="view-stack">
      <BreakTimer enabled={enabled} />
      <Button variant="secondary" onClick={() => onNavigate("reset")}>Open visual reset</Button>
      <InsightsView />
      <Button variant="ghost" onClick={() => onNavigate("monitor")}>Open optional camera monitor</Button>
    </div>
  );
}
