import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyA9tt2IA72C4HXg8rLXU53R7FMOuoY1QiE",
  authDomain: "database-a0b0f.firebaseapp.com",
  projectId: "database-a0b0f",
  storageBucket: "database-a0b0f.firebasestorage.app",
  messagingSenderId: "432109655501",
  appId: "1:432109655501:web:8c14a10ad9f177ce146084",
  measurementId: "G-2QDYMP4QBE"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth;

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error) {
  // Reuse the existing instance during fast refresh or when Auth was already
  // initialized before this module runs again.
  auth = getAuth(app);
}

const db = getFirestore(app);

export { app, auth, db };
export default app;
