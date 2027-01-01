import { Activity, History, Settings, Zap } from "lucide-react";
import { NavLink } from "./NavLink";

export function BottomNavigation() {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-6 left-1/2 z-20 flex w-[calc(100%-40px)] max-w-[390px] -translate-x-1/2 items-center justify-around rounded-full border border-white/10 bg-[#17171d]/95 px-4 pt-3 pb-2 shadow-2xl shadow-black/60 backdrop-blur-xl"
    >
      <NavLink to="/" icon={<Activity size={19} />} label="Home" active />
      <NavLink to="/tests" icon={<Zap size={19} />} label="Tests" />
      <NavLink to="/history" icon={<History size={19} />} label="History" />
      <NavLink
        to="/settings/settings"
        icon={<Settings size={19} />}
        label="Settings"
      />
    </nav>
  );
}
