import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onIdTokenChanged,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile as updateFirebaseProfile,
  sendPasswordResetEmail,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from '../firebase';
import { request } from '../api/apiClient';

const LOGIN_ERRORS = {
  'auth/user-not-found': "Invalid email or password. If you don't have an account, please sign up.",
  'auth/invalid-credential': "Invalid email or password. If you don't have an account, please sign up.",
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many failed login attempts. Please try again later.',
  'auth/account-exists-with-different-credential':
    'Sign in with your existing account method before linking Google.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase yet.',
  'auth/network-request-failed': 'Check your connection and try signing in again.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/popup-closed-by-user': 'Sign-in window was closed before completing.',
};

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function readCachedProfile(uid) {
  try {
    const parsed = JSON.parse(localStorage.getItem('localite_user') || 'null');
    return parsed?.firebaseUid === uid ? parsed : {};
  } catch {
    return {};
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authOperation = useRef(false);

  async function runAuth(operation) {
    if (authOperation.current) throw new Error('A sign-in request is already in progress.');
    authOperation.current = true;
    try {
      return await operation();
    } finally {
      authOperation.current = false;
    }
  }

  async function completeSignIn(firebaseUser, username) {
    if (!firebaseUser.emailVerified) {
      throw new Error('Please verify your email before logging in. Check your inbox.');
    }
    const token = await firebaseUser.getIdToken();
    const profile = await request('/auth/sync-user', {
      method: 'POST',
      timeout: 15000,
      data: { username: username?.trim() || firebaseUser.displayName || undefined },
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!profile?.id || profile.firebaseUid !== firebaseUser.uid) {
      throw new Error('The server could not create your Localite profile. Please try again.');
    }
    if (auth.currentUser?.uid !== firebaseUser.uid) {
      throw new Error('Your sign-in was interrupted. Please try again.');
    }
    try {
      localStorage.setItem('localite_user', JSON.stringify(profile));
    } catch {
      // Ignore storage quota failures
    }
    setUser({ ...profile, uid: firebaseUser.uid, email: firebaseUser.email });
    return { success: true };
  }

  useEffect(() => {
    let active = true;
    let version = 0;
    const unsubscribe = onIdTokenChanged(auth, async (currentUser) => {
      const sessionVersion = ++version;
      const isCurrent = () => active && version === sessionVersion;
      try {
        if (!currentUser?.emailVerified) {
          if (isCurrent()) setUser(null);
          localStorage.removeItem('localite_user');
          localStorage.removeItem('token');
          return;
        }
        const cached = readCachedProfile(currentUser.uid);
        const identity = { uid: currentUser.uid, email: currentUser.email };
        if (isCurrent() && cached?.id) setUser({ ...cached, ...identity });

        try {
          const fresh = await request('/users/me', { timeout: 10000 });
          if (fresh?.id && isCurrent()) {
            try {
              localStorage.setItem('localite_user', JSON.stringify(fresh));
            } catch {
              // Ignore storage errors
            }
            setUser({ ...fresh, ...identity });
          }
        } catch (err) {
          if (err?.status === 401 || err?.status === 403) {
            if (isCurrent()) setUser(null);
          } else if (isCurrent() && !cached?.id) {
            // Attempt first-time sync if Firebase session is verified but local cache is empty
            try {
              const synced = await request('/auth/sync-user', {
                method: 'POST',
                data: { username: currentUser.displayName || undefined },
              });
              if (synced?.id && isCurrent()) {
                localStorage.setItem('localite_user', JSON.stringify(synced));
                setUser({ ...synced, ...identity });
              }
            } catch {
              if (isCurrent()) setUser(null);
            }
          }
        }
      } catch {
        if (isCurrent()) setUser(null);
      } finally {
        if (isCurrent()) setLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function login(email, password) {
    return runAuth(async () => {
      try {
        const { user: firebaseUser } = await signInWithEmailAndPassword(auth, email.trim(), password);
        return await completeSignIn(firebaseUser);
      } catch (error) {
        await signOut(auth).catch(() => {});
        throw new Error(LOGIN_ERRORS[error.code] || error.message, { cause: error });
      }
    });
  }

  async function loginWithGoogle(username) {
    return runAuth(async () => {
      try {
        const provider = new GoogleAuthProvider();
        const { user: firebaseUser } = await signInWithPopup(auth, provider);
        return await completeSignIn(firebaseUser, username);
      } catch (error) {
        await signOut(auth).catch(() => {});
        if (error.code === 'auth/popup-closed-by-user') return { success: false, cancelled: true };
        throw new Error(LOGIN_ERRORS[error.code] || error.message, { cause: error });
      }
    });
  }

  async function register(username, email, password) {
    return runAuth(async () => {
      const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      try {
        await updateFirebaseProfile(firebaseUser, { displayName: username.trim() });
        await sendEmailVerification(firebaseUser);
        return {
          success: true,
          message: 'Check your email and open the verification link, then sign in.',
        };
      } finally {
        await signOut(auth).catch(() => {});
      }
    });
  }

  const cacheProfile = useCallback((profile) => {
    const identity = auth.currentUser;
    if (!identity || profile.firebaseUid !== identity.uid) {
      throw new Error('Your session has changed.');
    }
    setUser({ ...profile, uid: identity.uid, email: identity.email });
    try {
      localStorage.setItem('localite_user', JSON.stringify(profile));
    } catch {
      // Optional cache write failure must not break accepted updates
    }
  }, []);

  async function resetPassword(email) {
    if (!email?.trim()) throw new Error('Enter your email address first.');
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      if (error.code !== 'auth/user-not-found') {
        throw new Error(LOGIN_ERRORS[error.code] || error.message, { cause: error });
      }
    }
  }

  async function resendVerification(email, password) {
    return runAuth(async () => {
      if (!email?.trim() || !password) {
        throw new Error('Enter your email and password to resend the verification link.');
      }
      try {
        const { user: identity } = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (identity.emailVerified) return 'Your email is already verified. You can sign in.';
        await sendEmailVerification(identity);
        return 'A verification link has been sent to your email.';
      } finally {
        await signOut(auth).catch(() => {});
      }
    });
  }

  async function reauthenticate(password) {
    const identity = auth.currentUser;
    if (!identity) throw new Error('Sign in again before continuing.');
    if (identity.providerData.some((p) => p.providerId === 'password')) {
      if (!password) throw new Error('Enter your current password.');
      await reauthenticateWithCredential(identity, EmailAuthProvider.credential(identity.email, password));
    } else {
      await reauthenticateWithPopup(identity, new GoogleAuthProvider());
    }
    await identity.getIdToken(true);
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
    localStorage.removeItem('localite_user');
    localStorage.removeItem('token');
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        currentUser: user,
        loading,
        login,
        loginWithGoogle,
        register,
        logout,
        cacheProfile,
        resetPassword,
        resendVerification,
        reauthenticate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
