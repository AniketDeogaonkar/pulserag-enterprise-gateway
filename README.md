---

## 3. `README.md` (Portfolio-Ready)

```markdown
# PulseRAG Enterprise Gateway

> High-concurrency, multi-tenant **Enterprise RAG & Semantic Caching Gateway** built with **FastAPI**, **Apache Kafka**, **Microsoft Garnet**, and **React + TypeScript**.

![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB.svg)
![Cache](https://img.shields.io/badge/Cache-Microsoft%20Garnet%20%2F%20Redis-red.svg)
![Streaming](https://img.shields.io/badge/Streaming-Apache%20Kafka-black.svg)

---

## Overview

**PulseRAG Enterprise Gateway** solves the latency, cost, and tenant-isolation bottlenecks of production RAG systems. It sits between enterprise clients and LLM/vector backends to provide sub-5ms cached responses, fail-open resilience, and asynchronous Kafka-backed document ingestion.

### Key Highlights
* **Multi-Tenant Isolation:** Strict `X-Tenant-ID` scoping across cache keys (`rag:cache:{tenant_id}:{sha256}`) and retrieval filters.
* **Fail-Open Semantic Caching:** Powered by **Microsoft Garnet** (RESP-compatible Redis alternative) to eliminate duplicate inference calls without becoming a single point of failure.
* **Event-Driven Ingestion:** Decoupled document chunking and embedding pipeline backed by **Apache Kafka**.
* **Built-in Telemetry:** Every API response includes exact server-side execution latency (`latency_ms`), `cache_hit` status, and source citations.

---

## Architecture & Docs
* [Product Requirements Document (`docs/PRD.md`)](./docs/PRD.md)
* [System Architecture (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)

---

## Project Structure
```text
pulserag-enterprise-gateway/
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI gateway & latency telemetry
│   │   └── cache.py         # Async Microsoft Garnet / Redis client
│   └── requirements.txt
└── README.md