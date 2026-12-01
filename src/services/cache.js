class TtlCache {
  constructor({ ttlMs, now = Date.now }) {
    if (!Number.isInteger(ttlMs) || ttlMs <= 0) {
      throw new RangeError('ttlMs must be a positive whole number of milliseconds');
    }
    this.ttlMs = ttlMs;
    this.now = now;
    this.entries = new Map();
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry) {
      return undefined;
    }
    if (this.now() >= entry.expiresAt) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  has(key) {
    return this.get(key) !== undefined;
  }

  set(key, value) {
    if (value === undefined) {
      throw new TypeError('Cannot cache undefined; it is reserved for a cache miss');
    }
    this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });
  }

  delete(key) {
    this.entries.delete(key);
  }
}

module.exports = { TtlCache };
