import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { MonitorHistorySection } from "@/components/dashboard/MonitorHistorySection";
import { MonitorMetrics } from "@/components/dashboard/MonitorMetrics";
import { NetworkMonitorSection } from "@/components/dashboard/NetworkMonitorSection";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useDashboard } from "../index/-useDashboard";

export const Route = createFileRoute("/network-monitor/")({
  component: RouteComponent,
});

function RouteComponent() {
  const dashboard = useDashboard();
  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <header className="flex items-center justify-between">
        <button
          onClick={() => navigate({ to: "/" })}
          className="rounded-full border border-white/10 hover:border-[#661ab8]! p-2.5 text-[#661ab8]! hover:text-[#9f55ee]!"
          aria-label="Go back"
        >
          <ArrowLeft size={19} />
        </button>
      </header>
      <NetworkMonitorSection
        host={dashboard.host}
        active={dashboard.monitorActive}
        samples={dashboard.monitorSamples}
        status={dashboard.monitorStatus}
        chartPoints={dashboard.chartPoints}
        onStart={dashboard.startMonitoring}
        onStop={dashboard.stopMonitoring}
      />
      <MonitorMetrics
        jitter={dashboard.jitter}
        packetLoss={dashboard.packetLoss}
        averageLatency={dashboard.averageLatency}
      />
      <MonitorHistorySection
        items={dashboard.monitorHistory}
        loading={dashboard.historyLoading}
        error={dashboard.historyError}
        onRefresh={dashboard.loadMonitorHistory}
        setMonitorHistory={dashboard.setMonitorHistory}
      />
      <BottomNavigation />
    </DashboardLayout>
  );
}
