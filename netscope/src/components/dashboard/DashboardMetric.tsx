import type { ReactNode } from "react";

type DashboardMetricProps = {
  icon: ReactNode;
  label: string;
  value: string;
  unit: string;
};

export function DashboardMetric({
  icon,
  label,
  value,
  unit,
}: DashboardMetricProps) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3 py-4">
      <div className="mb-3 flex items-center gap-1.5 text-white/40">
        {icon}
        <span className="text-[9px] tracking-wider">{label}</span>
      </div>
      <p className="text-xl font-light">
        {value}
        <span className="ml-1 text-[10px] text-white/35">{unit}</span>
      </p>
    </div>
  );
}
