import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./App.css";

function App() {
  const [host, setHost] = useState("google.com");
  const [port, setPort] = useState("443");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function checkConnection(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult("");

    try {
      const response = await invoke<string>("tcp_check", {
        host,
        port: Number(port),
      });

      setResult(response);
    } catch (error) {
      setResult(String(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>NetScope</h1>
      <h2>TCP Connection Test</h2>

      <form onSubmit={checkConnection}>
        <input
          value={host}
          onChange={(e) => setHost(e.target.value)}
          placeholder="Host"
          required
        />

        <input
          type="number"
          value={port}
          onChange={(e) => setPort(e.target.value)}
          placeholder="Port"
          min="1"
          max="65535"
          required
        />

        <button disabled={loading}>
          {loading ? "Testing..." : "Test Connection"}
        </button>
      </form>

      <p>{result}</p>
    </main>
  );
}

export default App;