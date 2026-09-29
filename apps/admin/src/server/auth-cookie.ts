/**
 * The cookie name, on its own so that `middleware.ts` (edge runtime) can import
 * it without pulling in `server/auth.ts`, which needs `node:crypto` and the
 * database driver.
 */
export const SESSION_COOKIE = "odyssey_admin";
