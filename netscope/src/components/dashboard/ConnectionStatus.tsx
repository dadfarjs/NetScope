import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type ConnectionState = "checking" | "online" | "offline";

export function ConnectionStatus() {
  const [status, setStatus] = useState<ConnectionState>("checking");

  useEffect(() => {
    let mounted = true;

    const checkConnection = async () => {
      try {
        const connected = await invoke<boolean>("check_internet");

        if (mounted) {
          setStatus(connected ? "online" : "offline");
        }
      } catch {
        if (mounted) setStatus("offline");
      }
    };

    checkConnection();

    const interval = window.setInterval(checkConnection, 10000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const config = {
    checking: {
      label: "CHECKING CONNECTION",
      color: "bg-yellow-400",
      shadow: "shadow-[0_0_10px_#facc15]",
    },
    online: {
      label: "INTERNET AVAILABLE",
      color: "bg-emerald-400",
      shadow: "shadow-[0_0_10px_#4ade80]",
    },
    offline: {
      label: "NO INTERNET CONNECTION",
      color: "bg-red-400",
      shadow: "shadow-[0_0_10px_#f87171]",
    },
  }[status];

  return (
    <div className="mb-7 flex justify-center">
      <div
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5"
        role="status"
      >
        <span
          className={`size-1.5 rounded-full ${config.color} ${config.shadow}`}
          aria-hidden="true"
        />

        <span className="text-[10px] tracking-[0.18em] text-white/50">
          {config.label}
        </span>
      </div>
    </div>
  );
}
