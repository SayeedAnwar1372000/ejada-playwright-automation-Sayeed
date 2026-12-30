# Requirement Analysis — Ejada Senior Automation Tester (Playwright)

**Source:** `requirements/assignment.pdf` ("Senior Automation Tester Playwright Assignment")
**Analyst:** SDET / Automation Architect
**Date:** 2026-12-30

---

## 1. Business context

Ejada is assessing the candidate's ability to design a **scalable, maintainable**
Playwright + TypeScript automation framework and deliver it "as if to a real
engineering team". Evaluation weights **code quality, design and structure**, not
only passing tests.

## 2. Requirements extracted from the assignment

The assignment has two independent task areas plus framework-level requirements.
Nothing below is invented — each item maps to a line in the brief.

### 2.1 Framework requirements (apply to the whole repo)

| ID    | Requirement                                             | Source                                            |
| ----- | ------------------------------------------------------- | ------------------------------------------------- |
| FR-01 | Implemented in **TypeScript**                           | "Build a test automation framework in TS"         |
| FR-02 | Use **Playwright Test**                                 | "Playwright WebDriver"                            |
| FR-03 | **Cross-browser**: Chrome **and** Firefox               | "Cross-browser support: Chrome & Firefox"         |
| FR-04 | **Parallel** test execution                             | "Parallel test execution"                         |
| FR-05 | **Page Object Model** for structure/maintainability     | "Page Object Model (POM)"                         |
| FR-06 | Generate **test execution reports** (Allure or similar) | "Generate test execution reports (e.g., Allure…)" |
| FR-07 | Clear, helpful **README.md** (bonus)                    | "Bonus … README.md"                               |
| FR-08 | Push a full working solution to **GitHub**              | "Delivery"                                        |

### 2.2 UI task — saucedemo.com (`https://www.saucedemo.com/`)

| ID    | Requirement                                                                                                   | Source                                                                  |
| ----- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| UI-01 | Implement **all login scenarios** (valid, invalid, locked-out, etc.)                                          | "Implement all login scenarios …"                                       |
| UI-02 | Implement a **full product order scenario**: add one product → cart → checkout → finish, for a logged-in user | "Implement a full product order scenario … Add one product to the cart" |
| UI-03 | Cross-browser (Chrome & Firefox)                                                                              | "Support cross-browser testing"                                         |
| UI-04 | Parallel execution                                                                                            | "Implement parallel execution"                                          |

### 2.3 API task — Simple Books API

Public API spec: `https://github.com/vdespa/introduction-to-postman-course/blob/main/simple-books-api.md`
Live base URL (verified): `https://simple-books-api.click`

| ID     | Requirement                                                                                                                                       | Source                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| API-01 | API tests with **Playwright** (the brief header says "REST Assured" but the bullet mandates Playwright; Playwright's `APIRequestContext` is used) | "API tests using Playwright for the Simple Books API" |
| API-02 | **GET** operations                                                                                                                                | "tricky operations (GET …)"                           |
| API-03 | **POST with token** (authenticated order creation)                                                                                                | "POST with token"                                     |
| API-04 | **PATCH** operation                                                                                                                               | "PATCH"                                               |
| API-05 | **DELETE** operation                                                                                                                              | "DELETE"                                              |

## 3. Acceptance criteria (derived strictly from the brief + verified app behaviour)

- Login behaviour is asserted across the scenarios the brief names: valid → inventory;
  locked-out → documented error banner; invalid / missing credentials → documented
  error banner (and the user stays off the inventory page).
- The order journey ends on `checkout-complete.html` with the confirmation
  "Thank you for your order!" and an emptied cart badge.
- API suite exercises GET (status/books/orders), authenticated POST, PATCH and DELETE
  and asserts status codes and response bodies verified against the live API.
- Suite runs green across **chromium** and **firefox** in **parallel**.
- An execution report is produced (HTML always; Allure wired per the brief's example).

## 4. Technical constraints

- Playwright `1.66.x`, Node `>=18`. npm package manager (repo uses npm).
- saucedemo credentials are **public** (published on the login page) — not secrets,
  but still sourced via env config with safe defaults.
- Simple Books API applies a **rate limit**; client registration is done **once per
  worker** (worker-scoped fixture) to avoid 429 and `409 already registered`.

## 5. Test data requirements

- saucedemo users exercised by the suite (`standard_user`, `locked_out_user`) +
  shared password; invalid/unknown credentials are generated inline for negatives.
- Checkout customer data (first/last/zip) — generated per test, no fixed global state.
- Books API: a registered client (unique email per worker) → bearer token; an
  in-stock `bookId` (verified: id 1 in stock) and an out-of-stock `bookId`
  (verified: id 2 "Just as I Am", `available:false`) for the negative case.

## 6. Authentication requirements

- **UI:** form login. Login-flow tests perform real UI login and must **not** reuse
  stored auth. The order journey receives an authenticated inventory page via a
  fixture that logs in through the UI (kept independent and parallel-safe).
- **API:** Bearer token from `POST /api-clients/`; required for order endpoints
  (verified: `401` without token).

## 7. Ambiguities & how they were resolved (no invented requirements)

| #   | Ambiguity                                       | Resolution                                                                                                                                                                                  |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | "Playwright WebDriver" / "REST Assured" wording | Playwright does not use WebDriver and REST Assured is Java. The explicit mandate is **Playwright in TS**; API tests use Playwright `APIRequestContext`.                                     |
| A2  | "all login scenarios … etc." is open-ended      | Covered every user published on the saucedemo login page + empty-field validations. Scope bounded to documented, observable behaviour.                                                      |
| A3  | "e.g., Allure or Extent"                        | Allure wired via `allure-playwright`; built-in **HTML** report kept as the always-works default (Extent is Java-only).                                                                      |
| A4  | WebKit/Safari not mentioned                     | Assignment says **Chrome & Firefox** only → projects limited to chromium + firefox. WebKit documented as a one-line opt-in. Assignment takes precedence over generic "add WebKit" guidance. |

## 8. Risks & limitations

- **R1 — External app volatility:** saucedemo and the Books API are third-party;
  outages/rate-limits can cause environmental (not framework) failures. Mitigated by
  worker-scoped registration and resilient `data-test` locators.
- **R2 — `problem_user` / `visual_user`** exhibit intentional post-login UI bugs.
  They are intentionally **not** tested: valid login is already covered by
  TC-LOGIN-01, and asserting their bugs would encode app defects as expectations.
- **R3 — Books API rate limit** under high worker counts; mitigated as above.

## 9. Deliverables

- Framework (config, POM, components, fixtures, test-data factories).
- UI specs (login + order journey), API spec (CRUD).
- `docs/requirement-analysis.md`, `specs/test-plan.md`, `docs/defects.md`.
- CI workflow, npm scripts, README, reporting.

## 10. Requirement Traceability Matrix (RTM)

Automation status and execution status are filled from the actual run
(see `README.md` → Test coverage and the final execution summary).

| Req ID | Description                    | Scenario IDs                                                                                                     | Priority | Automation status | Test file                       | Execution status      |
| ------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------- | ----------------- | ------------------------------- | --------------------- |
| FR-01  | TypeScript                     | (whole repo)                                                                                                     | High     | Done              | `tsconfig.json` (strict)        | Pass                  |
| FR-02  | Playwright Test                | (whole repo)                                                                                                     | High     | Done              | `playwright.config.ts`          | Pass                  |
| FR-03  | Cross-browser Chrome & Firefox | all                                                                                                              | High     | Done              | `playwright.config.ts` projects | Pass                  |
| FR-04  | Parallel execution             | all                                                                                                              | High     | Done              | `fullyParallel: true`           | Pass                  |
| FR-05  | Page Object Model              | all UI                                                                                                           | High     | Done              | `src/pages/*`                   | Pass                  |
| FR-06  | Execution reports              | all                                                                                                              | High     | Done              | html + junit + allure           | Pass                  |
| FR-07  | README                         | —                                                                                                                | Medium   | Done              | `README.md`                     | Pass                  |
| FR-08  | GitHub delivery                | —                                                                                                                | Medium   | Pending push      | —                               | Not executed (manual) |
| UI-01  | All login & session scenarios  | TC-LOGIN-01..12 (incl. both-empty, reload persistence & back-after-logout)                                       | High     | Done              | `tests/ui/login.spec.ts`        | Pass                  |
| UI-02  | Full order journey             | TC-ORDER-01, TC-ORDER-02                                                                                         | Critical | Done              | `tests/ui/checkout.spec.ts`     | Pass                  |
| UI-03  | UI cross-browser               | TC-LOGIN-_, TC-ORDER-_                                                                                           | High     | Done              | both projects                   | Pass                  |
| UI-04  | UI parallel                    | all                                                                                                              | High     | Done              | config                          | Pass                  |
| API-01 | Playwright API tests           | TC-API-01..21                                                                                                    | High     | Done              | `tests/api/books-api.spec.ts`   | Pass                  |
| API-02 | GET operations                 | TC-API-03,13 (resource GET); TC-API-01,02,04,05 (catalogue/filters); TC-API-06,07,14,15 (negatives, recommended) | High     | Done              | same                            | Pass                  |
| API-03 | POST with token                | TC-API-09 (create); TC-API-08,10,11,12 (auth/stock/validation negatives, recommended)                            | Critical | Done              | same                            | Pass                  |
| API-04 | PATCH                          | TC-API-16 (update); TC-API-17 (not found), TC-API-18 (unauthorized) — recommended                                | High     | Done              | same                            | Pass                  |
| API-05 | DELETE                         | TC-API-19 (delete); TC-API-20 (not found), TC-API-21 (unauthorized) — recommended                                | High     | Done              | same                            | Pass                  |

> Mandatory = FR-*, UI-01..04, API-01..05. The mandated **GET** is satisfied by the
> resource reads TC-API-03 / TC-API-07; **TC-API-01 (`GET /status`) is a
> health/smoke check, not the mandated GET** — it is additional coverage.
> Other **additional recommended coverage** (clearly non-mandatory): the catalogue
>
> - schema check (TC-API-02), negative login validations beyond the named three,
>   out-of-stock order rejection, and unauthorized-access API checks — added because a
>   senior suite should cover them, and flagged as such here and in the test plan.
