# Calculator App

Full-stack calculator with history. Angular 17 frontend + Spring Boot 3 backend.

## UI (before redesign)

![Calculadora antes del rediseño](docs/screenshots/calculator-before-redesign.png)

## UI (after redesign)

![Calculadora después del rediseño](docs/screenshots/calculator-after-redesign.png)

The calculator was rebuilt to look and behave like the **Windows Calculator**: a single display you build up with an on-screen keypad instead of separate input fields.

- **Operations** — binary `+`, `−`, `×`, `÷`, modulo `%`, and power `xʸ`; unary square `x²`, square root `√`, and reciprocal `1/x`; plus a local negate `±`.
- **Editing** — `CE` (clear entry), `C` (clear all), `⌫` (backspace), operation chaining (`5 + 3 = 8`, then `+ 2 = 10`), and physical-keyboard input.
- **History** — every successful calculation is saved (newest first); the **"Borrar historial"** button clears it. Errors are shown in the display and never persisted.
- **Look & feel** — dark theme (Tailwind CSS), fully in Spanish. Arithmetic runs on the backend (overflow / division guards + persistence); only `±` is a local sign flip.

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 17, Tailwind CSS, Angular Signals |
| Backend | Spring Boot 3.3, Java 21 |
| Database | H2 (in-memory) |
| Testing | JUnit 5 + Mockito / Jasmine + Karma |

## Getting Started

**1. Start the backend** (requires Java 21 + Maven):
```bash
cd calculator-backend
mvn spring-boot:run
# API available at http://localhost:8080
```

**2. Start the frontend** (requires Node.js):
```bash
cd calculator-frontend
npm install
npm start
# App available at http://localhost:4200
```

The frontend dev server proxies `/api/*` requests to the backend automatically.

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/calculator/evaluate` | Evaluate an expression |
| `GET` | `/api/calculator/history` | Get calculation history (newest first) |
| `DELETE` | `/api/calculator/history` | Clear all history (`204 No Content`) |

### Evaluate request body

Binary operation — operators `+`, `-`, `*`, `/`, `%`, `^`:
```json
{ "operandA": 10, "operandB": 2, "operator": "+" }
```

Unary operation — operators `sqrt`, `sqr`, `reciprocal`, sent **without** `operandB`:
```json
{ "operandA": 9, "operator": "sqrt" }
```

Both return `{ "result": <number> }` and persist to history on success.

Errors return the shape `{ "code": "...", "message": "..." }`: `400 VALIDATION_ERROR` for bad input, and `422` for `DIVISION_BY_ZERO`, `OVERFLOW`, `INVALID_OPERATOR`, or `NEGATIVE_SQUARE_ROOT`.

## Running Tests

```bash
# Backend
cd calculator-backend
mvn test

# Frontend
cd calculator-frontend
npm test
```

## How this was built — Claude Code Agent Teams

This redesign wasn't written by a single agent editing files one after another. It was built with **Claude Code Agent Teams** via the `/build-with-agent-team` skill: a **lead** agent plans the work and defines the interfaces, then several **teammate** agents build different layers **in parallel**.

### What was requested

> Rebuild the simple two-input calculator (two number fields + an operator dropdown) so it looks and behaves like the **Windows Calculator** — an on-screen keypad with a single display you build up by clicking — and add power `xʸ`, square `x²`, square root `√`, reciprocal `1/x`, negate `±`, the edit actions `CE` / `C` / `⌫`, and a "clear all history" action.

The detailed plan lives in [`.agents/plans/windows-calculator-plan.md`](.agents/plans/windows-calculator-plan.md). It was launched with:

```
/build-with-agent-team @.agents/plans/windows-calculator-plan.md 3
```

where the first argument is the plan and `3` is the team size.

### The `build-with-agent-team` skill

The skill turns a plan document into a coordinated multi-agent build. The lead:

1. **Reads the plan** and decides the team structure (here: 3 agents, split along ownership boundaries).
2. **Defines the integration contracts up front** — exact endpoint URLs, request/response shapes, status codes, and the component's public API. This is the crucial step: agreed contracts are what let agents build simultaneously without diverging on interfaces.
3. **Spawns all agents at once**, each with its file ownership, the contract it *produces* and the contract it *consumes*, any cross-cutting concerns, and a validation checklist.
4. **Coordinates** while they work — relaying messages and mediating any contract change.
5. **Validates end-to-end** once every teammate reports done.

### How Agent Teams works (mechanics)

| Concept | Tool / behavior |
|---------|-----------------|
| Team + shared task list | `TeamCreate` (a team maps 1:1 to a task list) |
| Tasks & dependencies | `TaskCreate` / `TaskUpdate` with `owner` and `blockedBy` |
| Spawning teammates | the `Agent` tool with `team_name` + `name` |
| Communication | `SendMessage` (by name); messages are delivered to the lead automatically |
| Lifecycle | teammates go idle between turns; the lead ends the run with a `shutdown_request` |

Teammates own **disjoint** sets of files, so they share a single working tree without git conflicts — no separate branches or worktrees needed.

### The team that built this

| Agent | Owns | Validated with |
|-------|------|----------------|
| `backend` | `calculator-backend/` — new ops, `NegativeSquareRootException`, `DELETE` endpoint, tests | `mvn test` → 18/18 |
| `frontend-api` | `models/` + `calculator-api.service.ts` — the typed HTTP layer | type-check + contract match |
| `frontend-ui` | the calculator component (`.ts` / `.html` / `.spec.ts`) + dark theme | `npm run build` + headless Karma → 19/19 |

Build order: `backend` ∥ `frontend-api` ∥ `frontend-ui` → joint frontend build → lead end-to-end validation. Three lead-authored contracts kept the layers aligned:

- **HTTP API** — `evaluate` (binary vs unary bodies), `history`, and `DELETE history`, with exact status codes and the shared `{ code, message }` error shape.
- **Frontend service** — `EvaluateRequest.operandB` optional and `clearHistory(): Observable<void>`.
- **Component API** — the exact signals and methods the template binds to (`inputDigit`, `applyBinaryOperator`, `applyUnaryOperator`, `equals`, `clearEntry`, …).

### Validation performed by the lead

- **Backend:** `mvn test` → 18/18.
- **Frontend:** `npm run build` (AOT template type-check) → success; headless Karma → 19/19.
- **Live end-to-end** (real backend + DB, driven through the UI): `5 + 3 = 8`, chaining `+ 2 = 10`, `9 √ = 3`, `4 x² = 16`, `2 xʸ 10 = 1024`, `1/x` on `0` → division error (not persisted), `CE` / `C` / `⌫`, and "Borrar historial" emptying both the UI and the backend.
