---
description: Angular/TypeScript standards for calculator-frontend
alwaysApply: false
paths:
  - calculator-frontend/**/*.ts
  - calculator-frontend/**/*.html
  - calculator-frontend/**/*.scss
  - calculator-frontend/**/*.css
---

# Frontend Angular — Calculator

Canonical paths: see `AGENTS.md` (`/api/calculator/...`).

## Stack

- **Angular 17+** (standalone components by default)
- **TypeScript** strict mode (`strict: true` in `tsconfig.json`)
- **Tailwind CSS** for utility styles
- **HttpClient** with explicit types on requests and responses
- **Jasmine + Karma** for unit tests (Angular CLI standard)

## Modern Angular

### Standalone and Signals

- **Standalone** components, directives, and pipes; avoid `NgModule` except for legacy integrations.
- Local and derived state with **Signals** (`signal`, `computed`, `effect`).
- Inputs/outputs with `input()` / `output()` instead of `@Input` / `@Output` decorators.

```typescript
@Component({
  selector: "app-calculator",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./calculator.component.html",
})
export class CalculatorComponent {
  readonly operandA = input.required<number>();
  readonly result = computed(() => this.operandA() * 2);
}
```

### Native Control Flow

Use Angular 17+ control flow syntax. `*ngIf`, `*ngFor`, and `*ngSwitch` are **forbidden** in new code.

```html
@if (error(); as err) {
<p class="text-red-600">{{ err }}</p>
} @else {
<p class="text-2xl font-bold">{{ result() }}</p>
} @for (item of history(); track item.id) {
<li>{{ item.expression }} = {{ item.result }}</li>
} @empty {
<li class="text-gray-500">No history</li>
}
```

## TypeScript — no `any`

- Do not use `any` in production or test code.
- Prefer `unknown` + type guards when the type is not known.
- Define interfaces or types for domain models, DTOs, and HTTP responses.

```typescript
// ✅
export interface CalculationResponse {
  result: number;
}

// ❌
function handle(data: any) { ... }
```

Enable in `tsconfig.json`: `"noImplicitAny": true`, `"strictNullChecks": true`.

## Tailwind CSS

- Style with Tailwind utility classes; avoid global CSS except for tokens/base (`@tailwind base/components/utilities`).
- Do not mix heavy UI frameworks if Tailwind covers the use case.
- Responsive components using `sm:`, `md:`, `lg:` prefixes as needed.

```html
<button
  type="button"
  class="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
  [disabled]="loading()"
>
  Calculate
</button>
```

## Typed HttpClient

- Injectable services (`providedIn: 'root'`) that encapsulate HTTP calls.
- Type the generics of `get<T>`, `post<T>`, `put<T>`, `delete<T>`.
- Map HTTP errors to user-facing messages; do not propagate `HttpErrorResponse` to the UI.

```typescript
@Injectable({ providedIn: "root" })
export class CalculatorApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = "/api/calculator";

  evaluate(request: CalculationRequest): Observable<CalculationResponse> {
    return this.http.post<CalculationResponse>(
      `${this.baseUrl}/evaluate`,
      request,
    );
  }
}
```

In components, subscribe with the `async` pipe or `toSignal()`; avoid manual subscriptions without `takeUntilDestroyed`.

## Tests (Jasmine + Karma)

Every component or service with logic must have at least one spec:

```typescript
describe("CalculatorApiService", () => {
  let service: CalculatorApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CalculatorApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(CalculatorApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("should POST calculation request", () => {
    const request: CalculationRequest = {
      operandA: 2,
      operandB: 3,
      operator: "+",
    };
    const mockResponse: CalculationResponse = { result: 5 };

    service.evaluate(request).subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne("/api/calculator/evaluate");
    expect(req.request.method).toBe("POST");
    req.flush(mockResponse);
  });
});
```

Cover at minimum: happy path, loading/error UI state, and form validation.

## Conventions

- Structure: `src/app/{components,services,models,pages}`
- Naming: `*.component.ts`, `*.service.ts`, `*.model.ts`, `*.spec.ts`
- Injection with `inject()` in functions/factories; constructor only when it simplifies tests
- Lazy routes with `loadComponent` / `loadChildren`
- API base under `/api/calculator/...` (see `AGENTS.md`; proxy via `proxy.conf.json` in development)
