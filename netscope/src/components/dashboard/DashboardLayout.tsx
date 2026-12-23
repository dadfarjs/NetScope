import type { ReactNode } from "react";

type DashboardLayoutProps = {
  children: ReactNode;
};

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <main className="min-h-screen bg-[#08080b] px-5 pb-28 pt-7 text-white">
      <div className="mx-auto max-w-[420px]">{children}</div>
    </main>
  );
}
