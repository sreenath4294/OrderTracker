// Plain messages for failed Firestore writes.

export const QUEUED_MESSAGE = 'Saved on this phone. It will sync when you are back online.';

export function writeErrorMessage(error) {
  switch (error && error.code) {
    case 'permission-denied':
      return 'You do not have permission to make this change.';
    case 'unavailable':
      return 'No connection to the server. Check your internet and try again.';
    case 'failed-precondition':
    case 'aborted':
      return 'Someone else changed this at the same time. Try again.';
    default:
      return (error && error.userMessage) || 'Could not save. Try again.';
  }
}
