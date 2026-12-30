/** Customer details required by the saucedemo checkout step-one form. */
export interface CheckoutCustomer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/**
 * Build a unique checkout customer. Uniqueness (via the worker/parallel-safe
 * suffix) keeps data distinct across parallel tests without relying on any
 * shared mutable state.
 */
export function createCustomer(
  overrides: Partial<CheckoutCustomer> = {},
): CheckoutCustomer {
  const suffix = `${process.pid}-${uniqueCounter()}`;
  return {
    firstName: `Test-${suffix}`,
    lastName: 'Buyer',
    postalCode: '12345',
    ...overrides,
  };
}

let counter = 0;
function uniqueCounter(): number {
  counter += 1;
  return counter;
}
