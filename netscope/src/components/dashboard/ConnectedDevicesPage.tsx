import {
  ArrowLeft,
  RefreshCw,
  Smartphone,
  Monitor,
  Laptop,
  Tablet,
  Tv,
  Gamepad2,
  Printer,
  Router,
  Wifi,
  Cable,
  Globe,
  ShieldCheck,
  Network,
  Radio,
} from "lucide-react";

type DeviceType =
  | "phone"
  | "tablet"
  | "desktop"
  | "laptop"
  | "tv"
  | "console"
  | "printer"
  | "router"
  | "unknown";

type ConnectionType = "wifi" | "ethernet" | "unknown";

export type ConnectedDevice = {
  id: string;
  name: string;
  type: DeviceType;
  operatingSystem?: string | null;
  ipAddress: string;
  macAddress?: string | null;
  manufacturer?: string | null;
  connection: ConnectionType;
  isRouter?: boolean;
};

export type RouterInfo = {
  name?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  gatewayIp?: string | null;
  macAddress?: string | null;
  firmware?: string | null;
  protocol?: string | null;
  frequency?: string | null;
  channel?: string | null;
  security?: string | null;
  subnet?: string | null;
  dnsServers?: string[];
};

type ConnectedDevicesPageProps = {
  devices: ConnectedDevice[];
  router: RouterInfo | null;
  loading: boolean;
  error?: string | null;
  onRefresh: () => void;
  onBack: () => void;
};

function DeviceIcon({ type, size = 20 }: { type: DeviceType; size?: number }) {
  const icons = {
    phone: Smartphone,
    tablet: Tablet,
    desktop: Monitor,
    laptop: Laptop,
    tv: Tv,
    console: Gamepad2,
    printer: Printer,
    router: Router,
    unknown: Network,
  };

  const Icon = icons[type];

  return <Icon size={size} aria-hidden="true" />;
}

function InfoItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] tracking-wider text-white/35">{label}</p>
      <p className="mt-1 truncate text-xs text-white/80">
        {value || "Unknown"}
      </p>
    </div>
  );
}

function ConnectionBadge({ connection }: { connection: ConnectionType }) {
  const isWifi = connection === "wifi";

  return (
    <span className="flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2 py-1 text-[9px] text-white/55">
      {isWifi ? <Wifi size={11} /> : <Cable size={11} />}
      {connection === "wifi"
        ? "WIRELESS"
        : connection === "ethernet"
          ? "WIRED"
          : "UNKNOWN"}
    </span>
  );
}

export function ConnectedDevicesPage({
  devices,
  router,
  loading,
  error,
  onRefresh,
  onBack,
}: ConnectedDevicesPageProps) {
  const connectedDevices = devices.filter((device) => !device.isRouter);

  return (
    <main className="min-h-screen w-full bg-[#09090f] px-5 pb-28 pt-6 text-white">
      {/* Header */}
      <header className="mb-7 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex size-14 items-center justify-center rounded-2xl border border-[#292936] bg-[#a78bfa]/10 text-[#c5b6ff] hover:bg-[#22212e] disabled:opacity-40"
          aria-label="Go back"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="text-center">
          <h1 className="text-sm font-semibold">Connected Devices</h1>
          <p className="mt-1 text-[10px] text-white/35">
            LOCAL NETWORK DISCOVERY
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex size-14 items-center justify-center rounded-2xl border border-[#292936] bg-[#a78bfa]/10 text-[#c5b6ff] hover:bg-[#22212e] disabled:opacity-40"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
        </button>
      </header>

      {/* Summary */}
      <section className="mb-6 rounded-2xl border border-[#39304f] bg-[#15121f] p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] tracking-widest text-white/40">
              DISCOVERED DEVICES
            </p>
            <p className="mt-2 text-3xl font-semibold">
              {connectedDevices.length}
            </p>
            <p className="mt-1 text-[10px] text-white/35">
              Devices found on your local network
            </p>
          </div>

          <div className="flex size-12 items-center justify-center rounded-2xl bg-[#a78bfa]/10 text-[#c5b6ff]">
            <Network size={23} />
          </div>
        </div>

        <div className="mt-4 flex gap-5 border-t border-white/[0.07] pt-3">
          <div className="flex items-center gap-2 text-[10px] text-white/50">
            <Wifi size={13} className="text-[#c5b6ff]" />
            {
              connectedDevices.filter((d) => d.connection === "wifi").length
            }{" "}
            Wireless
          </div>

          <div className="flex items-center gap-2 text-[10px] text-white/50">
            <Cable size={13} className="text-emerald-400" />
            {
              connectedDevices.filter((d) => d.connection === "ethernet").length
            }{" "}
            Wired
          </div>
        </div>
      </section>

      {/* Device list */}
      <section aria-labelledby="devices-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="devices-heading" className="text-sm font-medium">
            Devices
          </h2>
          <span className="text-[10px] text-white/30">
            {loading ? "SCANNING..." : "LOCAL NETWORK"}
          </span>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {loading && devices.length === 0 && (
          <div className="rounded-2xl border border-[#39304f] bg-[#15121f] p-8 text-center">
            <RefreshCw
              size={22}
              className="mx-auto animate-spin text-[#c5b6ff]"
            />
            <p className="mt-3 text-xs text-white/50">
              Scanning local network...
            </p>
          </div>
        )}

        {!loading && connectedDevices.length === 0 && (
          <div className="rounded-2xl border border-[#39304f] bg-[#15121f] p-8 text-center">
            <Network size={25} className="mx-auto text-white/25" />
            <p className="mt-3 text-sm text-white/60">No devices found</p>
            <p className="mt-1 text-[10px] text-white/30">
              Refresh to scan your local network.
            </p>
          </div>
        )}

        <div className="space-y-2">
          {connectedDevices.map((device) => (
            <article
              key={device.id}
              className="rounded-2xl border border-[#39304f] bg-[#15121f] p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-14 items-center justify-center rounded-2xl border border-[#292936] bg-[#a78bfa]/10 text-[#c5b6ff] hover:bg-[#22212e] disabled:opacity-40">
                  {device?.type ? (
                    <DeviceIcon type={device?.type} size={19} />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white/90">
                    {device.name || "Unknown device"}
                  </p>
                  <p className="mt-1 text-[10px] capitalize text-white/35">
                    {device.type} · {device.operatingSystem || "Unknown OS"}
                  </p>
                </div>

                <ConnectionBadge connection={device.connection} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-white/[0.06] pt-3">
                <InfoItem label="IP ADDRESS" value={device.ipAddress} />
                <InfoItem label="MAC ADDRESS" value={device.macAddress} />
                <InfoItem label="MANUFACTURER" value={device.manufacturer} />
                <InfoItem
                  label="CONNECTION"
                  value={
                    device.connection === "wifi"
                      ? "Wireless"
                      : device.connection === "ethernet"
                        ? "Ethernet"
                        : "Unknown"
                  }
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Router information */}
      <section className="mt-8" aria-labelledby="router-heading">
        <div className="mb-3 flex items-center gap-2">
          <Router size={17} className="text-[#c5b6ff]" />
          <h2 id="router-heading" className="text-sm font-medium">
            Router Information
          </h2>
        </div>

        <div className="mb-6 rounded-2xl border border-[#39304f] bg-[#15121f] p-4">
          <div className="flex items-center gap-3 border-b border-white/[0.07] pb-4">
            <div className="flex size-11 items-center justify-center rounded-xl bg-[#a78bfa]/10 text-[#c5b6ff]">
              <Router size={21} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {router?.name || "Default Gateway"}
              </p>
              <p className="mt-1 text-[10px] text-white/35">
                {router?.manufacturer || "Router manufacturer unknown"}
              </p>
            </div>

            <ShieldCheck size={18} className="text-emerald-400" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
            <InfoItem label="MANUFACTURER" value={router?.manufacturer} />
            <InfoItem label="MODEL" value={router?.model} />
            <InfoItem label="GATEWAY IP" value={router?.gatewayIp} />
            <InfoItem label="MAC ADDRESS" value={router?.macAddress} />
            <InfoItem label="FIRMWARE" value={router?.firmware} />
            <InfoItem label="PROTOCOL" value={router?.protocol} />
            <InfoItem label="FREQUENCY" value={router?.frequency} />
            <InfoItem label="CHANNEL" value={router?.channel} />
            <InfoItem label="SECURITY" value={router?.security} />
            <InfoItem label="SUBNET" value={router?.subnet} />
          </div>

          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <div className="mb-2 flex items-center gap-2">
              <Globe size={13} className="text-white/40" />
              <p className="text-[10px] tracking-wider text-white/40">
                DNS SERVERS
              </p>
            </div>

            {router?.dnsServers?.length ? (
              <div className="flex flex-wrap gap-2">
                {router.dnsServers.map((dns) => (
                  <span
                    key={dns}
                    className="rounded-lg bg-white/[0.05] px-2 py-1 text-[10px] text-white/60"
                  >
                    {dns}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/30">Unknown</p>
            )}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/[0.035] p-3">
            <Radio size={14} className="mt-0.5 shrink-0 text-white/35" />
            <p className="text-[10px] leading-relaxed text-white/35">
              Only publicly available network information is displayed. Private
              credentials and router passwords are never collected.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
