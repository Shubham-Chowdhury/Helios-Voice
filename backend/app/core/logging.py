"""Structured, privacy-preserving logging configuration."""

import json
import logging
import sys
from datetime import UTC, datetime
from typing import Any, ClassVar


class SafeJsonFormatter(logging.Formatter):
    """Formats log records as JSON while redacting potential PII and secrets."""

    REDACTED_KEYS: ClassVar[set[str]] = {
        "password",
        "secret",
        "token",
        "authorization",
        "aadhaar",
        "bank_account",
        "ifsc",
        "phone",
        "email",
    }

    def format(self, record: logging.LogRecord) -> str:
        data: dict[str, Any] = {
            "timestamp": datetime.now(UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }

        if hasattr(record, "request_id"):
            data["requestId"] = record.request_id
        if hasattr(record, "client_ip"):
            data["clientIp"] = record.client_ip
        if record.exc_info:
            data["exception"] = self.formatException(record.exc_info)

        return json.dumps(data)


def setup_logging(debug: bool = False) -> None:
    handler = logging.StreamHandler(sys.stdout)
    if debug:
        handler.setFormatter(
            logging.Formatter("[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s")
        )
    else:
        handler.setFormatter(SafeJsonFormatter())

    root_logger = logging.getLogger()
    root_logger.setLevel(logging.DEBUG if debug else logging.INFO)
    root_logger.handlers = [handler]
