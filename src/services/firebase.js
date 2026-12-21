import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';

export const app = initializeApp(firebaseConfig);

// Auth persists the session in IndexedDB by default, so staff stay signed in.
export const auth = getAuth(app);

// Firestore with offline persistence. Writes made offline are queued and synced
// when the connection returns. The multi-tab manager lets several tabs share the cache.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
