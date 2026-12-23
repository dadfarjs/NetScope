import { Link } from "@tanstack/react-router";
import { ReactNode } from "react";

type NavLinkProps = {
  to: "/" | "/tests" | "/history" | "/settings/settings";
  icon: ReactNode;
  label: string;
  active?: boolean;
};

function NavLink({ to, icon, label, active = false }: NavLinkProps) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`flex flex-col relative items-center gap-1 bg-transparent! after:absolute after:bottom-0 after:left-1/2 after:h-[2px] after:w-0 after:-translate-x-1/2 after:bg-white after:transition-all after:duration-300 hover:after:w-1/2 border-0! ${
        active ? "text-[#c5b6ff]!" : " text-gray-100!"
      }`}
    >
      {icon}
      <span className="text-[9px]">{label}</span>
    </Link>
  );
}

export { NavLink };
