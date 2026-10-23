"""Document Parsing, Normalization, and Semantic Chunking for Welfare RAG."""

import hashlib
import re
from dataclasses import dataclass, field


@dataclass
class ProcessedChunk:
    chunk_index: int
    section_title: str
    chunk_text: str
    chunk_hash: str
    token_count: int
    metadata: dict = field(default_factory=dict)


def clean_text(raw: str) -> str:
    """Normalize whitespace, currency symbols, and formatting noise."""
    if not raw:
        return ""
    # Strip HTML tags if present
    cleaned = re.sub(r"<[^>]+>", " ", raw)
    # Standardize currency
    cleaned = re.sub(r"\bRs\.?\s*", "₹", cleaned)
    # Normalize multiple newlines and spaces
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def compute_sha256(data: str | bytes) -> str:
    """Compute deterministic SHA-256 hex digest of string or raw bytes."""
    raw = data if isinstance(data, bytes) else data.strip().encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def estimate_tokens(text: str) -> int:
    """Fast conservative word-to-token count estimation."""
    return max(1, len(text.split()) * 4 // 3)


def semantic_chunk_document(
    title: str,
    raw_content: str,
    max_chunk_tokens: int = 300,
    overlap_tokens: int = 40,
    base_metadata: dict | None = None,
) -> list[ProcessedChunk]:
    """Break welfare document into cohesive, contextualized semantic chunks.
    
    Identifies natural policy sections (Eligibility, Benefits, Documents, Steps)
    and attaches scheme title context to ensure dense vector retrieval quality.
    """
    cleaned = clean_text(raw_content)
    if not cleaned:
        return []

    # Section header detection pattern
    section_pattern = re.compile(
        r"(?:^|\n)(#{1,3}\s+.*|\b(?:Eligibility|Criteria|Benefits|Application Process|How to Apply|Required Documents|Checklist|Overview|Guidelines|Objectives)\b[^\n:]*:?)",
        re.IGNORECASE,
    )

    # Split into sections based on recognized headers
    matches = list(section_pattern.finditer(cleaned))
    sections: list[tuple[str, str]] = []

    if not matches:
        sections.append(("Overview", cleaned))
    else:
        # Pre-header text
        if matches[0].start() > 0:
            pre_text = cleaned[: matches[0].start()].strip()
            if pre_text:
                sections.append(("Overview", pre_text))

        for i, match in enumerate(matches):
            header = match.group(0).strip("# \n:")
            start = match.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(cleaned)
            content = cleaned[start:end].strip()
            if content:
                sections.append((header, content))

    chunks: list[ProcessedChunk] = []
    chunk_index = 0

    for section_title, section_body in sections:
        words = section_body.split()
        if not words:
            continue

        # If section fits within max tokens
        if estimate_tokens(section_body) <= max_chunk_tokens:
            chunk_body = f"[Scheme: {title}] [Section: {section_title}]\n{section_body}"
            chunks.append(
                ProcessedChunk(
                    chunk_index=chunk_index,
                    section_title=section_title,
                    chunk_text=chunk_body,
                    chunk_hash=compute_sha256(chunk_body),
                    token_count=estimate_tokens(chunk_body),
                    metadata={**(base_metadata or {}), "section": section_title},
                )
            )
            chunk_index += 1
        else:
            # Sub-chunk with sliding window overlap
            words_per_chunk = max_chunk_tokens * 3 // 4
            overlap_words = overlap_tokens * 3 // 4
            step = max(1, words_per_chunk - overlap_words)

            for w_idx in range(0, len(words), step):
                window_words = words[w_idx : w_idx + words_per_chunk]
                if not window_words:
                    break
                sub_text = " ".join(window_words)
                chunk_body = f"[Scheme: {title}] [Section: {section_title} Part {chunk_index + 1}]\n{sub_text}"
                chunks.append(
                    ProcessedChunk(
                        chunk_index=chunk_index,
                        section_title=section_title,
                        chunk_text=chunk_body,
                        chunk_hash=compute_sha256(chunk_body),
                        token_count=estimate_tokens(chunk_body),
                        metadata={**(base_metadata or {}), "section": section_title},
                    )
                )
                chunk_index += 1
                if w_idx + words_per_chunk >= len(words):
                    break

    return chunks
