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
  'auth/email-already-in-use': 'A login already exists for this email. Use a different email, or contact the developer if this person is missing from the app.',
  'auth/weak-password': 'Use a stronger temporary password (at least 6 characters).',
  'auth/operation-not-allowed': 'Email and password sign-in is not turned on in Firebase.',
};

const FALLBACK = 'Something went wrong. Try again.';

export function authErrorMessage(error) {
  const code = error && error.code;
  return MESSAGES[code] || FALLBACK;
}
