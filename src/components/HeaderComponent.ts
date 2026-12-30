import { Locator, Page } from '@playwright/test';

/**
 * The shared Swag Labs header (app bar) present on every authenticated page.
 * Modelled as a component so pages compose it instead of duplicating cart/menu
 * locators.
 */
export class HeaderComponent {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  private readonly openMenuButton: Locator;
  private readonly logoutLink: Locator;

  constructor(page: Page) {
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    // The burger menu uses stable element ids (no data-test hooks).
    this.openMenuButton = page.locator('#react-burger-menu-btn');
    this.logoutLink = page.locator('#logout_sidebar_link');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /** Open the burger menu and log out. */
  async logout(): Promise<void> {
    await this.openMenuButton.click();
    await this.logoutLink.click();
  }
}
