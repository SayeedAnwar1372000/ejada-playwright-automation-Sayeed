import { APIRequestContext, APIResponse } from '@playwright/test';

export interface OrderPayload {
  bookId: number;
  customerName: string;
}

/**
 * Thin, typed client for the Simple Books API. Centralises paths and auth so
 * specs express intent (register, createOrder, …) and assert on the returned
 * {@link APIResponse}. Business assertions stay in the tests.
 */
export class BooksApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private token?: string,
  ) {}

  /** Attach a bearer token for subsequent authenticated calls. */
  withToken(token: string): this {
    this.token = token;
    return this;
  }

  getStatus(): Promise<APIResponse> {
    return this.request.get('/status');
  }

  listBooks(params?: { type?: string; limit?: number }): Promise<APIResponse> {
    return this.request.get('/books', { params });
  }

  getBook(bookId: number): Promise<APIResponse> {
    return this.request.get(`/books/${bookId}`);
  }

  /** Register an API client and return the raw response (caller reads token). */
  registerClient(
    clientName: string,
    clientEmail: string,
  ): Promise<APIResponse> {
    return this.request.post('/api-clients/', {
      data: { clientName, clientEmail },
    });
  }

  createOrder(payload: OrderPayload): Promise<APIResponse> {
    return this.request.post('/orders', {
      headers: this.authHeaders(),
      data: payload,
    });
  }

  getOrder(orderId: string): Promise<APIResponse> {
    return this.request.get(`/orders/${orderId}`, {
      headers: this.authHeaders(),
    });
  }

  updateOrder(
    orderId: string,
    update: Partial<Pick<OrderPayload, 'customerName'>>,
  ): Promise<APIResponse> {
    return this.request.patch(`/orders/${orderId}`, {
      headers: this.authHeaders(),
      data: update,
    });
  }

  deleteOrder(orderId: string): Promise<APIResponse> {
    return this.request.delete(`/orders/${orderId}`, {
      headers: this.authHeaders(),
    });
  }

  private authHeaders(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }
}
