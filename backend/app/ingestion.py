import math
import re
from collections import Counter
from dataclasses import dataclass


@dataclass
class DocumentChunk:
    tenant_id: str
    source: str
    chunk_id: int
    text: str
    tokens: Counter


class TenantVectorStore:
    def __init__(self):
        self._chunks: list[DocumentChunk] = []

    def _tokenize(self, text: str) -> Counter:
        words = re.findall(r"[a-z0-9]+", text.lower())
        return Counter(words)

    def _cosine_similarity(self, a: Counter, b: Counter) -> float:
        intersection = set(a.keys()) & set(b.keys())
        numerator = sum(a[x] * b[x] for x in intersection)
        sum_a = sum(v * v for v in a.values())
        sum_b = sum(v * v for v in b.values())
        denom = math.sqrt(sum_a) * math.sqrt(sum_b)
        return numerator / denom if denom else 0.0

    def ingest_document(self, tenant_id: str, source: str, content: str, chunk_size: int = 40, overlap: int = 10) -> int:
        words = content.split()
        if not words:
            return 0

        step = max(1, chunk_size - overlap)
        added = 0
        for idx in range(0, len(words), step):
            chunk_text = " ".join(words[idx : idx + chunk_size])
            self._chunks.append(
                DocumentChunk(
                    tenant_id=tenant_id,
                    source=source,
                    chunk_id=added + 1,
                    text=chunk_text,
                    tokens=self._tokenize(chunk_text),
                )
            )
            added += 1
        return added

    def search(self, tenant_id: str, query: str, top_k: int = 3) -> list[DocumentChunk]:
        q_tokens = self._tokenize(query)
        scored = [
            (self._cosine_similarity(q_tokens, c.tokens), c)
            for c in self._chunks
            if c.tenant_id == tenant_id
        ]
        scored.sort(key=lambda pair: pair[0], reverse=True)
        return [chunk for score, chunk in scored[:top_k] if score > 0]