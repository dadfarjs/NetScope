import { Activity } from "lucide-react";
import type { MonitorSample, MonitorStatus } from "./types";

type NetworkMonitorSectionProps = {
  host: string;
  active: boolean;
  samples: MonitorSample[];
  status: MonitorStatus;
  chartPoints: string;
  onStart: () => void;
  onStop: () => void;
};

const statusClassNames: Record<MonitorStatus, string> = {
  online: "text-emerald-400",
  offline: "text-red-400",
  checking: "text-white/40",
};

export function NetworkMonitorSection({
  host,
  active,
  samples,
  status,
  chartPoints,
  onStart,
  onStop,
}: NetworkMonitorSectionProps) {
  const latestLatency = samples[samples.length - 1]?.latencyMs;

  return (
    <section className="mt-9" aria-labelledby="network-monitor-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="network-monitor-title" className="text-sm font-medium">
          Network Monitor
        </h2>
        <span
          className={`text-[10px] tracking-widest ${statusClassNames[status]}`}
          role="status"
        >
          {status.toUpperCase()}
        </span>
      </div>

      <div className="rounded-3xl border border-white/[0.08] bg-[#17171e] p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-white/40">TCP connection latency</p>
            <p className="text-sm text-white/80">{host}</p>
            <p className="mt-1 text-3xl font-light" aria-live="polite">
              {latestLatency != null ? `${latestLatency.toFixed(2)} ms` : "--"}
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.05] p-3 text-[#c5b6ff]">
            <Activity size={22} aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-2xl bg-black/30 p-3">
          <svg
            viewBox="0 0 320 100"
            className="h-28 w-full overflow-visible"
            preserveAspectRatio="none"
            role="img"
            aria-label="Network latency history chart"
          >
            <title>Network latency history</title>
            {[25, 50, 75].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="320"
                y2={y}
                stroke="white"
                strokeOpacity="0.08"
                strokeDasharray="4 5"
              />
            ))}

            {samples.length > 1 && (
              <polyline
                points={chartPoints}
                fill="none"
                stroke="#b9a5ff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {samples.length === 0 && (
            <p className="text-center text-xs text-white/30">
              Start monitoring to collect measurements
            </p>
          )}
        </div>

        <div className="mt-4 flex justify-between text-xs text-white/40">
          <span>{samples.length} measurements</span>
          <span>3 second interval</span>
        </div>

        <button
          type="button"
          onClick={active ? onStop : onStart}
          aria-pressed={active}
          className={`mt-5 w-full rounded-xl py-3.5 text-sm font-semibold shadow-[0_0_15px_rgba(169,146,255,0.18)] transition ${
            active
              ? "border border-red-400/20 bg-red-400/10 text-red-400"
              : "bg-linear-to-r from-[#330662] to-[#240247] text-[#171321] hover:brightness-140"
          }`}
        >
          {active ? "Stop Monitoring" : "Start Monitoring"}
        </button>
      </div>
    </section>
  );
}
