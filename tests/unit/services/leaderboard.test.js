const { maskEmail, rankEntries } = require('../../../src/services/leaderboard');

describe('maskEmail', () => {
  test('keeps the first two letters and the domain', () => {
    expect(maskEmail('vansh@example.com')).toBe('va***@example.com');
  });

  test('keeps only one letter of a very short name', () => {
    expect(maskEmail('ab@example.com')).toBe('a***@example.com');
  });

  test('handles a one letter name', () => {
    expect(maskEmail('a@example.com')).toBe('a***@example.com');
  });
});

describe('rankEntries', () => {
  test('numbers entries from 1 and hides the full email', () => {
    const ranked = rankEntries([
      { email: 'vansh@example.com', cooks: '4', points: '80' },
      { email: 'rachel@example.com', cooks: '2', points: '30' },
    ]);
    expect(ranked).toEqual([
      { rank: 1, name: 'va***@example.com', cooks: 4, points: 80 },
      { rank: 2, name: 'ra***@example.com', cooks: 2, points: 30 },
    ]);
  });

  test('gives equal points the same rank', () => {
    const ranked = rankEntries([
      { email: 'aa@example.com', cooks: 2, points: 40 },
      { email: 'bb@example.com', cooks: 3, points: 40 },
      { email: 'cc@example.com', cooks: 1, points: 10 },
    ]);
    expect(ranked.map((entry) => entry.rank)).toEqual([1, 1, 3]);
  });

  test('returns an empty list for no entries', () => {
    expect(rankEntries([])).toEqual([]);
  });
});
