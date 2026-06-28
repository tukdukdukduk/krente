import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

export const firebaseApp = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "AIzaSyASDJ3Uvo5HXVwHzfRT2E5q6DbvMQ-Rl2c",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "centralee-app.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "centralee-app",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "centralee-app.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "588515951714",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "1:588515951714:web:04cd21abcef3c945a3fd3b"
});

export const firebaseAuth = getAuth(firebaseApp);
