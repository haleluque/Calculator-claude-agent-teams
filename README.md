# Calculator App

Full-stack calculator with history. Angular 17 frontend + Spring Boot 3 backend.

## UI (before redesign)

![Calculadora antes del rediseño](docs/screenshots/calculator-before-redesign.png)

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

### Evaluate request body
```json
{
  "operandA": 10,
  "operandB": 2,
  "operator": "+"
}
```

Supported operators: `+`, `-`, `*`, `/`, `%`

Errors (division by zero, invalid operator, overflow) return HTTP 422 with an error code.

## Running Tests

```bash
# Backend
cd calculator-backend
mvn test

# Frontend
cd calculator-frontend
npm test
```
