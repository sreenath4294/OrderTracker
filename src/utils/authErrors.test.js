import { describe, expect, it } from 'vitest';
import { authErrorMessage } from './authErrors';

describe('authErrorMessage', () => {
  it('gives the same message for wrong email or password', () => {
    expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe(
      'Email or password is incorrect.',
    );
    expect(authErrorMessage({ code: 'auth/user-not-found' })).toBe(
      'Email or password is incorrect.',
    );
  });

  it('explains network failures', () => {
    expect(authErrorMessage({ code: 'auth/network-request-failed' })).toMatch(/connection/);
  });

  it('falls back for unknown errors', () => {
    expect(authErrorMessage({ code: 'auth/something-new' })).toBe('Something went wrong. Try again.');
    expect(authErrorMessage(null)).toBe('Something went wrong. Try again.');
  });
});
