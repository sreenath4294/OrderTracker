import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthChange, signIn, signOutUser } from '../services/authService';
import { subscribeToUserProfile } from '../services/userService';
import { isValidRole } from '../utils/access';

// Messages shown on the login page when a signed-in user is not allowed in.
const NOTICES = {
  noProfile:
    'Your login works, but you have not been added as staff in Frozen Orders yet. Ask an admin to add you.',
  inactive: 'Your staff account is deactivated. Ask an admin to reactivate it.',
  invalidRole: 'Your staff account has no valid role. Ask an admin to set your role.',
  loadFailed: 'Could not load your staff account. Check your connection and sign in again.',
};

/**
 * status:
 *   'loading'   - checking the session or loading the staff profile
 *   'signedOut' - no session
 *   'ready'     - signed in with an active profile and a valid role
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState('loading');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let unsubscribeProfile = null;

    function stopProfile() {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }
    }

    function block(message) {
      stopProfile();
      setNotice(message);
      setProfile(null);
      signOutUser();
    }

    const unsubscribeAuth = onAuthChange((user) => {
      stopProfile();
      setAuthUser(user);
      setProfile(null);

      if (!user) {
        setStatus('signedOut');
        return;
      }

      setStatus('loading');
      unsubscribeProfile = subscribeToUserProfile(
        user.uid,
        ({ exists, fromCache, data }) => {
          if (!exists) {
            // An empty cache result is not proof the profile is missing; wait for the server.
            if (fromCache) return;
            block(NOTICES.noProfile);
            return;
          }
          if (data.active !== true) {
            block(NOTICES.inactive);
            return;
          }
          if (!isValidRole(data.role)) {
            block(NOTICES.invalidRole);
            return;
          }
          setProfile({ id: user.uid, ...data });
          setStatus('ready');
        },
        () => block(NOTICES.loadFailed),
      );
    });

    return () => {
      unsubscribeAuth();
      stopProfile();
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setNotice('');
    await signIn(email, password);
  }, []);

  const logout = useCallback(() => signOutUser(), []);

  const clearNotice = useCallback(() => setNotice(''), []);

  const value = useMemo(
    () => ({ authUser, profile, status, notice, login, logout, clearNotice }),
    [authUser, profile, status, notice, login, logout, clearNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
