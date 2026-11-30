import hashlib
import math
import re
import threading
import unicodedata
from collections import OrderedDict
from typing import Any, Sequence, TypedDict
from urllib.parse import quote


class RetrievalSource(TypedDict):
    title: str
    url: str
    excerpt: str


_CHUNK_SIZE = 1200
_CHUNK_OVERLAP = 180
_MAX_CHUNKS = 80
_MAX_RESULTS = 5
_MIN_RELEVANCE_SCORE = 0.15
_EMBEDDING_CACHE_SIZE = 2048
_embedding_cache: OrderedDict[tuple[str, str], list[float]] = OrderedDict()
_cache_lock = threading.Lock()
_QUERY_ALIASES = (
    ("national id", "জাতীয় পরিচয়পত্র"),
    ("nid card", "জাতীয় পরিচয়পত্র"),
    ("jatio porichoypotro", "জাতীয় পরিচয়পত্র"),
    ("nid", "জাতীয় পরিচয়পত্র"),
    ("jonmo nibondhon", "জন্ম নিবন্ধন"),
    ("jonom nibondhon", "জন্ম নিবন্ধন"),
    ("pradhan montri", "প্রধানমন্ত্রী"),
    ("prodhan montri", "প্রধানমন্ত্রী"),
    ("bortomane", "বর্তমান"),
    ("bortomaaner", "বর্তমান"),
    ("prodhanmontri", "প্রধানমন্ত্রী"),
    ("pradhanmontri", "প্রধানমন্ত্রী"),
    ("bortoman", "বর্তমান"),
    ("sorkar", "সরকার"),
    ("shorkar", "সরকার"),
    ("sheba", "সেবা"),
    ("seba", "সেবা"),
    ("passport", "পাসপোর্ট"),
    ("namjari", "নামজারি"),
    ("bhumi", "ভূমি"),
    ("chakri", "চাকরি"),
    ("niyog", "নিয়োগ"),
    ("britti", "বৃত্তি"),
    ("abedon", "আবেদন"),
    ("bcs", "বিসিএস"),
    ("fee", "ফি"),
    ("fees", "ফি"),
    ("deadline", "শেষ তারিখ"),
)
_SORTED_QUERY_ALIASES = tuple(
    sorted(_QUERY_ALIASES, key=lambda item: len(item[0]), reverse=True)
)


def normalize_retrieval_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text).casefold()
    for alias, canonical in _SORTED_QUERY_ALIASES:
        normalized = re.sub(
            rf"(?<!\w){re.escape(alias)}(?!\w)",
            canonical,
            normalized,
        )
    normalized = "".join(
        character
        if character.isspace() or unicodedata.category(character)[0] in ("L", "M", "N")
        else " "
        for character in normalized
    )
    return " ".join(normalized.split())


def _chunks(source: RetrievalSource) -> list[tuple[RetrievalSource, str]]:
    excerpt = source["excerpt"].strip()
    if not excerpt:
        return []

    chunks = []
    start = 0
    while start < len(excerpt):
        end = min(start + _CHUNK_SIZE, len(excerpt))
        if end < len(excerpt):
            boundary = excerpt.rfind(" ", start, end)
            if boundary > start + _CHUNK_SIZE // 2:
                end = boundary
        chunk_text = excerpt[start:end].strip()
        if chunk_text:
            chunks.append((source, chunk_text))
        if end == len(excerpt):
            break
        start = max(start + 1, end - _CHUNK_OVERLAP)
    return chunks


def _cache_key(model: str, task: str, text: str) -> tuple[str, str]:
    digest = hashlib.sha256(f"{task}\0{text}".encode("utf-8")).hexdigest()
    return model, digest


def _get_cached_embedding(key: tuple[str, str]) -> list[float] | None:
    with _cache_lock:
        embedding = _embedding_cache.get(key)
        if embedding is not None:
            _embedding_cache.move_to_end(key)
            return embedding
    return None


def _cache_embedding(key: tuple[str, str], embedding: list[float]) -> None:
    with _cache_lock:
        _embedding_cache[key] = embedding
        _embedding_cache.move_to_end(key)
        while len(_embedding_cache) > _EMBEDDING_CACHE_SIZE:
            _embedding_cache.popitem(last=False)


async def _embed_texts(
    texts: list[str],
    tasks: list[str],
    model: str,
    api_key: str,
    client: Any,
) -> list[list[float]]:
    keys = [_cache_key(model, task, text) for text, task in zip(texts, tasks, strict=True)]
    results: list[list[float] | None] = [_get_cached_embedding(key) for key in keys]
    missing_indices = [index for index, result in enumerate(results) if result is None]

    if missing_indices:
        response = await client.post(
            "https://generativelanguage.googleapis.com/v1beta/"
            f"models/{quote(model, safe='')}:batchEmbedContents",
            headers={"x-goog-api-key": api_key},
            json={
                "requests": [
                    {
                        "model": f"models/{model}",
                        "content": {"parts": [{"text": texts[index]}]},
                        "taskType": tasks[index],
                    }
                    for index in missing_indices
                ]
            },
        )
        response.raise_for_status()
        embeddings = response.json()["embeddings"]
        if len(embeddings) != len(missing_indices):
            raise ValueError("Gemini returned a different number of embeddings than requested.")

        for index, item in zip(missing_indices, embeddings, strict=True):
            values = item["values"]
            if (
                not isinstance(values, list)
                or not values
                or any(not isinstance(value, (int, float)) or not math.isfinite(value) for value in values)
            ):
                raise ValueError("Gemini returned an invalid embedding vector.")
            embedding = [float(value) for value in values]
            _cache_embedding(keys[index], embedding)
            results[index] = embedding

    if any(result is None for result in results):
        raise ValueError("Gemini did not return every requested embedding.")
    return [result for result in results if result is not None]


def _cosine_similarity(left: list[float], right: list[float]) -> float:
    if len(left) != len(right):
        return 0.0
    left_norm = math.sqrt(sum(value * value for value in left))
    right_norm = math.sqrt(sum(value * value for value in right))
    if not left_norm or not right_norm:
        return 0.0
    return sum(a * b for a, b in zip(left, right, strict=True)) / (left_norm * right_norm)


def _lexical_score(query: str, source: RetrievalSource, excerpt: str) -> float:
    query_tokens = set(re.findall(r"\w+", normalize_retrieval_text(query)))
    if not query_tokens:
        return 0.0
    title_tokens = set(re.findall(r"\w+", normalize_retrieval_text(source["title"])))
    body_tokens = set(re.findall(r"\w+", normalize_retrieval_text(excerpt)))
    title_matches = len(query_tokens & title_tokens)
    body_matches = len(query_tokens & body_tokens)
    return min(1.0, (title_matches * 2 + body_matches) / (len(query_tokens) * 2))


def retrieve_sources_lexically(
    message: str,
    sources: Sequence[RetrievalSource],
) -> list[RetrievalSource]:
    chunks = [
        chunk
        for source in sources
        for chunk in _chunks(source)
    ][: _MAX_CHUNKS]
    ranked_chunks = [
        (_lexical_score(message, source, excerpt), source, excerpt)
        for source, excerpt in chunks
    ]
    ranked_chunks.sort(key=lambda result: result[0], reverse=True)

    selected: list[RetrievalSource] = []
    seen_urls: set[str] = set()
    for score, source, excerpt in ranked_chunks:
        if score < _MIN_RELEVANCE_SCORE:
            break
        if source["url"] in seen_urls:
            continue
        selected.append({**source, "excerpt": excerpt})
        seen_urls.add(source["url"])
        if len(selected) == _MAX_RESULTS:
            break
    return selected


async def retrieve_sources(
    message: str,
    sources: Sequence[RetrievalSource],
    settings: Any,
    client: Any,
) -> list[RetrievalSource]:
    chunks = [
        chunk
        for source in sources
        for chunk in _chunks(source)
    ][: _MAX_CHUNKS]
    if not chunks:
        return []

    texts = [
        normalize_retrieval_text(f"title: {source['title']} | text: {excerpt}")
        for source, excerpt in chunks
    ]
    tasks = ["RETRIEVAL_DOCUMENT"] * len(texts)
    texts.insert(0, normalize_retrieval_text(message))
    tasks.insert(0, "RETRIEVAL_QUERY")

    embeddings = await _embed_texts(
        texts,
        tasks,
        settings.gemini_embedding_model,
        settings.gemini_api_key,
        client,
    )
    query_embedding = embeddings[0]
    if any(len(embedding) != len(query_embedding) for embedding in embeddings[1:]):
        raise ValueError("Gemini returned embedding vectors with inconsistent dimensions.")
    ranked_chunks = []
    for (source, excerpt), embedding in zip(chunks, embeddings[1:], strict=True):
        semantic_score = _cosine_similarity(query_embedding, embedding)
        lexical_score = _lexical_score(message, source, excerpt)
        score = 0.7 * semantic_score + 0.3 * lexical_score
        ranked_chunks.append((score, source, excerpt))

    ranked_chunks.sort(key=lambda result: result[0], reverse=True)
    selected: list[RetrievalSource] = []
    seen_urls: set[str] = set()
    for _score, source, excerpt in ranked_chunks:
        if _score < _MIN_RELEVANCE_SCORE:
            break
        if source["url"] in seen_urls:
            continue
        selected.append({**source, "excerpt": excerpt})
        seen_urls.add(source["url"])
        if len(selected) == _MAX_RESULTS:
            break
    return selected
