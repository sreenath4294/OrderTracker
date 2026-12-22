import { describe, expect, it } from 'vitest';
import { canAccess, findPageByPath, isValidRole, pagesForRole, parentPath, ROLES } from './access';

describe('isValidRole', () => {
  it('accepts admin and office', () => {
    expect(isValidRole(ROLES.ADMIN)).toBe(true);
    expect(isValidRole(ROLES.OFFICE)).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isValidRole('delivery')).toBe(false);
    expect(isValidRole(undefined)).toBe(false);
    expect(isValidRole('')).toBe(false);
  });
});

describe('canAccess', () => {
  it('allows a role listed for the page', () => {
    expect(canAccess('office', ['admin', 'office'])).toBe(true);
  });

  it('blocks a role not listed for the page', () => {
    expect(canAccess('office', ['admin'])).toBe(false);
  });

  it('blocks an invalid role even if listed', () => {
    expect(canAccess('delivery', ['delivery'])).toBe(false);
  });
});

describe('pagesForRole', () => {
  it('hides staff, vehicles and settings from office users', () => {
    const keys = pagesForRole('office').map((page) => page.key);
    expect(keys).not.toContain('staff');
    expect(keys).not.toContain('vehicles');
    expect(keys).not.toContain('settings');
    expect(keys).toContain('orders');
  });

  it('shows every page to admins', () => {
    const keys = pagesForRole('admin').map((page) => page.key);
    expect(keys).toEqual(
      expect.arrayContaining(['staff', 'vehicles', 'settings', 'orders', 'dashboard']),
    );
  });

  it('shows nothing for an invalid role', () => {
    expect(pagesForRole('delivery')).toEqual([]);
  });
});

describe('findPageByPath', () => {
  it('matches the dashboard only on the root path', () => {
    expect(findPageByPath('/').key).toBe('dashboard');
  });

  it('matches nested paths to their page', () => {
    expect(findPageByPath('/orders').key).toBe('orders');
    expect(findPageByPath('/orders/abc123').key).toBe('orders');
  });

  it('does not confuse /routes with /route-runs', () => {
    expect(findPageByPath('/route-runs').key).toBe('routeRuns');
    expect(findPageByPath('/routes').key).toBe('routes');
  });

  it('returns undefined for unknown paths', () => {
    expect(findPageByPath('/unknown')).toBeUndefined();
  });
});

describe('parentPath', () => {
  it('goes one level up', () => {
    expect(parentPath('/orders/abc/edit')).toBe('/orders/abc');
    expect(parentPath('/orders/abc')).toBe('/orders');
    expect(parentPath('/orders')).toBe('/');
  });
});
