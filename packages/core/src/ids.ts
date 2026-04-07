/**
 * ID generation utility.
 * Produces URL-safe, time-sortable unique identifiers.
 */

import type { Id } from "./types.js";

/** Generate a unique ID: timestamp prefix + random suffix for sortability */
export function createId<T extends string = string>(): Id<T> {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}_${random}` as Id<T>;
}
