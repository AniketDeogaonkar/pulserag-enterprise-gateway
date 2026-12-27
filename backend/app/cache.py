import hashlib
import json
import redis.asyncio as redis


class SemanticCache:
    def __init__(self, host: str = "localhost", port: int = 6379):
        self.client = redis.Redis(host=host, port=port, decode_responses=True)

    def _build_key(self, tenant_id: str, query: str) -> str:
        normalized = query.strip().lower()
        digest = hashlib.sha256(f"{tenant_id}:{normalized}".encode()).hexdigest()
        return f"rag:cache:{tenant_id}:{digest}"

    async def get(self, tenant_id: str, query: str) -> dict | None:
        key = self._build_key(tenant_id, query)
        raw = await self.client.get(key)
        return json.loads(raw) if raw else None

    async def set(self, tenant_id: str, query: str, payload: dict, ttl_seconds: int = 3600):
        key = self._build_key(tenant_id, query)
        await self.client.setex(key, ttl_seconds, json.dumps(payload))

    async def ping(self) -> bool:
        try:
            return bool(await self.client.ping())
        except Exception:
            return False