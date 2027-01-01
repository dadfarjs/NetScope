import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { CopyIcon } from "lucide-react";

type DnsLookupSectionProps = {
  domain: string;
  results: string[];
  error: string;
  loading: boolean;
  onDomainChange: (domain: string) => void;
  onLookup: () => void;
};

export function DnsLookupSection({
  domain,
  results,
  error,
  loading,
  onDomainChange,
  onLookup,
}: DnsLookupSectionProps) {
  return (
    <section className="mt-8" aria-labelledby="dns-lookup-title">
      <h2 id="dns-lookup-title" className="mb-4 text-sm font-medium">
        DNS Lookup
      </h2>

      <div className="rounded-3xl border border-white/[0.08] bg-[#17171e] p-5">
        <label htmlFor="dns-domain" className="sr-only">
          Domain to resolve
        </label>
        <input
          id="dns-domain"
          value={domain}
          onChange={(event) => onDomainChange(event.target.value)}
          placeholder="example.com"
          className="mb-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-[#a998f5]/60"
        />

        <button
          type="button"
          onClick={onLookup}
          disabled={loading || !domain.trim()}
          className="w-full rounded-xl bg-white/10 py-3 text-sm disabled:opacity-50"
        >
          {loading ? "Resolving..." : "Resolve Domain"}
        </button>

        {results.map((ip) => (
          <div
            key={ip}
            className="flex flex-row items-center justify-between mt-3 rounded-xl bg-black/30 p-3 font-mono text-sm "
          >
            <p className="text-emerald-400">{ip}</p>

            <button
              onClick={() => writeText(ip)}
              className="flex size-10 items-center justify-center bg-[#a78bfa]/10 text-[#c5b6ff] disabled:opacity-40"
              aria-label="Go back"
            >
              <CopyIcon
                size={19}
                className="hover:text-[#9f55ee] active:text-[#661ab8]"
              />
            </button>
          </div>
        ))}

        {error && (
          <p className="mt-3 break-all text-xs text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
