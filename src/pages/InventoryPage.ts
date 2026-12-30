import { Locator, Page, expect } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

/** The products listing page (`/inventory.html`). */
export class InventoryPage {
  readonly header: HeaderComponent;
  private readonly title: Locator;
  private readonly items: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.title = page.getByText('Products', { exact: true });
    this.items = page.getByTestId('inventory-item');
  }

  /** Assert the page has loaded (reusable readiness check). */
  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.title).toBeVisible();
  }

  itemCount(): Promise<number> {
    return this.items.count();
  }

  /**
   * Add a product to the cart by its visible name, e.g. "Sauce Labs Backpack".
   * Uses the stable per-product `data-test` contract derived from the name.
   */
  async addProductToCart(productName: string): Promise<void> {
    await this.page.getByTestId(`add-to-cart-${toTestId(productName)}`).click();
  }
}

function toTestId(productName: string): string {
  return productName.toLowerCase().replace(/\s+/g, '-');
}
