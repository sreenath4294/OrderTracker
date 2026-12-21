// Maps Firebase Auth error codes to plain messages for staff.

const MESSAGES = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/user-disabled': 'This login has been disabled. Ask an admin for help.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
};

const FALLBACK = 'Something went wrong. Try again.';

export function authErrorMessage(error) {
  const code = error && error.code;
  return MESSAGES[code] || FALLBACK;
}
