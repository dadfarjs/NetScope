import {
  ConnectedDevice,
  ConnectedDevicesPage,
  RouterInfo,
} from "@/components/dashboard/ConnectedDevicesPage";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDashboard } from "../index/-useDashboard";
import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

export const Route = createFileRoute("/connected-devices/")({
  component: RouteComponent,
});

type NetworkScanResult = {
  devices: ConnectedDevice[];
  router: RouterInfo | null;
  localIp: string | null;
  gatewayIp: string | null;
  interface: string | null;
};

function RouteComponent() {
  const dashboard = useDashboard();
  const navigate = useNavigate();

  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [routerInfo, setRouterInfo] = useState<RouterInfo | null>(null);

  const scanNetwork = async () => {
    dashboard.setLoading(true);
    dashboard.setError("");

    try {
      const response = await invoke<NetworkScanResult>("scan_local_network");

      setDevices(response.devices);
      setRouterInfo(response.router);
    } catch (err) {
      dashboard.setError(String(err));
    } finally {
      dashboard.setLoading(false);
    }
  };
  useEffect(() => {
    void scanNetwork();
  }, []);

  return (
    <DashboardLayout>
      <ConnectedDevicesPage
        devices={devices}
        router={routerInfo}
        loading={dashboard.loading}
        error={dashboard.error}
        onRefresh={scanNetwork}
        onBack={() => navigate({ to: "/" })}
      />
      <BottomNavigation />
    </DashboardLayout>
  );
}
