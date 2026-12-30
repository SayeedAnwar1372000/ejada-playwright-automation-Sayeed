/**
 * Environment configuration.
 *
 * All external endpoints and credentials are read from environment variables so
 * the suite can target different environments without code changes. saucedemo
 * credentials are published publicly on the login page, so safe defaults are
 * provided; override them (and the API base URL) via `.env` or CI secrets.
 */
import 'dotenv/config';

function env(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

export const appConfig = {
  /** saucedemo web app under test. */
  uiBaseURL: env('UI_BASE_URL', 'https://www.saucedemo.com'),
  /** Simple Books API base URL (verified live host). */
  apiBaseURL: env('API_BASE_URL', 'https://simple-books-api.click'),
  /** Shared saucedemo password (public demo value). */
  password: env('SAUCE_PASSWORD', 'secret_sauce'),
} as const;

export type AppConfig = typeof appConfig;
