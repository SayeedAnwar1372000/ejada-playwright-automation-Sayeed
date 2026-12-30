/**
 * Known Simple Books API catalogue facts (verified live on 2026-12-30).
 * Kept as data so tests read intent, not magic numbers.
 */
export const books = {
  /** "The Russian" — fiction, in stock. */
  inStockId: 1,
  /** "Just as I Am" — non-fiction, `available: false`. */
  outOfStockId: 2,
} as const;

/** Expected error text when ordering an out-of-stock book (verified). */
export const bookErrors = {
  outOfStock: 'This book is not in stock. Try again later.',
} as const;
