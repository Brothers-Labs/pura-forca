import { useEffect, useState } from 'react';

/** Returns `value` once it has stopped changing for `delayInMs`, e.g. to query while typing. */
export function useDebouncedValue<T>(value: T, delayInMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayInMs);
    return () => clearTimeout(timer);
  }, [value, delayInMs]);

  return debouncedValue;
}
