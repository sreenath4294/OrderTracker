import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeText, sortByName } from './text';

describe('normalizeText', () => {
  it('lowercases and collapses spaces', () => {
    expect(normalizeText('  Hotel   Taj ')).toBe('hotel taj');
  });
});

describe('matchesQuery', () => {
  it('matches everything for an empty query', () => {
    expect(matchesQuery('', ['anything'])).toBe(true);
  });

  it('matches any field, ignoring case', () => {
    expect(matchesQuery('ameer', ['Ravi Stores', 'Ameerpet'])).toBe(true);
    expect(matchesQuery('kukat', ['Ravi Stores', 'Ameerpet'])).toBe(false);
  });

  it('matches phone numbers regardless of spaces', () => {
    expect(matchesQuery('9848012345', ['98480 12345'])).toBe(true);
    expect(matchesQuery('98480 123', ['9848012345'])).toBe(true);
  });
});

describe('sortByName', () => {
  it('sorts alphabetically, ignoring case, without changing the input', () => {
    const input = [{ name: 'beta' }, { name: 'Alpha' }, { name: 'Charlie' }];
    expect(sortByName(input).map((item) => item.name)).toEqual(['Alpha', 'beta', 'Charlie']);
    expect(input[0].name).toBe('beta');
  });
});
