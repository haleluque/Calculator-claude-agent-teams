# Plan: Windows-style Calculator with Keypad + Extra Operations

## Context
The current calculator is a simple form: two number inputs + an operator dropdown + a "Calcular" button ([calculator.component.html](calculator-frontend/src/app/components/calculator/calculator.component.html)). The user wants it rebuilt to look and behave like the Windows Calculator — an on-screen numeric keypad with a single display you build up by clicking buttons — and to add extra operations (power xʸ, square x², square root √, reciprocal 1/x, negate ±) plus editing actions (CE = clear entry, C = clear all, ⌫ = backspace) and a "clear all history" action.

**Decisions:** `%` stays as **modulo** (binary, consistent with existing backend + tests). Theme is **dark** (matches the reference screenshot). **Computation stays on the backend** (consistent with the existing architecture — the service does the arithmetic, overflow/division checks, and persists history). Negate (±) is the one exception: a local sign-flip with no backend call/history (matches Windows). The keypad is disabled while a request is in flight to keep the async state machine race-free.

---

## Backend changes

### 1. `EvaluateRequest` — make operandB optional
`calculator-backend/src/main/java/com/calculator/dto/EvaluateRequest.java`
- Remove `@NotNull` from `operandB` (keep it as `Double`, so it can be null for unary ops). `operandA` `@NotNull` and `operator` `@NotBlank` stay.

### 2. `CalculatorService` — new ops, unary support, clear history
`calculator-backend/src/main/java/com/calculator/service/CalculatorService.java`
- Rework `compute(Double operandA, Double operandB, String operator)`:
  - **Unary** (ignore operandB): `"sqrt"` → `Math.sqrt(a)` (guard `a < 0` → new `NegativeSquareRootException`); `"sqr"` → `a*a`; `"reciprocal"` → guard `a == 0` → reuse `DivisionByZeroException`, else `1/a`.
  - **Binary** add `"^"` → `Math.pow(a, b)`. Keep `+ - * / %` exactly as-is (`/` and `%` keep their zero guards).
  - For binary operators, if `operandB == null` → throw `InvalidOperatorException`-style validation (a clear business error). Unbox `operandB` only inside binary cases.
  - Keep the existing post-compute `!Double.isFinite(result)` → `OverflowException` check.
- In `evaluate(...)`, persist unary results with `operandB = 0.0` as a sentinel (entity column is a non-null primitive); the frontend formats unary history by operator so the sentinel is never shown.
- Add `clearHistory()` → `repository.deleteAll()` (annotate `@Transactional`).

### 3. New exception
`calculator-backend/src/main/java/com/calculator/exception/NegativeSquareRootException.java` — extends `BusinessException`, code `"NEGATIVE_SQUARE_ROOT"`, Spanish message (e.g. "No se puede calcular la raíz cuadrada de un número negativo"). Maps to HTTP 422 automatically via the existing `GlobalExceptionHandler`.

### 4. `CalculatorController` — delete endpoint
`calculator-backend/src/main/java/com/calculator/controller/CalculatorController.java`
- Add `@DeleteMapping("/history")` → `service.clearHistory()`, returning `204 No Content` (`ResponseEntity<Void>`).

### 5. Backend tests
- `CalculatorServiceTest`: add `^`, `sqrt`, `sqr`, `reciprocal`, negative-sqrt, reciprocal-by-zero, and `clearHistory()` (verify `deleteAll()` called) cases.
- `CalculatorControllerTest`: add pow → 200, a unary op → 200 (operandB omitted), `DELETE /history` → 204.

---

## Frontend changes (the main work)

### 6. Models + service
- `evaluate-request.model.ts`: make `operandB?: number | null` optional.
- `calculator-api.service.ts`: add `clearHistory(): Observable<void>` → `DELETE /api/calculator/history`. Keep `evaluate` / `getHistory`.

### 7. `CalculatorComponent` — rewrite as a calculator state machine
`calculator-frontend/src/app/components/calculator/calculator.component.ts`
- **Signals:** `display: string` ("0"), `expression: string` (e.g. "12 +", shown small above the display), `storedOperand: number | null`, `pendingOperator: string | null`, `overwrite: boolean` (next digit replaces display), `error`, `loading`, `history`.
- **Digit/decimal entry:** append to `display` (replace if `overwrite`); block multiple decimals.
- **Binary operator** (`+ - * / % ^`): if a pending op already has an entered second operand, evaluate it first (async, chaining) and use the result as the new stored operand; else store the current value. Set `pendingOperator`, `overwrite = true`.
- **`=`:** call `api.evaluate({operandA: storedOperand, operandB: displayValue, operator: pendingOperator})`; on success show result, keep it as the operand for chaining, reload history.
- **Unary** (`sqr`, `sqrt`, `reciprocal`): call `api.evaluate({operandA: displayValue, operator})` (no operandB); show result, reload history.
- **± negate:** flip the sign of `display` locally (no backend call).
- **CE:** display → "0" (keep pending op/stored operand). **C:** reset all state. **⌫:** drop last char (no-op in overwrite mode).
- **clearHistory():** call `api.clearHistory()`, then reload history.
- **Helpers:** `operatorSymbol(op)` maps backend tokens to display glyphs (`*`→`×`, `/`→`÷`, `^`→`xʸ`); `formatHistory(entry)` renders binary as `a × b = r` and unary as `√(a) = r`, `(a)² = r`, `1/(a) = r`.
- Disable the keypad while `loading()` is true. Optional: `@HostListener('window:keydown')` for physical-keyboard input (digits, `.`, operators, Enter=`=`, Backspace, Esc=C).
- Errors set `display`/`error` to the API message and reset the pending state so the next digit starts fresh; reuse the existing `isApiError` guard ([api-error.model.ts](calculator-frontend/src/app/models/api-error.model.ts)).

### 8. `calculator.component.html` — dark keypad UI
`calculator-frontend/src/app/components/calculator/calculator.component.html`
- Dark panel (Tailwind `bg-gray-900`, light digit buttons, colored operator/`=` accent). Display area with the small `expression` line above the large `display`.
- 4-column button grid:
  - `xʸ  x²  √  1/x`
  - `%   CE  C  ⌫`
  - `7   8   9  ÷`
  - `4   5   6  ×`
  - `1   2   3  −`
  - `±   0   .  +`
  - `=` (full-width)
- History panel below with a **"Borrar historial"** button, using `formatHistory(item)` per entry and the existing `@empty` state.

### 9. Frontend tests
- Rewrite `calculator.component.spec.ts` for the new state machine (digit entry builds display; `+` then `=` posts `{operandA, operandB, operator}` and expects the follow-up history GET; a unary op posts `{operandA, operator}`; error path; clear-history triggers DELETE + reload). Mock with `HttpTestingController` as today.
- `calculator-api.service.spec.ts`: add a `clearHistory()` DELETE test.

---

## Verification
1. **Backend:** `cd calculator-backend; mvn test` — all old + new cases pass.
2. **Frontend:** `cd calculator-frontend; npm test` — rewritten specs pass.
3. **End-to-end:** run `mvn spring-boot:run` (:8080) and `npm start` (:4200), open http://localhost:4200, then:
   - Build `5 + 3 =` via keypad → 8; chain `+ 2 =` → 10.
   - `9` then `√` → 3; `4` then `x²` → 16; `xʸ`: `2 xʸ 10 =` → 1024; `1/x` on 0 → division error shown.
   - `⌫`, `CE`, `C` behave correctly; entries appear in history; "Borrar historial" empties it (verify via a follow-up GET / page reload).
