import type { HealthStatus } from "../types";
import { HEALTH_LABELS } from "../types";

const styles: Record<HealthStatus, string> = {
  NORMAL: "bg-emerald-100 text-emerald-800 border border-emerald-300/80 font-bold",
  AT_RISK: "bg-amber-100 text-amber-900 border border-amber-300/80 font-bold",
  DELAYED: "bg-red-100 text-red-900 border border-red-300/80 font-bold",
};

export default function HealthBadge({ health }: { health: HealthStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] uppercase tracking-wider shadow-xs ${styles[health]}`}>
      {HEALTH_LABELS[health]}
    </span>
  );
}
