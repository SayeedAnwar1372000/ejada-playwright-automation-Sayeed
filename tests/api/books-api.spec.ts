/**
 * Simple Books API suite — covers the GET / POST-with-token / PATCH / DELETE
 * operations required by the assignment (API-01..05).
 *
 * Fixtures used (from src/fixtures/api.fixture.ts):
 *   - booksApi      : authenticated, typed client (token injected automatically)
 *   - apiRequest    : raw request context WITHOUT a token (for the 401 case)
 *   - apiToken      : a bearer token (used directly for malformed-body negatives)
 *   - createdOrder  : an order pre-created for this test and auto-deleted in teardown
 *
 * Status codes and messages below were verified against the live API.
 */
import { test, expect } from '../../src/fixtures';
import { books, bookErrors } from '../../src/data/books';

/** Minimal shape of a book entry returned by GET /books (used for schema check). */
interface BookSummary {
  id: number;
  name: string;
  type: string;
  available: boolean;
}

/**
 * Richer shape returned by GET /books/:id. The detail payload carries fields the
 * list summary does not (author, isbn, price, current-stock). `current-stock` is
 * hyphenated in the API, so it is quoted here and accessed via bracket notation.
 */
interface BookDetail extends BookSummary {
  author: string;
  isbn: string;
  price: number;
  'current-stock': number;
}

test.describe('Simple Books API @api', () => {
  // Health check — the API is reachable and reports OK. Acts as the API smoke test.
  test('TC-API-01 GET /status reports healthy @smoke', async ({ booksApi }) => {
    const response = await booksApi.getStatus();
    expect(response.status()).toBe(200);
    // Body is an exact, tiny contract: { status: "OK" }.
    expect(await response.json()).toEqual({ status: 'OK' });
  });

  // Catalogue listing — unauthenticated GET returns a non-empty, well-shaped array.
  test('TC-API-02 GET /books returns a non-empty catalogue @regression', async ({
    booksApi,
  }) => {
    const response = await booksApi.listBooks();
    expect(response.status()).toBe(200);

    const list = (await response.json()) as BookSummary[];
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(20); // the API's documented default cap

    // Validate every item's schema and the `type` enum — not just the first row —
    // without hard-coding volatile catalogue data (names/prices/exact count).
    for (const book of list) {
      expect(book).toMatchObject({
        id: expect.any(Number),
        name: expect.any(String),
        type: expect.any(String),
        available: expect.any(Boolean),
      });
      expect(['fiction', 'non-fiction']).toContain(book.type);
    }
  });

  // Single-resource GET — fetch one known in-stock book and assert its details.
  test('TC-API-03 GET /books/:id returns book detail @regression', async ({
    booksApi,
  }) => {
    const response = await booksApi.getBook(books.inStockId);
    expect(response.status()).toBe(200);

    const book = (await response.json()) as BookDetail;

    // Full public-contract schema: every meaningful field is present with the
    // correct type. Volatile/internal fields (PK, SK, GSI*, timestamp, created)
    // are intentionally ignored — toMatchObject checks only the listed keys.
    expect(book).toMatchObject({
      id: expect.any(Number),
      name: expect.any(String),
      author: expect.any(String),
      isbn: expect.any(String),
      type: expect.any(String),
      price: expect.any(Number),
      available: expect.any(Boolean),
      'current-stock': expect.any(Number),
    });

    // Specific value checks beyond the schema.
    expect(book.id).toBe(books.inStockId); // echoes the requested id
    expect(['fiction', 'non-fiction']).toContain(book.type); // type enum
    expect(book.price).toBeGreaterThan(0);

    // Business rule: a book we treat as in-stock must be available with real stock.
    expect(book.available).toBe(true);
    expect(book['current-stock']).toBeGreaterThan(0);
  });

  // Query filter — `?type=` returns only books of the requested type. Exercised
  // over both valid partitions in one scenario (the expectation is uniform).
  test('TC-API-04 GET /books?type returns only that type @regression', async ({
    booksApi,
  }) => {
    for (const type of ['fiction', 'non-fiction']) {
      const response = await booksApi.listBooks({ type });
      expect(response.status()).toBe(200);

      const list = (await response.json()) as BookSummary[];
      expect(list.length).toBeGreaterThan(0);
      for (const book of list) {
        expect(book.type).toBe(type);
      }
    }
  });

  // Query filter — `?limit=` caps the number of results returned.
  test('TC-API-05 GET /books?limit caps the result count @regression', async ({
    booksApi,
  }) => {
    const limit = 2;
    const response = await booksApi.listBooks({ limit });
    expect(response.status()).toBe(200);

    const list = (await response.json()) as BookSummary[];
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(limit);
  });

  // Query validation — invalid `type`/`limit` values are rejected with 400 and a
  // message that names the offending parameter.
  const invalidQueryCases = [
    {
      id: 'TC-API-06',
      label: 'type',
      params: { type: 'invalid-type' },
      expected: "Invalid value for query parameter 'type'",
    },
    {
      id: 'TC-API-07',
      label: 'limit',
      params: { limit: 99 },
      expected: 'Cannot be greater than 20',
    },
  ];

  for (const { id, label, params, expected } of invalidQueryCases) {
    test(`${id} GET /books with an invalid ${label} is rejected @negative`, async ({
      booksApi,
    }) => {
      const response = await booksApi.listBooks(params);
      expect(response.status()).toBe(400);

      const body = (await response.json()) as { error: string };
      expect(body.error).toContain(expected);
    });
  }

  // Auth negative — ordering is a protected operation; without a Bearer token the
  // API must reject with 401. Uses the raw context so NO token is attached.
  test('TC-API-08 POST /orders without a token is unauthorized @negative', async ({
    apiRequest,
  }) => {
    const response = await apiRequest.post('/orders', {
      data: { bookId: books.inStockId, customerName: 'No Auth' },
    });
    expect(response.status()).toBe(401);
  });

  // Happy path for POST with token — the core "create" operation.
  test('TC-API-09 POST /orders with a token creates an order @smoke @critical', async ({
    booksApi,
  }) => {
    // Act: create an order for an in-stock book (booksApi carries the token).
    const response = await booksApi.createOrder({
      bookId: books.inStockId,
      customerName: `Buyer ${Date.now()}`,
    });

    // Assert: 201 Created with the created flag and a server-generated order id.
    expect(response.status()).toBe(201);
    const body = (await response.json()) as {
      created: boolean;
      orderId: string;
    };
    expect(body.created).toBe(true);
    expect(body.orderId).toBeTruthy();

    // Teardown: this test created the order itself, so it cleans it up itself.
    await booksApi.deleteOrder(body.orderId);
  });

  // Business-rule negative — the API refuses orders for an out-of-stock book.
  test('TC-API-10 POST /orders for an out-of-stock book is rejected @negative', async ({
    booksApi,
  }) => {
    const response = await booksApi.createOrder({
      bookId: books.outOfStockId, // id 2 — available:false (verified)
      customerName: 'Out Of Stock',
    });
    expect(response.status()).toBe(404);

    const body = (await response.json()) as { error: string };
    expect(body.error).toContain(bookErrors.outOfStock); // "...not in stock..."
  });

  // Body validation — a token is present but a required field is missing, so the
  // API returns 400. Sent via the raw context + token so the deliberately
  // malformed body bypasses the typed client (which requires both fields).
  const missingFieldCases = [
    {
      id: 'TC-API-11',
      label: 'bookId',
      data: { customerName: 'No Book' },
      expected: 'Invalid or missing bookId',
    },
    {
      id: 'TC-API-12',
      label: 'customerName',
      data: { bookId: books.inStockId },
      expected: 'Invalid or missing customer name',
    },
  ];

  for (const { id, label, data, expected } of missingFieldCases) {
    test(`${id} POST /orders without ${label} is rejected @negative`, async ({
      apiRequest,
      apiToken,
    }) => {
      const response = await apiRequest.post('/orders', {
        headers: { Authorization: `Bearer ${apiToken}` },
        data,
      });
      expect(response.status()).toBe(400);

      const body = (await response.json()) as { error: string };
      expect(body.error).toContain(expected);
    });
  }

  // Read-back — the order created by the fixture is retrievable and matches input.
  test('TC-API-13 GET /orders/:id returns the created order @regression', async ({
    booksApi,
    createdOrder, // fixture creates the order (and deletes it afterwards)
  }) => {
    const response = await booksApi.getOrder(createdOrder.orderId);
    expect(response.status()).toBe(200);

    const order = (await response.json()) as {
      id: string;
      bookId: number;
      customerName: string;
      quantity: number;
      timestamp: number;
    };

    // Schema: the order payload has the expected fields with the correct types.
    expect(order).toMatchObject({
      id: expect.any(String),
      bookId: expect.any(Number),
      customerName: expect.any(String),
      quantity: expect.any(Number),
      timestamp: expect.any(Number),
    });

    // Values: every field must match what the fixture submitted when creating it.
    expect(order.id).toBe(createdOrder.orderId);
    expect(order.bookId).toBe(createdOrder.bookId);
    expect(order.customerName).toBe(createdOrder.customerName);
  });

  // GET negative — a well-formed request for an order that does not exist returns
  // 404 with a message that names the missing id.
  test('TC-API-14 GET /orders/:id for an unknown id returns 404 @negative', async ({
    booksApi,
  }) => {
    const unknownId = 'non-existent-order-id';
    const response = await booksApi.getOrder(unknownId);

    expect(response.status()).toBe(404);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain(`No order with id ${unknownId}`);
  });

  // Auth negative — reading a single order is protected; no token → 401.
  test('TC-API-15 GET /orders/:id without a token is unauthorized @negative', async ({
    apiRequest,
  }) => {
    const response = await apiRequest.get('/orders/any-order-id');
    expect(response.status()).toBe(401);
  });

  // Update (PATCH) — change the customer name, then read back to prove it persisted.
  test('TC-API-16 PATCH /orders/:id updates the customer name @critical', async ({
    booksApi,
    createdOrder,
  }) => {
    const newName = `Updated ${Date.now()}`;

    // Act: PATCH returns 204 No Content on success (no body).
    const patchResponse = await booksApi.updateOrder(createdOrder.orderId, {
      customerName: newName,
    });
    expect(patchResponse.status()).toBe(204);

    // Assert the change actually took effect server-side, not just the 204.
    const getResponse = await booksApi.getOrder(createdOrder.orderId);
    const order = (await getResponse.json()) as { customerName: string };
    expect(order.customerName).toBe(newName);
  });

  // Not-found negative — PATCHing an order that does not exist returns 404 with a
  // message that names the missing id (auth is valid; the resource is not).
  test('TC-API-17 PATCH /orders/:id for an unknown id returns 404 @negative', async ({
    booksApi,
  }) => {
    const unknownId = 'non-existent-order-id';
    const response = await booksApi.updateOrder(unknownId, {
      customerName: 'Ghost',
    });

    expect(response.status()).toBe(404);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain(`No order with id ${unknownId}`);
  });

  // Auth negative — PATCH is a protected operation; without a token it is rejected
  // with 401, regardless of the order id. Uses the raw, token-less context.
  test('TC-API-18 PATCH /orders/:id without a token is unauthorized @negative', async ({
    apiRequest,
  }) => {
    const response = await apiRequest.patch('/orders/any-order-id', {
      data: { customerName: 'No Auth' },
    });
    expect(response.status()).toBe(401);
  });

  // Delete — remove the order, then confirm it is truly gone (subsequent GET → 404).
  test('TC-API-19 DELETE /orders/:id removes the order @critical', async ({
    booksApi,
    createdOrder,
  }) => {
    const deleteResponse = await booksApi.deleteOrder(createdOrder.orderId);
    expect(deleteResponse.status()).toBe(204);

    // Verify deletion by its effect: the order no longer exists.
    // (The createdOrder fixture's teardown tolerates this already-deleted order.)
    const getResponse = await booksApi.getOrder(createdOrder.orderId);
    expect(getResponse.status()).toBe(404);
  });

  // Not-found negative — DELETing an order that does not exist returns 404.
  test('TC-API-20 DELETE /orders/:id for an unknown id returns 404 @negative', async ({
    booksApi,
  }) => {
    const unknownId = 'non-existent-order-id';
    const response = await booksApi.deleteOrder(unknownId);

    expect(response.status()).toBe(404);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain(`No order with id ${unknownId}`);
  });

  // Auth negative — DELETE is protected; without a token it is rejected with 401.
  test('TC-API-21 DELETE /orders/:id without a token is unauthorized @negative', async ({
    apiRequest,
  }) => {
    const response = await apiRequest.delete('/orders/any-order-id');
    expect(response.status()).toBe(401);
  });
});
