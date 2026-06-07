---
description: Java/Spring Boot standards for calculator-backend
alwaysApply: false
paths:
  - calculator-backend/**/*.java
---

# Backend Java — Calculator

Canonical paths: see `AGENTS.md` (`/api/calculator/...`).

## Stack

- **Java 21** (LTS)
- **Spring Boot 3.x**
- **No Lombok**: use immutable `record`s for DTOs, requests, responses, and value objects
- **JUnit 5** (Jupiter) + `@SpringBootTest` / `@WebMvcTest` depending on the layer

## Virtual Threads

Enable in `application.properties`:

```properties
spring.threads.virtual.enabled=true
```

Use `@Async` or `ExecutorService` only when it adds value; do not block request threads unnecessarily.

## Layered Architecture

```
controller → service → repository
```

| Layer          | Responsibility                                                                              |
| -------------- | ------------------------------------------------------------------------------------------- |
| **Controller** | HTTP, input validation (`@Valid`), request/response mapping. No business logic.             |
| **Service**    | Business rules, orchestration, transactions (`@Transactional` where applicable).            |
| **Repository** | Persistence: Spring Data JPA interface or in-memory implementation for prototypes.          |

### Immutable Records (no Lombok)

```java
// ✅ DTO / request / response
public record CalculationRequest(double operandA, double operandB, String operator) {}

public record CalculationResponse(double result) {}
```

Do not use `@Data`, `@Builder`, `@Getter`, or any Lombok annotations.

### Flow Example

```java
@RestController
@RequestMapping("/api/calculator")
public class CalculatorController {
    private final CalculatorService service;

    public CalculatorController(CalculatorService service) {
        this.service = service;
    }

    @PostMapping("/evaluate")
    public CalculationResponse evaluate(@Valid @RequestBody CalculationRequest request) {
        return service.evaluate(request);
    }
}
```

## Persistence

- **Development / tests**: H2 in-memory (`spring.datasource.url=jdbc:h2:mem:calculator`)
- **History (Option A):** persisted in `evaluate` on success; do not expose `POST /history` in v1 (see `AGENTS.md`)
- **Repository**: `JpaRepository` or `ConcurrentHashMap` + custom interface for in-memory logic
- JPA entities: plain classes with minimal getters/setters; prefer records only in the API/DTO layer

## Required Tests per Endpoint

Each REST endpoint must have at least one JUnit 5 test:

```java
@WebMvcTest(CalculatorController.class)
class CalculatorControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean CalculatorService service;

    @Test
    void evaluate_returnsResult() throws Exception {
        when(service.evaluate(any())).thenReturn(new CalculationResponse(42.0));

        mockMvc.perform(post("/api/calculator/evaluate")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"operandA":21,"operandB":21,"operator":"+"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.result").value(42.0));
    }
}
```

Cover at minimum: happy path, input validation (400), and a relevant business error (4xx/5xx).

## Conventions

- Constructor injection (no field-level `@Autowired`)
- Packages: `com.calculator.{controller,service,repository,model,dto,config}`
- REST under `/api/calculator/...` (see `AGENTS.md`)
- Error responses via `@ControllerAdvice` + error record
