import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { DnsLookupSection } from "@/components/dashboard/DnsLookupSection";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BottomNavigation } from "../../components/dashboard/BottomNavigation";
import { useDashboard } from "../index/-useDashboard";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/dns-lookup/")({
  component: RouteComponent,
});

function RouteComponent() {
  const dashboard = useDashboard();
  const navigate = useNavigate();

  return (
    <DashboardLayout>
      {/* Header */}
      <header className="flex items-center justify-between">
        <button
          onClick={() => navigate({ to: "/" })}
          className="rounded-full border border-white/10 hover:border-[#661ab8]! p-2.5 text-[#661ab8]! hover:text-[#9f55ee]!"
          aria-label="Go back"
        >
          <ArrowLeft size={19} />
        </button>
      </header>
      <DnsLookupSection
        domain={dashboard.domain}
        results={dashboard.dnsResults}
        error={dashboard.dnsError}
        loading={dashboard.dnsLoading}
        onDomainChange={dashboard.setDomain}
        onLookup={dashboard.runDnsLookup}
      />
      <BottomNavigation />
    </DashboardLayout>
  );
}
