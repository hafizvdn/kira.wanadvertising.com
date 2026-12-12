/**
 * One typed entry in the browser's localStorage: missing, corrupt, or rejected-by-`parse`
 * data reads as `fallback()`; storage errors (quota, private mode) never throw.
 * Keep the key string stable: existing browsers already hold data under it.
 */
export interface LocalEntry<T> {
  get(): T
  /** Returns false when the browser refused the write. */
  set(value: T): boolean
  clear(): void
}

export function localEntry<T>(
  key: string,
  opts: { fallback: () => T; parse?: (raw: unknown) => T | undefined },
): LocalEntry<T> {
  return {
    get() {
      try {
        const raw = localStorage.getItem(key)
        if (!raw) return opts.fallback()
        const json: unknown = JSON.parse(raw)
        return (opts.parse ? opts.parse(json) : (json as T)) ?? opts.fallback()
      } catch {
        return opts.fallback()
      }
    },
    set(value) {
      try {
        localStorage.setItem(key, JSON.stringify(value))
        return true
      } catch {
        return false
      }
    },
    clear() {
      try {
        localStorage.removeItem(key)
      } catch { /* ignore */ }
    },
  }
}

/** `parse` helper: accept only plain objects. */
export const asObject = <T extends object>(raw: unknown): T | undefined =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as T) : undefined
