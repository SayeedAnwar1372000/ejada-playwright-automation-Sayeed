import { test, expect } from '../../src/fixtures';
import { users, loginErrors } from '../../src/data/users';

test.describe('Login @ui', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('TC-LOGIN-01 valid login reaches inventory @smoke @critical', async ({
    loginPage,
    inventoryPage,
  }) => {
    await test.step('Log in as the standard user', async () => {
      await loginPage.loginAs(users.standard);
    });

    await test.step('Inventory page is shown with all products', async () => {
      await inventoryPage.expectLoaded();
      expect(await inventoryPage.itemCount()).toBe(6);
    });
  });

  test('TC-LOGIN-02 locked-out user is blocked @regression @negative', async ({
    loginPage,
    page,
  }) => {
    await loginPage.loginAs(users.lockedOut);
    await expect(loginPage.errorMessage).toHaveText(loginErrors.lockedOut);
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  // TC-LOGIN-03 / TC-LOGIN-04 — credentials that match no user share one message.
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
    }) => {
      await loginPage.login(username, password);
      await expect(loginPage.errorMessage).toHaveText(loginErrors.mismatch);
    });
  }

  // TC-LOGIN-05 / TC-LOGIN-06 — mandatory-field validation.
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
    }) => {
      await loginPage.login(username, password);
      await expect(loginPage.errorMessage).toHaveText(expected);
    });
  }

  // TC-LOGIN-07 / TC-LOGIN-08 — these users authenticate successfully. We assert
  // only that login succeeds (reaches inventory); their intentional UI quirks are
  // out of scope and deliberately not encoded as expectations (see analysis R2).
  const authenticatingUsers = [
    { id: 'TC-LOGIN-07', user: users.problem },
    { id: 'TC-LOGIN-08', user: users.performanceGlitch },
  ];

  for (const { id, user } of authenticatingUsers) {
    test(`${id} ${user.username} can log in @regression`, async ({
      loginPage,
      inventoryPage,
    }) => {
      await loginPage.loginAs(user);
      await inventoryPage.expectLoaded();
    });
  }
});
