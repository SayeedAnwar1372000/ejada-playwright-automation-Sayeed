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

| TC ID       | Req   | Title                       | Pri | Preconditions | Test data                    | Steps                                          | Expected result                                                             | Feasible | Tags                      |
| ----------- | ----- | --------------------------- | --- | ------------- | ---------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------- | -------- | ------------------------- |
| TC-LOGIN-01 | UI-01 | Valid login → inventory     | P0  | On login page | standard_user/secret_sauce   | fill, submit                                   | URL `*/inventory.html`, Products title visible, 6 items                     | Yes      | @smoke @critical @ui      |
| TC-LOGIN-02 | UI-01 | Locked-out user blocked     | P0  | On login page | locked_out_user/secret_sauce | fill, submit                                   | error banner = locked-out message; stays on login                           | Yes      | @regression @negative @ui |
| TC-LOGIN-03 | UI-01 | Invalid credentials         | P1  | On login page | standard_user/wrong_pw       | fill, submit                                   | error = "do not match" message                                              | Yes      | @regression @negative @ui |
| TC-LOGIN-04 | UI-01 | Unknown username            | P1  | On login page | ghost_user/secret_sauce      | fill, submit                                   | error = "do not match" message                                              | Yes      | @regression @negative @ui |
| TC-LOGIN-05 | UI-01 | Username required           | P1  | On login page | ""/secret_sauce              | submit                                         | error = "Username is required"                                              | Yes      | @regression @negative @ui |
| TC-LOGIN-06 | UI-01 | Password required           | P1  | On login page | standard_user/""             | submit                                         | error = "Password is required"                                              | Yes      | @regression @negative @ui |
| TC-LOGIN-07 | UI-01 | Both fields empty           | P1  | On login page | ""/""                        | submit with both blank                         | error = "Username is required" (username validated first)                   | Yes      | @regression @negative @ui |
| TC-LOGIN-08 | UI-01 | Dismiss error, then log in  | P2  | On login page | wrong pw → valid creds       | fail, click "X", retry valid                   | banner hidden after dismiss; valid retry reaches inventory                  | Yes      | @regression @ui           |
| TC-LOGIN-09 | UI-01 | Access control (no session) | P1  | Not logged in | —                            | open `/inventory.html` directly                | redirected to login; "You can only access '/inventory.html' when logged in" | Yes      | @regression @negative @ui |
| TC-LOGIN-10 | UI-01 | Expired session blocked     | P1  | Logged in     | session cookie cleared       | log in, clear cookie, reopen `/inventory.html` | redirected to login with the access error                                   | Yes      | @regression @negative @ui |
| TC-LOGIN-11 | UI-01 | Reload preserves session    | P2  | Logged in     | —                            | reload inventory                               | still authenticated on inventory                                            | Yes      | @regression @ui           |
| TC-LOGIN-12 | UI-01 | Back after logout blocked   | P1  | Logged in     | —                            | logout, press browser Back                     | not on inventory; redirected to login with the access error                 | Yes      | @regression @negative @ui |

> TC-LOGIN-01/02/03 are mandatory ("valid, invalid, locked out"). 04–12 are
> **additional recommended** coverage: equivalence partitioning + boundary on
> required fields (04–07, incl. both-empty → username validated first),
> dismiss-error-then-login recovery (08), access control for the unauthenticated
> user (09), expired-session enforcement (10), and session-related browser
> navigation — reload persistence (11) and the back-after-logout security check (12).
>
> **Note on 10:** saucedemo has no server-side session TTL and stores the session
> in the `session-username` cookie; `page.clock` cannot expire a browser cookie
> (verified), so session expiry is simulated deterministically by clearing the
> cookie.

## C. UI — Order journey (Req UI-02) · file `tests/ui/checkout.spec.ts`

| TC ID       | Req   | Title                                              | Pri | Preconditions           | Test data                  | Steps                                                       | Expected result                                                                        | Feasible | Tags                      |
| ----------- | ----- | -------------------------------------------------- | --- | ----------------------- | -------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------- | ------------------------- |
| TC-ORDER-01 | UI-02 | Full single-product order E2E                      | P0  | Logged-in (fixture)     | Backpack; customer factory | add 1 → cart → checkout → info → overview → finish          | complete page, "Thank you for your order!", cart empty; overview total = item+tax      | Yes      | @smoke @critical @ui      |
| TC-ORDER-02 | UI-02 | Checkout required-field validation, then completes | P1  | Logged-in, item in cart | fields filled one by one   | continue blank → fill first → fill last → fill zip → finish | sequential errors: First Name → Last Name → Postal Code required; then order completes | Yes      | @regression @negative @ui |

> TC-ORDER-01 mandatory. TC-ORDER-02 is **additional recommended** — it enforces
> each required field in order (first → last → postal) and then completes the order.

## D. API — Simple Books (Req API-01..05) · file `tests/api/books-api.spec.ts`

| TC ID     | Req    | Title                                   | Pri | Preconditions      | Test data                     | Steps                   | Expected result                         | Feasible | Tags                  |
| --------- | ------ | --------------------------------------- | --- | ------------------ | ----------------------------- | ----------------------- | --------------------------------------- | -------- | --------------------- |
| TC-API-01 | API-02 | GET /status healthy                     | P1  | —                  | —                             | GET /status             | 200, `{status:"OK"}`                    | Yes      | @smoke @api           |
| TC-API-02 | API-02 | GET /books list                         | P1  | —                  | —                             | GET /books              | 200, non-empty array, schema fields     | Yes      | @regression @api      |
| TC-API-03 | API-02 | GET /books/:id detail                   | P1  | —                  | id 1                          | GET /books/1            | 200, id=1, has price/current-stock      | Yes      | @regression @api      |
| TC-API-04 | API-02 | GET /books?type filters by type         | P1  | —                  | fiction / non-fiction         | GET /books?type=        | 200, every book matches the type        | Yes      | @regression @api      |
| TC-API-05 | API-02 | GET /books?limit caps the count         | P1  | —                  | limit=2                       | GET /books?limit=2      | 200, length ≤ limit                     | Yes      | @regression @api      |
| TC-API-06 | API-02 | GET /books invalid type → 400           | P2  | —                  | type=invalid                  | GET /books?type=        | 400, "Invalid value … 'type'"           | Yes      | @negative @api        |
| TC-API-07 | API-02 | GET /books invalid limit → 400          | P2  | —                  | limit=99                      | GET /books?limit=99     | 400, "Cannot be greater than 20"        | Yes      | @negative @api        |
| TC-API-08 | API-03 | POST /orders without token → 401        | P1  | —                  | body only                     | POST /orders no auth    | 401, "Missing Authorization"            | Yes      | @negative @api        |
| TC-API-09 | API-03 | POST /orders with token → create        | P0  | token (fixture)    | in-stock bookId, name factory | POST /orders auth       | 201, `{created:true, orderId}`          | Yes      | @smoke @critical @api |
| TC-API-10 | API-03 | POST out-of-stock → rejected            | P1  | token              | bookId 2                      | POST /orders auth       | 404, "not in stock" message             | Yes      | @negative @api        |
| TC-API-11 | API-03 | POST /orders missing bookId → 400       | P2  | token              | customerName only             | POST /orders auth       | 400, "Invalid or missing bookId"        | Yes      | @negative @api        |
| TC-API-12 | API-03 | POST /orders missing customerName → 400 | P2  | token              | bookId only                   | POST /orders auth       | 400, "Invalid or missing customer name" | Yes      | @negative @api        |
| TC-API-13 | API-02 | GET /orders/:id returns created order   | P1  | an order (fixture) | orderId                       | GET /orders/:id auth    | 200, matches created bookId & name      | Yes      | @regression @api      |
| TC-API-14 | API-02 | GET /orders/:id unknown id → 404        | P2  | token              | non-existent orderId          | GET /orders/:id auth    | 404, "No order with id ..." message     | Yes      | @negative @api        |
| TC-API-15 | API-02 | GET /orders/:id without token → 401     | P1  | —                  | —                             | GET /orders/:id no auth | 401, "Missing Authorization" header     | Yes      | @negative @api        |
| TC-API-16 | API-04 | PATCH /orders/:id updates name          | P0  | an order           | new customerName              | PATCH then GET          | 204; subsequent GET shows new name      | Yes      | @critical @api        |
| TC-API-17 | API-04 | PATCH /orders/:id unknown id → 404      | P2  | token              | non-existent orderId          | PATCH no-auth-resource  | 404, "No order with id ..." message     | Yes      | @negative @api        |
| TC-API-18 | API-04 | PATCH /orders/:id without token → 401   | P1  | —                  | body only                     | PATCH no auth           | 401, "Missing Authorization" header     | Yes      | @negative @api        |
| TC-API-19 | API-05 | DELETE /orders/:id removes order        | P0  | an order           | orderId                       | DELETE then GET         | 204; subsequent GET → 404               | Yes      | @critical @api        |
| TC-API-20 | API-05 | DELETE /orders/:id unknown id → 404     | P2  | token              | non-existent orderId          | DELETE unknown          | 404, "No order with id ..." message     | Yes      | @negative @api        |
| TC-API-21 | API-05 | DELETE /orders/:id without token → 401  | P1  | —                  | —                             | DELETE no auth          | 401, "Missing Authorization" header     | Yes      | @negative @api        |

> **Mandatory** (the four operations the brief names): GET → **TC-API-03** (and
> TC-API-13, which GET a real resource), POST-with-token → **TC-API-09**, PATCH →
> **TC-API-16**, DELETE → **TC-API-19**.
> **Additional recommended:** TC-API-01 (`GET /status` health check), TC-API-02
> (catalogue + schema), TC-API-04/05 (type/limit filters), and the negatives
> TC-API-06/07 (invalid query params), TC-API-08 (POST unauthorized), TC-API-10
> (out-of-stock), TC-API-11/12 (missing order fields), TC-API-14/17/20 (unknown
> order id on GET/PATCH/DELETE) and the authorization checks TC-API-15/18/21
> (GET/PATCH/DELETE order without a token → 401). Together these cover **every
> protected endpoint's 404 and 401 paths**.
>
> **Known gap (documented, not covered):** `GET /orders` (list all) has no test — on
> this shared public API it returns other clients' orders too, so a deterministic
> assertion is low-value. Could be added as a "contains the created order" check.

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
