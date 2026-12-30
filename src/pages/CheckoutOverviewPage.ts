import { Locator, Page, expect } from '@playwright/test';

/** Checkout step two — "Overview" (`/checkout-step-two.html`). */
export class CheckoutOverviewPage {
  private readonly subtotalLabel: Locator;
  private readonly taxLabel: Locator;
  private readonly totalLabel: Locator;
  private readonly finishButton: Locator;
  private readonly lineItems: Locator;

  constructor(private readonly page: Page) {
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
    this.lineItems = page.getByTestId('inventory-item');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-two\.html/);
  }

  /** Returns the locator for an order line item by product name. */
  item(productName: string): Locator {
    return this.lineItems.filter({ hasText: productName });
  }

  /** The quantity cell of a given product's order line. */
  quantityOf(productName: string): Locator {
    return this.item(productName).getByTestId('item-quantity');
  }

  /** Parse the numeric item subtotal (before tax). */
  async subtotal(): Promise<number> {
    return parseAmount(await this.subtotalLabel.innerText());
  }

  async tax(): Promise<number> {
    return parseAmount(await this.taxLabel.innerText());
  }

  async total(): Promise<number> {
    return parseAmount(await this.totalLabel.innerText());
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}

function parseAmount(label: string): number {
  const match = label.match(/\$([\d.]+)/);
  if (!match) {
    throw new Error(`Could not parse an amount from "${label}"`);
  }
  return Number(match[1]);
}
