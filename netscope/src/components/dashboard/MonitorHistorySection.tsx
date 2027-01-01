import { invoke } from "@tauri-apps/api/core";
import type { MonitorHistoryItem } from "./types";

type MonitorHistorySectionProps = {
  items: MonitorHistoryItem[];
  loading: boolean;
  error: string;
  justLastSample?: boolean;
  onRefresh: () => void;
  setMonitorHistory: any;
};

export function MonitorHistorySection({
  items,
  loading,
  error,
  justLastSample,
  onRefresh,
  setMonitorHistory,
}: MonitorHistorySectionProps) {
  async function clearMonitorHistory() {
    const confirmed = window.confirm(
      "Are you sure you want to delete all monitoring history?",
    );

    if (!confirmed) return;

    try {
      await invoke("clear_monitor_history");
      setMonitorHistory([]);
    } catch (error) {
      console.error("Failed to clear monitor history:", error);
    }
  }

  return (
    <section className="mt-8" aria-labelledby="monitor-history-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="monitor-history-title" className="text-sm font-medium">
          Monitoring History
        </h2>
        <div className="flex items-center justify-center gap-5">
          <button
            onClick={clearMonitorHistory}
            // disabled={historyLoading || monitorActive}
            className="text-xs px-5 py-2 rounded-xl text-red-400! hover:bg-red-400! hover:text-white! disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="text-xs px-5 py-2 rounded-xl text-[#c5b6ff]! hover:bg-[#c5b6ff]! hover:text-black! disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {error && (
          <p className="break-all text-xs text-red-400" role="alert">
            {error}
          </p>
        )}

        {!loading && items.length === 0 && (
          <p className="rounded-2xl bg-white/[0.035] p-5 text-center text-xs text-white/35">
            No monitoring history yet.
          </p>
        )}

        {items?.length > 0 && justLastSample ? (
          <HistorySectionItem key={items?.[0]?.id} item={items?.[0] ?? null} />
        ) : (
          items.map((item) => <HistorySectionItem key={item.id} item={item} />)
        )}
      </div>
    </section>
  );
}

function HistorySectionItem({ item }: { item: MonitorHistoryItem }) {
  return (
    <article
      key={item.id}
      className="rounded-2xl border border-white/[0.08] bg-[#17171e] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-sm text-white/90">
            {item.host}:{item.port}
          </p>
          <p className="mt-1 text-[10px] text-white/35">
            {new Date(item.startedAt).toLocaleString()}
          </p>
        </div>

        <span
          className={`text-[10px] ${
            item.endedAt ? "text-white/40" : "text-emerald-400"
          }`}
        >
          {item.endedAt ? "COMPLETED" : "ACTIVE"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <HistoryMetric
          label="AVG LATENCY"
          value={
            item.averageLatencyMs !== null
              ? `${item.averageLatencyMs.toFixed(2)} ms`
              : "--"
          }
        />
        <HistoryMetric
          label="PACKET LOSS"
          value={`${item.packetLoss.toFixed(1)}%`}
        />
        <HistoryMetric label="CHECKS" value={String(item.totalSamples)} />
      </div>

      <div className="mt-3 flex justify-between text-[10px] text-white/35">
        <span>Successful: {item.successfulSamples}</span>
        <span>Failed: {item.failedSamples}</span>
      </div>
    </article>
  );
}

function HistoryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/30 p-2">
      <p className="text-[9px] text-white/35">{label}</p>
      <p className="mt-1 text-xs text-white/85">{value}</p>
    </div>
  );
}
