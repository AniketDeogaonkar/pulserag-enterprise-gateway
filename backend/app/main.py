import time
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.cache import SemanticCache
from app.ingestion import TenantVectorStore

app = FastAPI(title="PulseRAG Enterprise Gateway", version="1.0.0")

# Allow local Vite React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

cache = SemanticCache(host="localhost", port=6379)
store = TenantVectorStore()

# Seed sample enterprise knowledge for immediate testing
store.ingest_document(
    tenant_id="acme-corp",
    source="security_policy_2026.md",
    content=(
        "Acme Corp Q4 security retention policy requires all audit logs to be stored "
        "in encrypted cold storage for 7 years. Multi-tenant RAG caches must use SHA-256 "
        "tenant-prefixed keys and enforce fail-open behavior if Garnet or Redis is unreachable."
    ),
)


class IngestRequest(BaseModel):
    source: str = Field(..., min_length=1)
    content: str = Field(..., min_length=10)


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1)
    top_k: int = Field(default=3, ge=1, le=10)


class QueryResponse(BaseModel):
    answer: str
    cache_hit: bool
    latency_ms: float
    tenant_id: str
    citations: list[str]


@app.get("/health")
async def health():
    garnet_ok = await cache.ping()
    return {
        "status": "healthy",
        "service": "pulserag-gateway",
        "cache_connected": garnet_ok,
    }


@app.post("/v1/ingest")
async def ingest(
    req: IngestRequest,
    x_tenant_id: str = Header(default="acme-corp"),
):
    chunks_added = store.ingest_document(x_tenant_id, req.source, req.content)
    return {
        "status": "indexed",
        "tenant_id": x_tenant_id,
        "source": req.source,
        "chunks_added": chunks_added,
    }


@app.post("/v1/query", response_model=QueryResponse)
async def execute_rag_query(
    req: QueryRequest,
    x_tenant_id: str = Header(default="acme-corp"),
):
    start = time.perf_counter()

    # 1. Fail-open cache lookup in Microsoft Garnet
    try:
        cached = await cache.get(x_tenant_id, req.query)
        if cached:
            latency = (time.perf_counter() - start) * 1000
            return QueryResponse(
                answer=cached["answer"],
                cache_hit=True,
                latency_ms=round(latency, 2),
                tenant_id=x_tenant_id,
                citations=cached["citations"],
            )
    except Exception:
        pass

    # 2. Tenant-isolated vector retrieval
    matches = store.search(x_tenant_id, req.query, top_k=req.top_k)
    if not matches:
        answer = f"No indexed documents matched your query for tenant '{x_tenant_id}'."
        citations: list[str] = []
    else:
        context = " ".join(m.text for m in matches)
        answer = f"Grounded answer for '{x_tenant_id}': {context}"
        citations = [f"{m.source}#chunk={m.chunk_id}" for m in matches]

    payload = {"answer": answer, "citations": citations}

    # 3. Populate cache
    try:
        await cache.set(x_tenant_id, req.query, payload)
    except Exception:
        pass

    latency = (time.perf_counter() - start) * 1000
    return QueryResponse(
        answer=answer,
        cache_hit=False,
        latency_ms=round(latency, 2),
        tenant_id=x_tenant_id,
        citations=citations,
    )