# VENDR — DXC Smart Vending Machine

> A full-stack vending-machine implementation designed as a portfolio-quality response to the DXC Junior Full-Stack Developer challenge. Built to demonstrate Java, Spring Boot, React, Angular, Python, API integration, state management, algorithmic thinking, testing, containerisation and operational visibility.

![Build](https://img.shields.io/badge/build-Docker%20Compose-2496ED?logo=docker&logoColor=white)
![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring%20Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=111)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)

**VENDR is intentionally more than a product grid and a payment button.** It has a read-only upstream catalogue, local-only product management, a transactional Java vending engine, exact bounded change-making, coin escrow and refunds, a separate Angular operations console, health telemetry, API documentation, automated tests and a Docker Compose deployment.

---
## 🌐 Public Cloud Deployment — Render

VENDR is publicly deployed on Render as four independently hosted services. The applications can be accessed from desktop computers, laptops, tablets and mobile phones without running Docker locally.

### Public Application URLs

| Application | Public URL | Purpose |
|---|---|---|
| React customer application | https://vendr-frontend.onrender.com/ | Browse products, manage local products, insert coins and purchase |
| Angular operations console | https://vendr-admin.onrender.com/ | View machine telemetry, escrow and coin reserve |
| Spring Boot API | https://vendr-backend-gr9j.onrender.com/ | REST API and transactional vending engine |
| Swagger UI | https://vendr-backend-gr9j.onrender.com/swagger-ui.html | Interactive API documentation |
| OpenAPI JSON | https://vendr-backend-gr9j.onrender.com/api-docs | Machine-readable API contract |
| FastAPI mock catalogue | https://vendr-catalog.onrender.com/docs | External mock product resource |
| FastAPI health | https://vendr-catalog.onrender.com/catalog/health | Mock service health |
| FastAPI products | https://vendr-catalog.onrender.com/catalog/products | Initial product catalogue |
| Spring Actuator health | https://vendr-backend-gr9j.onrender.com/actuator/health | Backend health and component status |
| Prometheus metrics | https://vendr-backend-gr9j.onrender.com/actuator/prometheus | Backend metrics endpoint |

### Cloud Architecture

The four applications are independently deployed from this GitHub repository:

- **React:** Customer-facing vending interface.
- **Angular:** Operations and monitoring dashboard.
- **Java Spring Boot:** Transaction processing, coin validation, escrow, refunds and change calculation.
- **Python FastAPI:** Read-only external product catalogue.

The React and Angular applications communicate with the Spring Boot backend. The backend retrieves its initial product catalogue from the Python service.

### Hosting and Availability

The cloud demonstration is hosted using Render Free web services.

Important hosting considerations:

- Free services spin down after 15 minutes without incoming traffic.
- The first request after inactivity may take approximately one minute while a service starts.
- The 750 monthly free instance-hours are shared across free services in the Render workspace.
- Machine transaction state, escrow and coin reserve are stored in memory and reset when the backend restarts.
- Public URLs remain available independently of the developer's local computer, subject to hosting availability and free-tier limits.

These services are intended for portfolio demonstration and evaluation rather than guaranteed production uptime.

### Public Source Code

GitHub Repository:

https://github.com/Jorko2000/vendr-smart-vending-machine


---

## 1. Quick start

### Recommended: Docker Compose

**Prerequisites:** Docker Desktop (Windows/macOS) or Docker Engine + Compose plugin (Linux). Allocate at least 4 GB RAM to Docker for the first build.

From the project root:

```bash
docker compose up --build -d
```

Wait until the four containers report `healthy` or `running`:

```bash
docker compose ps
```

Open the applications. These host ports are deliberately different from the ports used by the other portfolio projects, so the applications can run side by side:

| Application | URL | Purpose |
|---|---|---|
| React customer application | <http://localhost:5273> | Browse, manage local products, insert coins and buy |
| Angular operations console | <http://localhost:4300> | Read-only machine telemetry, escrow and coin reserve |
| Spring Boot API | <http://localhost:8280> | REST API and transactional vending engine |
| Swagger UI | <http://localhost:8280/swagger-ui.html> | Interactive API documentation |
| OpenAPI JSON | <http://localhost:8280/api-docs> | Machine-readable API contract |
| FastAPI mock catalogue | <http://localhost:8101/docs> | External mock product resource |
| FastAPI health | <http://localhost:8101/catalog/health> | Mock service health |
| Spring Actuator health | <http://localhost:8280/actuator/health> | Backend health and component status |
| Prometheus metrics | <http://localhost:8280/actuator/prometheus> | Backend metrics endpoint |

Stop the stack:

```bash
docker compose down
```

Stop it and remove containers plus the Compose network:

```bash
docker compose down --remove-orphans
```

Follow logs:

```bash
docker compose logs -f --tail=100
# One service only:
docker compose logs -f backend
```

The first Docker build downloads base images and dependencies. Later starts reuse the built images. The services use fixed host ports listed above; make sure these ports are not already occupied.

### Windows shortcut

On Windows, run `scripts\start-dev.ps1` in PowerShell to open one terminal per locally running service. This is the source-code development workflow and requires the local runtimes listed in [Local development without Docker](#2-local-development-without-docker). For the simplest fully containerised start, use Docker Compose instead.

### Linux / macOS shortcut

```bash
./scripts/start-dev.sh
```

This script starts the Docker Compose stack and prints the service URLs.

---

## 2. Local development without Docker

Use this option when you want hot reload and want to debug each service directly. Install:

- Java Development Kit 21.
- Apache Maven 3.9+.
- Node.js 22.23.5+ and npm 10+.
- Python 3.12+.

Open four terminals from the project root.

**Terminal 1 — Python mock catalogue**

```bash
cd catalog-mock
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8101
```

**Terminal 2 — Java / Spring Boot API**

```bash
cd backend
mvn spring-boot:run
```

The API expects the mock catalogue at `http://localhost:8101`. Override it with `CATALOG_API_URL` if needed.

**Terminal 3 — React client**

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5273>. Vite proxies `/api` requests to `http://localhost:8280`.

**Terminal 4 — Angular operations console**

```bash
cd admin
npm install
npm start
```

Open <http://localhost:4300>. Angular's development proxy forwards `/api` and `/actuator` to Spring Boot.

For a production frontend build:

```bash
cd frontend && npm run build
cd ../admin && npm run build
```

---

## 3. Architecture

```text
                      ┌─────────────────────────────┐
                      │       User's browser        │
                      └──────────────┬──────────────┘
                                     │
                  ┌──────────────────┴───────────────────┐
                  │                                      │
          ┌───────▼────────┐                    ┌────────▼────────┐
          │ React 19.3 + TS6 │                    │ Angular 22      │
          │ Customer app   │                    │ Ops console     │
          │ Zustand        │                    │ RxJS + HttpClient│
          │ TanStack Query │                    │ Read-only       │
          └───────┬────────┘                    └────────┬────────┘
                  │                                      │
                  └──────────────────┬───────────────────┘
                                     │ REST / JSON
                          ┌──────────▼───────────┐
                          │  Java 21 / Spring    │
                          │  Boot 4.2            │
                          │                      │
                          │  Vending engine      │
                          │  Coin escrow         │
                          │  Change algorithm    │
                          │  REST + OpenAPI      │
                          │  Actuator + Metrics  │
                          └──────────┬───────────┘
                                     │ GET /catalog/products
                          ┌──────────▼───────────┐
                          │ Python 3.12 /        │
                          │ FastAPI mock API     │
                          │ Read-only seed data  │
                          └──────────────────────┘
```

### Service boundaries

| Service | Responsibility | State / persistence |
|---|---|---|
| `frontend` | Customer UI, responsive catalogue, product CRUD, checkout and receipt | Product CRUD is browser application state only (Zustand); not sent to any catalogue write endpoint |
| `backend` | Coin validation, escrow, purchase transaction, change calculation, machine status | In-memory singleton state; deliberately resets when the Java process restarts |
| `catalog-mock` | Provides the initial product list as a separately deployed upstream resource | Static read-only seed data; no create/update/delete endpoints |
| `admin` | Operational view of machine balance, escrow, reserve and service health | Read-only; refreshes backend telemetry every five seconds |

**Angular build-tool version note:** The Angular framework packages and `@angular/compiler-cli` are pinned to `22.3.2`. The published Angular CLI toolchain packages `@angular/cli` and `@angular-devkit/build-angular` are pinned to `22.3.0`. These are separate release tracks; do not set every Angular-related package to `22.3.2`, because that exact builder/CLI version is not published.

**Why both React and Angular?** The customer experience is implemented in React and TypeScript. The additional Angular console is a separate, read-only operator surface, demonstrating how a team can integrate different frontend applications against a shared Spring Boot contract without mixing the responsibilities of the customer and operations interfaces.

---

## 4. Functional requirements and behaviour

### 4.1 Products and inventory

- The initial product list is fetched from the Python FastAPI mock catalogue through the Java API adapter.
- The catalogue is a separate upstream service, not a hard-coded React array.
- Product types have distinct prices. The initial dataset uses unique prices, and local form validation prevents duplicate prices between different product types.
- Each product type has at most **15 units**. The UI accepts stock values from 0 to 15; zero represents sold out.
- Add, edit and delete operations modify only the React/Zustand application state.
- The application does not send product mutations to FastAPI or Spring Boot. The catalogue mock exposes only `GET` routes.
- Stock is decremented in the React application state only after the backend confirms a successful purchase.
- Because this is a state-only CRUD challenge, local product edits and client-side stock changes reset when the browser app is reloaded. The upstream catalogue is unchanged.

### 4.2 Currency and accepted coins

The machine uses **EUR**. It accepts exactly these eight denominations:

| Coin | Value in cents | API value (`coinCents`) |
|---|---:|---:|
| 1 cent | 1 | `1` |
| 2 cents | 2 | `2` |
| 5 cents | 5 | `5` |
| 10 cents | 10 | `10` |
| 20 cents | 20 | `20` |
| 50 cents | 50 | `50` |
| €1 | 100 | `100` |
| €2 | 200 | `200` |

Coins outside this allow-list (for example 3 cents, a banknote value, or a decimal amount) are rejected with HTTP `400`. The maximum credit per vending session is **€20.00**. Monetary values are represented as integer cents across the Java service and API to avoid floating-point rounding errors.

### 4.3 Coin escrow, buying and reset

1. A valid inserted coin is added to session escrow and increases the current credit.
2. A purchase is allowed only when the selected item has stock in the React state and the session credit is at least the submitted price.
3. The backend combines the machine's existing float and the inserted escrow coins to calculate whether it can return the exact change.
4. If exact change exists, the transaction commits atomically: inserted coins move into the reserve, change is dispensed, escrow is cleared and the transaction count increases.
5. If the balance is insufficient or exact change cannot be made, the purchase is rejected and escrow remains untouched.
6. Reset/cancel returns the exact coin denominations in escrow and clears the session balance. It does not change the reserve.

### 4.4 Change-making algorithm

The Java vending service uses **bounded dynamic programming** rather than a greedy-only algorithm. Each coin denomination has a finite available count. The algorithm finds a minimum-coin exact solution for the required change, or reports that exact change is unavailable. It never assumes an unlimited supply of a denomination.

A purchase performs the calculation before mutating the reserve or escrow. That ordering prevents a failed change calculation from consuming the user's coins. The machine is protected by a `ReentrantLock` while its in-memory state changes, so two requests cannot interleave their coin accounting.

### 4.5 Responsive design

The React customer interface adapts across desktop, tablet and phone widths. Product cards, category filters, the vending/payment panel, feedback, and product form rearrange for narrower screens. The Angular monitoring dashboard also has responsive metric cards and reserve/session panels.

---

## 5. Initial catalogue

The mock API seeds these products (prices are deliberately all different):

| Product | Category | Price | Initial stock |
|---|---|---:|---:|
| Double Espresso | Coffee | €1.20 | 12 |
| Flat White | Coffee | €2.40 | 8 |
| Iced Matcha Latte | Tea | €3.10 | 6 |
| Sparkling Water | Drinks | €0.90 | 15 |
| Protein Crunch Bar | Snacks | €1.80 | 10 |
| Trail Mix | Snacks | €2.10 | 7 |
| Dark Chocolate | Snacks | €1.50 | 13 |
| Vanilla Cold Brew | Coffee | €2.80 | 9 |

The backend reads this resource from `GET http://catalog-mock:8001/catalog/products` inside Docker (container network), exposed on the host at port `8101`, or from `GET http://localhost:8101/catalog/products` when running locally. The React app fetches the Java API at `GET /api/v1/products`; this keeps the browser independent of the mock service's deployment address.

---

## 6. REST API reference

Base URL: `http://localhost:8280`

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/products` | Fetch initial products from the upstream mock catalogue |
| `GET` | `/api/v1/machine/state` | Read current credit, escrow, reserve and transaction count |
| `POST` | `/api/v1/machine/coins` | Insert one accepted coin denomination |
| `POST` | `/api/v1/machine/purchase` | Attempt a purchase and calculate exact change |
| `POST` | `/api/v1/machine/reset` | Cancel session and return inserted coins |
| `GET` | `/actuator/health` | Spring Boot health status |
| `GET` | `/actuator/prometheus` | Prometheus metrics exposition |
| `GET` | `/swagger-ui.html` | Interactive OpenAPI documentation |
| `GET` | `/api-docs` | OpenAPI JSON |

### Insert coin

```http
POST /api/v1/machine/coins
Content-Type: application/json

{ "coinCents": 200 }
```

The endpoint accepts `coinCents` as an integer, not a decimal price. The response includes the updated machine state.

### Purchase a product

```http
POST /api/v1/machine/purchase
Content-Type: application/json

{
  "productId": "espresso",
  "productName": "Double Espresso",
  "priceCents": 120
}
```

A successful response contains a transaction reference, timestamp, amount paid, change amount, change coin composition and updated machine state.

### Reset / return coins

```http
POST /api/v1/machine/reset
```

The response returns the coin denominations held in escrow. If no coins have been inserted, the refund list is empty.

### Error contract

Errors are returned as structured JSON:

```json
{
  "code": "MACHINE_CONFLICT",
  "message": "Insufficient credit. Insert 70 more cents to continue.",
  "timestamp": "2026-01-01T10:00:00Z"
}
```

Typical status codes:

- `400 Bad Request` — unsupported coin denomination or invalid request payload.
- `409 Conflict` — insufficient credit, maximum session credit reached, or exact change unavailable.
- `503 Service Unavailable` — upstream mock catalogue is offline or returns no products.

---

## 7. Technology stack

### Backend

- **Java 21** — strongly typed, modern Java baseline.
- **Spring Boot 4.2** — application runtime and dependency injection.
- **Spring Web MVC** — REST controllers and JSON APIs.
- **Spring Validation** — request validation at the API boundary.
- **Spring RestClient** — typed integration with the external mock catalogue, enabled through `spring-boot-starter-restclient` (Spring Boot 4 separates RestClient auto-configuration from the MVC starter).
- **Spring Boot Actuator** — health and operational endpoints.
- **Micrometer Prometheus registry** — metrics exposition.
- **springdoc-openapi 3.2** — Spring Boot 4-compatible Swagger UI and OpenAPI specification.
- **JUnit 5** — unit tests for coin allow-list, refunds, exact change and transactional behaviour.
- **ReentrantLock + bounded dynamic programming** — safe state transitions and finite-reserve change calculation.

### Customer frontend

- **React 19.3 + TypeScript 6** — responsive customer application.
- **Vite 8.4** — development server and production bundler.
- **Zustand** — application-state product CRUD and local stock.
- **TanStack Query** — API fetching, caching and machine state refresh.
- **Lucide React** — consistent iconography.
- **Vitest 5** — product-rule unit tests.
- **Testing Library** — installed for component-level test growth.

### Operations frontend

- **Angular 22** — separate operator dashboard.
- **Standalone components** — lightweight Angular application structure.
- **HttpClient** — typed API integration.
- **RxJS** — five-second telemetry polling and request composition.
- **Angular strict template checking** — safer UI bindings.

### Mock catalogue / platform

- **Python 3.12** — mock upstream resource.
- **FastAPI + Pydantic** — typed HTTP resource and response validation.
- **Pytest + HTTPX** — API tests, including read-only behaviour.
- **Docker + Docker Compose** — four-service local environment and startup dependencies.
- **Nginx** — static frontend hosting and same-origin API reverse proxy.
- **GitHub Actions** — automated checks for Java, Python, React and Angular.

---

## 8. Testing

Run tests independently from each service folder.

**Java**

```bash
cd backend
mvn test
```

Covers:
- Rejecting a denomination outside the allow-list.
- Returning the exact inserted coins on reset.
- Making and reporting exact change.
- Preserving escrow when the balance is insufficient.
- Enforcing the €20.00 session-credit cap.

**Python**

```bash
cd catalog-mock
pip install -r requirements-dev.txt
python -m pytest -q
```

Covers:
- Product list response and stock/price invariants.
- Read-only catalogue behaviour (write methods are not exposed).

**React**

```bash
cd frontend
npm install
npm test
npm run build
```

Covers:
- Unique product pricing.
- Inventory upper bound of 15.
- Retaining a product's own price while editing.

**Angular**

```bash
cd admin
npm install
npm run build
```

The CI workflow runs the Angular production build as a compile/template check.

The repository includes `.github/workflows/ci.yml` and runs the service checks on pushes to `main` / `master` and pull requests.

---

## 9. Project structure

```text
dxc-vending-machine/
├── admin/                         # Angular 22 read-only operations console
│   ├── src/app/app.component.ts
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── backend/                       # Java 21 / Spring Boot REST API
│   ├── src/main/java/com/dxc/vending/
│   │   ├── api/                   # Structured API error responses
│   │   ├── catalog/               # Upstream catalogue adapter/controller
│   │   └── machine/               # Coin model, state, transactions, change algorithm
│   ├── src/test/                  # JUnit 5 tests
│   ├── Dockerfile
│   └── pom.xml
├── catalog-mock/                  # Python FastAPI mock external resource
│   ├── app/main.py
│   ├── tests/
│   ├── Dockerfile
│   └── requirements*.txt
├── frontend/                      # React 19.3 customer application
│   ├── src/App.tsx               # Customer vending experience
│   ├── src/lib/                  # API client and product validation
│   ├── src/store/                # Zustand product application state
│   ├── src/styles/               # Responsive global styles
│   ├── Dockerfile
│   └── package.json
├── scripts/                       # Development launch helpers
├── .github/workflows/ci.yml       # CI pipeline
├── docker-compose.yml
├── Makefile
└── README.md
```

---

## 10. Design decisions and trade-offs

### Why store money as integer cents?

Floating-point values are not suitable for exact monetary arithmetic. Every price, coin and credit balance is represented as an integer number of cents. Conversion to formatted EUR happens only at the UI boundary.

### Why is the upstream catalogue read-only?

It mirrors the requested challenge behaviour: load initial data from an external resource, then keep subsequent create/update/delete operations in application state only. The FastAPI service deliberately exposes no write routes. The React store is the owner of the modified customer-side product list for the current browser session.

### Why keep the vending engine in Java?

The Java API owns the critical state transitions: coin validation, session credit, escrow, bounded change calculation and purchase commit. This keeps payment rules out of presentation components and demonstrates a backend domain service rather than a UI-only simulation.

### Why an in-memory machine?

The challenge asks for a working vending machine rather than a persistent financial ledger. A singleton in-memory service keeps the demo reproducible and easy to run without adding a database that does not contribute to the core requirements. It is intentionally documented that a service restart resets the coin reserve and session state. For a production deployment, use a persistent transaction store, a durable inventory ledger, idempotency keys and an auditable cash reconciliation process.

### What would be the next production steps?

- Persist machine inventory and sales to PostgreSQL using Flyway migrations.
- Add authenticated operator roles and secure actuator endpoints.
- Add idempotency keys and transaction audit events for payment requests.
- Use an event broker (for example Kafka) for sales and inventory events if multiple vending units are introduced.
- Add contract tests and Playwright end-to-end flows for the complete customer journey.
- Add a hardware adapter abstraction for coin acceptors, note readers and product motors.
- Add distributed tracing and centralised logs for a fleet deployment.

These are consciously left as extension points rather than adding infrastructure that would make the coding exercise harder to run locally.

---

## 11. Known demo limitations

- The vending engine is in-memory and shared by users of this local demo instance. Restarting the backend resets its float, escrow and transaction count.
- Product CRUD and stock changes are browser application state only. Reloading the customer app restores the upstream seed products and their initial stock.
- The Java API accepts product name and price from the client for a purchase. A production system must resolve the product and price from a trusted server-side catalogue and reserve stock transactionally.
- The Angular console is a read-only monitor, not an operator control plane.
- Docker Compose maps host ports `5273`, `4300`, `8280`, and `8101`. Change the left-hand port in `docker-compose.yml` if one is already in use.

---

## 12. Useful commands

```bash
# Start / rebuild everything
docker compose up --build -d

# Inspect all containers and health states
docker compose ps

# Stream logs
docker compose logs -f

# Restart the Java vending engine (resets in-memory machine state)
docker compose restart backend

# Rebuild one service
docker compose build frontend
docker compose up -d frontend

# Stop the stack
docker compose down
```

---

## 13. Author's implementation notes

This implementation deliberately separates the responsibilities of catalogue delivery, product-state management and vending transactions. It uses exact integer-cents arithmetic, a finite coin reserve, thread-safe state changes and a pre-commit change calculation. It also provides two independently built frontend applications against one documented REST API, which makes the repository useful for discussing integration boundaries, trade-offs and incremental evolution during a technical interview.

**Suggested interview walkthrough:** start with the architecture diagram, demonstrate the React customer flow (including a cancelled purchase), show the Java `MachineService` bounded change algorithm, explain why product CRUD is not sent to the mock API, then open the Angular telemetry console and Swagger UI.

### TypeScript 6 / Angular build note

The Angular admin app does not set `baseUrl` in `admin/tsconfig.json`. No `paths` aliases are configured, so this option is unnecessary and avoiding it prevents TypeScript 6 deprecation error TS5101.
