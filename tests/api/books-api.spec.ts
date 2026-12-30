import { test, expect } from '../../src/fixtures';
import { books, bookErrors } from '../../src/data/books';

interface BookSummary {
  id: number;
  name: string;
  type: string;
  available: boolean;
}

test.describe('Simple Books API @api', () => {
  test('TC-API-01 GET /status reports healthy @smoke', async ({ booksApi }) => {
    const response = await booksApi.getStatus();
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: 'OK' });
  });

  test('TC-API-02 GET /books returns a non-empty catalogue @regression', async ({
    booksApi,
  }) => {
    const response = await booksApi.listBooks();
    expect(response.status()).toBe(200);
    const list = (await response.json()) as BookSummary[];
    expect(list.length).toBeGreaterThan(0);
    expect(list[0]).toMatchObject({
      id: expect.any(Number),
      name: expect.any(String),
      type: expect.any(String),
      available: expect.any(Boolean),
    });
  });

  test('TC-API-03 GET /books/:id returns book detail @regression', async ({
    booksApi,
  }) => {
    const response = await booksApi.getBook(books.inStockId);
    expect(response.status()).toBe(200);
    const book = (await response.json()) as { id: number; price: number };
    expect(book.id).toBe(books.inStockId);
    expect(book.price).toBeGreaterThan(0);
  });

  test('TC-API-04 POST /orders without a token is unauthorized @negative', async ({
    apiRequest,
  }) => {
    const response = await apiRequest.post('/orders', {
      data: { bookId: books.inStockId, customerName: 'No Auth' },
    });
    expect(response.status()).toBe(401);
  });

  test('TC-API-05 POST /orders with a token creates an order @smoke @critical', async ({
    booksApi,
  }) => {
    const response = await booksApi.createOrder({
      bookId: books.inStockId,
      customerName: `Buyer ${Date.now()}`,
    });
    expect(response.status()).toBe(201);
    const body = (await response.json()) as {
      created: boolean;
      orderId: string;
    };
    expect(body.created).toBe(true);
    expect(body.orderId).toBeTruthy();

    // Clean up the order created solely by this test.
    await booksApi.deleteOrder(body.orderId);
  });

  test('TC-API-06 POST /orders for an out-of-stock book is rejected @negative', async ({
    booksApi,
  }) => {
    const response = await booksApi.createOrder({
      bookId: books.outOfStockId,
      customerName: 'Out Of Stock',
    });
    expect(response.status()).toBe(404);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain(bookErrors.outOfStock);
  });

  test('TC-API-07 GET /orders/:id returns the created order @regression', async ({
    booksApi,
    createdOrder,
  }) => {
    const response = await booksApi.getOrder(createdOrder.orderId);
    expect(response.status()).toBe(200);
    const order = (await response.json()) as {
      id: string;
      bookId: number;
      customerName: string;
    };
    expect(order.id).toBe(createdOrder.orderId);
    expect(order.bookId).toBe(createdOrder.bookId);
    expect(order.customerName).toBe(createdOrder.customerName);
  });

  test('TC-API-08 PATCH /orders/:id updates the customer name @critical', async ({
    booksApi,
    createdOrder,
  }) => {
    const newName = `Updated ${Date.now()}`;

    const patchResponse = await booksApi.updateOrder(createdOrder.orderId, {
      customerName: newName,
    });
    expect(patchResponse.status()).toBe(204);

    const getResponse = await booksApi.getOrder(createdOrder.orderId);
    const order = (await getResponse.json()) as { customerName: string };
    expect(order.customerName).toBe(newName);
  });

  test('TC-API-09 DELETE /orders/:id removes the order @critical', async ({
    booksApi,
    createdOrder,
  }) => {
    const deleteResponse = await booksApi.deleteOrder(createdOrder.orderId);
    expect(deleteResponse.status()).toBe(204);

    const getResponse = await booksApi.getOrder(createdOrder.orderId);
    expect(getResponse.status()).toBe(404);
  });
});
