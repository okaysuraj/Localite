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
  reauthenticateWithCredential,
  GoogleAuthProvider,
  signInWithCredential,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../firebase';
import { request } from '../api/apiClient';
import { getGoogleIdToken } from '../services/googleSignIn';
import { unregisterCurrentDevice } from '../services/push';

const LOGIN_ERRORS = {
  'auth/user-not-found': "Invalid email or password. If you don't have an account, please sign up.",
  'auth/invalid-credential': "Invalid email or password. If you don't have an account, please sign up.",
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many failed login attempts. Please try again later.',
  'auth/account-exists-with-different-credential': 'Sign in with your existing account method before linking Google.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase yet.',
  'auth/network-request-failed': 'Check your connection and try signing in again.',
  'auth/user-disabled': 'This account has been disabled.',
};

const SESSION_KEYS = ['token', 'userToken', 'user', 'username'];
export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

async function readCachedProfile(uid) {
  try {
    const profile = JSON.parse(await AsyncStorage.getItem('user')) || {};
    return profile.firebaseUid === uid ? profile : {};
  } catch {
    return {}; // A damaged cache must not prevent sign-in.
  }
}

// Show the cached profile immediately, then refresh it without blocking navigation.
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
    await AsyncStorage.multiSet([
      ['user', JSON.stringify(profile)],
      ['username', profile.username || firebaseUser.displayName || ''],
    ]);
    setUser({ ...profile, uid: firebaseUser.uid, email: firebaseUser.email, token });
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
          await AsyncStorage.multiRemove(SESSION_KEYS);
          return;
        }
        const token = await currentUser.getIdToken();
        if (!isCurrent()) return;
        const profile = await readCachedProfile(currentUser.uid);
        const identity = { uid: currentUser.uid, email: currentUser.email, token };
        if (!isCurrent()) return;
        setUser({ ...profile, ...identity });

        // The version check prevents a late response from restoring a signed-out account.
        void request('/users/me', { timeout: 4000, fallback: null })
          .then(async (freshProfile) => {
            if (!freshProfile || !isCurrent()) return;
            await AsyncStorage.setItem('user', JSON.stringify(freshProfile));
            if (freshProfile.username) await AsyncStorage.setItem('username', freshProfile.username);
            if (isCurrent()) setUser({ ...freshProfile, ...identity });
          })
          .catch(() => {
            // Keep the cached profile if storage is temporarily unavailable.
          });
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
        await signOut(auth);
        throw new Error(LOGIN_ERRORS[error.code] || error.message, { cause: error });
      }
    });
  }

  async function loginWithGoogle(username) {
    return runAuth(async () => {
      const idToken = await getGoogleIdToken();
      if (!idToken) return { success: false, cancelled: true };
      try {
        const credential = GoogleAuthProvider.credential(idToken);
        const { user: firebaseUser } = await signInWithCredential(auth, credential);
        return await completeSignIn(firebaseUser, username);
      } catch (error) {
        await signOut(auth);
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
        return { success: true, message: 'Check your email and open the verification link, then sign in.' };
      } finally { await signOut(auth); }
    });
  }

  const cacheProfile = useCallback(async (profile) => {
    const identity = auth.currentUser;
    if (!identity || profile.firebaseUid !== identity.uid) throw new Error('Your session has changed.');
    setUser(current => ({ ...profile, uid: identity.uid, email: identity.email, token: current?.token }));
    // A failed optional cache write must not turn a server-accepted profile update into a failure.
    await AsyncStorage.multiSet([['user', JSON.stringify(profile)], ['username', profile.username || '']]).catch(() => {});
  }, []);

  async function resetPassword(email) {
    if (!email.trim()) throw new Error('Enter your email address first.');
    try { await sendPasswordResetEmail(auth, email.trim()); }
    catch (error) { if (error.code !== 'auth/user-not-found') throw error; }
  }

  async function resendVerification(email, password) {
    return runAuth(async () => {
      try {
        const { user: identity } = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (identity.emailVerified) return 'Your email is already verified. You can sign in.';
        await sendEmailVerification(identity);
        return 'A verification link has been sent to your email.';
      } finally { await signOut(auth); }
    });
  }

  async function reauthenticate(password) {
    const identity = auth.currentUser;
    if (!identity) throw new Error('Sign in again before continuing.');
    if (identity.providerData.some(provider => provider.providerId === 'password')) {
      if (!password) throw new Error('Enter your current password.');
      await reauthenticateWithCredential(identity, EmailAuthProvider.credential(identity.email, password));
    } else {
      const idToken = await getGoogleIdToken();
      if (!idToken) throw new Error('Confirmation was cancelled.');
      await reauthenticateWithCredential(identity, GoogleAuthProvider.credential(idToken));
    }
    await identity.getIdToken(true);
  }

  async function logout() {
    await unregisterCurrentDevice().catch(() => {});
    await signOut(auth);
    setUser(null);
    await AsyncStorage.multiRemove(SESSION_KEYS).catch(() => {});
  }

  return (
    <AuthContext.Provider value={{ user, currentUser: user, login, loginWithGoogle, register, logout, loading, cacheProfile, resetPassword, resendVerification, reauthenticate }}>
      {children}
    </AuthContext.Provider>
  );
}
