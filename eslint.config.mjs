import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      'node_modules',
      'playwright-report',
      'test-results',
      'allure-results',
      'allure-report',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Readiness/outcome assertions are encapsulated in page objects; teach the
      // rule to treat those methods as assertions so expect-expect stays useful.
      'playwright/expect-expect': [
        'warn',
        {
          assertFunctionNames: ['expectLoaded', 'expectOrderComplete'],
        },
      ],
    },
  },
  {
    rules: {
      // Playwright fixtures use `async ({}, use) => …` — empty destructuring is idiomatic.
      'no-empty-pattern': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  prettier,
);
