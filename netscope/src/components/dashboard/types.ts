export type TcpResult = {
  host: string;
  port: number;
  latencyMs: number;
};

export type MonitorSample = {
  latencyMs: number | null;
  timestamp: number;
};

export type MonitorHistoryItem = {
  id: number;
  host: string;
  port: number;
  startedAt: string;
  endedAt: string | null;
  totalSamples: number;
  successfulSamples: number;
  failedSamples: number;
  averageLatencyMs: number | null;
  packetLoss: number;
};

export type HttpResult = {
  url: string;
  status: number;
  latencyMs: number;
  contentLength: number | null;
  server: string | null;
  finalUrl: string;
};

export type MonitorStatus = "online" | "offline" | "checking";
