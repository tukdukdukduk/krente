import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

export const firebaseApp = initializeApp({
  apiKey: "AIzaSyASDJ3Uvo5HXVwHzfRT2E5q6DbvMQ-Rl2c",
  authDomain: "centralee-app.firebaseapp.com",
  projectId: "centralee-app",
  storageBucket: "centralee-app.firebasestorage.app",
  messagingSenderId: "588515951714",
  appId: "1:588515951714:web:04cd21abcef3c945a3fd3b",
  measurementId: "G-EWMZSZSRX2"
});

export const firebaseAuth = getAuth(firebaseApp);
