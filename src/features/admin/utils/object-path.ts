type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getAtPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), source);
}

/** Immutable nested update: returns a new object with `value` at the dot-separated `path`. */
export function setAtPath<TSource>(source: TSource, path: string, value: unknown): TSource {
  const [head, ...rest] = path.split('.');
  if (!head) return source;
  const base: UnknownRecord = isRecord(source) ? source : {};
  const nextValue = rest.length === 0 ? value : setAtPath(base[head], rest.join('.'), value);
  return { ...base, [head]: nextValue } as TSource;
}
