# Test Plan — Ejada Playwright Assignment

Derived from `docs/requirement-analysis.md` and **verified against the live apps**
via the Playwright MCP browser session (saucedemo) and live `curl`/`APIRequestContext`
probes (Simple Books API) on 2026-12-30. Selectors and messages below are confirmed,
not assumed.

**Legend — Priority:** P0 critical · P1 high · P2 medium.
**Tags:** `@smoke @regression @critical @negative @ui @api`.

---

## A. Verified application facts (evidence base)

**saucedemo (`https://www.saucedemo.com`)**

- Login controls: `[data-test="username"]`, `[data-test="password"]`, `[data-test="login-button"]`; error banner `[data-test="error"]`.
- Users (published on page): `standard_user`, `locked_out_user`, `problem_user`, `performance_glitch_user`, `error_user`, `visual_user`; password `secret_sauce`.
- Messages (verified): locked-out → "Epic sadface: Sorry, this user has been locked out.";
  invalid → "Epic sadface: Username and password do not match any user in this service";
  no username → "Epic sadface: Username is required"; no password → "Epic sadface: Password is required".
- Order flow: add `[data-test="add-to-cart-sauce-labs-backpack"]` → badge `[data-test="shopping-cart-badge"]` = 1 → `[data-test="shopping-cart-link"]` → `[data-test="checkout"]` → `firstName/lastName/postalCode` → `[data-test="continue"]` → overview totals (Item $29.99, Tax $2.40, Total $32.39) → `[data-test="finish"]` → `checkout-complete.html`, heading "Thank you for your order!", badge cleared.
- Step-one validation: missing first name → "Error: First Name is required".

**Simple Books API (`https://simple-books-api.click`)** — verified

- `GET /status` → `{status:"OK"}`; `GET /books` → array; `GET /books/1` → detail with `current-stock`.
- `POST /api-clients/` {clientName, clientEmail} → `{accessToken}` (409 if email reused).
- `POST /orders` needs `Authorization: Bearer` (401 without) → `{created:true, orderId}`.
- `GET /orders/:id`, `PATCH /orders/:id` → 204, `DELETE /orders/:id` → 204.
- Out-of-stock: `bookId:2` → `{error:"This book is not in stock. Try again later."}`.

---

## B. UI — Login scenarios (Req UI-01) · file `tests/ui/login.spec.ts`

| TC ID       | Req   | Title                           | Pri | Preconditions | Test data                            | Steps        | Expected result                                         | Feasible | Tags                      |
| ----------- | ----- | ------------------------------- | --- | ------------- | ------------------------------------ | ------------ | ------------------------------------------------------- | -------- | ------------------------- |
| TC-LOGIN-01 | UI-01 | Valid login → inventory         | P0  | On login page | standard_user/secret_sauce           | fill, submit | URL `*/inventory.html`, Products title visible, 6 items | Yes      | @smoke @critical @ui      |
| TC-LOGIN-02 | UI-01 | Locked-out user blocked         | P0  | On login page | locked_out_user/secret_sauce         | fill, submit | error banner = locked-out message; stays on login       | Yes      | @regression @negative @ui |
| TC-LOGIN-03 | UI-01 | Invalid credentials             | P1  | On login page | standard_user/wrong_pw               | fill, submit | error = "do not match" message                          | Yes      | @regression @negative @ui |
| TC-LOGIN-04 | UI-01 | Unknown username                | P1  | On login page | ghost_user/secret_sauce              | fill, submit | error = "do not match" message                          | Yes      | @regression @negative @ui |
| TC-LOGIN-05 | UI-01 | Username required               | P1  | On login page | ""/secret_sauce                      | submit       | error = "Username is required"                          | Yes      | @regression @negative @ui |
| TC-LOGIN-06 | UI-01 | Password required               | P1  | On login page | standard_user/""                     | submit       | error = "Password is required"                          | Yes      | @regression @negative @ui |
| TC-LOGIN-07 | UI-01 | problem_user logs in            | P2  | On login page | problem_user/secret_sauce            | fill, submit | reaches inventory (UI bugs not asserted — see R2)       | Yes      | @regression @ui           |
| TC-LOGIN-08 | UI-01 | performance_glitch_user logs in | P2  | On login page | performance_glitch_user/secret_sauce | fill, submit | reaches inventory (auto-wait handles delay)             | Yes      | @regression @ui           |

> TC-LOGIN-01/02 are mandatory ("valid, invalid, locked out"). 03–08 are **additional
> recommended** coverage (equivalence partitioning + boundary on required fields).

## C. UI — Order journey (Req UI-02) · file `tests/ui/checkout.spec.ts`

| TC ID       | Req   | Title                           | Pri | Preconditions           | Test data                  | Steps                                              | Expected result                                                                   | Feasible | Tags                      |
| ----------- | ----- | ------------------------------- | --- | ----------------------- | -------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------- | -------- | ------------------------- |
| TC-ORDER-01 | UI-02 | Full single-product order E2E   | P0  | Logged-in (fixture)     | Backpack; customer factory | add 1 → cart → checkout → info → overview → finish | complete page, "Thank you for your order!", cart empty; overview total = item+tax | Yes      | @smoke @critical @ui      |
| TC-ORDER-02 | UI-02 | Checkout requires customer info | P1  | Logged-in, item in cart | empty first name           | continue with blank                                | error "First Name is required"; stays on step one                                 | Yes      | @regression @negative @ui |

> TC-ORDER-01 mandatory. TC-ORDER-02 is **additional recommended** (mandatory-field validation).

## D. API — Simple Books (Req API-01..05) · file `tests/api/books-api.spec.ts`

| TC ID     | Req    | Title                                 | Pri | Preconditions      | Test data                     | Steps                | Expected result                     | Feasible | Tags                  |
| --------- | ------ | ------------------------------------- | --- | ------------------ | ----------------------------- | -------------------- | ----------------------------------- | -------- | --------------------- |
| TC-API-01 | API-02 | GET /status healthy                   | P1  | —                  | —                             | GET /status          | 200, `{status:"OK"}`                | Yes      | @smoke @api           |
| TC-API-02 | API-02 | GET /books list                       | P1  | —                  | —                             | GET /books           | 200, non-empty array, schema fields | Yes      | @regression @api      |
| TC-API-03 | API-02 | GET /books/:id detail                 | P1  | —                  | id 1                          | GET /books/1         | 200, id=1, has price/current-stock  | Yes      | @regression @api      |
| TC-API-04 | API-03 | POST /orders without token → 401      | P1  | —                  | body only                     | POST /orders no auth | 401, "Missing Authorization"        | Yes      | @negative @api        |
| TC-API-05 | API-03 | POST /orders with token → create      | P0  | token (fixture)    | in-stock bookId, name factory | POST /orders auth    | 201, `{created:true, orderId}`      | Yes      | @smoke @critical @api |
| TC-API-06 | API-03 | POST out-of-stock → rejected          | P1  | token              | bookId 2                      | POST /orders auth    | 404, "not in stock" message         | Yes      | @negative @api        |
| TC-API-07 | API-02 | GET /orders/:id returns created order | P1  | an order (fixture) | orderId                       | GET /orders/:id auth | 200, matches created bookId & name  | Yes      | @regression @api      |
| TC-API-08 | API-04 | PATCH /orders/:id updates name        | P0  | an order           | new customerName              | PATCH then GET       | 204; subsequent GET shows new name  | Yes      | @critical @api        |
| TC-API-09 | API-05 | DELETE /orders/:id removes order      | P0  | an order           | orderId                       | DELETE then GET      | 204; subsequent GET → 404           | Yes      | @critical @api        |

> Mandatory: one GET, POST-with-token, PATCH, DELETE (TC-API-01/03, 05, 08, 09).
> TC-API-04/06 (auth & stock negatives) and TC-API-07 are **additional recommended**.

---

## E. Execution strategy

- **Browsers:** chromium + firefox projects (Req FR-03/UI-03). API tests tagged
  `@api`; they are browser-agnostic but run under each project — acceptable and cheap,
  or filter with `--project=chromium --grep @api`.
- **Parallelism:** `fullyParallel: true`; every test independent (own page via fixture,
  unique API data). Validated with `--workers=1/4` and `--repeat-each` (Phase 11).
- **Stability:** no fixed sleeps; web-first assertions + auto-wait; worker-scoped API
  client registration to respect rate limits.
- **Review note:** this plan was reconciled against `requirements/assignment.pdf`
  before implementation — every TC traces to a requirement ID; no count-padding.
