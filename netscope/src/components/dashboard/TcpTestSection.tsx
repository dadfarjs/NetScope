import { Play } from "lucide-react";
import type { TcpResult } from "./types";

type TcpTestSectionProps = {
  host: string;
  port: string;
  loading: boolean;
  monitorActive: boolean;
  result: TcpResult | null;
  error: string;
  onHostChange: (host: string) => void;
  onPortChange: (port: string) => void;
  onRunTest: () => void;
};

export function TcpTestSection({
  host,
  port,
  loading,
  monitorActive,
  result,
  error,
  onHostChange,
  onPortChange,
  onRunTest,
}: TcpTestSectionProps) {
  const parsedPort = Number(port);
  const isPortValid =
    Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535;

  return (
    <section className="mt-9" aria-labelledby="connection-test-title">
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="connection-test-title"
          className="text-sm font-medium text-white/85"
        >
          Connection test
        </h2>
        <span className="text-[10px] tracking-widest text-white/35">
          TCP / CONNECT
        </span>
      </div>

      <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#17171e] to-[#101015] p-5 shadow-xl shadow-black/20">
        <label
          htmlFor="tcp-host"
          className="mb-2 block text-[10px] tracking-widest text-white/40"
        >
          HOST
        </label>
        <input
          id="tcp-host"
          value={host}
          onChange={(event) => onHostChange(event.target.value)}
          placeholder="example.com"
          className="mb-4 w-full rounded-xl border border-white/[0.08] bg-black/30 px-4 py-3 text-sm outline-none transition focus:border-[#a998f5]/60"
          disabled={monitorActive}
        />

        <label
          htmlFor="tcp-port"
          className="mb-2 block text-[10px] tracking-widest text-white/40"
        >
          PORT
        </label>
        <input
          id="tcp-port"
          type="number"
          min="1"
          max="65535"
          value={port}
          onChange={(event) => onPortChange(event.target.value)}
          className="mb-5 w-full rounded-xl border border-white/[0.08] bg-black/30 px-4 py-3 text-sm outline-none transition focus:border-[#a998f5]/60"
          disabled={monitorActive}
        />

        <button
          type="button"
          onClick={onRunTest}
          disabled={loading || !host.trim() || !isPortValid}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#330662] to-[#240247] py-3.5 text-sm font-semibold text-[#171321] shadow-[0_0_15px_rgba(169,146,255,0.18)] transition hover:brightness-140 disabled:opacity-50"
        >
          <Play size={16} fill="currentColor" aria-hidden="true" />
          {loading ? "Testing connection..." : "Start test"}
        </button>

        {result && (
          <p
            className="mt-4 text-center text-xs text-emerald-400"
            role="status"
          >
            Connection successful · {result.latencyMs} ms
          </p>
        )}

        {error && (
          <p
            className="mt-4 break-all text-center text-xs text-red-400"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
