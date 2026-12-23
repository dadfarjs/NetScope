import type { HttpResult } from "./types";

type HttpDiagnosticsSectionProps = {
  url: string;
  result: HttpResult | null;
  error: string;
  loading: boolean;
  onUrlChange: (url: string) => void;
  onCheck: () => void;
};

export function HttpDiagnosticsSection({
  url,
  result,
  error,
  loading,
  onUrlChange,
  onCheck,
}: HttpDiagnosticsSectionProps) {
  return (
    <section className="mt-8" aria-labelledby="http-diagnostics-title">
      <h2 id="http-diagnostics-title" className="mb-4 text-sm font-medium">
        HTTP Diagnostics
      </h2>

      <div className="rounded-3xl border border-white/[0.08] bg-[#17171e] p-5">
        <label htmlFor="http-url" className="sr-only">
          URL to check
        </label>
        <input
          id="http-url"
          value={url}
          onChange={(event) => onUrlChange(event.target.value)}
          placeholder="https://example.com"
          autoComplete="url"
          className="mb-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-[#a998f5]/60"
        />

        <button
          type="button"
          onClick={onCheck}
          disabled={loading || !url.trim()}
          className="w-full rounded-xl bg-white/10 py-3 text-sm disabled:opacity-50"
        >
          {loading ? "Checking..." : "Check HTTP"}
        </button>

        {result && (
          <div className="mt-4 space-y-3 rounded-xl bg-black/30 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-white/40">HTTP Status</span>
              <span className="text-emerald-400">{result.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Response Time</span>
              <span>{result.latencyMs.toFixed(2)} ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Content Length</span>
              <span>{result.contentLength ?? "Unknown"}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-white/40">Server</span>
              <span className="break-all text-right">
                {result.server ?? "Unknown"}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-white/40">Final URL</span>
              <span className="break-all text-right">{result.finalUrl}</span>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 break-all text-xs text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
