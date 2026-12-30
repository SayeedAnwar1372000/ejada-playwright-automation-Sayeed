import { mergeTests } from '@playwright/test';
import { test as pagesTest } from './pages.fixture';
import { test as apiTest } from './api.fixture';

/**
 * The single entry point for specs. Combines the UI page-object fixtures and the
 * API fixtures so every test imports `{ test, expect }` from here.
 */
export const test = mergeTests(pagesTest, apiTest);
export { expect } from '@playwright/test';
