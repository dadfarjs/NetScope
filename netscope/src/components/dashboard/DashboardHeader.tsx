import { Link } from "@tanstack/react-router";
import { History, Settings, Wifi } from "lucide-react";

export function DashboardHeader() {
  return (
    <header className="mb-8 flex items-center justify-between">
      <Link
        to="/settings/settings"
        aria-label="Open settings"
        className="rounded-full border border-white/10 hover:border-[#661ab8] p-2.5 text-white/60"
      >
        <Settings size={19} aria-hidden="true" />
      </Link>

      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-white text-black">
          <Wifi size={18} aria-hidden="true" />
        </div>
        <span className="text-lg font-semibold tracking-[0.12em]">
          NETSCOPE
        </span>
      </div>

      <Link
        to="/history"
        aria-label="Open monitoring history"
        className="rounded-full border border-white/10 p-2.5 text-white/60"
      >
        <History size={19} aria-hidden="true" />
      </Link>
    </header>
  );
}
