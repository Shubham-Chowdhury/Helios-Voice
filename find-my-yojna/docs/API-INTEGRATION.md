# Find My Yojna — API Integration Guide

## 1. Overview & Architecture

Find My Yojna connects a modular React frontend to a Python/FastAPI backend backed by PostgreSQL. The API layer is architected around **Interface Segregation** and **Dependency Inversion**:

- **Contracts (`I*Service`):** Domain services are specified as TypeScript interfaces.
- **Production HTTP Adapters (`Http*Service`):** Implemented using `FmyApiClient` targeting FastAPI endpoints.
- **Synthetic Mock Adapters (`Mock*Service`):** Implemented using local demonstration datasets with synthetic network delays.
- **Factory Resolution:** Automatically selects `Http*` or `Mock*` adapters based on the environment flag `VITE_FMY_USE_MOCK`.

```mermaid
graph LR
    subgraph Frontend["React UI & Views"]
        Components["UI Components / Hooks"]
    end

    subgraph ServiceLayer["Service Abstraction Layer"]
        Factory["Service Factory / index.ts"]
        Interface["IService Contract"]
        HttpImpl["Http*Service (FastAPI)"]
        MockImpl["Mock*Service (Synthetic)"]
    end

    subgraph Backend["Python / FastAPI Backend"]
        FastAPI["FastAPI /api/v1/*"]
        DB[(PostgreSQL)]
    end

    Components --> Factory
    Factory --> Interface
    Interface -.-> HttpImpl
    Interface -.-> MockImpl
    HttpImpl --> FastAPI
    FastAPI --> DB
```

---

## 2. Environment Configuration

Configure the API client using Vite environment variables:

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_FMY_API_BASE_URL` | `string` | `http://localhost:8000/api/v1` | Root URL for the FastAPI backend service |
| `VITE_FMY_USE_MOCK` | `string` | `'true'` in dev / fallback | `'true'` forces mock adapters; `'false'` connects to live backend |
| `VITE_FMY_API_TIMEOUT_MS`| `number` | `15000` | Default client request timeout in milliseconds |

Example `.env.local`:
```bash
# Connect to local FastAPI development server
VITE_FMY_API_BASE_URL=http://localhost:8000/api/v1
VITE_FMY_USE_MOCK=false
```

---

## 3. Standard Response Envelope

All endpoints return a standardized envelope conforming to `ApiResponse<T>`:

```typescript
export interface ApiResponse<T> {
  data: T;
  status: 'success' | 'error';
  message?: string;
  timestamp: string; // ISO 8601 UTC
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiError {
  code: string;
  message: string;
  status?: number;
  details?: unknown;
  timestamp: string;
  path?: string;
}
```

### Error Handling with `FmyApiError`

When an HTTP status is not 2xx, or when network failures/timeouts occur, `FmyApiClient` throws an `FmyApiError`:

```typescript
import { FmyApiError } from '@/services';

try {
  const result = await eligibilityService.evaluateEligibility(profile, schemeId);
} catch (error) {
  if (error instanceof FmyApiError) {
    console.error(`API Error [${error.code}] ${error.message} (status: ${error.status})`);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

Standard error codes:
- `VALIDATION_ERROR` (400 / 422)
- `UNAUTHENTICATED` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `RATE_LIMITED` (429)
- `INTERNAL_SERVER_ERROR` (500)
- `NETWORK_ERROR` (0)
- `TIMEOUT` (408)

---

## 4. Request Cancellation & AbortController

All service methods accept standard `RequestOptions` which support passing an `AbortSignal`. The client also enforces an internal timeout (default: 15,000ms):

```typescript
import { yojnaSchemeService } from '@/services';

const controller = new AbortController();

// Cancel request when user types or navigates away
const searchPromise = yojnaSchemeService.searchSchemes(searchTerm);

// To abort:
controller.abort();
```

---

## 5. Feature Endpoint Matrix

| Feature | Service Contract | FastAPI Endpoint | HTTP Method | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Discover** | `IYojnaSchemeService` | `/schemes` | `GET` | List schemes with category/state filters |
| **Discover** | `IYojnaSchemeService` | `/schemes/{id}` | `GET` | Retrieve full scheme details by ID |
| **Discover** | `IYojnaSchemeService` | `/schemes/slug/{slug}` | `GET` | Retrieve scheme by SEO slug |
| **Discover** | `IYojnaSchemeService` | `/schemes/search` | `GET` | Full-text scheme search |
| **Match** | `IEligibilityService` | `/eligibility/evaluate` | `POST` | Evaluate user profile against schemes |
| **Match** | `IEligibilityService` | `/eligibility/schemes/{id}` | `POST` | Evaluate eligibility for a specific scheme |
| **TrustScan** | `ITrustScanService` | `/trust-scan/verify` | `POST` | Verify URL, WhatsApp message, or scheme claim |
| **Pulse** | `IPulseService` | `/pulse/updates` | `GET` | Scheme policy amendments and deadline changes |
| **Pulse** | `IPulseService` | `/pulse/schemes/{id}` | `GET` | Updates specific to one scheme |
| **Vault** | `IDocumentService` | `/documents` | `GET` | List encrypted user document records |
| **Vault** | `IDocumentService` | `/documents/upload` | `POST` | Multipart/form-data upload |
| **Vault** | `IDocumentService` | `/documents/{id}` | `GET` | Retrieve single document metadata |
| **Vault** | `IDocumentService` | `/documents/{id}/verify`| `POST` | Trigger OCR / document verification |
| **Signals** | `ISignalsService` | `/signals` | `GET` | User notifications & alerts |
| **Signals** | `ISignalsService` | `/signals/{id}/read` | `PATCH` | Mark notification as read |
| **Signals** | `ISignalsService` | `/signals/read-all` | `POST` | Mark all notifications read |
| **Track** | `ITrackService` | `/applications` | `GET` | List submitted scheme applications |
| **Track** | `ITrackService` | `/applications/{id}` | `GET` | Track multi-stage application status |
| **You** | `IProfileService` | `/profile` | `GET` / `PUT` | User profile & privacy settings |
| **You** | `IProfileService` | `/profile/preferences` | `PATCH` | Language, notifications, accessibility |

---

## 6. Service Usage Examples

### Discovering Schemes
```typescript
import { yojnaSchemeService } from '@/services';

// Fetch all central agriculture schemes
const response = await yojnaSchemeService.listSchemes({
  category: 'agriculture',
  jurisdiction: 'central',
  page: 1,
  pageSize: 10,
});

console.log('Total schemes found:', response.data.total);
console.log('Schemes:', response.data.items);
```

### TrustScan Verification
```typescript
import { trustScanService } from '@/services';

// Verify a viral WhatsApp claim or suspicious message
const verification = await trustScanService.verifyClaim({
  content: 'Free tractor distributed under PM Yojna - click bit.ly/claim',
  type: 'message',
});

if (verification.data.status === 'fake') {
  console.warn('Scam alert! Official source:', verification.data.officialPortalUrl);
}
```

### Vault Document Upload
```typescript
import { documentService } from '@/services';

const file = new File(['dummy'], 'ration-card.pdf', { type: 'application/pdf' });

const uploadResult = await documentService.uploadDocument(
  file,
  'ration_card',
  (progress) => console.log(`Upload progress: ${progress}%`)
);

console.log('Document ID:', uploadResult.data.id);
```
