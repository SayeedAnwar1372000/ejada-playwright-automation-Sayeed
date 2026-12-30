import {
  test as base,
  expect,
  request,
  APIRequestContext,
} from '@playwright/test';
import { appConfig } from '../config/env';
import { BooksApiClient } from '../api/BooksApiClient';

export interface ApiWorkerFixtures {
  /**
   * A bearer token registered once per worker. Registration is rate-limited and
   * returns 409 for a reused email, so sharing one token per worker is both
   * safe (orders are created/deleted per test with unique data) and respectful
   * of the public API's limits.
   */
  apiToken: string;
}

export interface ApiFixtures {
  /** A request context bound to the Books API base URL. */
  apiRequest: APIRequestContext;
  /** Authenticated Books API client for the current test. */
  booksApi: BooksApiClient;
  /**
   * An order created via the API, cleaned up automatically after the test.
   * Returns the order id; tests that assert deletion may delete it themselves
   * (the teardown tolerates an already-deleted order).
   */
  createdOrder: { orderId: string; bookId: number; customerName: string };
}

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  apiToken: [
    async ({}, use, workerInfo) => {
      const context = await request.newContext({
        baseURL: appConfig.apiBaseURL,
      });
      const email = `ejada.qa+w${workerInfo.workerIndex}.${Date.now()}@example.com`;
      const response = await context.post('/api-clients/', {
        data: { clientName: 'Ejada QA Suite', clientEmail: email },
      });
      expect(
        response.ok(),
        `Client registration failed: ${response.status()} ${await response.text()}`,
      ).toBeTruthy();
      const { accessToken } = (await response.json()) as {
        accessToken: string;
      };
      await use(accessToken);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  apiRequest: async ({}, use) => {
    const context = await request.newContext({ baseURL: appConfig.apiBaseURL });
    await use(context);
    await context.dispose();
  },

  booksApi: async ({ apiRequest, apiToken }, use) => {
    await use(new BooksApiClient(apiRequest, apiToken));
  },

  createdOrder: async ({ booksApi }, use) => {
    const customerName = `Customer ${Date.now()}`;
    const bookId = 1;
    const response = await booksApi.createOrder({ bookId, customerName });
    expect(
      response.status(),
      `Order setup failed: ${await response.text()}`,
    ).toBe(201);
    const { orderId } = (await response.json()) as { orderId: string };

    await use({ orderId, bookId, customerName });

    // Cleanup — tolerate orders a test has already deleted.
    await booksApi.deleteOrder(orderId).catch(() => undefined);
  },
});
