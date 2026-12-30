# Simple Books API — Test Suite

Automated API validation for the **Simple Books API**, written in Playwright
(`APIRequestContext`). This is a standalone guide to the API tests; for the whole
project see the root [`README.md`](../../README.md).

- **Spec file:** [`books-api.spec.ts`](./books-api.spec.ts)
- **Base URL (verified live):** `https://simple-books-api.click`
- **Spec reference:** https://github.com/vdespa/introduction-to-postman-course/blob/main/simple-books-api.md
- **Tests:** 21 (`@api`) — all status codes and error messages were verified
  against the live API before being asserted.

---

## 1. How to run

```bash
npm run test:api                       # all API tests (chromium)
npx playwright test --grep @smoke tests/api        # smoke only
npx playwright test --grep @negative tests/api     # negatives only
npx playwright test --grep "TC-API-09"             # a single case
npm run report                         # open the HTML report
```

No manual setup is needed — the suite registers its own API client and manages
its own test data (see Fixtures).

## 2. What is under test

The Simple Books API exposes a public catalogue (books) and a token-protected
orders resource. Protected endpoints require `Authorization: Bearer <token>`.

| Area               | Endpoints                                                                    |
| ------------------ | ---------------------------------------------------------------------------- |
| Status             | `GET /status`                                                                |
| Books (public)     | `GET /books`, `GET /books/:id`                                               |
| Auth               | `POST /api-clients/` (register → token)                                      |
| Orders (protected) | `POST /orders`, `GET /orders/:id`, `PATCH /orders/:id`, `DELETE /orders/:id` |

## 3. Fixtures (from [`../../src/fixtures/api.fixture.ts`](../../src/fixtures/api.fixture.ts))

| Fixture        | Scope      | Purpose                                                                                                                                                     |
| -------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiToken`     | **worker** | Registers one API client per worker (unique email) → bearer token. Done once per worker to respect the API's rate limit and avoid `409 already registered`. |
| `apiRequest`   | test       | Raw `APIRequestContext` bound to the API base URL, **no token** — used for the 401 unauthorized cases.                                                      |
| `booksApi`     | test       | Typed [`BooksApiClient`](../../src/api/BooksApiClient.ts) with the token injected — used for all authenticated, well-formed calls.                          |
| `createdOrder` | test       | Creates an order for the read/update/delete tests and auto-deletes it in teardown (tolerates a test that already deleted it).                               |

**Why two request objects?** `booksApi` is the domain client for valid calls;
`apiRequest` is the raw transport used when a test must send _no token_ (401) or a
_deliberately malformed body_ (400) that the typed client would not allow.

## 4. Test catalogue

| TC ID     | Method & path             | Scenario               | Expected                                              | Tags             |
| --------- | ------------------------- | ---------------------- | ----------------------------------------------------- | ---------------- |
| TC-API-01 | GET `/status`             | Health check           | 200 `{status:"OK"}`                                   | @smoke           |
| TC-API-02 | GET `/books`              | List catalogue         | 200, non-empty array, every item schema + `type` enum | @regression      |
| TC-API-03 | GET `/books/:id`          | Book detail            | 200, full schema, in-stock business rule              | @regression      |
| TC-API-04 | GET `/books?type=`        | Filter by type         | 200, every book matches the type                      | @regression      |
| TC-API-05 | GET `/books?limit=`       | Cap results            | 200, length ≤ limit                                   | @regression      |
| TC-API-06 | GET `/books?type=invalid` | Invalid type           | 400, "Invalid value … 'type'"                         | @negative        |
| TC-API-07 | GET `/books?limit=99`     | Invalid limit          | 400, "Cannot be greater than 20"                      | @negative        |
| TC-API-08 | POST `/orders`            | No token               | 401, "Missing Authorization header"                   | @negative        |
| TC-API-09 | POST `/orders`            | Create (valid token)   | 201, `{created:true, orderId}`                        | @smoke @critical |
| TC-API-10 | POST `/orders`            | Out-of-stock book      | 404, "not in stock"                                   | @negative        |
| TC-API-11 | POST `/orders`            | Missing `bookId`       | 400, "Invalid or missing bookId"                      | @negative        |
| TC-API-12 | POST `/orders`            | Missing `customerName` | 400, "Invalid or missing customer name"               | @negative        |
| TC-API-13 | GET `/orders/:id`         | Read created order     | 200, schema + values match input                      | @regression      |
| TC-API-14 | GET `/orders/:id`         | Unknown id             | 404, "No order with id …"                             | @negative        |
| TC-API-15 | GET `/orders/:id`         | No token               | 401                                                   | @negative        |
| TC-API-16 | PATCH `/orders/:id`       | Update name            | 204; re-GET shows new name                            | @critical        |
| TC-API-17 | PATCH `/orders/:id`       | Unknown id             | 404, "No order with id …"                             | @negative        |
| TC-API-18 | PATCH `/orders/:id`       | No token               | 401                                                   | @negative        |
| TC-API-19 | DELETE `/orders/:id`      | Remove order           | 204; re-GET → 404                                     | @critical        |
| TC-API-20 | DELETE `/orders/:id`      | Unknown id             | 404, "No order with id …"                             | @negative        |
| TC-API-21 | DELETE `/orders/:id`      | No token               | 401                                                   | @negative        |

## 5. Error-path matrix

Each order endpoint is covered for success **and** its failure modes:

| Endpoint             | 2xx happy  | 400 bad input | 401 unauthorized |   404 not found   |
| -------------------- | :--------: | :-----------: | :--------------: | :---------------: |
| POST `/orders`       |     09     |    11, 12     |        08        | 10 (out-of-stock) |
| GET `/orders/:id`    |     13     |       —       |        15        |        14         |
| PATCH `/orders/:id`  |     16     |       —       |        18        |        17         |
| DELETE `/orders/:id` |     19     |       —       |        21        |        20         |
| GET `/books(/:id)`   | 01, 02, 03 |    06, 07     |        —         |         —         |

## 6. Design principles

- **Verified, not assumed.** Every status code and error string was confirmed
  against the live API before being asserted.
- **Schema + value layering.** Responses are checked with `toMatchObject` +
  `expect.any(Type)` for the contract shape, plus specific value assertions —
  while **volatile/internal fields** (`timestamp`, `created`, DynamoDB `PK/SK/GSI*`)
  are intentionally ignored so tests don't break on harmless changes.
- **Resilient assertions.** Error checks use `toContain(...)` on the message so a
  minor wording tweak doesn't cause a false failure.
- **Independent & parallel-safe.** Each test creates/deletes its own order with
  unique data; no shared mutable state, no execution-order dependency.
- **Clean separation.** `BooksApiClient` is a pure typed domain client; the request
  lifecycle (create/dispose) lives in fixtures. Negatives that need no token or a
  malformed body use the raw `apiRequest` instead of weakening the client's types.
