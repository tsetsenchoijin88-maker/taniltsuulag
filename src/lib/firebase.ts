import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "gen-lang-client-0893719455",
  appId: "1:1015084449347:web:33d73621090f40cbc75ef6",
  apiKey: "AIzaSyBeelt2VphxSGpU6XBt0QFu3aL6c3usT6M",
  authDomain: "gen-lang-client-0893719455.firebaseapp.com",
  storageBucket: "gen-lang-client-0893719455.firebasestorage.app",
  messagingSenderId: "1015084449347",
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
