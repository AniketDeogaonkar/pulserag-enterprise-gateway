import React, { useEffect, useState } from "react";

const API_BASE = "http://localhost:8000";

interface QueryResult {
  answer: string;
  cache_hit: boolean;
  latency_ms: number;
  tenant_id: string;
  citations: string[];
  queryText: string;
  timestamp: string;
}

export default function App() {
  const [tenantId, setTenantId] = useState("acme-corp");
  const [query, setQuery] = useState(
    "What is our Q4 security retention policy?",
  );
  const [topK, setTopK] = useState(3);
  const [loading, setLoading] = useState(false);
  const [cacheConnected, setCacheConnected] = useState<boolean | null>(null);
  const [history, setHistory] = useState<QueryResult[]>([]);
  const [docSource, setDocSource] = useState("runbook_v1.md");
  const [docContent, setDocContent] = useState("");
  const [ingestMsg, setIngestMsg] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((res) => res.json())
      .then((data) => setCacheConnected(Boolean(data.cache_connected)))
      .catch(() => setCacheConnected(false));
  }, []);

  async function handleQuery(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/v1/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Tenant-ID": tenantId,
        },
        body: JSON.stringify({ query, top_k: topK }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setHistory((prev) => [
        {
          ...data,
          queryText: query,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
    } catch (err) {
      alert(
        `Request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleIngest(e: React.FormEvent) {
    e.preventDefault();
    if (!docContent.trim()) return;
    setIngestMsg("Indexing...");
    try {
      const res = await fetch(`${API_BASE}/v1/ingest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Tenant-ID": tenantId,
        },
        body: JSON.stringify({ source: docSource, content: docContent }),
      });
      const data = await res.json();
      setIngestMsg(
        `Indexed ${data.chunks_added} chunk(s) into ${data.tenant_id}`,
      );
      setDocContent("");
    } catch {
      setIngestMsg("Failed to ingest document.");
    }
  }

  const hits = history.filter((h) => h.cache_hit);
  const misses = history.filter((h) => !h.cache_hit);
  const avgLatency = (items: QueryResult[]) =>
    items.length
      ? (
          items.reduce((sum, x) => sum + x.latency_ms, 0) / items.length
        ).toFixed(2)
      : "0.00";

  return (
    <div
      style={{
        maxWidth: 960,
        margin: "0 auto",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
        color: "#0f172a",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: 16,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>
            PulseRAG Enterprise Gateway
          </h1>
          <p style={{ margin: "4px 0 0", color: "#475569", fontSize: 14 }}>
            Multi-Tenant RAG Console &bull; Microsoft Garnet Semantic Cache
          </p>
        </div>
        <span
          style={{
            padding: "6px 12px",
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 600,
            background: cacheConnected ? "#dcfce7" : "#fee2e2",
            color: cacheConnected ? "#166534" : "#991b1b",
          }}
        >
          Cache:{" "}
          {cacheConnected === null
            ? "Checking..."
            : cacheConnected
              ? "Garnet Connected"
              : "Offline (Fail-Open)"}
        </span>
      </header>

      {/* Telemetry Summary Cards */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 12,
          marginTop: 20,
        }}
      >
        <div
          style={{ padding: 16, border: "1px solid #e2e8f0", borderRadius: 10 }}
        >
          <div style={{ fontSize: 12, color: "#64748b" }}>Cache Hit Ratio</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {history.length
              ? `${Math.round((hits.length / history.length) * 100)}%`
              : "0%"}
          </div>
        </div>
        <div
          style={{ padding: 16, border: "1px solid #e2e8f0", borderRadius: 10 }}
        >
          <div style={{ fontSize: 12, color: "#64748b" }}>Avg Hit Latency</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#15803d" }}>
            {avgLatency(hits)} ms
          </div>
        </div>
        <div
          style={{ padding: 16, border: "1px solid #e2e8f0", borderRadius: 10 }}
        >
          <div style={{ fontSize: 12, color: "#64748b" }}>Avg Miss Latency</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#b45309" }}>
            {avgLatency(misses)} ms
          </div>
        </div>
      </section>

      {/* Query Form */}
      <form
        onSubmit={handleQuery}
        style={{
          marginTop: 24,
          padding: 16,
          border: "1px solid #e2e8f0",
          borderRadius: 10,
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Execute RAG Query</h2>
        <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
          <label style={{ flex: 1, fontSize: 13 }}>
            Tenant ID
            <input
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #cbd5e1",
              }}
            />
          </label>
          <label style={{ width: 100, fontSize: 13 }}>
            Top K
            <input
              type="number"
              min={1}
              max={10}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #cbd5e1",
              }}
            />
          </label>
        </div>
        <textarea
          rows={2}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask a question against the tenant knowledge base..."
          style={{
            width: "100%",
            padding: 10,
            borderRadius: 6,
            border: "1px solid #cbd5e1",
            marginBottom: 12,
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "10px 18px",
            borderRadius: 6,
            border: "none",
            background: "#2563eb",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {loading ? "Querying..." : "Run Query"}
        </button>
      </form>

      {/* Document Ingestion Form */}
      <form
        onSubmit={handleIngest}
        style={{
          marginTop: 16,
          padding: 16,
          border: "1px solid #e2e8f0",
          borderRadius: 10,
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Ingest Tenant Document</h2>
        <input
          value={docSource}
          onChange={(e) => setDocSource(e.target.value)}
          placeholder="Source filename (e.g. policy.md)"
          style={{
            width: "100%",
            padding: 8,
            marginBottom: 8,
            borderRadius: 6,
            border: "1px solid #cbd5e1",
          }}
        />
        <textarea
          rows={2}
          value={docContent}
          onChange={(e) => setDocContent(e.target.value)}
          placeholder="Paste document text to chunk and index for the active tenant..."
          style={{
            width: "100%",
            padding: 8,
            marginBottom: 8,
            borderRadius: 6,
            border: "1px solid #cbd5e1",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="submit"
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: "#0f172a",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Index Document
          </button>
          {ingestMsg && (
            <span style={{ fontSize: 13, color: "#475569" }}>{ingestMsg}</span>
          )}
        </div>
      </form>

      {/* Query History */}
      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 16 }}>Recent Queries ({history.length})</h2>
        {history.map((item, idx) => (
          <div
            key={idx}
            style={{
              padding: 14,
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                marginBottom: 6,
              }}
            >
              <strong>{item.queryText}</strong>
              <span>
                <span
                  style={{
                    padding: "2px 8px",
                    borderRadius: 999,
                    marginRight: 8,
                    fontWeight: 600,
                    background: item.cache_hit ? "#dcfce7" : "#fef3c7",
                    color: item.cache_hit ? "#166534" : "#92400e",
                  }}
                >
                  {item.cache_hit ? "CACHE HIT" : "CACHE MISS"}
                </span>
                <strong>{item.latency_ms} ms</strong> &bull; {item.tenant_id}
              </span>
            </div>
            <p style={{ margin: "4px 0", fontSize: 14, color: "#334155" }}>
              {item.answer}
            </p>
            {item.citations.length > 0 && (
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                Citations: {item.citations.join(", ")}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
