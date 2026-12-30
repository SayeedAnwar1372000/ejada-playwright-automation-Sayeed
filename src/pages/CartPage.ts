import { Locator, Page, expect } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

/** The shopping cart page (`/cart.html`). */
export class CartPage {
  readonly header: HeaderComponent;
  private readonly checkoutButton: Locator;
  private readonly cartItems: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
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

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
