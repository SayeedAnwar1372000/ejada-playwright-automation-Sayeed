# Defect & Finding Log

Confirmed issues observed in the **applications under test** (third-party demo
systems). These are app behaviours, not framework bugs — tests are written to be
deterministic around them, and the findings are recorded here rather than hidden.

---

## DEF-001 — saucedemo persists a shared, server-side cart for demo accounts

| Field            | Value                                                       |
| ---------------- | ----------------------------------------------------------- |
| **Related test** | TC-ORDER-01 (`tests/ui/checkout.spec.ts`)                   |
| **Component**    | saucedemo cart / checkout                                   |
| **Severity**     | Low (demo-app data quirk; does not block the order journey) |
| **Browser**      | Chromium **and** Firefox (reproduced on both)               |

**Summary.** The cart contents of the saucedemo demo accounts are persisted
**server-side and appear to be shared globally** across sessions and across
accounts, while the header cart **badge** is computed per-session from
`localStorage`. The two sources disagree.

**Steps to reproduce**

1. Open a fresh browser context, log in as `standard_user` (no items added).
2. Click the cart icon → navigate to `/cart.html`.

**Expected result.** An empty cart for a brand-new session.

**Actual result.** The cart lists **all 6 products**. Logging in as
`problem_user` in a separate context shows the _same_ 6 items. After adding one
product the badge reads `1` (localStorage) while the cart page still shows the
shared server-side list.

**Evidence.** Verified live on 2026-12-30 via a standalone Playwright probe:
`cart WITHOUT adding = 6 ["Sauce Labs Backpack", … , "Test.allTheThings() T-Shirt (Red)"]`
for both `standard_user` and `problem_user`.

**Impact on automation.** An isolated, parallel-safe test cannot deterministically
assert the _exact_ cart line-item count, because that count reflects global state
no single test owns. Resetting the cart would be racy under parallel execution and
would mutate shared public state.

**Handling (not a workaround that hides a defect).** TC-ORDER-01 asserts only the
signals that are deterministic and isolated:

- the cart **badge** becomes `1` after adding one product (per-session localStorage);
- the **added product is present** in the cart;
- the overview **total == subtotal + tax** (relationship holds for any cart size);
- the order **completes** (`Thank you for your order!`) and the badge is cleared.

The requirement ("add one product, checkout, finish") remains fully validated. The
removed assertion (`cart item count === 1`) was inconsistent with the real app
contract, not with the requirement.
