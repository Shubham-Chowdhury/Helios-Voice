"""Models index aggregating all database entities."""

from app.db.base import Base
from app.models.automation import AutomationReportRecord
from app.models.document import DocumentVaultRecord
from app.models.eligibility import EligibilityEvaluationRecord
from app.models.pulse import PulseUpdateRecord
from app.models.rag import RAGChunkRecord, RAGDocumentRecord
from app.models.scheme import SchemeRecord
from app.models.signals import SignalNotificationRecord
from app.models.track import ApplicationRecord
from app.models.trust_scan import TrustScanReportRecord
from app.models.user import ConsentAuditRecord, UserProfileRecord, UserRecord

__all__ = [
    "ApplicationRecord",
    "AutomationReportRecord",
    "Base",
    "ConsentAuditRecord",
    "DocumentVaultRecord",
    "EligibilityEvaluationRecord",
    "PulseUpdateRecord",
    "RAGChunkRecord",
    "RAGDocumentRecord",
    "SchemeRecord",
    "SignalNotificationRecord",
    "TrustScanReportRecord",
    "UserProfileRecord",
    "UserRecord",
]
