# saucedemo UI — Test Suite

Automated UI validation for the **Sauce Labs demo store** (`https://www.saucedemo.com`),
written in Playwright with the Page Object Model. This is a standalone guide to the
UI tests; for the whole project see the root [`README.md`](../../README.md).

- **Spec files:** [`login.spec.ts`](./login.spec.ts) (login & session),
  [`checkout.spec.ts`](./checkout.spec.ts) (order journey)
- **App under test:** `https://www.saucedemo.com`
- **Tests:** 14 (`@ui`) × 2 browsers (Chromium + Firefox). Selectors and error
  messages were verified against the live app before being asserted.

---

## 1. How to run

```bash
npm run test:ui                              # all UI tests, both browsers
npm run test:chromium -- tests/ui            # UI tests, Chrome only
npx playwright test --grep @smoke tests/ui   # smoke only
npx playwright test --grep @negative tests/ui# negative cases only
npx playwright test -g "TC-LOGIN-01"         # a single case
npm run test:headed -- tests/ui              # watch it in a browser
npm run report                               # open the HTML report
```

## 2. What is under test

| Area                                   | Coverage                                                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Login & session** (`login.spec.ts`)  | valid / locked-out / invalid / required-field logins, error-dismiss recovery, access control, session expiry, reload persistence, back-after-logout |
| **Order journey** (`checkout.spec.ts`) | full single-product purchase (add → cart → checkout → finish) and sequential required-field validation                                              |

## 3. Credentials & config

saucedemo credentials are **public demo values** sourced from configuration
(`src/config/env.ts`), overridable via `.env`:

| Variable         | Default                     |
| ---------------- | --------------------------- |
| `UI_BASE_URL`    | `https://www.saucedemo.com` |
| `SAUCE_PASSWORD` | `secret_sauce`              |

Accounts live in [`src/data/users.ts`](../../src/data/users.ts); the suite uses
`standard_user` and `locked_out_user` (invalid/unknown credentials are generated
inline for negatives).

## 4. Page objects & fixtures

Page objects (constructor-injected `Page`, `readonly` user-facing locators,
business-named methods) — [`src/pages`](../../src/pages):
`LoginPage`, `InventoryPage`, `CartPage`, `CheckoutInformationPage`,
`CheckoutOverviewPage`, `CheckoutCompletePage`. They compose
`HeaderComponent` (cart badge/link, logout) instead of duplicating header locators.

Fixtures — [`src/fixtures/pages.fixture.ts`](../../src/fixtures/pages.fixture.ts):

| Fixture                                                   | Purpose                                                                                                                                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `loginPage`, `inventoryPage`, `cartPage`, `checkout*Page` | Fresh page object per test.                                                                                                                                                   |
| `loggedInInventoryPage`                                   | Logs in through the UI and returns the inventory page, for journeys that assume an authenticated user. Login-flow tests use `loginPage` directly and never reuse stored auth. |

Built-in `page` / `context` fixtures are used where a test needs raw navigation
(`page.goto`, `page.reload`, `page.goBack`) or cookie control (`context.clearCookies`).

## 5. Test catalogue — login & session (`login.spec.ts`)

| TC ID       | Scenario                    | Expected                                                      | Tags             |
| ----------- | --------------------------- | ------------------------------------------------------------- | ---------------- |
| TC-LOGIN-01 | Valid login                 | Inventory shown, 6 products                                   | @smoke @critical |
| TC-LOGIN-02 | Locked-out user             | "Sorry, this user has been locked out"; stays on login        | @negative        |
| TC-LOGIN-03 | Invalid password            | "do not match" error                                          | @negative        |
| TC-LOGIN-04 | Unknown username            | "do not match" error                                          | @negative        |
| TC-LOGIN-05 | Empty username              | "Username is required"                                        | @negative        |
| TC-LOGIN-06 | Empty password              | "Password is required"                                        | @negative        |
| TC-LOGIN-07 | Both fields empty           | "Username is required" (username validated first)             | @negative        |
| TC-LOGIN-08 | Dismiss error, then log in  | Banner hidden; valid retry reaches inventory                  | @regression      |
| TC-LOGIN-09 | Access control (no session) | Direct `/inventory.html` → redirected to login + access error | @negative        |
| TC-LOGIN-10 | Expired session             | Clear session cookie → protected page blocked                 | @negative        |
| TC-LOGIN-11 | Reload preserves session    | Reload inventory → still authenticated                        | @regression      |
| TC-LOGIN-12 | Back after logout           | Logout → Back button does not expose inventory                | @negative        |

## 6. Test catalogue — order journey (`checkout.spec.ts`)

| TC ID       | Scenario                                                   | Expected                                                                     | Tags             |
| ----------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------- |
| TC-ORDER-01 | Full single-product order (add → cart → checkout → finish) | "Thank you for your order!"; cart cleared; overview total = subtotal + tax   | @smoke @critical |
| TC-ORDER-02 | Required-field validation, then completes                  | Sequential errors First Name → Last Name → Postal Code; then order completes | @negative        |

## 7. Design principles

- **Verified, not assumed.** Every selector and error string was confirmed on the
  live app first.
- **`data-test` contract.** saucedemo exposes stable `data-test` hooks;
  `testIdAttribute: 'data-test'` makes `getByTestId()` map to them.
- **Web-first assertions + auto-wait.** No fixed sleeps, no `waitForTimeout`.
- **Assertions in tests.** Page objects expose only reusable readiness checks
  (`expectLoaded`, `expectOrderComplete`); business assertions stay in the specs.
- **Independent & parallel-safe.** Each test gets its own page and unique data.

## 8. Known app behaviours (see [`docs/defects.md`](../../docs/defects.md))

- **DEF-001 — shared server-side cart.** saucedemo persists a global cart for the
  demo accounts, so TC-ORDER-01 asserts the deterministic signals (badge, product
  present, total = subtotal + tax, confirmation) rather than an exact cart count.
- **Session has no time-based expiry.** saucedemo tracks the session purely via the
  `session-username` cookie with no server TTL; `page.clock` cannot expire a browser
  cookie (verified), so TC-LOGIN-10 simulates expiry by clearing the cookie.

## 9. Intentionally not covered (documented decisions)

- `problem_user` / `visual_user` logins — they authenticate like `standard_user`
  (already covered); their post-login UI bugs are intentional app defects, not a
  contract to assert.
- Multiple products / sorting / cart-quantity — the brief scopes the order journey
  to **one** product; more would be padding.
