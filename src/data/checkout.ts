/** Customer details required by the saucedemo checkout step-one form. */
export interface CheckoutCustomer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/**
 * Build valid checkout customer data. saucedemo's checkout form only requires
 * non-empty values and stores nothing, so a stateless factory with overrides is
 * all we need — no shared state, safe under parallel execution.
 */
export function createCustomer(
  overrides: Partial<CheckoutCustomer> = {},
): CheckoutCustomer {
  return {
    firstName: 'Test',
    lastName: 'Buyer',
    postalCode: '12345',
    ...overrides,
  };
}
