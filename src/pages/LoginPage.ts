import { Locator, Page } from '@playwright/test';

/** The saucedemo login page (`/`). */
export class LoginPage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly dismissErrorButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.usernameInput = page.getByTestId('username');
    this.passwordInput = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-button');
    this.dismissErrorButton = page.getByTestId('error-button');
    this.errorMessage = page.getByTestId('error');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  /** Dismiss the login error banner via its close ("X") button. */
  async dismissError(): Promise<void> {
    await this.dismissErrorButton.click();
  }

  /** Enter credentials and submit. Does not assert the outcome. */
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
