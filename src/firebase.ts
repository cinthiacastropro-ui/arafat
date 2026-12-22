import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyD4KjmQTJs5J0wJ5v6IbBrB2Ybr1mAnEXI',
  authDomain: 'arafat-a9c56.firebaseapp.com',
  projectId: 'arafat-a9c56',
  storageBucket: 'arafat-a9c56.firebasestorage.app',
  messagingSenderId: '363042840265',
  appId: '1:363042840265:web:d95154791faa6b7905b718',
  measurementId: 'G-R6YFS8ZP8L',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
