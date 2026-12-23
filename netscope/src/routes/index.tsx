import { createFileRoute } from "@tanstack/react-router";
import { BottomNavigation } from "../components/dashboard/BottomNavigation";
import { ConnectionMetrics } from "../components/dashboard/ConnectionMetrics";
import { ConnectionStatus } from "../components/dashboard/ConnectionStatus";
import { DashboardHeader } from "../components/dashboard/DashboardHeader";
import { DashboardLayout } from "../components/dashboard/DashboardLayout";
import { DnsLookupSection } from "../components/dashboard/DnsLookupSection";
import { HttpDiagnosticsSection } from "../components/dashboard/HttpDiagnosticsSection";
import { MonitorHistorySection } from "../components/dashboard/MonitorHistorySection";
import { MonitorMetrics } from "../components/dashboard/MonitorMetrics";
import { NetworkMonitorSection } from "../components/dashboard/NetworkMonitorSection";
import { NetworkToolsSection } from "../components/dashboard/NetworkToolsSection";
import { SpeedTestSection } from "../components/dashboard/SpeedTestSection";
import { TcpTestSection } from "../components/dashboard/TcpTestSection";
import { useDashboard } from "./index/-useDashboard";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
  const dashboard = useDashboard();

  return (
    <DashboardLayout>
      <DashboardHeader />
      <ConnectionStatus />
      <SpeedTestSection
        loading={dashboard.loading}
        result={dashboard.result}
        onRunTest={dashboard.runTcpTest}
      />
      <ConnectionMetrics result={dashboard.result} />
      <TcpTestSection
        host={dashboard.host}
        port={dashboard.port}
        loading={dashboard.loading}
        monitorActive={dashboard.monitorActive}
        result={dashboard.result}
        error={dashboard.error}
        onHostChange={dashboard.setHost}
        onPortChange={dashboard.setPort}
        onRunTest={dashboard.runTcpTest}
      />
      <DnsLookupSection
        domain={dashboard.domain}
        results={dashboard.dnsResults}
        error={dashboard.dnsError}
        loading={dashboard.dnsLoading}
        onDomainChange={dashboard.setDomain}
        onLookup={dashboard.runDnsLookup}
      />
      <HttpDiagnosticsSection
        url={dashboard.url}
        result={dashboard.httpResult}
        error={dashboard.httpError}
        loading={dashboard.httpLoading}
        onUrlChange={dashboard.setUrl}
        onCheck={dashboard.runHttpCheck}
      />
      <NetworkMonitorSection
        host={dashboard.host}
        active={dashboard.monitorActive}
        samples={dashboard.monitorSamples}
        status={dashboard.monitorStatus}
        chartPoints={dashboard.chartPoints}
        onStart={dashboard.startMonitoring}
        onStop={dashboard.stopMonitoring}
      />
      <MonitorHistorySection
        items={dashboard.monitorHistory}
        loading={dashboard.historyLoading}
        error={dashboard.historyError}
        onRefresh={dashboard.loadMonitorHistory}
        setMonitorHistory={dashboard.setMonitorHistory}
      />
      <MonitorMetrics
        jitter={dashboard.jitter}
        packetLoss={dashboard.packetLoss}
        averageLatency={dashboard.averageLatency}
      />
      <NetworkToolsSection />
      <BottomNavigation />
    </DashboardLayout>
  );
}
