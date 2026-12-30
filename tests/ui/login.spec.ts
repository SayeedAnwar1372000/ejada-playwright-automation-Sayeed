/**
 * saucedemo login & session suite — covers "all login scenarios" (UI-01): the
 * happy path, locked-out account, credential mismatches, mandatory-field
 * validation, error-dismiss recovery, access control, session expiry, and
 * session-related browser navigation (reload persistence, back-after-logout).
 *
 * Data (accounts + exact error messages) lives in src/data/users.ts so the specs
 * stay declarative. Error strings were verified against the live app.
 */
import { test, expect } from '../../src/fixtures';
import { users, loginErrors } from '../../src/data/users';

test.describe('Login @ui', () => {
  // Every scenario starts from a fresh login page.
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  // Happy path — valid credentials land on the inventory page with all products.
  // Acts as the UI smoke/critical gate.
  test('TC-LOGIN-01 valid login reaches inventory @smoke @critical', async ({
    loginPage,
    inventoryPage,
  }) => {
    await test.step('Log in as the standard user', async () => {
      await loginPage.login(users.standard.username, users.standard.password);
    });

    await test.step('Inventory page is shown with all products', async () => {
      await inventoryPage.expectLoaded(); // URL + Products title
      expect(await inventoryPage.itemCount()).toBe(6); // the catalogue has 6 items
    });
  });

  // Locked-out account — valid password, but the app blocks the user. We assert
  // the specific banner AND that we did not slip through to the inventory page.
  test('TC-LOGIN-02 locked-out user is blocked @regression @negative', async ({
    loginPage,
    page,
  }) => {
    await loginPage.login(users.lockedOut.username, users.lockedOut.password);
    await expect(loginPage.errorMessage).toHaveText(loginErrors.lockedOut);
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  // TC-LOGIN-03 / TC-LOGIN-04 — equivalence partition for credentials that match
  // no user (wrong password OR unknown username) return the SAME generic message.
  // Data-driven so both partitions run as separate, individually named tests.
  const mismatchCases = [
    {
      id: 'TC-LOGIN-03',
      title: 'invalid password',
      username: users.standard.username,
      password: 'wrong_password',
    },
    {
      id: 'TC-LOGIN-04',
      title: 'unknown username',
      username: 'ghost_user',
      password: users.standard.password,
    },
  ];

  for (const { id, title, username, password } of mismatchCases) {
    test(`${id} ${title} shows mismatch error @regression @negative`, async ({
      loginPage,
      page,
    }) => {
      await loginPage.login(username, password);
      await expect(loginPage.errorMessage).toHaveText(loginErrors.mismatch);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }

  // TC-LOGIN-05 / 06 / 07 — mandatory-field validation. An empty username and an
  // empty password each raise their own "required" error; submitting the form with
  // BOTH empty reports the username error first (username is validated first).
  const requiredFieldCases = [
    {
      id: 'TC-LOGIN-05',
      title: 'empty username',
      username: '',
      password: users.standard.password,
      expected: loginErrors.usernameRequired,
    },
    {
      id: 'TC-LOGIN-06',
      title: 'empty password',
      username: users.standard.username,
      password: '',
      expected: loginErrors.passwordRequired,
    },
    {
      id: 'TC-LOGIN-07',
      title: 'both fields empty',
      username: '',
      password: '',
      expected: loginErrors.usernameRequired, // username is validated first
    },
  ];

  for (const {
    id,
    title,
    username,
    password,
    expected,
  } of requiredFieldCases) {
    test(`${id} ${title} is rejected @regression @negative`, async ({
      loginPage,
      page,
    }) => {
      await loginPage.login(username, password);
      await expect(loginPage.errorMessage).toHaveText(expected);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }

  // TC-LOGIN-08 — recovery flow: a failed login shows a dismissible error; after
  // clearing it the user can log in successfully with valid credentials.
  test('TC-LOGIN-08 user dismisses the error then logs in successfully @regression', async ({
    loginPage,
    inventoryPage,
  }) => {
    await test.step('Failed login shows a dismissible error banner', async () => {
      await loginPage.login(users.standard.username, 'wrong_password');
      await expect(loginPage.errorMessage).toBeVisible();

      await loginPage.dismissError();
      await expect(loginPage.errorMessage).toBeHidden();
    });

    await test.step('Retrying with valid credentials reaches inventory', async () => {
      await loginPage.login(users.standard.username, users.standard.password);
      await inventoryPage.expectLoaded();
    });
  });

  // TC-LOGIN-09 — access control: a protected page cannot be opened without a
  // session. The app redirects to login and shows the access error.
  test('TC-LOGIN-09 unauthenticated access to inventory is blocked @regression @negative', async ({
    loginPage,
    page,
  }) => {
    await page.goto('/inventory.html');

    await expect(page).not.toHaveURL(/inventory\.html/); // bounced back to login
    await expect(loginPage.errorMessage).toHaveText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
  });

  // TC-LOGIN-10 — session expiry: saucedemo tracks the session purely in the
  // `session-username` cookie (no server-side TTL; verified that advancing
  // page.clock does NOT expire a browser cookie), so an expired session is
  // simulated by clearing the cookie. A lost/expired session must block access to
  // protected pages on the next navigation.
  test('TC-LOGIN-10 an expired session is blocked from inventory @regression @negative', async ({
    loginPage,
    inventoryPage,
    page,
    context,
  }) => {
    await test.step('Log in as the standard user', async () => {
      await loginPage.login(users.standard.username, users.standard.password);
      await inventoryPage.expectLoaded();
    });

    await test.step('Session expires (cookie cleared) → access is blocked', async () => {
      await context.clearCookies();
      await page.goto('/inventory.html');

      await expect(page).not.toHaveURL(/inventory\.html/);
      await expect(loginPage.errorMessage).toHaveText(
        "Epic sadface: You can only access '/inventory.html' when you are logged in.",
      );
    });
  });

  // TC-LOGIN-11 — browser navigation: a page reload keeps the authenticated
  // session (the user is not forced to log in again).
  test('TC-LOGIN-11 reload preserves the logged-in session @regression', async ({
    loggedInInventoryPage,
    page,
  }) => {
    await page.reload();
    await loggedInInventoryPage.expectLoaded();
  });

  // TC-LOGIN-12 — security navigation: after logout, the browser Back button must
  // NOT expose a protected page. The app re-checks the cleared session and
  // redirects to login.
  test('TC-LOGIN-12 back button after logout does not expose inventory @regression @negative', async ({
    loggedInInventoryPage,
    loginPage,
    page,
  }) => {
    await test.step('Log out', async () => {
      await loggedInInventoryPage.header.logout();
      await expect(page).toHaveURL(/saucedemo\.com\/?$/); // back on the login page
    });

    await test.step('Back button does not return to inventory', async () => {
      await page.goBack();
      await expect(page).not.toHaveURL(/inventory\.html/);
      await expect(loginPage.errorMessage).toHaveText(
        "Epic sadface: You can only access '/inventory.html' when you are logged in.",
      );
    });
  });
});
