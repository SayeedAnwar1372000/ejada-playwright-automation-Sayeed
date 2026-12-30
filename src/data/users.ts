import { appConfig } from '../config/env';

/** A saucedemo login account. */
export interface User {
  readonly username: string;
  readonly password: string;
}

/**
 * The accounts published on the saucedemo login page. The password is shared
 * and sourced from configuration (public demo value).
 */
export const users = {
  standard: { username: 'standard_user', password: appConfig.password },
  lockedOut: { username: 'locked_out_user', password: appConfig.password },
  problem: { username: 'problem_user', password: appConfig.password },
  performanceGlitch: {
    username: 'performance_glitch_user',
    password: appConfig.password,
  },
  error: { username: 'error_user', password: appConfig.password },
  visual: { username: 'visual_user', password: appConfig.password },
} as const satisfies Record<string, User>;

/** Expected login error messages (verified against the live app). */
export const loginErrors = {
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  mismatch:
    'Epic sadface: Username and password do not match any user in this service',
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
} as const;
