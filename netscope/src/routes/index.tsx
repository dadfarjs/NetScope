
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { invoke } from "@tauri-apps/api/core";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Globe,
  History,
  Network,
  Play,
  Settings,
  Smartphone,
  Wifi,
  Zap,
} from "lucide-react";

type TcpResult = {
  host: string;
  port: number;
  latencyMs: number;
};
type HttpResult = {
  url: string;
  status: number;
  latencyMs: number;
  contentLength: number | null;
  server: string | null;
  finalUrl: string;
};

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
      const [host, setHost] = useState("google.com");
      const [port, setPort] = useState("443");
      const [loading, setLoading] = useState(false);
      const [result, setResult] = useState<TcpResult | null>(null);
      const [error, setError] = useState("");

    const [domain, setDomain] = useState("google.com");
    const [dnsResults, setDnsResults] = useState<string[]>([]);
    const [dnsError, setDnsError] = useState("");
    const [dnsLoading, setDnsLoading] = useState(false);

    const [url, setUrl] = useState("https://google.com");
    const [httpResult, setHttpResult] = useState<HttpResult | null>(null);
    const [httpError, setHttpError] = useState("");
    const [httpLoading, setHttpLoading] = useState(false);

    const [monitorActive, setMonitorActive] = useState(false);
    const [monitorSamples, setMonitorSamples] = useState<number[]>([]);
    const [monitorStatus, setMonitorStatus] = useState<
      "online" | "offline" | "checking"
    >("checking");

    const monitorBusy = useRef(false);

async function runDnsLookup() {
  setDnsLoading(true);
  setDnsError("");
  setDnsResults([]);

  try {
    const response = await invoke<string[]>("dns_lookup", {
      domain,
    });

    setDnsResults(response);
  } catch (error) {
    setDnsError(String(error));
  } finally {
    setDnsLoading(false);
  }
}

async function runHttpCheck() {
  setHttpLoading(true);
  setHttpError("");
  setHttpResult(null);

  try {
    const response = await invoke<HttpResult>("http_check", {
      url,
    });

    setHttpResult(response);
  } catch (error) {
    setHttpError(String(error));
  } finally {
    setHttpLoading(false);
  }
}
  async function runTcpTest() {
    if (!("__TAURI_INTERNALS__" in window)) {
      setError("Open NetScope through the Tauri app.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await invoke<TcpResult>("tcp_check", {
        host: host.trim(),
        port: Number(port),
      });

      setResult(response);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }
useEffect(() => {
  if (!monitorActive) return;

  let mounted = true;

  const checkNetwork = async () => {
    if (monitorBusy.current) return;

    monitorBusy.current = true;
    setMonitorStatus("checking");

    try {
      const response = await invoke<TcpResult>("tcp_check", {
        host: host.trim(),
        port: Number(port),
      });

      if (!mounted) return;

      setMonitorStatus("online");
      setMonitorSamples((previous) =>
        [...previous, response.latencyMs].slice(-30)
      );
    } catch {
      if (!mounted) return;

      setMonitorStatus("offline");
      setMonitorSamples((previous) =>
        [...previous, 0].slice(-30)
      );
    } finally {
      monitorBusy.current = false;
    }
  };

  void checkNetwork();

  const interval = window.setInterval(checkNetwork, 3000);

  return () => {
    mounted = false;
    window.clearInterval(interval);
  };
}, [monitorActive, host, port]);


const maxLatency = Math.max(...monitorSamples, 1);

const chartPoints = monitorSamples
  .map((value, index) => {
    const x =
      monitorSamples.length <= 1
        ? 160
        : (index / (monitorSamples.length - 1)) * 320;

    const y = 90 - (value / maxLatency) * 75;

    return `${x},${y}`;
  })
  .join(" ");

  return (
    <main className="min-h-screen bg-[#08080b] px-5 pb-28 pt-7 text-white">
      <div className="mx-auto max-w-[420px]">

        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <button className="rounded-full border border-white/10 p-2.5 text-white/60">
            <Settings size={19} />
          </button>

          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-full bg-white text-black">
              <Wifi size={18} />
            </div>
            <span className="text-lg font-semibold tracking-[0.12em]">
              NETSCOPE
            </span>
          </div>

          <button className="rounded-full border border-white/10 p-2.5 text-white/60">
            <History size={19} />
          </button>
        </header>

        {/* Connection status */}
        <div className="mb-7 flex justify-center">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
            <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#4ade80]" />
            <span className="text-[10px] tracking-[0.18em] text-white/50">
              NETWORK AVAILABLE
            </span>
          </div>
        </div>

        {/* Main speed test area */}
        <section className="text-center">
          <p className="text-[10px] tracking-[0.3em] text-white/35">
            NETWORK DIAGNOSTICS
          </p>

          <h1 className="mt-3 text-4xl font-light tracking-tight">
            {loading ? "Testing" : result ? "Connected" : "Ready"}
          </h1>

          <div className="relative mx-auto my-8 flex size-[270px] items-center justify-center">
            <div className="absolute inset-2 rounded-full border border-white/[0.04]" />
            <div className="absolute inset-5 rounded-full border border-white/[0.06]" />
            <div className="absolute inset-9 rounded-full border border-white/[0.08]" />

            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,_rgba(180,160,255,0.12)_0%,_transparent_68%)]" />

            <div onClick={runTcpTest} className="relative flex size-44 flex-col items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-[#24232c] via-[#111116] to-[#09090c] shadow-[0_0_55px_rgba(174,151,255,0.12),inset_0_1px_20px_rgba(255,255,255,0.06)]">
              <div className="absolute inset-2 rounded-full border border-white/[0.04]" />
              <Wifi
                size={30}
                strokeWidth={1.2}
                className="mb-3 text-[#c5b6ff]"
              />
              <span className="text-4xl font-extralight tracking-tighter">
                {result ? result.latencyMs.toFixed(2) : "--"}
              </span>
              <span className="mt-1 text-[10px] tracking-[0.25em] text-white/40">
                {result ? "MILLISECONDS" : "LATENCY"}
              </span>
            </div>

            <div className="absolute left-[22px] top-[68px] size-2 rounded-full bg-[#b8a5ff] shadow-[0_0_15px_#b8a5ff]" />
            <div className="absolute right-[22px] bottom-[65px] size-1.5 rounded-full bg-white/70" />
          </div>

          <p className="text-xs text-white/35">
            {result
              ? `${result.host}:${result.port}`
              : "Measure your network connection"}
          </p>
        </section>

        {/* Metrics */}
        <section className="mt-8 grid grid-cols-3 gap-3">
          <Metric
            icon={<ArrowDown size={15} />}
            label="DOWNLOAD"
            value="--"
            unit="Mbps"
          />
          <Metric
            icon={<ArrowUp size={15} />}
            label="UPLOAD"
            value="--"
            unit="Mbps"
          />
          <Metric
            icon={<Activity size={15} />}
            label="LATENCY"
            value={result ? String(result.latencyMs.toFixed(4)) : "--"}
            unit="ms"
          />
        </section>

        {/* TCP test */}
        <section className="mt-9">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-white/85">
              Connection test
            </h2>
            <span className="text-[10px] tracking-widest text-white/35">
              TCP / CONNECT
            </span>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#17171e] to-[#101015] p-5 shadow-xl shadow-black/20">
            <label className="mb-2 block text-[10px] tracking-widest text-white/40">
              HOST
            </label>
            <input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="example.com"
              className="mb-4 w-full rounded-xl border border-white/[0.08] bg-black/30 px-4 py-3 text-sm outline-none transition focus:border-[#a998f5]/60"
            />

            <label className="mb-2 block text-[10px] tracking-widest text-white/40">
              PORT
            </label>
            <input
              type="number"
              min="1"
              max="65535"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className="mb-5 w-full rounded-xl border border-white/[0.08] bg-black/30 px-4 py-3 text-sm outline-none transition focus:border-[#a998f5]/60"
            />

            <button
              onClick={runTcpTest}
              disabled={
                loading ||
                !host.trim() ||
                Number(port) < 1 ||
                Number(port) > 65535
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9baff] to-[#9580e8] py-3.5 text-sm font-semibold text-[#171321] shadow-[0_0_25px_rgba(169,146,255,0.18)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Play size={16} fill="currentColor" />
              {loading ? "Testing connection..." : "Start test"}
            </button>

            {result && (
              <p className="mt-4 text-center text-xs text-emerald-400">
                Connection successful · {result.latencyMs} ms
              </p>
            )}

            {error && (
              <p className="mt-4 break-all text-center text-xs text-red-400">
                {error}
              </p>
            )}
          </div>
        </section>


{/* DNS Lookup */}
<section className="mt-8">
  <h2 className="mb-4 text-sm font-medium">DNS Lookup</h2>

  <div className="rounded-3xl border border-white/[0.08] bg-[#17171e] p-5">
    <input
      value={domain}
      onChange={(e) => setDomain(e.target.value)}
      placeholder="example.com"
      className="mb-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-[#a998f5]/60"
    />

    <button
      onClick={runDnsLookup}
      disabled={dnsLoading || !domain.trim()}
      className="w-full rounded-xl bg-white/10 py-3 text-sm disabled:opacity-50"
    >
      {dnsLoading ? "Resolving..." : "Resolve Domain"}
    </button>

    {dnsResults.map((ip) => (
      <div
        key={ip}
        className="mt-3 rounded-xl bg-black/30 p-3 font-mono text-sm text-emerald-400"
      >
        {ip}
      </div>
    ))}

    {dnsError && (
      <p className="mt-3 break-all text-xs text-red-400">{dnsError}</p>
    )}
  </div>
</section>

        {/* HTTP Diagnostics */}
        <section className="mt-8">
          <h2 className="mb-4 text-sm font-medium">HTTP Diagnostics</h2>

          <div className="rounded-3xl border border-white/[0.08] bg-[#17171e] p-5">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="mb-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-[#a998f5]/60"
            />

            <button
              onClick={runHttpCheck}
              disabled={httpLoading || !url.trim()}
              className="w-full rounded-xl bg-white/10 py-3 text-sm disabled:opacity-50"
            >
              {httpLoading ? "Checking..." : "Check HTTP"}
            </button>

            {httpResult && (
              <div className="mt-4 space-y-3 rounded-xl bg-black/30 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/40">HTTP Status</span>
                  <span className="text-emerald-400">{httpResult.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Response Time</span>
                  <span>{httpResult.latencyMs.toFixed(2)} ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Content Length</span>
                  <span>{httpResult.contentLength ?? "Unknown"}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/40">Server</span>
                  <span className="break-all text-right">{httpResult.server ?? "Unknown"}</span>
                </div>
                <div className="break-all text-xs text-white/40">
                  Final URL: {httpResult.finalUrl}
                </div>
              </div>
            )}

            {httpError && (
              <p className="mt-3 break-all text-xs text-red-400">{httpError}</p>
            )}
          </div>
        </section>


        {/* Network Monitor */}
        <section className="mt-9">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium">Network Monitor</h2>

            <span className={`text-[10px] tracking-widest ${
              monitorStatus === "online"
                ? "text-emerald-400"
                : monitorStatus === "offline"
                  ? "text-red-400"
                  : "text-white/40"
            }`}>
              {monitorStatus.toUpperCase()}
            </span>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-[#17171e] p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-white/40">TCP connection latency</p>
                <p className="mt-1 text-3xl font-light">
                  {monitorSamples.length > 0 &&
                  monitorSamples[monitorSamples.length - 1] > 0
                    ? `${monitorSamples[monitorSamples.length - 1].toFixed(1)} ms`
                    : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-white/[0.05] p-3 text-[#c5b6ff]">
                <Activity size={22} />
              </div>
            </div>

            <div className="rounded-2xl bg-black/30 p-3">
              <svg
                viewBox="0 0 320 100"
                className="h-28 w-full overflow-visible"
                preserveAspectRatio="none"
              >
                {[25, 50, 75].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="320"
                    y2={y}
                    stroke="white"
                    strokeOpacity="0.08"
                    strokeDasharray="4 5"
                  />
                ))}

                {monitorSamples.length > 1 && (
                  <polyline
                    points={chartPoints}
                    fill="none"
                    stroke="#b9a5ff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </svg>

              {monitorSamples.length === 0 && (
                <p className="text-center text-xs text-white/30">
                  Start monitoring to collect measurements
                </p>
              )}
            </div>

            <div className="mt-4 flex justify-between text-xs text-white/40">
              <span>{monitorSamples.length} measurements</span>
              <span>3 second interval</span>
            </div>

            <div className="my-5 grid grid-cols-[1fr_100px] gap-3">
              <input
                value={host}
                onChange={(e) => {setMonitorActive(false);setHost(e.target.value)}}
                placeholder="google.com"
                className="min-w-0 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#a998f5]/60"
              />

              <input
                type="number"
                min="1"
                max="65535"
                value={port}
                onChange={(e) => {setMonitorActive(false);setPort(e.target.value)}}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#a998f5]/60"
              />
            </div>
            <button
              onClick={() => setMonitorActive((active) => !active)}
              className={`mt-5 w-full rounded-xl py-3.5 text-sm font-semibold transition ${
                monitorActive
                  ? "border border-red-400/20 bg-red-400/10 text-red-400"
                  : "bg-gradient-to-r from-[#c9baff] to-[#9580e8] text-[#171321]"
              }`}
            >
              {monitorActive ? "Stop Monitoring" : "Start Monitoring"}
            </button>
          </div>
        </section>



        {/* Tools */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium">Network tools</h2>
            <span className="text-[10px] text-white/35">EXPLORE</span>
          </div>

          <div className="space-y-2">
            <Tool icon={<Globe size={19} />} title="DNS Lookup" detail="Resolve domain names" />
            <Tool icon={<Zap size={19} />} title="HTTP Diagnostics" detail="Inspect HTTP connectivity" />
            <Tool icon={<Network size={19} />} title="Network Monitor" detail="Monitor network activity" />
            <Tool icon={<Smartphone size={19} />} title="Connected Devices" detail="Local network devices" />
          </div>
        </section>

        {/* Bottom navigation */}
        <nav className="fixed bottom-4 left-1/2 z-20 flex w-[calc(100%-40px)] max-w-[390px] -translate-x-1/2 items-center justify-around rounded-full border border-white/10 bg-[#17171d]/95 px-4 py-3 shadow-2xl shadow-black/60 backdrop-blur-xl">
          <NavItem icon={<Activity size={19} />} label="Home" active />
          <NavItem icon={<Zap size={19} />} label="Tests" />
          <NavItem icon={<History size={19} />} label="History" />
          <NavItem icon={<Settings size={19} />} label="Settings" />
        </nav>
      </div>
    </main>
  );
}

function Metric({
  icon,
  label,
  value,
  unit,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  unit: string;
}) {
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

function Tool({
  icon,
  title,
  detail,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <button className="flex w-full items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 text-left transition hover:bg-white/[0.06]">
      <div className="flex size-10 items-center justify-center rounded-xl bg-white/[0.06] text-[#c5b6ff]">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm text-white/85">{title}</p>
        <p className="mt-1 text-[11px] text-white/35">{detail}</p>
      </div>
      <ChevronRight size={17} className="text-white/25" />
    </button>
  );
}

function NavItem({
  icon,
  label,
  active = false,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <button className={`flex flex-col items-center gap-1 ${
      active ? "text-[#c5b6ff]" : "text-white/35"
    }`}>
      {icon}
      <span className="text-[9px]">{label}</span>
    </button>
  );
}
