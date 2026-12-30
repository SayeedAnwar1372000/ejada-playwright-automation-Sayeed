import { Locator, Page, expect } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

/** Checkout complete / confirmation (`/checkout-complete.html`). */
export class CheckoutCompletePage {
  private readonly header: HeaderComponent;
  private readonly confirmationHeader: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.confirmationHeader = page.getByTestId('complete-header');
  }

  /** Assert the order succeeded: confirmation shown and cart emptied. */
  async expectOrderComplete(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-complete\.html/);
    await expect(this.confirmationHeader).toHaveText(
      'Thank you for your order!',
    );
    await expect(this.header.cartBadge).toBeHidden();
  }
}
