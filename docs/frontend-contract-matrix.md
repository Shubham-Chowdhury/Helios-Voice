# Frontend-to-Backend HTTP Contract Matrix

**Authority:** Extracted directly from `src/services/*.ts` and `src/types/*.ts`.  
**API Root Prefix:** `/api/v1` (Frontend default: `http://localhost:8000/api/v1`)  
**Standard Response Envelope:**  
```json
{
  "success": true,
  "data": <Payload>,
  "error": null,
  "meta": {
    "requestId": "req-...",
    "timestamp": "2026-10-21T...",
    "apiVersion": "v1"
  }
}
```

---

## Complete Route Inventory

| # | Feature / Domain | Frontend Method | HTTP | Backend Path | Query Params | Request Body Schema | Success Data Schema | Error Codes | Ownership / Auth | Target Phase |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Discover** | `yojnaSchemeService.listSchemes` | `GET` | `/schemes` | `category` (opt), `state` (opt), `jurisdiction` (opt: `central`\|`state`\|`joint`), `q` (opt), `page` (opt, int), `page_size` (opt, int) | None | `PaginatedResponse<YojnaScheme>` (`items`, `total`, `page`, `pageSize`, `totalPages`, `hasNext`, `hasPrev`) | `VALIDATION_ERROR` | Public | Phase 4 |
| 2 | **Discover** | `yojnaSchemeService.getSchemeById` | `GET` | `/schemes/{id}` | None | None | `YojnaScheme` | `SCHEME_NOT_FOUND` (404) | Public | Phase 4 |
| 3 | **Discover** | `yojnaSchemeService.getSchemeBySlug` | `GET` | `/schemes/slug/{slug}` | None | None | `YojnaScheme` | `SCHEME_NOT_FOUND` (404) | Public | Phase 4 |
| 4 | **Discover** | `yojnaSchemeService.searchSchemes` | `GET` | `/schemes/search` | `q` (required, string) | None | `List[YojnaScheme]` | `VALIDATION_ERROR` | Public | Phase 4 |
| 5 | **Match** | `eligibilityService.evaluateEligibility` | `POST` | `/matching/evaluate/{schemeId}` | None | `{ "demographics": UserDemographics }` | `SchemeEligibilityMatch` | `SCHEME_NOT_FOUND` (404), `VALIDATION_ERROR` (422) | Public / User Context | Phase 5 |
| 6 | **Match** | `eligibilityService.batchEvaluate` | `POST` | `/matching/batch-evaluate` | None | `{ "scheme_ids": List[str], "demographics": UserDemographics }` | `List[SchemeEligibilityMatch]` | `VALIDATION_ERROR` (422) | Public / User Context | Phase 5 |
| 7 | **TrustScan**| `trustScanService.verifyTarget` | `POST` | `/trust-scan/verify` | None | `{ "target": str }` | `SchemeVerificationReport` | `INVALID_TARGET` (400), `SSRF_BLOCKED` (400) | Public / Rate Limited | Phase 6 |
| 8 | **TrustScan**| `trustScanService.getReport` | `GET` | `/trust-scan/reports/{reportId}` | None | None | `SchemeVerificationReport` | `REPORT_NOT_FOUND` (404) | Public | Phase 6 |
| 9 | **TrustScan**| `trustScanService.listRecentReports` | `GET` | `/trust-scan/recent` | None | None | `List[SchemeVerificationReport]` | None | Public | Phase 6 |
| 10 | **Pulse** | `pulseService.listUpdates` | `GET` | `/pulse/updates` | `scheme_id` (opt, str) | None | `List[PulseSchemeUpdate]` | None | Public | Phase 8 |
| 11 | **Pulse** | `pulseService.getUpdate` | `GET` | `/pulse/updates/{updateId}` | None | None | `PulseSchemeUpdate` | `PULSE_UPDATE_NOT_FOUND` (404) | Public | Phase 8 |
| 12 | **Vault** | `documentService.listDocuments` | `GET` | `/vault/documents` | `user_id` (required, str) | None | `List[DocumentRecord]` | `UNAUTHENTICATED` (401), `FORBIDDEN` (403) | User Ownership | Phase 7 |
| 13 | **Vault** | `documentService.getDocument` | `GET` | `/vault/documents/{documentId}` | None | None | `DocumentRecord` | `DOCUMENT_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 7 |
| 14 | **Vault** | `documentService.uploadDocumentMetadata` | `POST` | `/vault/documents/metadata` | None | `Partial<DocumentRecord>` (`userId`, `fileName`, `fileSizeBytes`, `mimeType`, `category`, `customLabel`) | `DocumentRecord` | `VALIDATION_ERROR` (422), `FORBIDDEN` (403) | User Ownership | Phase 7 |
| 15 | **Vault** | `documentService.confirmExtractedFields` | `POST` | `/vault/documents/{documentId}/confirm` | None | `{ "fields": Record<str, str> }` | `DocumentRecord` | `DOCUMENT_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 7 |
| 16 | **Vault** | `documentService.deleteDocument` | `DELETE` | `/vault/documents/{documentId}` | None | None | `bool` (`true`) | `DOCUMENT_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 7 |
| 17 | **Signals** | `signalsService.listNotifications` | `GET` | `/signals` | `user_id` (required, str), `unread_only` (opt, bool) | None | `List[SignalNotification]` | `UNAUTHENTICATED` (401), `FORBIDDEN` (403) | User Ownership | Phase 9 |
| 18 | **Signals** | `signalsService.markAsRead` | `PATCH` | `/signals/{notificationId}/read` | None | None | `SignalNotification` | `NOTIFICATION_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 9 |
| 19 | **Signals** | `signalsService.markAllAsRead` | `POST` | `/signals/read-all` | None | `{ "user_id": str }` | `bool` (`true`) | `UNAUTHENTICATED` (401), `FORBIDDEN` (403) | User Ownership | Phase 9 |
| 20 | **Track** | `trackService.listApplications` | `GET` | `/track/applications` | `user_id` (required, str) | None | `List[SchemeApplicationRecord]` | `UNAUTHENTICATED` (401), `FORBIDDEN` (403) | User Ownership | Phase 10 |
| 21 | **Track** | `trackService.getApplication` | `GET` | `/track/applications/{applicationId}` | None | None | `SchemeApplicationRecord` | `APPLICATION_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 10 |
| 22 | **Track** | `trackService.confirmCheckpoint` | `POST` | `/track/applications/{applicationId}/checkpoints` | None | `{ "checkpoint": keyof UserConfirmationCheckpoints }` | `SchemeApplicationRecord` | `APPLICATION_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 10 |
| 23 | **You / Profile** | `profileService.getProfile` | `GET` | `/profiles/{userId}` | None | None | `UserProfile` | `PROFILE_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 3 |
| 24 | **You / Profile** | `profileService.updateProfile` | `PATCH` | `/profiles/{userId}` | None | `Partial<UserProfile>` | `UserProfile` | `PROFILE_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 3 |
| 25 | **You / Profile** | `profileService.recordConsent` | `POST` | `/profiles/{userId}/consent` | None | `ConsentRecord` | `bool` (`true`) | `PROFILE_NOT_FOUND` (404), `FORBIDDEN` (403) | User Ownership | Phase 3 |

---

## Health & Operational Endpoints
| Endpoint | Method | Response | Description |
|---|---|---|---|
| `/health/live` | `GET` | `{ "status": "ok", "timestamp": "..." }` | Liveness probe |
| `/health/ready` | `GET` | `{ "status": "ready", "database": "healthy", ... }` | Readiness probe verifying DB connectivity |
