# Ejada — Playwright Automation Framework

End-to-end test automation for the **Ejada Senior Automation Tester** assignment,
built with **Playwright Test + TypeScript**. It covers the saucedemo web UI (login
and order journey) and the Simple Books REST API (CRUD with token auth), running
in parallel across **Chrome and Firefox**.

- Assignment brief: [`requirements/assignment.pdf`](requirements/assignment.pdf)
- Requirement analysis & traceability: [`docs/requirement-analysis.md`](docs/requirement-analysis.md)
- Test plan (verified scenarios): [`specs/test-plan.md`](specs/test-plan.md)
- Defects & findings: [`docs/defects.md`](docs/defects.md)

---

## 1. Assignment scope

| Area                   | Covered                                                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **UI — saucedemo**     | Login scenarios (valid, locked-out, invalid, unknown, required-field, error-dismiss, access control) + full single-product order journey (add → cart → checkout → finish). |
| **API — Simple Books** | GET (status/books/orders), authenticated POST, out-of-stock & unauthorized negatives, PATCH, DELETE.                                                                       |
| **Framework**          | POM, custom fixtures, data factories, cross-browser (Chrome + Firefox), parallel execution, HTML + JUnit + Allure reporting, CI.                                           |

35 tests × 2 browsers = **70 test runs**. See the coverage matrix in §17.

## 2. Technology stack

- [Playwright Test](https://playwright.dev) `^1.66`
- TypeScript `^5.7` (strict mode)
- ESLint 9 (flat config) + `eslint-plugin-playwright`, Prettier
- Allure (`allure-playwright`) + built-in HTML/JUnit reporters
- Node.js `>=18`, npm

## 3. Prerequisites

- Node.js 18+ and npm
- (Allure HTML report only) a JRE, for the `allure` CLI

## 4. Installation

```bash
npm ci                                  # install dependencies
npx playwright install chromium firefox # download browsers
cp .env.example .env                     # optional — defaults work out of the box
```

## 5. Framework architecture

```
playwright.config.ts          Projects (chromium, firefox), parallelism, reporters, diagnostics
src/
  config/env.ts               Env-driven config (base URLs, password) with safe defaults
  data/                       Test-data factories & catalogues (users, checkout, books)
  pages/                      Page Objects (Login, Inventory, Cart, Checkout*, Complete)
  components/                 Reusable UI components (HeaderComponent)
  api/BooksApiClient.ts       Typed Simple Books API client (APIRequestContext)
  fixtures/                   Custom fixtures: page objects, logged-in page, API token/client
tests/
  ui/                         login.spec.ts, checkout.spec.ts
  api/                        books-api.spec.ts
.github/workflows/            CI pipeline
docs/ · specs/                Analysis, plan, defects
```

**Design principles**

- **Page Object Model** — each page is a class with a `Page` injected via the
  constructor, `readonly` locators, user-facing locators (`getByRole`,
  `getByTestId`, `getByLabel`), and business-named methods. No `BasePage` god
  class; shared header UI is a composed **component**, not inheritance.
- **Assertions live in tests.** Page objects expose only reusable _readiness_
  checks (`expectLoaded`, `expectOrderComplete`); business assertions stay in the
  specs so each test reads as a workflow.
- **`data-test` contract.** saucedemo exposes stable `data-test` hooks;
  `testIdAttribute: 'data-test'` is set so `getByTestId()` maps to them.

## 6. Page Object Model

`LoginPage`, `InventoryPage`, `CartPage`, `CheckoutInformationPage`,
`CheckoutOverviewPage`, `CheckoutCompletePage`. Pages compose `HeaderComponent`
(cart badge, cart link) instead of duplicating those locators.

## 7. Fixture strategy (`src/fixtures`)

| Fixture                                                   | Scope      | Purpose                                                                                                                                     |
| --------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `loginPage`, `inventoryPage`, `cartPage`, `checkout*Page` | test       | Fresh page objects per test.                                                                                                                |
| `loggedInInventoryPage`                                   | test       | Logs in via the UI and returns the inventory page for journey tests. Login-flow tests use `loginPage` directly and never reuse stored auth. |
| `apiToken`                                                | **worker** | Registers one API client per worker (unique email) → bearer token. Avoids the API's rate limit and `409 already registered`.                |
| `apiRequest` / `booksApi`                                 | test       | API request context bound to the API base URL + typed client.                                                                               |
| `createdOrder`                                            | test       | Creates an order for GET/PATCH/DELETE tests and cleans it up in teardown.                                                                   |

All specs import `{ test, expect }` from `src/fixtures` (a `mergeTests` of the UI
and API fixtures).

## 8. Test data management

- Catalogues and factories live in `src/data`. `createCustomer()` generates unique
  checkout data per test — no shared mutable state, parallel-safe.
- API orders use unique customer names and are cleaned up after creation.
- No credentials are hardcoded in page objects or specs.

## 9. Environment configuration

All configuration is read from env vars with working defaults (see
`.env.example`). saucedemo credentials are **public demo values**, not secrets.

| Variable         | Default                          | Meaning                   |
| ---------------- | -------------------------------- | ------------------------- |
| `UI_BASE_URL`    | `https://www.saucedemo.com`      | Web app under test        |
| `API_BASE_URL`   | `https://simple-books-api.click` | Simple Books API          |
| `SAUCE_PASSWORD` | `secret_sauce`                   | Shared saucedemo password |

`.env` is git-ignored; never commit real secrets. In CI, use GitHub Secrets.

## 10. Test execution commands

```bash
npm test                 # all tests, all browsers
npm run test:smoke       # @smoke subset
npm run test:regression  # @regression subset
npm run test:ui          # UI specs only
npm run test:api         # API specs only (chromium)
npm run test:chromium    # Chrome project
npm run test:firefox     # Firefox project
npm run test:headed      # headed mode
npm run test:debug       # Playwright inspector
npm run test:uimode      # Playwright UI mode
npm run report           # open the HTML report
```

Ad-hoc filters:

```bash
npx playwright test --project=chromium --workers=4
npx playwright test --grep @critical
npx playwright test tests/ui/login.spec.ts
```

## 11. Parallel & cross-browser execution

- `fullyParallel: true` — tests run concurrently across workers; each test is
  independent (own page, unique data). Local workers = auto; CI = 50%.
- Projects `chromium` and `firefox` satisfy the Chrome & Firefox requirement
  (WebKit is one commented line away in `playwright.config.ts`).

## 12. Reporting & debugging

- **HTML** (`playwright-report/`) — always on; `npm run report`.
- **JUnit** (`test-results/junit/results.xml`) — for CI.
- **Allure** (`allure-results/`) — `npm run allure:serve` (needs a JRE).
- On failure (even locally, with 0 retries): **trace**, **video** and
  **screenshot** are retained. Open a trace with
  `npx playwright show-trace test-results/<...>/trace.zip`.

## 13. CI/CD

`.github/workflows/playwright.yml` runs on push, PR and manual dispatch
(selectable suite + browser). It installs via `npm ci`, runs typecheck + lint +
format check, installs browsers, runs the suite, and uploads the HTML report,
Allure results and (on failure) trace/video artifacts. Failing tests fail the job.

## 14. Quality gates

```bash
npm run typecheck     # tsc --noEmit (strict)
npm run lint          # eslint
npm run format:check  # prettier --check
```

## 15. Coverage summary (RTM extract)

| Req                       | Scenarios                | Status               |
| ------------------------- | ------------------------ | -------------------- |
| UI-01 Login + session     | TC-LOGIN-01..12          | Pass (both browsers) |
| UI-02 Order journey       | TC-ORDER-01, TC-ORDER-02 | Pass (both browsers) |
| API GET/POST/PATCH/DELETE | TC-API-01..09            | Pass (both browsers) |

Full matrix: [`docs/requirement-analysis.md` §10](docs/requirement-analysis.md).

## 16. Known defects & limitations

- **DEF-001** — saucedemo persists a **shared server-side cart** for demo
  accounts, so a single test cannot deterministically control the exact cart
  item count. TC-ORDER-01 asserts the deterministic signals instead (badge,
  product present, total = subtotal + tax, order confirmation). See
  [`docs/defects.md`](docs/defects.md).
- `problem_user` / `visual_user` have intentional post-login UI bugs; they are
  intentionally **not** tested, since valid login is already covered and asserting
  their bugs would encode app defects as expectations.
- The apps are third-party; outages or API rate limits can cause environmental
  (not framework) failures.

## 17. Assumptions & design decisions

- "Playwright WebDriver" / "REST Assured" in the brief are read as **Playwright in
  TypeScript** (the explicit mandate); API tests use `APIRequestContext`.
- Cross-browser scope is **Chrome + Firefox** per the brief (WebKit optional).
- saucedemo credentials are public and shipped as defaults for a one-command run.
- Reporting uses Allure (per the brief's example) plus the always-available HTML
  reporter so an evaluator never needs Java to see results.
