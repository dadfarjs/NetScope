import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDashboard } from "../index/-useDashboard";
import { ArrowLeft } from "lucide-react";
import { HttpDiagnosticsSection } from "@/components/dashboard/HttpDiagnosticsSection";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";

export const Route = createFileRoute("/http-diagnostics/")({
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
      <HttpDiagnosticsSection
        url={dashboard.url}
        result={dashboard.httpResult}
        error={dashboard.httpError}
        loading={dashboard.httpLoading}
        onUrlChange={dashboard.setUrl}
        onCheck={dashboard.runHttpCheck}
      />
      <BottomNavigation />
    </DashboardLayout>
  );
}
