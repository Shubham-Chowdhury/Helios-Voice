"""Base Ingestion Adapter and Canonical Schema for Public Welfare Sources."""

import abc
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any


@dataclass
class IngestedDocument:
    source_name: str
    source_url: str
    external_id: str
    title: str
    raw_content: str
    category: str | None = None
    state: str | None = "All India"
    ministry: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)
    retrieved_at: datetime = field(default_factory=lambda: datetime.now(UTC))


class BaseIngestionAdapter(abc.ABC):
    """Abstract interface for external government welfare data ingestion."""

    @property
    @abc.abstractmethod
    def source_name(self) -> str:
        """Unique key for the source."""

    @property
    @abc.abstractmethod
    def base_url(self) -> str:
        """Official root URL for the source."""

    @abc.abstractmethod
    async def fetch_documents(self) -> list[IngestedDocument]:
        """Fetch, parse, and yield standardized public welfare documents."""
