import { Activity, ArrowDown, ArrowUp } from "lucide-react";
import { DashboardMetric } from "./DashboardMetric";
import type { TcpResult } from "./types";

type ConnectionMetricsProps = {
  result: TcpResult | null;
};

export function ConnectionMetrics({ result }: ConnectionMetricsProps) {
  return (
    <section
      className="mt-8 grid grid-cols-3 gap-3"
      aria-label="Connection metrics"
    >
      <DashboardMetric
        icon={<ArrowDown size={15} aria-hidden="true" />}
        label="DOWNLOAD"
        value="--"
        unit="Mbps"
      />
      <DashboardMetric
        icon={<ArrowUp size={15} aria-hidden="true" />}
        label="UPLOAD"
        value="--"
        unit="Mbps"
      />
      <DashboardMetric
        icon={<Activity size={15} aria-hidden="true" />}
        label="LATENCY"
        value={result ? result.latencyMs.toFixed(4) : "--"}
        unit="ms"
      />
    </section>
  );
}
