# System Architecture: PulseRAG Enterprise Gateway

## 1. High-Level Architecture
PulseRAG follows an **event-driven, fail-open gateway architecture** separating the **read path (low-latency query serving)** from the **write path (asynchronous document ingestion)**.

```text
                       ┌─────────────────────────────┐
                       │   React + TypeScript UI     │
                       │  (Query Console & Metrics)  │
                       └──────────────┬──────────────┘
                                      │ HTTPS / REST
                                      ▼
                       ┌─────────────────────────────┐
                       │  FastAPI Gateway (Stateless)│
                       │  - X-Tenant-ID Middleware   │
                       │  - Latency Instrumentation  │
                       └──────┬───────────────┬──────┘
                              │               │
            [1] Cache Lookup  │               │ [3] Publish Doc Event
            (Fail-Open RESP)  ▼               ▼
              ┌───────────────────┐     ┌───────────────────┐
              │ Microsoft Garnet  │     │   Apache Kafka    │
              │ (Semantic Cache)  │     │ (Ingestion Topic) │
              └───────────────────┘     └─────────┬─────────┘
                                                  │
            [2] Cache Miss                        ▼
                              │         ┌───────────────────┐
                              ▼         │  Async Consumer   │
              ┌───────────────────┐     │  (Chunk + Embed)  │
              │ Vector Retriever  │◄────┴───────────────────┘
              │ (Tenant-Filtered) │
              └─────────┬─────────┘
                        │
                        ▼
              ┌───────────────────┐
              │   LLM Generator   │
              │ (Grounded Answer) │
              └───────────────────┘