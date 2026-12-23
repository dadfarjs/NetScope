import { Wifi } from "lucide-react";
import type { TcpResult } from "./types";

type SpeedTestSectionProps = {
  loading: boolean;
  result: TcpResult | null;
  onRunTest: () => void;
};

export function SpeedTestSection({
  loading,
  result,
  onRunTest,
}: SpeedTestSectionProps) {
  return (
    <section
      className="text-center"
      aria-labelledby="network-diagnostics-title"
    >
      <p className="text-[10px] tracking-[0.3em] text-white/35">
        NETWORK DIAGNOSTICS
      </p>

      <h1
        id="network-diagnostics-title"
        className="mt-3 text-4xl font-light tracking-tight"
        aria-live="polite"
      >
        {loading ? "Testing" : result ? "Connected" : "Ready"}
      </h1>

      <div className="relative mx-auto my-8 flex size-[270px] items-center justify-center">
        <div className="absolute inset-2 rounded-full border border-white/[0.04]" />
        <div className="absolute inset-5 rounded-full border border-white/[0.06]" />
        <div className="absolute inset-9 rounded-full border border-white/[0.08]" />

        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,_rgba(180,160,255,0.12)_0%,_transparent_68%)]" />

        <button
          type="button"
          onClick={onRunTest}
          disabled={loading}
          aria-label="Run TCP connection test"
          className="relative flex size-44 flex-col  items-center justify-center rounded-full! border border-white/10 bg-gradient-to-br from-[#24232c] via-[#111116] to-[#09090c] shadow-[0_0_55px_rgba(174,151,255,0.12),inset_0_1px_20px_rgba(255,255,255,0.06)] disabled:cursor-wait"
        >
          <span className="absolute inset-2 rounded-full border border-white/[0.04]" />
          <Wifi
            size={30}
            strokeWidth={1.2}
            className="mb-3 text-[#c5b6ff]"
            aria-hidden="true"
          />
          <span className="text-4xl font-extralight tracking-tighter">
            {result ? result.latencyMs.toFixed(2) : "--"}
          </span>
          <span className="mt-1 text-[10px] tracking-[0.25em] text-white/40">
            {result ? "MILLISECONDS" : "LATENCY"}
          </span>
        </button>

        <div
          className="absolute left-[22px] top-[68px] size-2 rounded-full bg-[#b8a5ff] shadow-[0_0_15px_#b8a5ff]"
          aria-hidden="true"
        />
        <div
          className="absolute right-[22px] bottom-[65px] size-1.5 rounded-full bg-white/70"
          aria-hidden="true"
        />
      </div>

      <p className="text-xs text-white/35">
        {result
          ? `${result.host}:${result.port}`
          : "Measure your network connection"}
      </p>
    </section>
  );
}
