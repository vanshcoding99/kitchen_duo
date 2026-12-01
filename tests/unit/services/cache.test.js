const { TtlCache } = require('../../../src/services/cache');

function fakeClock(start = 0) {
  let time = start;
  return {
    now: () => time,
    advance: (ms) => {
      time += ms;
    },
  };
}

describe('TtlCache', () => {
  test('returns a stored value before it expires', () => {
    const clock = fakeClock();
    const cache = new TtlCache({ ttlMs: 1000, now: clock.now });
    cache.set('recipes', [1, 2]);
    clock.advance(999);
    expect(cache.get('recipes')).toEqual([1, 2]);
  });

  test('expires a value exactly at its time to live', () => {
    const clock = fakeClock();
    const cache = new TtlCache({ ttlMs: 1000, now: clock.now });
    cache.set('recipes', [1]);
    clock.advance(1000);
    expect(cache.get('recipes')).toBeUndefined();
  });

  test('returns undefined for a key that was never stored', () => {
    const cache = new TtlCache({ ttlMs: 1000 });
    expect(cache.get('missing')).toBeUndefined();
  });

  test('has() reports only fresh entries', () => {
    const clock = fakeClock();
    const cache = new TtlCache({ ttlMs: 10, now: clock.now });
    cache.set('a', 1);
    expect(cache.has('a')).toBe(true);
    clock.advance(10);
    expect(cache.has('a')).toBe(false);
  });

  test('delete() removes an entry', () => {
    const cache = new TtlCache({ ttlMs: 1000 });
    cache.set('recipes', []);
    cache.delete('recipes');
    expect(cache.has('recipes')).toBe(false);
  });

  test('stores falsy values such as an empty list and zero', () => {
    const cache = new TtlCache({ ttlMs: 1000 });
    cache.set('empty', []);
    cache.set('zero', 0);
    expect(cache.get('empty')).toEqual([]);
    expect(cache.get('zero')).toBe(0);
  });

  test('setting a key again restarts its timer', () => {
    const clock = fakeClock();
    const cache = new TtlCache({ ttlMs: 100, now: clock.now });
    cache.set('a', 'old');
    clock.advance(90);
    cache.set('a', 'new');
    clock.advance(90);
    expect(cache.get('a')).toBe('new');
  });

  test.each([0, -5, 1.5, Number.NaN, '100'])('rejects a time to live of %p', (ttlMs) => {
    expect(() => new TtlCache({ ttlMs })).toThrow(RangeError);
  });

  test('rejects an undefined value so a miss is never ambiguous', () => {
    const cache = new TtlCache({ ttlMs: 1000 });
    expect(() => cache.set('a', undefined)).toThrow(TypeError);
  });
});
