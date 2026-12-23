import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type {
  HttpResult,
  MonitorHistoryItem,
  MonitorSample,
  MonitorStatus,
  TcpResult,
} from "../../components/dashboard/types";

export function useDashboard() {
  const [host, setHost] = useState("google.com");
  const [port, setPort] = useState("443");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TcpResult | null>(null);
  const [error, setError] = useState("");
  const [monitorHistory, setMonitorHistory] = useState<MonitorHistoryItem[]>(
    [],
  );
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [domain, setDomain] = useState("google.com");
  const [dnsResults, setDnsResults] = useState<string[]>([]);
  const [dnsError, setDnsError] = useState("");
  const [dnsLoading, setDnsLoading] = useState(false);
  const [url, setUrl] = useState("https://google.com");
  const [httpResult, setHttpResult] = useState<HttpResult | null>(null);
  const [httpError, setHttpError] = useState("");
  const [httpLoading, setHttpLoading] = useState(false);
  const [monitorSessionId, setMonitorSessionId] = useState<number | null>(null);
  const [monitorActive, setMonitorActive] = useState(false);
  const [monitorSamples, setMonitorSamples] = useState<MonitorSample[]>([]);
  const [monitorStatus, setMonitorStatus] = useState<MonitorStatus>("checking");

  const monitorBusy = useRef(false);

  async function loadMonitorHistory() {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await invoke<MonitorHistoryItem[]>(
        "get_monitor_history",
        { limit: 20 },
      );
      setMonitorHistory(response);
    } catch (error) {
      setHistoryError(String(error));
    } finally {
      setHistoryLoading(false);
    }
  }

  async function runDnsLookup() {
    setDnsLoading(true);
    setDnsError("");
    setDnsResults([]);

    try {
      const response = await invoke<string[]>("dns_lookup", { domain });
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
      const response = await invoke<HttpResult>("http_check", { url });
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
    } catch (error) {
      setError(String(error));
    } finally {
      setLoading(false);
    }
  }

  async function startMonitoring() {
    try {
      const sessionId = await invoke<number>("start_monitor_session", {
        host: host.trim(),
        port: Number(port),
      });
      setMonitorSessionId(sessionId);
      setMonitorActive(true);
    } catch (error) {
      console.error("Failed to start monitoring:", error);
    }
  }

  async function stopMonitoring() {
    if (monitorSessionId !== null) {
      try {
        await invoke("end_monitor_session", {
          sessionId: monitorSessionId,
        });
      } catch (error) {
        console.error("Failed to end monitoring session:", error);
      }
    }

    setMonitorActive(false);
    setMonitorSessionId(null);
    await loadMonitorHistory();
  }

  useEffect(() => {
    if (!monitorActive || monitorSessionId === null) return;

    let mounted = true;

    const checkNetwork = async () => {
      if (monitorBusy.current) return;

      monitorBusy.current = true;
      let latencyMs: number | null = null;

      try {
        const response = await invoke<TcpResult>("monitor_check", {
          host: host.trim(),
          port: Number(port),
        });
        latencyMs = response.latencyMs;
      } catch (error) {
        console.error("Monitor check failed:", error);
      }

      try {
        await invoke("save_monitor_sample", {
          sessionId: monitorSessionId,
          latencyMs,
        });
      } catch (error) {
        console.error("Failed to save monitor sample:", error);
      }

      if (mounted) {
        setMonitorSamples((previousSamples) =>
          [
            ...previousSamples,
            {
              latencyMs,
              timestamp: Date.now(),
            },
          ].slice(-30),
        );
        setMonitorStatus(latencyMs === null ? "offline" : "online");
      }

      monitorBusy.current = false;
    };

    checkNetwork();
    const intervalId = window.setInterval(checkNetwork, 3000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [monitorActive, monitorSessionId, host, port]);

  useEffect(() => {
    loadMonitorHistory();
  }, []);

  const successfulSamples = monitorSamples.flatMap((sample) =>
    sample.latencyMs === null ? [] : [sample.latencyMs],
  );
  const maxLatency = Math.max(1, ...successfulSamples);
  const chartPoints = successfulSamples
    .map((sample, index) => {
      const x =
        successfulSamples.length > 1
          ? (index / (successfulSamples.length - 1)) * 320
          : 160;
      const y = 90 - (sample / maxLatency) * 80;
      return `${x},${y}`;
    })
    .join(" ");
  const failedSamples = monitorSamples.filter(
    (sample) => sample.latencyMs === null,
  ).length;
  const packetLoss = monitorSamples.length
    ? (failedSamples / monitorSamples.length) * 100
    : 0;
  const averageLatency = successfulSamples.length
    ? successfulSamples.reduce((sum, sample) => sum + sample, 0) /
      successfulSamples.length
    : 0;
  const jitter =
    successfulSamples.length > 1
      ? successfulSamples
          .slice(1)
          .reduce(
            (sum, current, index) =>
              sum + Math.abs(current - successfulSamples[index]),
            0,
          ) /
        (successfulSamples.length - 1)
      : 0;

  return {
    host,
    setHost,
    port,
    setPort,
    loading,
    setLoading,
    result,
    error,
    setError,
    monitorHistory,
    historyLoading,
    historyError,
    domain,
    setDomain,
    dnsResults,
    dnsError,
    dnsLoading,
    url,
    setUrl,
    httpResult,
    httpError,
    httpLoading,
    monitorActive,
    monitorSamples,
    monitorStatus,
    chartPoints,
    packetLoss,
    averageLatency,
    jitter,
    loadMonitorHistory,
    runDnsLookup,
    runHttpCheck,
    runTcpTest,
    startMonitoring,
    stopMonitoring,
    setMonitorHistory,
  };
}
