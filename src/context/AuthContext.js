import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase/config';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

const AuthContext = createContext({});

const titleCase = (value = '') =>
  value
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const buildFallbackProfile = (firebaseUser) => {
  const email = firebaseUser?.email || '';
  const inferredName = titleCase((email.split('@')[0] || 'user').replace(/[._-]/g, ' '));

  return {
    name: inferredName || 'User',
    email,
    role: 'student',
    faculty: '',
    course: '',
    managedFaculty: '',
    managedCourse: '',
    createdAt: serverTimestamp(),
  };
};

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const ensureUserProfile = async (firebaseUser) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      return snap.data();
    }

    const fallbackProfile = buildFallbackProfile(firebaseUser);
    await setDoc(userRef, fallbackProfile, { merge: true });
    return fallbackProfile;
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      try {
        const nextProfile = await ensureUserProfile(firebaseUser);
        setProfile(nextProfile);
      } catch (error) {
        console.error('Profile fetch error:', error);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return unsub;
  }, []);

  const register = async ({
    email,
    password,
    name,
    role,
    faculty = '',
    course = '',
    managedFaculty = '',
    managedCourse = '',
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    const profileData = {
      name: titleCase(name.trim()),
      email,
      role,
      faculty,
      course,
      managedFaculty,
      managedCourse,
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', cred.user.uid), profileData, { merge: true });
    setProfile({
      ...profileData,
      createdAt: new Date().toISOString(),
    });

    return cred.user;
  };

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const nextProfile = await ensureUserProfile(cred.user);
    setUser(cred.user);
    setProfile(nextProfile);
    return cred.user;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
