import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { deleteUser, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';

const AuthContext = createContext(null);

const SIGN_IN_ERRORS = {
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/network-request-failed': 'No internet connection. Check your network and try again.',
  'auth/unauthorized-domain': 'This website address is not approved in Firebase yet. Add it under Authentication → Settings → Authorized domains.',
  'auth/operation-not-allowed': 'Google sign-in is not turned on in Firebase yet. Enable it under Authentication → Sign-in method.',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileReady, setProfileReady] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const deleting = useRef(false);

  // 1. Who is signed in?
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setProfile(null);
        setProfileError('');
        setProfileReady(!u);
        setAuthReady(true);
      }),
    []
  );

  // 2. Live copy of users/{uid}. Create it on a person's very first sign-in.
  useEffect(() => {
    if (!user) return undefined;
    const ref = doc(db, 'users', user.uid);
    let creating = false;
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setProfile({ id: snap.id, ...snap.data() });
          setProfileReady(true);
          return;
        }
        // A cached "missing" answer is not trustworthy; wait for the server.
        if (snap.metadata.fromCache || creating || deleting.current) return;
        creating = true;
        const name = user.displayName || '';
        setDoc(ref, {
          fullName: name,
          nickname: name.split(' ')[0] || '',
          email: user.email,
          photoURL: user.photoURL || '',
          onboardingCompleted: false,
          createdAt: serverTimestamp(),
        }).catch(() => setProfileError('We could not set up your profile. Check your connection and try again.'));
      },
      () => setProfileError('We could not load your profile. Check your connection and try again.')
    );
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        setAuthError(SIGN_IN_ERRORS[err.code] || 'Google sign-in did not work. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(() => firebaseSignOut(auth), []);

  // Re-confirms identity, deletes every Firestore record for this user, then the sign-in account itself.
  const deleteAccount = useCallback(async () => {
    const current = auth.currentUser;
    await reauthenticateWithPopup(current, googleProvider);
    deleting.current = true;
    try {
      const userRef = doc(db, 'users', current.uid);
      for (const sub of ['expenses', 'incentives', 'salaryHistory', 'settings']) {
        const docs = (await getDocs(collection(userRef, sub))).docs;
        for (let i = 0; i < docs.length; i += 400) {
          const batch = writeBatch(db);
          docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }
      await deleteDoc(userRef);
      await deleteUser(current);
    } catch (err) {
      deleting.current = false;
      throw err;
    }
  }, []);

  const value = useMemo(
    () => ({ user, profile, authReady, profileReady, profileError, signingIn, authError, signInWithGoogle, signOut, deleteAccount }),
    [user, profile, authReady, profileReady, profileError, signingIn, authError, signInWithGoogle, signOut, deleteAccount]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
