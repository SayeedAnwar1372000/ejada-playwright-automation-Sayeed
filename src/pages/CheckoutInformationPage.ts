import { Locator, Page, expect } from '@playwright/test';
import { CheckoutCustomer } from '../data/checkout';

/** Checkout step one — "Your Information" (`/checkout-step-one.html`). */
export class CheckoutInformationPage {
  private readonly firstName: Locator;
  private readonly lastName: Locator;
  private readonly postalCode: Locator;
  private readonly continueButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.errorMessage = page.getByTestId('error');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-one\.html/);
  }

  async fillFirstName(value: string): Promise<void> {
    await this.firstName.fill(value);
  }

  async fillLastName(value: string): Promise<void> {
    await this.lastName.fill(value);
  }

  async fillPostalCode(value: string): Promise<void> {
    await this.postalCode.fill(value);
  }

  async fillCustomer(customer: CheckoutCustomer): Promise<void> {
    await this.fillFirstName(customer.firstName);
    await this.fillLastName(customer.lastName);
    await this.fillPostalCode(customer.postalCode);
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }
}
