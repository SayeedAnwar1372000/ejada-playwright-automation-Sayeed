/**
 * saucedemo order journey (UI-02) — add one product, check out, finish.
 *
 * The `loggedInInventoryPage` fixture logs in through the UI and hands back the
 * inventory page, so these tests begin already authenticated and focus purely on
 * the purchase flow. The dedicated login tests cover authentication itself.
 */
import { test, expect } from '../../src/fixtures';
import { createCustomer } from '../../src/data/checkout';

// The product under test. Its `data-test` hook is derived from this name.
const PRODUCT = 'Sauce Labs Backpack';

test.describe('Order journey @ui', () => {
  // Full end-to-end purchase: add → cart → information → overview → finish.
  // Steps are grouped with test.step so the report reads as a business journey.
  test('TC-ORDER-01 completes a single-product order end to end @smoke @critical', async ({
    loggedInInventoryPage,
    cartPage,
    checkoutInformationPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await test.step('Add a product to the cart', async () => {
      await loggedInInventoryPage.addProductToCart(PRODUCT);
      // Badge is per-session localStorage → the deterministic proof of the add.
      await expect(loggedInInventoryPage.header.cartBadge).toHaveText('1');
    });

    await test.step('Open the cart and start checkout', async () => {
      // NOTE: saucedemo persists a shared server-side cart (see docs/defects.md
      // DEF-001), so the exact TOTAL line-item count is not deterministic. Our
      // specific product line is deterministic, so we assert it is present with
      // quantity 1 (saucedemo has no quantity control).
      await loggedInInventoryPage.header.openCart();
      await cartPage.expectLoaded();
      await expect(cartPage.item(PRODUCT)).toBeVisible();
      await expect(cartPage.quantityOf(PRODUCT)).toHaveText('1');
      await cartPage.checkout();
    });

    await test.step('Provide customer information', async () => {
      await checkoutInformationPage.expectLoaded();
      await checkoutInformationPage.fillCustomer(createCustomer());
      await checkoutInformationPage.continue();
    });

    await test.step('Review the order summary and totals', async () => {
      await checkoutOverviewPage.expectLoaded();

      // The ordered product is listed with quantity 1 on the overview.
      await expect(checkoutOverviewPage.item(PRODUCT)).toBeVisible();
      await expect(checkoutOverviewPage.quantityOf(PRODUCT)).toHaveText('1');

      // Assert the money math as a relationship (total = subtotal + tax). This
      // holds for any cart contents, so it is robust to the shared-cart quirk.
      const subtotal = await checkoutOverviewPage.subtotal();
      const tax = await checkoutOverviewPage.tax();
      const total = await checkoutOverviewPage.total();
      expect(total).toBeCloseTo(subtotal + tax, 2); // 2 decimals — currency
    });

    await test.step('Finish and confirm the order', async () => {
      await checkoutOverviewPage.finish();
      // Business outcome: confirmation message shown and the cart is emptied.
      await checkoutCompletePage.expectOrderComplete();
    });
  });

  // Mandatory-field validation — checkout step one enforces each required field in
  // order (first name → last name → postal code). The test asserts every error
  // message as it appears, then supplies the remaining field and completes the
  // order, proving the form both blocks invalid input and accepts valid input.
  test('TC-ORDER-02 checkout enforces each required field in order, then completes @regression @negative', async ({
    loggedInInventoryPage,
    cartPage,
    checkoutInformationPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    const customer = createCustomer();

    await test.step('Reach the customer-information form with an item in the cart', async () => {
      await loggedInInventoryPage.addProductToCart(PRODUCT);
      await loggedInInventoryPage.header.openCart();
      await cartPage.checkout();
      await checkoutInformationPage.expectLoaded();
    });

    await test.step('First name is required (all fields blank)', async () => {
      await checkoutInformationPage.continue();
      await expect(checkoutInformationPage.errorMessage).toHaveText(
        'Error: First Name is required',
      );
    });

    await test.step('Last name is required (first name supplied)', async () => {
      await checkoutInformationPage.fillFirstName(customer.firstName);
      await checkoutInformationPage.continue();
      await expect(checkoutInformationPage.errorMessage).toHaveText(
        'Error: Last Name is required',
      );
    });

    await test.step('Postal code is required (first + last supplied)', async () => {
      await checkoutInformationPage.fillLastName(customer.lastName);
      await checkoutInformationPage.continue();
      await expect(checkoutInformationPage.errorMessage).toHaveText(
        'Error: Postal Code is required',
      );
    });

    await test.step('All fields valid → order completes', async () => {
      await checkoutInformationPage.fillPostalCode(customer.postalCode);
      await checkoutInformationPage.continue();
      await checkoutOverviewPage.expectLoaded();
      await checkoutOverviewPage.finish();
      await checkoutCompletePage.expectOrderComplete();
    });
  });
});
