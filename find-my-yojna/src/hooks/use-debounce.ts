/**
 * Find My Yojna — Debounce Hook (use-debounce.ts)
 * Delays updating state until a specified delay has elapsed without new changes.
 */

import { useState, useEffect } from 'react';

/**
 * Debounces any fast-changing value (e.g. scheme search inputs, filter sliders).
 *
 * @param value The raw input value
 * @param delayMs Delay in milliseconds (default: 300ms)
 */
export function useDebounce<T>(value: T, delayMs: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delayMs]);

  return debouncedValue;
}

export default useDebounce;
