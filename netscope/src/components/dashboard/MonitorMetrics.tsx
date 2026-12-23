import { Activity, Network, Zap } from "lucide-react";
import { DashboardMetric } from "./DashboardMetric";

type MonitorMetricsProps = {
  jitter: number;
  packetLoss: number;
  averageLatency: number;
};

export function MonitorMetrics({
  jitter,
  packetLoss,
  averageLatency,
}: MonitorMetricsProps) {
  return (
    <section
      className="mt-5 grid grid-cols-3 gap-3"
      aria-label="Monitoring metrics"
    >
      <DashboardMetric
        label="Jitter"
        value={jitter.toFixed(2)}
        icon={<Activity size={16} aria-hidden="true" />}
        unit="ms"
      />
      <DashboardMetric
        label="Packet Loss"
        value={packetLoss.toFixed(1)}
        icon={<Network size={16} aria-hidden="true" />}
        unit="%"
      />
      <DashboardMetric
        label="Avg Latency"
        value={averageLatency.toFixed(2)}
        icon={<Zap size={16} aria-hidden="true" />}
        unit="ms"
      />
    </section>
  );
}
