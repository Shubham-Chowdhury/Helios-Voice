/**
 * Find My Yojna — Class Name Composition Utility (cn.ts)
 * Lightweight, zero-dependency utility for conditional and array-based class name joins.
 */

export type ClassValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | { [key: string]: boolean | undefined | null }
  | ClassValue[];

/**
 * Combines multiple class values into a single space-delimited string.
 * Filters out falsy values (null, undefined, false, empty strings).
 *
 * @example
 * cn('fmy-card', isElevated && 'fmy-card-elevated', { 'fmy-glass': hasGlass })
 */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  function processValue(val: ClassValue): void {
    if (!val) return;

    if (typeof val === 'string' || typeof val === 'number') {
      const trimmed = String(val).trim();
      if (trimmed) {
        classes.push(trimmed);
      }
    } else if (Array.isArray(val)) {
      for (const item of val) {
        processValue(item);
      }
    } else if (typeof val === 'object') {
      for (const [key, condition] of Object.entries(val)) {
        if (condition && key.trim()) {
          classes.push(key.trim());
        }
      }
    }
  }

  for (const input of inputs) {
    processValue(input);
  }

  // Deduplicate and join
  return Array.from(new Set(classes.join(' ').split(/\s+/)))
    .filter(Boolean)
    .join(' ');
}

export default cn;
