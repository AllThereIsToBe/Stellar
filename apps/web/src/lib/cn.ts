/**
 * Utility for merging Tailwind CSS class names.
 * Simple clsx-style implementation without external dependency.
 */

type ClassValue = string | number | boolean | undefined | null | ClassValue[];

/** Merge class names, filtering out falsy values */
export function cn(...inputs: ClassValue[]): string {
  const result: string[] = [];

  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string") {
      result.push(input);
    } else if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) result.push(nested);
    }
  }

  return result.join(" ");
}
