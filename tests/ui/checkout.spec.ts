import { test, expect } from '../../src/fixtures';
import { createCustomer } from '../../src/data/checkout';

const PRODUCT = 'Sauce Labs Backpack';

test.describe('Order journey @ui', () => {
  test('TC-ORDER-01 completes a single-product order end to end @smoke @critical', async ({
    loggedInInventoryPage,
    cartPage,
    checkoutInformationPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await test.step('Add a product to the cart', async () => {
      await loggedInInventoryPage.addProductToCart(PRODUCT);
      await expect(loggedInInventoryPage.header.cartBadge).toHaveText('1');
    });

    await test.step('Open the cart and start checkout', async () => {
      // NOTE: saucedemo persists a shared server-side cart (see docs/defects.md
      // DEF-001), so the exact line-item count is not deterministic. We assert
      // the deterministic signals: the badge reflects our add and the chosen
      // product is present in the cart.
      await loggedInInventoryPage.header.openCart();
      await cartPage.expectLoaded();
      await expect(cartPage.item(PRODUCT)).toBeVisible();
      await cartPage.checkout();
    });

    await test.step('Provide customer information', async () => {
      await checkoutInformationPage.expectLoaded();
      await checkoutInformationPage.fillCustomer(createCustomer());
      await checkoutInformationPage.continue();
    });

    await test.step('Review the order totals', async () => {
      await checkoutOverviewPage.expectLoaded();
      const subtotal = await checkoutOverviewPage.subtotal();
      const tax = await checkoutOverviewPage.tax();
      const total = await checkoutOverviewPage.total();
      expect(total).toBeCloseTo(subtotal + tax, 2);
    });

    await test.step('Finish and confirm the order', async () => {
      await checkoutOverviewPage.finish();
      await checkoutCompletePage.expectOrderComplete();
    });
  });

  test('TC-ORDER-02 checkout rejects a blank first name @regression @negative', async ({
    loggedInInventoryPage,
    cartPage,
    checkoutInformationPage,
  }) => {
    await loggedInInventoryPage.addProductToCart(PRODUCT);
    await loggedInInventoryPage.header.openCart();
    await cartPage.checkout();

    await checkoutInformationPage.expectLoaded();
    await checkoutInformationPage.fillCustomer(
      createCustomer({ firstName: '' }),
    );
    await checkoutInformationPage.continue();

    await expect(checkoutInformationPage.errorMessage).toHaveText(
      'Error: First Name is required',
    );
    await checkoutInformationPage.expectLoaded();
  });
});
