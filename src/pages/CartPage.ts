import { Locator, Page, expect } from '@playwright/test';

/** The shopping cart page (`/cart.html`). */
export class CartPage {
  private readonly checkoutButton: Locator;
  private readonly cartItems: Locator;

  constructor(private readonly page: Page) {
    this.checkoutButton = page.getByTestId('checkout');
    this.cartItems = page.getByTestId('inventory-item');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/cart\.html/);
  }

  /** Returns the locator for a cart line item by product name. */
  item(productName: string): Locator {
    return this.cartItems.filter({ hasText: productName });
  }

  /** The quantity cell of a given product's cart line. */
  quantityOf(productName: string): Locator {
    return this.item(productName).getByTestId('item-quantity');
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
