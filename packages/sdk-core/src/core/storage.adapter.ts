/**
 * Abstraction for persistence to make the SDK runtime-agnostic.
 */
export interface StorageAdapter {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

/**
 * Implementation for Browser environments.
 */
export class BrowserStorageAdapter implements StorageAdapter {
  get(key: string) {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  }

  set(key: string, value: string) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  }

  remove(key: string) {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(key);
  }
}

/**
 * Implementation for Node.js, tests, and non-browser environments.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  private store = new Map<string, string>();

  get(key: string) {
    return this.store.get(key) ?? null;
  }

  set(key: string, value: string) {
    this.store.set(key, value);
  }

  remove(key: string) {
    this.store.delete(key);
  }
}
