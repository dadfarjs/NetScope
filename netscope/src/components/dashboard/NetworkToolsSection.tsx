import { Link } from "@tanstack/react-router";
import { ChevronRight, Globe, Network, Smartphone, Zap } from "lucide-react";

const tools = [
  {
    icon: <Globe size={19} aria-hidden="true" />,
    title: "DNS Lookup",
    detail: "Resolve domain names",
    link: "/dns-lookup/",
  },
  {
    icon: <Zap size={19} aria-hidden="true" />,
    title: "HTTP Diagnostics",
    detail: "Inspect HTTP connectivity",
    link: "/http-diagnostics/",
  },
  {
    icon: <Network size={19} aria-hidden="true" />,
    title: "Network Monitor",
    detail: "Monitor network activity",
    link: "/network-monitor/",
  },
  {
    icon: <Smartphone size={19} aria-hidden="true" />,
    title: "Connected Devices",
    detail: "Local network devices",
    link: "/connected-devices/",
  },
];

export function NetworkToolsSection() {
  return (
    <section className="mt-8" aria-labelledby="network-tools-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="network-tools-title" className="text-sm font-medium">
          Network tools
        </h2>
        <span className="text-[10px] text-white/35">EXPLORE</span>
      </div>

      <ul className="space-y-2">
        {tools.map((tool) => (
          <li
            key={tool.title}
            className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"
          >
            <Link className="flex items-center gap-4 " to={tool.link}>
              <div className="flex size-10 items-center justify-center rounded-xl bg-white/[0.06] text-[#c5b6ff]">
                {tool.icon}
              </div>
              <div className="flex-1">
                <p className="text-sm text-white/85">{tool.title}</p>
                <p className="mt-1 text-[11px] text-white/35">{tool.detail}</p>
              </div>
              <ChevronRight
                size={17}
                className="text-white/25"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
