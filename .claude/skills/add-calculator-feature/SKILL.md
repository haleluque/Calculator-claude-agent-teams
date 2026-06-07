---
name: add-calculator-feature
description: >-
  Implements new end-to-end features in the Calculator monorepo (Spring Boot +
  Angular) following layers, tests, and API contracts. Use when the user asks to add a feature,
  new functionality, a new endpoint, extend the calculator, integrate UI with backend, or
  expand history/evaluate.
---

# Add Calculator Feature

**Project** skill (`.cursor/skills/`). Do not copy to `~/.cursor/skills/`.

## Sources of Truth

Before writing code, read and follow:

| Document                                                              | What it provides                                                                                   |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [`AGENTS.md`](../../AGENTS.md)                                        | Architecture, API contracts (`/api/calculator/...`), edge cases (division by zero, overflow)       |
| [`.cursor/rules/backend-java.mdc`](../rules/backend-java.mdc)         | Java 21, Spring Boot 3, layers, records, no Lombok, JUnit 5                                        |
| [`.cursor/rules/frontend-angular.mdc`](../rules/frontend-angular.mdc) | Angular 17+, Signals, `@if`/`@for`, Tailwind, typed HttpClient, no `any`, Jasmine/Karma            |

## Mandatory Procedure (strict order)

Do not reorder steps. Do not advance to the next step until the current one is complete.

### ① Backend endpoint (controller + service + repository if applicable)

- Location: **only** `calculator-backend/`
- Layers: `controller → service → repository`
- Routes under `/api/calculator/...` (aligned with `AGENTS.md`)
- **Option A (history):** operations that calculate must persist via `evaluate` (orchestrated in the service + repository), not via `POST /history` — see `AGENTS.md`
- DTOs as immutable Java **records**; **no Lombok**
- Validation with `@Valid`; business errors (overflow, division by zero, etc.) per edge case table in `AGENTS.md`
- Constructor injection

### ② JUnit 5 endpoint test (`@WebMvcTest`)

- Location: `calculator-backend/src/test/...`
- At least one test per new endpoint
- Cover: happy path, input validation (400), relevant business error (4xx)
- Mock the service; do not skip this step

### ③ Angular service with typed HttpClient (TS interfaces)

- Location: **only** `calculator-frontend/`
- Interfaces/types in `src/app/models/` for request/response
- Injectable service (`providedIn: 'root'`) with typed `get<T>` / `post<T>`
- **No `any`**; map HTTP errors to user-facing messages
- Proxy/base URL consistent with `/api/calculator/...`

### ④ UI component (Signals, `@if`/`@for`, Tailwind)

- Standalone component; state with **Signals** (`signal`, `computed`)
- Native control flow: `@if`, `@for`, `@empty` — no `*ngIf` / `*ngFor`
- Styles with **Tailwind CSS**
- Show states: loading, success, error (including backend edge cases)

### ⑤ Angular component or service test

- Location: `*.spec.ts` next to the file under test
- Jasmine + Karma; `HttpTestingController` for HTTP services
- Cover: happy path, HTTP error, relevant UI state
- Do not skip this step

## Progress Checklist (copy and check off)

```markdown
## Feature: [feature name]

- [ ] ① Backend — controller + service (+ repository if applicable)
- [ ] ① Backend — records/DTOs and edge case handling per AGENTS.md
- [ ] ② Backend — `@WebMvcTest` test (happy path + 400 + business error)
- [ ] ③ Frontend — TS interfaces + typed HttpClient service
- [ ] ④ Frontend — standalone component (Signals, @if/@for, Tailwind)
- [ ] ⑤ Frontend — Jasmine spec (service and/or component)
- [ ] Verified — code only in `calculator-backend/` and `calculator-frontend/`
- [ ] Verified — no Lombok, no `any`
```

## Concrete Example: History CSV Export

**User request:** "Add CSV export of history"

### ① Backend

- New endpoint: `GET /api/calculator/history/export` (or `POST` if filters are required in the body)
- **Controller:** returns `Content-Type: text/csv` or JSON with URL/base64 per agreed design
- **Service:** fetches history via repository, serializes CSV rows (header: id, operandA, operandB, operator, result, createdAt)
- **Repository:** reuse existing history query; do not duplicate persistence
- Edge cases: empty history → CSV with header only, or documented `404`/`204` response

### ② Backend test

- `@WebMvcTest` of the export controller
- Tests: history with data → 200 + CSV body; empty history; service error → 5xx

### ③ Frontend service

- `HistoryExportResponse` interface or typed `Blob`
- Method `exportHistory(): Observable<Blob>` using `HttpClient.get` + `responseType: 'blob'`

### ④ UI

- "Export CSV" button in the history view (Tailwind)
- Signal `exporting = signal(false)`; `@if (exporting())` spinner; `@if (error())` error message
- Download via `URL.createObjectURL` + temporary anchor

### ⑤ Frontend test

- Service spec: verifies GET, headers, and received blob
- Component spec: clicking export triggers the service; shows error on failure

## What NOT to Do

| Forbidden                                                                          | Reason                                                         |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Skipping tests (steps ② and ⑤)                                                     | Minimum coverage required by project rules                     |
| Code outside `calculator-backend/` or `calculator-frontend/`                       | Monorepo convention (`AGENTS.md`)                              |
| Lombok (`@Data`, `@Builder`, etc.)                                                 | Backend rule — use records                                     |
| TypeScript `any`                                                                   | Frontend rule — use interfaces and `unknown` + guards          |
| `*ngIf`, `*ngFor` in new code                                                      | Use `@if` / `@for` control flow                                |
| Inventing API routes other than `/api/calculator/...` without updating `AGENTS.md` | Single documented contract                                     |
| Exposing or using `POST /api/calculator/history` in v1                             | Out of scope — persist only via `evaluate` (Option A)          |
| Business logic in controllers or components                                        | Belongs in the service (backend/frontend per layer)            |

## Wrap-up

After completing all 5 steps, summarize for the user: endpoints added, files touched, tests added, and how to manually test (backend + UI).
